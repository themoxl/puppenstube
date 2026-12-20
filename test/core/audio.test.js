// Ton unter Node (02 §4.15). Spur C. Offline-Tests:  npm test
// Unter Node gibt es keinen AudioContext: alles läuft, nichts klingt. Geprüft werden die Registry
// (define/has, Weiterleitung aus PS.Packs), Loops (höchstens 2, Wunsch bleibt), Umgebung und die Auswahl.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const PS = H.loadGlobal();
const plain = (x) => JSON.parse(JSON.stringify(x));

test('Ton fehlt unter Node: alles läuft trotzdem', () => {
  assert.strictEqual(PS.audio.babble({ pitch: 200 }, 'happy'), 0);
  PS.audio.sfx('tap');
  PS.audio.radio(true);
  PS.audio.radio(false);
});

test('define/has: Kernklänge bleiben, Packs ergänzen; ungültiges wird abgelehnt', () => {
  const A = H.load().audio;
  for (const n of ['tap', 'pop', 'meow', 'cricket']) assert.ok(A.has(n), n);
  assert.ok(!A.has('probe:pling'));
  assert.ok(A.define('probe:pling', () => 0));
  assert.ok(A.has('probe:pling'));
  assert.strictEqual(A.define('tap', () => 0), false, 'Kernklang nicht überschreibbar');
  assert.strictEqual(A.define('probe:x', 'kein'), false);
  A.sfx('probe:pling', { volume: 0.5 });   // ohne Kontext still
  for (const h of ['T', 'N', 'VO', 'filt', 'noiseBuf', 'curve', 'env', 'rnd']) assert.strictEqual(typeof A.synth[h], 'function', h);
});

test('Registry: sounds, loops und ambients eines Packs landen bei PS.audio', () => {
  const P = H.load({ activate: false });
  P.Packs.register({ id: 'probe', version: 1, coreApi: 1,
    sounds: { 'probe:pool_splash'(A, c, d, t, p, v) { return A.N(c, d, t, { f: 1400 * p, v: 0.5 * v }); } },
    loops: { 'probe:regen': { start() { return () => {}; } } },
    ambients: { 'probe:park': { day: [['bird', 2], ['probe:pool_splash', 1]], night: [['cricket', 1]], gap: [3, 9] } } });
  P.Packs.activate({ strict: true });
  assert.ok(P.audio.has('probe:pool_splash'));
  assert.ok(P.audio.hasLoop('probe:regen') && P.audio.hasLoop('radio'));
  assert.ok(P.audio.hasAmbient('probe:park'));
  P.audio.ambient('day', 'probe:park');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(P.audio.ambientState())), { mode: 'day', name: 'probe:park' });
  P.audio.ambient('off');
  assert.strictEqual(P.audio.ambientState().mode, 'off');
});

test('Loops: höchstens 2 gleichzeitig, unbekannte abgelehnt, aus gibt den Platz frei', () => {
  const A = H.load().audio;
  for (const n of ['probe:a', 'probe:b', 'probe:c']) assert.ok(A.defineLoop(n, { start() { return null; } }));
  assert.strictEqual(A.defineLoop('radio', { start() {} }), false, 'radio ist eingebaut');
  assert.strictEqual(A.loop('gibtsnicht', true), false);
  assert.ok(A.loop('radio', true));
  assert.ok(A.loop('probe:a', true));
  assert.ok(A.loop('probe:a', true), 'zweimal an bleibt einer');
  assert.strictEqual(A.loop('probe:b', true), false, 'dritter Loop: Grenze');
  assert.deepStrictEqual(plain(A.loops()), ['radio', 'probe:a']);
  assert.ok(A.loop('radio', false));
  assert.strictEqual(A.loop('radio', false), false);
  assert.ok(A.loop('probe:b', true));
  assert.deepStrictEqual(plain(A.loops()), ['probe:a', 'probe:b']);
  A.setMuted(true);
  A.setMuted(false);
  assert.deepStrictEqual(plain(A.loops()), ['probe:a', 'probe:b'], 'Ton aus und an: Wunsch bleibt');
  A.radio(true);
  assert.deepStrictEqual(plain(A.loops()), ['probe:a', 'probe:b'], 'radio() hält sich an die Grenze');
});

