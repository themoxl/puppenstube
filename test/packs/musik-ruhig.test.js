// Tests für das Pack musik-ruhig (ruhige Hintergrundmusik), Kern-API 2.
// Logik mit künstlicher Zeit (tick direkt), Notendaten, Sperren (Radio, Instrument, Fest, Bühne, Ort, Ton aus,
// Nacht), Elterneinstellungen und der Ton-Teil gegen einen kleinen Schein-Audio-Kontext (unter Node gibt es keinen).
// Titelmusik (api.titel, titelTakt): Schleife, aus/an, Sperren, Übergabe ans Spiel, Ton-Schritt, mit PS.Titel.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'musik-ruhig';
const SEQ = ID + ':music_step';

function spiel(packs, seed) {
  const g = H.game({ packs: packs || [ID], seed: seed || 1 });
  const PS = g.PS, api = PS.Packs.api(ID), def = PS.Packs.def(ID);
  const calls = [];
  PS.hooks.sfx = (n) => { if (n === SEQ) calls.push(api.zustand().t); };
  api._seed(7);
  const um = (h, m) => { g.S.clock = PS.Cal.at(g.S, h, m || 0); };
  // echte Zeit vergehen lassen (Spieluhr steht): tick wie im Spiel in 0,1-s-Schritten, tickSlow je Sekunde
  const lauf = (sek, beiJedem) => {
    const n = Math.round(sek / 0.1);
    for (let i = 0; i < n; i++) {
      def.tick(g.S, 0.1, 0.1);
      if (i % 10 === 9) def.tickSlow(g.S);
      if (beiJedem) beiJedem(api.zustand());
    }
  };
  return { g, PS, S: g.S, api, def, calls, um, lauf };
}

// Ablauf mitschreiben: [{ id, von, bis }]
function protokoll(sp, sek) {
  const out = [];
  let cur = null;
  sp.lauf(sek, (z) => {
    if (z.spielt && (!cur || cur.id !== z.spielt || cur.bis != null)) { cur = { id: z.spielt, von: z.t, bis: null }; out.push(cur); }
    if (!z.spielt && cur && cur.bis == null) cur.bis = z.t;
  });
  return out;
}

// hd-7: Die Lautstärke ist die eine Musik-Lautstärke des Kerns (kern.tonMusik, Vorgabe Leise = 50 %); das Pack hat keine
// eigene mehr (früher musik-ruhig.laut, wird einmal übernommen)
test('registriert sich: Ton music_step, Einstellungen (an, Knopf; Lautstärke ist kern.tonMusik), keine Fehler', () => {
  const { PS, api } = spiel();
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  assert.ok(PS.audio.has(SEQ));
  assert.strictEqual(PS.Settings.get(ID, 'an'), true);
  assert.strictEqual(PS.Settings.get('kern', 'tonMusik'), '50');
  assert.strictEqual(api.zustand().stufe, 'leise');
  const set = PS.Packs.def(ID).ui.settings;
  assert.strictEqual(set.an.type, 'toggle');
  assert.ok(!set.laut, 'keine zweite Lautstärke im Pack');
  assert.strictEqual(set.knopf.type, 'toggle');
  assert.strictEqual(PS.Settings.get(ID, 'knopf'), true);
  assert.strictEqual(api.stuecke().length, 9);
});