test('Umgebung: gewichtete Auswahl nur aus vorhandenen Klängen', () => {
  const A = H.load().audio;
  const seen = {};
  for (let i = 0; i < 400; i++) { const n = A._pickWeighted([['bird', 3], ['gibtsnicht', 50], ['cricket', 1]]); seen[n] = (seen[n] || 0) + 1; }
  assert.deepStrictEqual(Object.keys(seen).sort(), ['bird', 'cricket']);
  assert.ok(seen.bird > seen.cricket * 1.5, JSON.stringify(seen));
  assert.strictEqual(A._pickWeighted([['gibtsnicht', 1]]), null);
  assert.strictEqual(A._pickWeighted([]), null);
});

// Beobachtbarer Schein-AudioContext: prüft echte Verkabelung und Gain-Automation, ohne einen Lautsprecher
// oder laufende Node-Timer zu brauchen. Die kanalspezifischen Sounds benutzen die reale PS.audio-Schicht.
function audioLive(values, search, initialMute) {
  const nodes = [], gains = [], timers = new Map(), contexts = [];
  let number = 0;
  function param(value) {
    const calls = [];
    const p = { value, calls, cancelScheduledValues(t) { calls.push(['cancel', t]); },
      setValueAtTime(v, t) { calls.push(['set', v, t]); p.value = v; },
      linearRampToValueAtTime(v, t) { calls.push(['lin', v, t]); p.value = v; },
      exponentialRampToValueAtTime(v, t) { calls.push(['exp', v, t]); p.value = v; } };
    return p;
  }
  function node(extra) {
    const n = Object.assign({ to: [], connect(dest) { this.to.push(dest); }, disconnect() {}, start() {}, stop() {} }, extra);
    nodes.push(n);
    return n;
  }
  class AC {
    constructor() { this.currentTime = 3; this.state = 'running'; this.sampleRate = 100; this.destination = node(); contexts.push(this); }
    createGain() { const n = node({ gain: param(1) }); gains.push(n); return n; }
    createBiquadFilter() { return node({ frequency: param(440), Q: param(1) }); }
    createDynamicsCompressor() { return node({ threshold: param(0), knee: param(0), ratio: param(0), attack: param(0), release: param(0) }); }
    createBuffer() { return { getChannelData: () => new Float32Array(400) }; }
    createBufferSource() { return node(); }
    createOscillator() { return node({ frequency: param(440) }); }
  }
  const fake = vm.createContext({ AudioContext: AC, console, location: { search: search || '' },
    PS: { Settings: { get: (pack, key) => values[key] }, Save: { settings: () => ({ muted: !!initialMute }) } },
    setTimeout(fn, ms) { const i = ++number; timers.set(i, { fn, ms }); return i; }, clearTimeout(i) { timers.delete(i); } });
  vm.runInContext(fs.readFileSync(path.join(H.ROOT, 'src/core/30-audio.js'), 'utf8'), fake);
  return { A: fake.PS.audio, nodes, gains, contexts, timers,
    fire(ms) { const t = Array.from(timers).find(([, v]) => v.ms === ms); assert.ok(t, 'passender Zeitgeber ' + ms); timers.delete(t[0]); t[1].fn(); } };
}