test('Stücke: 60–120 s, 56–76 BPM, Noten im Bereich, sortiert, bekannte Instrumente, begrenzte Stimmen', () => {
  const { api } = spiel();
  const inst = api.instrumente();
  const arten = { tag: 0, schlaf: 0 };
  for (const s of api.stuecke()) {
    arten[s.art]++;
    assert.ok(s.dauer >= 60 && s.dauer <= 120, s.id + ': Dauer ' + s.dauer);
    assert.ok(s.bpm >= 56 && s.bpm <= 76, s.id + ': BPM ' + s.bpm);
    const ev = api.noten(s.id);
    assert.ok(ev.length > 100, s.id + ': Noten');
    let last = -1;
    for (const e of ev) {
      assert.ok(e.t >= last, s.id + ': sortiert');
      last = e.t;
      assert.ok(e.m >= 28 && e.m <= 100, s.id + ': MIDI ' + e.m);
      assert.ok(e.d > 0 && e.d <= 12, s.id + ': Länge ' + e.d);
      assert.ok(e.v > 0 && e.v <= 1, s.id + ': Stärke ' + e.v);
      assert.ok(inst.includes(e.i), s.id + ': Instrument ' + e.i);
      assert.ok(e.t + e.d <= s.dauer, s.id + ': Note nach dem Ende');
      assert.ok(Math.abs(e.f - 440 * Math.pow(2, (e.m - 69) / 12)) < 1e-6);
    }
    // höchstens 22 Noten setzen innerhalb einer Sekunde ein (Tablet-Leistung, keine Klangballung)
    for (let i = 0; i < ev.length; i++) {
      let n = 0;
      for (let j = i; j < ev.length && ev[j].t < ev[i].t + 1; j++) n++;
      assert.ok(n <= 22, s.id + ': ' + n + ' Noten ab ' + ev[i].t.toFixed(1) + ' s');
    }
  }
  assert.deepStrictEqual(arten, { tag: 5, schlaf: 4 });
});

test('Ablauf: erstes Stück nach 20–40 s, dann 60–180 s Stille, Ton-Schritte etwa alle 0,25 s, nie zweimal dasselbe', () => {
  const sp = spiel();
  sp.um(10);
  const p = protokoll(sp, 900);
  assert.ok(p.length >= 3, 'mindestens drei Stücke in 15 min: ' + p.length);
  assert.ok(p[0].von >= 20 && p[0].von <= 40.3, 'erstes Stück bei ' + p[0].von);
  for (let i = 1; i < p.length; i++) {
    const still = p[i].von - p[i - 1].bis;
    assert.ok(still >= 59.9 && still <= 180.5, 'Stille ' + still.toFixed(1));
    assert.notStrictEqual(p[i].id, p[i - 1].id);
  }
  // während eines Stücks plant music_step laufend (≈ 4 je Sekunde), in der Stille nie
  const a = p[0], inStueck = sp.calls.filter((t) => t >= a.von && t <= a.bis).length;
  const rate = inStueck / (a.bis - a.von);   // je Auswertung (≥ 0,25 s; mit 0,1-s-Schritten alle 0,3 s)
  assert.ok(rate >= 3 && rate <= 4.2, 'Schritte je Sekunde ' + rate);
  const still = sp.calls.filter((t) => t > p[0].bis + 0.3 && t < p[1].von - 0.3).length;
  assert.strictEqual(still, 0);
});

test('Tageszeit, Wetter, Ort: Morgen am Morgen, Abend am Abend, Regentag bei Regen, Garten draußen', () => {
  const sp = spiel([ID, 'spielplatz']);
  const zaehle = (n) => { const c = {}; for (let i = 0; i < n; i++) { const id = sp.api.waehle(sp.S); c[id] = (c[id] || 0) + 1; } return c; };
  sp.um(7, 30);
  assert.ok(zaehle(200).morgen > 100, 'Morgen');
  sp.um(18, 30);
  assert.ok(zaehle(200).abend > 100, 'Abend');
  sp.um(12);
  sp.S.env = { weather: 'regen', intensity: 0.6, temp: 12 };
  assert.ok(zaehle(200).regentag > 100, 'Regentag');
  sp.S.env = { weather: 'klar', intensity: 0, temp: 22 };
  sp.S._viewLoc = 'spielplatz';
  const d = zaehle(300);
  assert.ok(d.garten > d.mittag * 2, 'draußen eher Garten: ' + JSON.stringify(d));
  sp.S._viewLoc = 'zuhause';
  const h = zaehle(300);
  assert.ok(h.mittag > d.mittag, 'zuhause eher Mittag: ' + JSON.stringify(h));
});

test('Nacht: Schlaflied bald nach 19:30, danach still bis zum Morgen, dann bald Morgenmusik', () => {
  const sp = spiel();
  sp.um(19, 40);
  sp.api._seed(3);
  const p = protokoll(sp, 400);
  assert.strictEqual(p.length, 1, 'nur das Schlaflied: ' + JSON.stringify(p));
  assert.ok(['schlaflied', 'mond', 'sternlein', 'gutenacht'].includes(p[0].id), p[0].id);
  assert.ok(p[0].von <= 8.5, 'Schlaflied kommt bald (' + p[0].von + ')');
  assert.strictEqual(sp.api.zustand().grund, 'nacht');
  sp.um(7);   // Morgen
  const q = protokoll(sp, 30);
  assert.strictEqual(q.length, 1);
  assert.ok(q[0].von - sp.api.zustand().t > -30 && q[0].von - p[0].bis > 0);
  assert.ok(['morgen', 'mittag', 'garten', 'regentag', 'abend'].includes(q[0].id));
});

test('nie mit Radio: Stück blendet aus, danach erst nach 10–25 s wieder', () => {
  const sp = spiel();
  sp.um(10);
  sp.lauf(45);
  assert.ok(sp.api.zustand().spielt, 'spielt');
  sp.PS.audio.loop('radio', true);
  sp.lauf(1);
  assert.strictEqual(sp.api.zustand().spielt, null);
  assert.strictEqual(sp.api.zustand().grund, 'radio');
  sp.lauf(300);
  assert.strictEqual(sp.api.zustand().spielt, null, 'mit Radio nie');
  sp.PS.audio.loop('radio', false);
  const p = protokoll(sp, 60);
  assert.ok(p.length === 1 && p[0].von - (sp.api.zustand().t - 60) >= 9.9, 'sanft wieder: ' + JSON.stringify(p));
});

test('nie beim Instrumentespielen (Antippen sperrt 30 s, Figur spielt), bei Fest, Bühne, lautem Ort', () => {
  const sp = spiel([ID, 'musik']);
  sp.um(10);
  const mu = sp.PS.Packs.api('musik');
  const typ = Object.keys(sp.PS.R.types).find((t) => mu.istInstrument({ type: t }));
  const o = sp.PS.World.addObject(sp.S, { type: typ, loc: 'zuhause', level: 0, x: 100 });
  sp.lauf(45);
  assert.ok(sp.api.zustand().spielt);
  sp.PS.emit('objectTapped', { S: sp.S, o });
  sp.lauf(1);
  assert.strictEqual(sp.api.zustand().grund, 'instrument');
  assert.strictEqual(sp.api.zustand().spielt, null);
  sp.lauf(20);
  sp.PS.emit('objectTapped', { S: sp.S, o });      // weiter geklimpert: bleibt still
  sp.lauf(25);
  assert.strictEqual(sp.api.zustand().grund, 'instrument');
  // Fest, Bühne (über die Pack-API), Figur spielt
  const orig = sp.PS.Packs.api;
  for (const [pack, fake, grund] of [['party', { istFest: () => true }, 'fest'], ['buehne', { vorstellung: () => 'b1' }, 'buehne'],
    ['musik', { spielt: () => true }, 'instrument']]) {
    sp.PS.Packs.api = (id) => (id === pack ? fake : id === 'musik' && pack !== 'musik' ? null : orig(id));
    sp.lauf(40);
    assert.strictEqual(sp.api.zustand().grund, grund, pack);
    assert.strictEqual(sp.api.zustand().spielt, null);
  }
  sp.PS.Packs.api = orig;
  sp.S._viewLoc = 'jahrmarkt';
  sp.lauf(5);
  assert.strictEqual(sp.api.zustand().grund, 'ort');
});