// hd-7: tonMusik ist die eine Musik-Lautstärke (auch die Balken des Musik-Knopfs von musik-ruhig). Vorgabe „Leise“ (50 %):
// die ruhige Musik klingt wie ihre bisherige Vorgabe „leise“; Umgebung und Aktionen bleiben bei 100 %.
test('Tonregler sind gültige Geräteeinstellungen; Vorgabe: Musik leise (50 %), Umgebung und Aktionen wie bisher', () => {
  const P = H.load(), keys = ['tonMusik', 'tonUmgebung', 'tonAktionen'];
  for (const k of keys) {
    assert.strictEqual(P.Settings.get('kern', k), k === 'tonMusik' ? '50' : '100');
    const def = P.R.ui.settings.kern[k];
    assert.strictEqual(def.type, 'choice');
    assert.deepStrictEqual(plain(def.choices.map((c) => c[0])), ['0', '25', '50', '75', '100']);
    assert.ok(!P.Settings.set('kern', k, '120'));
  }
  assert.ok(P.Settings.set('kern', keys[0], '25'));
  assert.ok(P.Settings.set('kern', keys[1], '50'));
  assert.ok(P.Settings.set('kern', keys[2], '0'));
  assert.deepStrictEqual(plain(P.audio.applyVolumes()), { music: 0.25, ambient: 0.5, actions: 0 });
});

test('Mix: Radio und Titelmelodie, Umgebungsgeräusche und Stimmen haben drei getrennte Wege', () => {
  const f = audioLive({}), A = f.A;
  A.unlock();
  const [master, music, ambient, actions] = f.gains;
  assert.strictEqual(master.gain.value, 0.5);
  for (const g of [music, ambient, actions]) { assert.strictEqual(g.gain.value, g === music ? 0.5 : 1); assert.strictEqual(g.to[0], master); }
  const received = [];
  const sound = (A, c, dest, t) => { received.push(dest); return t + 0.05; };
  A.define('probe:klang', sound);
  A.define('musik-ruhig:music_step', sound);
  A.defineAmbient('probe:ort', { day: [['probe:klang', 1]], gap: [1, 1] });
  A.sfx('probe:klang');
  A.sfx('musik-ruhig:music_step');
  A.ambient('day', 'probe:ort');
  f.fire(1000);
  assert.deepStrictEqual(received, [actions, music, ambient], 'derselbe Effekt als Reaktion oder Umgebung richtig getrennt');
  let wave;
  A.defineLoop('probe:wellen', { start(A, c, d) { wave = d; } });
  A.loop('probe:wellen', true);
  assert.strictEqual(wave.to[0], ambient);
  const i = f.gains.length;
  A.radio(true);
  assert.strictEqual(f.gains[i].to[0], music);
  const j = f.nodes.length;
  assert.ok(A.babble({ pitch: 220 }, 'happy', 1) > 0);
  assert.ok(f.nodes.slice(j).some((n) => n.to.includes(actions)), 'Stimmen gehören zu den Spielgeräuschen');
});

// hd-8: Bis hd-6 spielte das Radio mit 1 direkt in den Master. Auf dem Musik-Bus mit der Vorgabe „Leise“ (50 %) war es
// in hd-7 6 dB leiser; der Ausgleich 2 (= 100 / Vorgabe) macht es bei der Vorgabe wieder genau so laut wie bis hd-6.
// Die ruhige Musik bleibt, wie sie ist (fest auf dem Bus, Messung mit OfflineAudioContext im Commit hd-8).
test('hd-8 Radio: bei der Vorgabe „Leise“ so laut wie bis hd-6 (Ausgleich auf dem Musik-Bus), Musik-Regler wirkt weiter', () => {
  for (const [ton, bus] of [[undefined, 0.5], ['75', 0.75], ['100', 1], ['25', 0.25]]) {
    const f = audioLive(ton ? { tonMusik: ton } : {}), A = f.A;
    A.unlock();
    const music = f.gains[1];
    assert.strictEqual(music.gain.value, bus);
    const i = f.gains.length;
    A.radio(true);
    const r = f.gains[i];
    assert.strictEqual(r.to[0], music);
    assert.strictEqual(A._radioGain, 2);
    assert.deepStrictEqual(r.gain.calls.map((c) => c.slice(0, 2)), [['set', 0.0001], ['lin', 2]], 'blendet auf 2 ein');
    if (!ton) assert.strictEqual(r.gain.value * music.gain.value, 1, 'Vorgabe: wie bis hd-6 (1 direkt in den Master)');
  }
  // die ruhige Musik spielt weiter fest mit laut (0,54) auf dem Bus: bei der Vorgabe 0,27 wie bis hd-6 „leise“ (0,3)
  const P = H.load({ packs: ['musik-ruhig'] });
  assert.strictEqual(P.Packs.def('musik-ruhig').tune.laut, 0.54);
  assert.strictEqual(P.Packs.def('musik-ruhig').tune.leise, 0.3);
});