test('Ton aus: sofort still, nach dem Einschalten sanft wieder', () => {
  const sp = spiel();
  sp.um(10);
  sp.lauf(45);
  assert.ok(sp.api.zustand().spielt);
  sp.PS.audio.setMuted(true);
  sp.lauf(0.3);
  assert.strictEqual(sp.api.zustand().spielt, null);
  assert.strictEqual(sp.api.zustand().grund, 'stumm');
  sp.lauf(200);
  assert.strictEqual(sp.api.zustand().spielt, null);
  sp.PS.audio.setMuted(false);
  const p = protokoll(sp, 40);
  assert.strictEqual(p.length, 1);
});

test('Elterneinstellung aus: 15 min kein Ton; Musik mittel ist lauter als leise (Musik-Bus des Kerns)', () => {
  const sp = spiel();
  sp.PS.Settings.set(ID, 'an', false);
  sp.um(10);
  sp.lauf(900);
  assert.strictEqual(sp.calls.length, 0);
  assert.strictEqual(sp.api.zustand().grund, 'aus');
  sp.PS.Settings.set(ID, 'an', true);
  sp.lauf(60);
  assert.ok(sp.api.zustand().spielt);
  const leise = sp.api.zustand().vol * sp.PS.audio.applyVolumes().music;
  const sp2 = spiel();
  sp2.PS.Settings.set('kern', 'tonMusik', '75');
  sp2.um(10);
  sp2.lauf(45);
  assert.ok(sp2.api.zustand().vol * sp2.PS.audio.applyVolumes().music > leise * 1.3);
  assert.strictEqual(sp2.api.zustand().vol, sp.api.zustand().vol, 'das Stück selbst bleibt gleich laut (keine zweite Abschwächung)');
});

test('mit allen Packs: 20 min Spiel unter Node ohne Fehler, Musik und Radio nie zugleich', () => {
  const g = H.game({ packs: 'all', seed: 2 });
  const api = g.PS.Packs.api(ID);
  let zugleich = 0, stuecke = 0, vorher = null;
  for (let i = 0; i < 12000; i++) {
    g.PS.Sim.update(g.S, 0.1);
    const z = api.zustand();
    if (z.spielt && g.PS.audio.loops().includes('radio')) zugleich++;
    if (z.spielt && z.spielt !== vorher) stuecke++;
    vorher = z.spielt;
  }
  assert.deepStrictEqual(Array.from(g.PS.Packs.errors(), (e) => e.id + ': ' + e.msg).filter((m) => m.indexOf(ID) === 0), []);
  assert.strictEqual(zugleich, 0);
  assert.ok(stuecke >= 1, 'mindestens ein Stück');
});

// ---------------------------------------------------------------------------
// Ton-Teil gegen einen Schein-Audio-Kontext: Einblenden, Vorausplanen ≤ 1 s, Ausblenden, Lücke
function scheinKontext() {
  const log = { osc: [], gains: [] };
  const param = (v) => {
    const p = { value: v, ev: [] };
    for (const k of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'cancelScheduledValues', 'setTargetAtTime']) {
      p[k] = (a, b) => { p.ev.push([k, a, b]); if (k !== 'cancelScheduledValues') p.value = a; return p; };
    }
    return p;
  };
  const node = (extra) => Object.assign({ connect() {}, disconnect() {} }, extra);
  const c = {
    currentTime: 0, sampleRate: 22050, state: 'running',
    createGain() { const g = node({ gain: param(1) }); log.gains.push(g); return g; },
    createOscillator() { const o = node({ type: 'sine', frequency: param(440), start(t) { o.at = t; log.osc.push(o); }, stop() {} }); return o; },
    createBiquadFilter: () => node({ type: 'lowpass', frequency: param(350), Q: param(1) }),
    createConvolver: () => node({ buffer: null }),
    createBuffer: (ch, n) => ({ getChannelData: () => new Float32Array(n) }),
    createBufferSource: () => node({ start() {}, stop() {} }),
  };
  return { c, log };
}

test('Ton-Schritt: blendet 2,5 s ein, plant nur die nächste Sekunde, blendet bei Sperre aus, Lücke beendet', () => {
  const sp = spiel();
  const { c, log } = scheinKontext();
  const dest = { connect() {} };
  const step = sp.def.sounds[SEQ];
  const A = sp.PS.audio.synth;
  sp.PS.hooks.sfx = (n) => { if (n === SEQ) step(A, c, dest, c.currentTime + 0.005, 1, 1); };
  sp.um(10);
  const lauf = (sek) => { for (let i = 0; i < sek * 10; i++) { c.currentTime += 0.1; sp.def.tick(sp.S, 0.1, 0.1); } };
  lauf(45);
  assert.ok(sp.api.zustand().spielt);
  const busGain = log.gains[0].gain;
  const ramp = busGain.ev.find((e) => e[0] === 'linearRampToValueAtTime');
  assert.ok(ramp && ramp[1] >= 0.2 && ramp[1] < 1, 'Ziel ' + (ramp && ramp[1]));
  assert.ok(log.osc.length > 10, 'Noten geplant');
  for (const o of log.osc) assert.ok(o.at <= c.currentTime + 1.01, 'zu weit voraus: ' + o.at + ' bei ' + c.currentTime);
  // Radio an → Ausblenden über 2,5 s, danach keine neuen Noten
  sp.PS.audio.loop('radio', true);
  const n0 = busGain.ev.length;
  lauf(0.3);
  const aus = busGain.ev.slice(n0).find((e) => e[0] === 'linearRampToValueAtTime');
  assert.ok(aus && aus[1] <= 0.0001 && aus[2] > c.currentTime + 2, 'Ausblenden ' + JSON.stringify(aus));
  const zahl = log.osc.length;
  lauf(30);
  assert.ok(log.osc.length - zahl < 30, 'nach dem Ausblenden nur noch die schon geplanten Noten');
  // Lücke (Elternmenü): tick steht 5 s, die Audio-Uhr läuft weiter → das Stück endet leise
  sp.PS.audio.loop('radio', false);
  lauf(40);
  assert.ok(sp.api.zustand().spielt, 'spielt wieder');
  c.currentTime += 5;
  lauf(0.5);
  assert.strictEqual(sp.api.zustand().spielt, null);
});


// ---------------------------------------------------------------------------
// Titelmusik (api.titel für den Startbildschirm). Dort ruht tick; die echte Zeit kommt über api.titelTakt(dt), im Spiel
// von PS.Titel.update je Bild, hier in 0,1-s-Bildern.
function titelSpiel(packs) {
  const sp = spiel(packs);
  sp.um(10);
  sp.bilder = (sek, beiJedem) => {
    for (let i = 0, n = Math.round(sek / 0.1); i < n; i++) { sp.api.titelTakt(0.1); if (beiJedem) beiJedem(); }
  };
  return sp;
}