test('Regler blenden laufenden Ton weich aus/ein; global stumm hat immer Vorrang', () => {
  const values = { tonMusik: '75', tonUmgebung: '25', tonAktionen: '50' }, f = audioLive(values), A = f.A;
  A.unlock();
  const [master, music, ambient, actions] = f.gains;
  assert.deepStrictEqual([music.gain.value, ambient.gain.value, actions.gain.value], [0.75, 0.25, 0.5], 'vor unlock gespeicherte Werte gelten sofort');
  let played = 0, sequencer = 0;
  A.define('probe:klang', (A, c, dest, t) => { played++; return t + 0.05; });
  A.define('musik-ruhig:music_step', (A, c, dest, t) => { sequencer++; return t + 0.05; });
  A.defineAmbient('probe:ort', { day: [['probe:klang', 1]], gap: [1, 1] });
  A.ambient('day', 'probe:ort');
  values.tonMusik = values.tonAktionen = '0';
  values.tonUmgebung = '100';
  assert.deepStrictEqual(plain(A.applyVolumes()), { music: 0, ambient: 1, actions: 0 });
  for (const [g, v] of [[music, 0], [ambient, 1], [actions, 0]]) {
    assert.deepStrictEqual(g.gain.calls.slice(-2), [['set', g === music ? 0.75 : g === ambient ? 0.25 : 0.5, 3], ['lin', v, 3.12]]);
  }
  A.sfx('probe:klang');
  assert.strictEqual(A.babble({}, 'happy', 1), 0);
  assert.strictEqual(played, 0);
  A.sfx('musik-ruhig:music_step');
  assert.strictEqual(sequencer, 1, 'Sequenz läuft bei 0 weiter, aber Bus schweigt');
  f.fire(1000);
  assert.strictEqual(played, 1, 'Umgebung bleibt unabhängig hörbar');
  values.tonUmgebung = '0';
  A.applyVolumes();
  assert.ok(!Array.from(f.timers.values()).some((t) => t.ms === 1000), 'bei Natur aus keine neuen Vogelstimmen planen');
  A.setMuted(true);
  assert.strictEqual(master.gain.value, 0);
  values.tonAktionen = '25';
  A.applyVolumes();
  assert.strictEqual(master.gain.value, 0);
  A.sfx('probe:klang');
  assert.strictEqual(played, 1);
  A.setMuted(false);
  assert.strictEqual(master.gain.value, 0.5);
  assert.deepStrictEqual([music.gain.value, ambient.gain.value, actions.gain.value], [0, 0, 0.25]);
  A.sfx('probe:klang');
  assert.strictEqual(played, 2);
});

test('?stumm ist auch mit Audio-Reglern und explizitem Unmute erzwungen', () => {
  const f = audioLive({}, '?test=1&stumm'), A = f.A;
  assert.ok(A.isMuted());
  A.applyVolumes(); A.setMuted(false); A.radio(true); A.unlock();
  assert.ok(A.isMuted());
  assert.strictEqual(f.contexts.length, 0, 'nicht einmal ein AudioContext im stillen Testmodus');
  assert.strictEqual(A.babble({}, 'happy', 1), 0);
  assert.deepStrictEqual(plain(A.loops()), ['radio']);
  const g = audioLive({}, '', true);
  g.A.unlock();
  assert.ok(g.A.isMuted());
  assert.strictEqual(g.gains[0].gain.value, 0, 'gespeicherte globale Stummschaltung schon beim Entsperren');
});