test('Titelmusik: eigenes Stück, beginnt sofort, Schleife ohne Ende, Schritte etwa alle 0,25 s, kein Loop-Platz', () => {
  const sp = titelSpiel();
  const { api, PS } = sp;
  // das Stück: eigene Komposition, nicht in der Auswahl für das Spiel
  const s = api.stueck('titel');
  assert.ok(s && s.art === 'titel' && s.bpm >= 56 && s.bpm <= 76, JSON.stringify(s));
  assert.ok(!api.stuecke().some((x) => x.id === 'titel'));
  const ev = api.noten('titel'), inst = api.instrumente();
  assert.ok(ev.length > 100);
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    assert.ok(e.m >= 28 && e.m <= 100 && e.d > 0 && e.v > 0 && e.v <= 1 && inst.includes(e.i), JSON.stringify(e));
    let n = 0;
    for (let j = i; j < ev.length && ev[j].t < e.t + 1; j++) n++;
    assert.ok(n <= 22, n + ' Noten ab ' + e.t.toFixed(1) + ' s');
  }
  for (let i = 0; i < 200; i++) assert.notStrictEqual(api.waehle(sp.S), 'titel');
  // ohne titel(true) tut titelTakt nichts
  sp.bilder(5);
  assert.strictEqual(sp.calls.length, 0);
  // an: gleich das Stück, die Schleifen-Plätze bleiben frei
  const loops = Array.from(PS.audio.loops());
  assert.strictEqual(api.titel(true), true);
  assert.strictEqual(api.zustand().spielt, 'titel');
  assert.strictEqual(api.zustand().titel, true);
  assert.strictEqual(sp.calls.length, 1, 'erster Ton-Schritt sofort');
  assert.strictEqual(api.titel(true), true, 'zweimal an: läuft weiter');
  assert.strictEqual(sp.calls.length, 1, 'kein Neubeginn');
  let still = 0;
  sp.bilder(300, () => { if (api.zustand().spielt !== 'titel') still++; });   // länger als 3 Durchläufe
  assert.strictEqual(still, 0, 'Schleife: hört nicht auf');
  const rate = (sp.calls.length - 1) / 300;   // mit 0,1-s-Bildern alle 0,3 s
  assert.ok(rate >= 3 && rate <= 4.2, 'Schritte je Sekunde ' + rate);
  assert.ok(Math.abs(api.zustand().t - 300) < 0.5, 'echte Zeit läuft mit: ' + api.zustand().t);
  assert.deepStrictEqual(Array.from(PS.audio.loops()), loops, 'kein Loop');
});

test('Titelmusik aus: keine Schritte mehr, danach der gewohnte Plan (erstes Stück nach 20–40 s, nie Titel)', () => {
  const sp = titelSpiel();
  const { api } = sp;
  api.titel(true);
  sp.bilder(30);
  assert.strictEqual(api.titel(false), false);
  assert.strictEqual(api.zustand().spielt, null);
  assert.strictEqual(api.zustand().titel, false);
  const n = sp.calls.length;
  sp.bilder(20);
  assert.strictEqual(sp.calls.length, n, 'aus: titelTakt tut nichts');
  assert.strictEqual(api.titel(false), false, 'zweimal aus: nichts');
  // das Spiel läuft wieder (tick): erstes Stück nach 20–40 s, ein Stück aus dem Spiel
  const t0 = api.zustand().t;
  const p = protokoll(sp, 120);
  assert.ok(p.length >= 1);
  assert.ok(p[0].von - t0 >= 19.9 && p[0].von - t0 <= 40.3, 'erstes Stück nach ' + (p[0].von - t0).toFixed(1) + ' s');
  assert.ok(p.every((x) => x.id !== 'titel'), JSON.stringify(p));
  // Startbildschirm mitten im Spiel (Elternmenü „Zurück zum Startbildschirm“): das Stück aus dem Spiel geht in die
  // Titelmusik über, danach wieder der gewohnte Plan
  let spielte = null;
  for (let i = 0; i < 4000 && !spielte; i++) { sp.def.tick(sp.S, 0.1, 0.1); spielte = api.zustand().spielt; }
  assert.ok(spielte && spielte !== 'titel', 'Stück im Spiel: ' + spielte);
  assert.strictEqual(api.titel(true), true);
  assert.strictEqual(api.zustand().spielt, 'titel');
  assert.strictEqual(api.zustand().letzte, spielte);
  sp.bilder(10);
  api.titel(false);
  assert.ok(api.zustand().naechsteIn >= 19.9 && api.zustand().naechsteIn <= 40.1, 'Plan ' + api.zustand().naechsteIn);
});

test('Titelmusik achtet auf Elterneinstellung, Ton aus (auch Ton-Knopf/?stumm), Radio und beginnt danach wieder', () => {
  const sp = titelSpiel();
  const { api, PS } = sp;
  // Eltern: ruhige Musik aus → titel(true) lehnt ab, kein Ton
  PS.Settings.set(ID, 'an', false);
  assert.strictEqual(api.titel(true), false);
  assert.strictEqual(api.zustand().titel, false);
  sp.bilder(10);
  assert.strictEqual(sp.calls.length, 0);
  PS.Settings.set(ID, 'an', true);
  // Ton aus: an, aber still; nach dem Einschalten beginnt es
  PS.audio.setMuted(true);
  assert.strictEqual(api.titel(true), true);
  sp.bilder(10);
  assert.strictEqual(api.zustand().spielt, null);
  assert.strictEqual(api.zustand().grund, 'stumm');
  assert.strictEqual(sp.calls.length, 0);
  PS.audio.setMuted(false);
  sp.bilder(0.3);
  assert.strictEqual(api.zustand().spielt, 'titel');
  // Ton-Knopf (PS.UI.settings.muted, so setzt es auch ?stumm): aus
  PS.UI.settings.muted = true;
  sp.bilder(0.3);
  assert.strictEqual(api.zustand().spielt, null);
  assert.strictEqual(api.zustand().grund, 'stumm');
  PS.UI.settings.muted = false;
  sp.bilder(0.3);
  assert.strictEqual(api.zustand().spielt, 'titel');
  // Radio: nie zugleich
  let zugleich = 0;
  PS.audio.loop('radio', true);
  sp.bilder(0.3);
  sp.bilder(30, () => { if (api.zustand().spielt) zugleich++; });
  assert.strictEqual(zugleich, 0);
  assert.strictEqual(api.zustand().grund, 'radio');
  assert.deepStrictEqual(Array.from(PS.audio.loops()), ['radio']);
  PS.audio.loop('radio', false);
  sp.bilder(0.3);
  assert.strictEqual(api.zustand().spielt, 'titel');
  // Eltern schalten im Elternmenü (vom Startbildschirm) aus: still, wieder an: spielt
  PS.Settings.set(ID, 'an', false);
  sp.bilder(1);
  assert.strictEqual(api.zustand().grund, 'aus');
  assert.strictEqual(api.zustand().spielt, null);
  PS.Settings.set(ID, 'an', true);
  sp.bilder(1);
  assert.strictEqual(api.zustand().spielt, 'titel');
  api.titel(false);
});

test('Titelmusik: läuft das Spiel ohne titel(false) weiter, endet sie wie mit titel(false); _reset beendet sie', () => {
  const sp = titelSpiel();
  const { api } = sp;
  api.titel(true);
  sp.bilder(5);
  sp.lauf(0.3);              // tick: der Startbildschirm ist nicht offen
  assert.strictEqual(api.zustand().titel, false);
  assert.strictEqual(api.zustand().spielt, null);
  assert.ok(api.zustand().naechsteIn >= 19, 'gewohnter Plan');
  api.titel(true);
  api._reset();
  assert.strictEqual(api.zustand().titel, false);
  assert.strictEqual(api.zustand().spielt, null);
});

test('Titelmusik im Ton-Schritt: einblenden, Schleife nahtlos, ≤ 1 s voraus, 1 s ausblenden, Neubeginn ohne harten Schnitt', () => {
  const sp = titelSpiel();
  const { api } = sp;
  const { c, log } = scheinKontext();
  const step = sp.def.sounds[SEQ], A = sp.PS.audio.synth, dest = { connect() {} };
  sp.PS.hooks.sfx = (n) => { if (n === SEQ) step(A, c, dest, c.currentTime + 0.005, 1, 1); };
  const lauf = (sek) => sp.bilder(sek, () => { c.currentTime += 0.1; });
  api.titel(true);
  const g = log.gains[0].gain;
  const ein = g.ev.find((e) => e[0] === 'linearRampToValueAtTime');
  assert.ok(ein && ein[1] >= 0.2 && ein[1] < 1 && ein[2] >= 2.4, 'Einblenden ' + JSON.stringify(ein));
  lauf(api.stueck('titel').dauer * 2.5);
  for (const o of log.osc) assert.ok(o.at <= c.currentTime + 1.01, 'zu weit voraus: ' + o.at + ' bei ' + c.currentTime);
  // Noten ohne Loch über die Schleifen-Grenzen (längster Abstand < 3 s), und es spielt noch
  const at = log.osc.map((o) => o.at).sort((a, b) => a - b);
  let loch = 0;
  for (let i = 1; i < at.length; i++) loch = Math.max(loch, at[i] - at[i - 1]);
  assert.ok(loch < 3, 'Loch ' + loch.toFixed(2) + ' s');
  assert.ok(at[at.length - 1] > c.currentTime - 2, 'spielt noch');
  assert.strictEqual(g.ev.filter((e) => e[0] === 'linearRampToValueAtTime').length, 1, 'Schleife ohne neues Einblenden');
  // aus: 1 s ausblenden
  const n0 = g.ev.length;
  api.titel(false);
  const aus = g.ev.slice(n0).find((e) => e[0] === 'linearRampToValueAtTime');
  assert.ok(aus && aus[1] <= 0.0001 && Math.abs(aus[2] - c.currentTime - 1) < 0.01, 'Ausblenden ' + JSON.stringify(aus));
  // gleich wieder an (Startbildschirm zu und auf): erst 0,3 s leise, dann neu einblenden, kein Sprung auf 0
  const n1 = g.ev.length;
  api.titel(true);
  const neu = g.ev.slice(n1).filter((e) => e[0] !== 'cancelScheduledValues');
  assert.ok(neu.length === 3 && neu[1][0] === 'linearRampToValueAtTime' && neu[1][1] <= 0.0001 &&
    Math.abs(neu[1][2] - c.currentTime - 0.3) < 0.01, 'sanfter Übergang ' + JSON.stringify(neu));
  assert.ok(neu[2][1] >= 0.2 && neu[2][2] > c.currentTime + 2.7, 'neu einblenden ' + JSON.stringify(neu[2]));
  const z = log.osc.length, t1 = c.currentTime;
  lauf(0.3);
  assert.ok(log.osc.slice(z).every((o) => o.at >= t1 + 0.49), 'neue Noten erst nach dem Leiserwerden');
  // Seite verborgen (keine Bilder, die Audio-Uhr läuft weiter): leise beenden, danach neu
  c.currentTime += 5;
  lauf(0.6);
  assert.strictEqual(api.zustand().spielt, null);
  lauf(0.3);
  assert.strictEqual(api.zustand().spielt, 'titel');
  api.titel(false);
});

test('Startbildschirm (PS.Titel) mit dem Pack: erster Tipp → state().musik, update gibt die Zeit, Schließen → aus', () => {
  const sp = titelSpiel();
  const { PS, api } = sp;
  const T = PS.Titel;
  assert.ok(T.open());
  assert.strictEqual(T.state().musik, false, 'vor dem ersten Tipp still');
  T.tap(5, 5);
  assert.strictEqual(T.state().musik, true);
  assert.strictEqual(api.zustand().spielt, 'titel');
  const n = sp.calls.length, t0 = api.zustand().t;
  for (let i = 0; i < 50; i++) T.update(0.1);
  assert.ok(sp.calls.length - n >= 15, 'Schritte über PS.Titel.update: ' + (sp.calls.length - n));
  assert.ok(Math.abs(api.zustand().t - t0 - 5) < 0.01);
  sp.def.tick(sp.S, 0.1, 0.1);         // tick, solange der Startbildschirm offen ist: Titelmusik bleibt
  assert.strictEqual(api.zustand().titel, true);
  T.close();
  assert.strictEqual(T.state().musik, false);
  assert.strictEqual(api.zustand().titel, false);
  // Eltern: ruhige Musik aus → der Startbildschirm meldet keine Musik
  PS.Settings.set(ID, 'an', false);
  T.open();
  assert.strictEqual(T.state().musik, false, 'Eltern: Musik aus');
  assert.strictEqual(api.zustand().titel, false);
  T.close();
});
