// Tests für das Pack „natur“ (Vogelstimmen und Naturklänge). Unter Node gibt es keinen AudioContext: Die Klänge
// laufen gegen einen Schein-Kontext, der jede Automatisierung prüft (endlich, Zeiten im Rahmen, exponentielle
// Rampen nur zu Werten > 0, Frequenzen hörbar, Hüllkurven leise). Die Planung (wer singt wann) ist rein und wird
// mit festem Zufall geprüft.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'natur';
const quiet = { log() {}, warn() {}, error: console.error };
const plain = (x) => JSON.parse(JSON.stringify(x));

function spiel(opts) {
  const g = H.game(Object.assign({ packs: [ID], seed: 1 }, opts || {}));
  return { g, PS: g.PS, S: g.S, api: g.PS.Packs.api(ID) };
}
// fester Zufall (mulberry32)
function zufall(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Zählt Stimmen über viele Aufrufe einer Lage
function zaehle(api, L, n, seed) {
  const r = zufall(seed || 7), out = { _aufrufe: n, _summe: 0, _vol: [], _lp: [] };
  for (let i = 0; i < n; i++) {
    for (const e of api.plan(L, r)) {
      out[e.s] = (out[e.s] || 0) + 1;
      out._summe++;
      out._vol.push(e.vol);
      out._lp.push(e.lp);
      assert.ok(e.dt >= 0 && e.dt <= 0.5, 'dt ' + e.dt);
    }
  }
  return out;
}
const VOEGEL = ['amsel', 'meise', 'fink', 'spatz', 'rotkehlchen', 'taube', 'kuckuck'];
const voegel = (z) => VOEGEL.reduce((s, k) => s + (z[k] || 0), 0);

// ---------------------------------------------------------------------------
// Schein-AudioContext
function scheinKontext() {
  const st = { bad: [], maxGain: 0, maxT: 0, nodes: 0, starts: 0, stops: 0 };
  function param(name, init) {
    const p = { value: init };
    const rec = (kind) => (v, t) => {
      if (!Number.isFinite(v) || !Number.isFinite(t) || t < 0) st.bad.push(name + ' ' + kind + ' ' + v + ' @' + t);
      if (kind === 'exp' && !(v > 0)) st.bad.push(name + ' exp zu ' + v);
      if (name === 'gain') st.maxGain = Math.max(st.maxGain, v);
      if (name === 'frequency' && (v < 20 || v > 9000)) st.bad.push('Frequenz ' + v);
      st.maxT = Math.max(st.maxT, t);
    };
    p.setValueAtTime = rec('set');
    p.linearRampToValueAtTime = rec('lin');
    p.exponentialRampToValueAtTime = rec('exp');
    p.cancelScheduledValues = () => {};
    return p;
  }
  function node(extra) {
    st.nodes++;
    return Object.assign({ connect() {}, disconnect() {} }, extra);
  }
  function src(extra) {
    return node(Object.assign({
      start(t) { st.starts++; if (!(t >= 0)) st.bad.push('start ' + t); },
      stop(t) { st.stops++; if (!Number.isFinite(t)) st.bad.push('stop ' + t); st.maxT = Math.max(st.maxT, t); },
    }, extra));
  }
  const c = {
    currentTime: 0, sampleRate: 8000, state: 'running',
    createOscillator: () => src({ type: 'sine', frequency: param('osc', 440) }),
    createBufferSource: () => src({ buffer: null, loop: false }),
    createGain: () => node({ gain: param('gain', 1) }),
    createBiquadFilter: () => node({ type: 'lowpass', frequency: param('frequency', 350), Q: param('Q', 1) }),
    createBuffer: (ch, n) => ({ getChannelData: () => new Float32Array(n) }),
  };
  const dest = node({});
  st.nodes = 0;
  return { c, st, dest };
}

// ---------------------------------------------------------------------------
test('Pack aktiviert ohne Fehler; Klänge, Untermalungen, Filter und Elternschalter sind da', () => {
  const { g, PS, api } = spiel();
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  assert.ok(api.hatFilter, 'Kern kennt den Filter ambient');
  assert.ok(PS.Events.count('ambient', 'filter') >= 1);
  const def = PS.Packs.def(ID);
  for (const n of Object.keys(def.sounds)) {
    assert.ok(n.startsWith(ID + ':'), n);
    assert.ok(/^[a-z]+_[a-z]+$/.test(n.slice(ID.length + 1)), 'Name thema_ding: ' + n);
    assert.ok(PS.audio.has(n), n);
  }
  for (const n of Object.values(api.AMB)) assert.ok(PS.audio.hasAmbient(n), n);
  const set = PS.R.ui.settings[ID];
  assert.strictEqual(set.an.label, 'Vogelstimmen und Natur');
  assert.strictEqual(set.an.type, 'toggle');
  assert.strictEqual(PS.Settings.get(ID, 'an'), true);
  g.run(60).check();
});

test('Nie doppelt: Orte mit eigener Untermalung behalten sie, nur Orte ohne bekommen natur', () => {
  const g = H.game({ packs: 'all', seed: 2, console: quiet });
  const PS = g.PS, api = PS.Packs.api(ID), mine = new Set(Object.values(api.AMB));
  let eigene = 0, ohne = 0;
  for (const id of PS.Loc.list()) {
    const L = PS.Loc.get(id), own = L.ambient || null;
    for (const mode of ['day', 'night']) {
      const name = PS.filter('ambient', own, { S: g.S, loc: id, mode });
      if (own) assert.strictEqual(name, own, id + ': eigene Untermalung bleibt');
      else assert.ok(mine.has(name), id + ': ' + name);
    }
    if (own) eigene++; else ohne++;
  }
  assert.ok(eigene >= 10 && ohne >= 2, eigene + '/' + ohne);
  assert.strictEqual(PS.filter('ambient', null, { S: g.S, loc: 'zuhause', mode: 'day' }), api.AMB.garten);
  assert.strictEqual(PS.filter('ambient', null, { S: g.S, loc: 'nachbarn', mode: 'day' }), api.AMB.draussen);
  assert.strictEqual(PS.filter('ambient', null, { S: g.S, loc: 'ausbau:dachboden', mode: 'night' }), api.AMB.drinnen);
  // Jede natur-Untermalung spielt je Aufruf genau eine eigene Szene, nie den Kern-Vogel daneben
  const def = PS.Packs.def(ID);
  for (const w of ['garten', 'draussen', 'drinnen']) {
    const a = def.ambients[api.AMB[w]];
    for (const m of ['day', 'night']) assert.deepStrictEqual(plain(a[m]), [[api.SZENE[w], 1]], w + ' ' + m);
    assert.ok(a.gap[0] >= 1 && a.gap[1] <= 4, 'Abstand ' + a.gap);
  }
});

test('Elternschalter aus: an den natur-Orten Stille, eigene Untermalungen anderer Orte bleiben', () => {
  const { PS, S, api } = spiel();
  assert.ok(PS.Settings.set(ID, 'an', false));
  assert.strictEqual(PS.filter('ambient', null, { S, loc: 'zuhause', mode: 'day' }), api.AMB.still);
  assert.strictEqual(PS.filter('ambient', 'wald:wald', { S, loc: 'wald', mode: 'day' }), 'wald:wald');
  const still = PS.Packs.def(ID).ambients[api.AMB.still];
  assert.strictEqual(PS.audio._pickWeighted(still.day), null);
  assert.strictEqual(PS.audio._pickWeighted(still.night), null);
  assert.ok(PS.Settings.set(ID, 'an', true));
  assert.strictEqual(PS.filter('ambient', null, { S, loc: 'zuhause', mode: 'day' }), api.AMB.garten);
});

test('Ohne das Pack: kein Filter, der Kern spielt seinen alten Standard', () => {
  const g = H.game({ packs: [], seed: 1 });
  assert.strictEqual(g.PS.Packs.has(ID), false);
  assert.strictEqual(g.PS.filter('ambient', null, { S: g.S, loc: 'zuhause', mode: 'day' }), null);
});

test('Tageslauf: Morgenchor dicht, Mittag ruhig, abends die Amsel, Sommernacht Grillen, Winternacht still', () => {
  const { api } = spiel();
  const L = (h, season, extra) => Object.assign({ h, season, weather: 'klar', where: 'draussen', garten: 1 }, extra || {});
  const morgen = zaehle(api, L(7, 'fruehling'), 600), mittag = zaehle(api, L(13, 'fruehling'), 600);
  assert.ok(voegel(morgen) > 3 * voegel(mittag), 'Morgen ' + voegel(morgen) + ' / Mittag ' + voegel(mittag));
  assert.ok(voegel(morgen) / 600 > 1.2, 'Morgenchor: mehr als eine Strophe je Aufruf');
  for (const k of ['amsel', 'meise', 'fink', 'spatz', 'rotkehlchen', 'taube']) assert.ok(morgen[k] > 10, 'im Chor: ' + k);
  const abend = zaehle(api, L(19, 'fruehling'), 600);
  for (const k of VOEGEL) if (k !== 'amsel') assert.ok(abend.amsel > 1.5 * (abend[k] || 0), 'Abendamsel vor ' + k);
  const sommernacht = zaehle(api, L(23, 'sommer'), 300);
  assert.ok(sommernacht.grille > 200, 'Grillen ' + sommernacht.grille);
  assert.strictEqual(voegel(sommernacht), 0, 'nachts keine Singvögel');
  assert.ok(!sommernacht.biene && !sommernacht.wind, 'nachts keine Bienen, kein Wind');
  const winternacht = zaehle(api, L(23, 'winter'), 300);
  assert.strictEqual(winternacht._summe, 0, 'Winternacht ist still');
  const fruehlingsnacht = zaehle(api, L(1, 'fruehling'), 600);
  assert.deepStrictEqual(Object.keys(fruehlingsnacht).filter((k) => k[0] !== '_' && k !== 'eule'), [], 'Frühlingsnacht: höchstens die Eule');
  assert.ok((fruehlingsnacht.eule || 0) < 30, 'Eule selten');
  assert.strictEqual(api.phase(6), 'morgen');
  assert.strictEqual(api.phase(3), 'nacht');
  assert.strictEqual(api.phase(20), 'abend');
});

test('Jahreszeiten: Kuckuck nur im Frühling, Bienen nur im Sommer, Winter wenige Vögel, Herbst das Rotkehlchen', () => {
  const { api } = spiel();
  const L = (h, season) => ({ h, season, weather: 'klar', where: 'garten', garten: 0.6 });
  const z = {};
  for (const s of ['fruehling', 'sommer', 'herbst', 'winter']) z[s] = { morgen: zaehle(api, L(7, s), 800), mittag: zaehle(api, L(13, s), 800) };
  assert.ok(z.fruehling.morgen.kuckuck > 0);
  for (const s of ['sommer', 'herbst', 'winter']) assert.ok(!z[s].morgen.kuckuck && !z[s].mittag.kuckuck, 'kein Kuckuck: ' + s);
  assert.ok(z.sommer.mittag.biene > 50, 'Bienen im Sommer ' + z.sommer.mittag.biene);
  for (const s of ['herbst', 'winter']) assert.ok(!z[s].mittag.biene, 'keine Bienen: ' + s);
  assert.ok(voegel(z.winter.morgen) < 0.35 * voegel(z.fruehling.morgen), 'Winter wenige Vögel');
  for (const k of ['fink', 'taube', 'kuckuck']) assert.ok(!z.winter.morgen[k], 'im Winter nicht: ' + k);
  assert.ok(z.herbst.morgen.rotkehlchen > z.herbst.morgen.amsel, 'Herbst: Rotkehlchen');
  for (const s of ['fruehling', 'sommer', 'herbst', 'winter']) assert.ok(!z[s].morgen.grille, 'morgens keine Grillen: ' + s);
});

test('Wetter: Regen macht es still (Tropfen statt Rauschen), Wind und Schnee dämpfen, kein Doppeln mit wetter-Loops', () => {
  const { api } = spiel();
  const L = (weather, season) => ({ h: 7, season: season || 'fruehling', weather, where: 'garten', garten: 1 });
  const klar = zaehle(api, L('klar'), 600), regen = zaehle(api, L('regen'), 600);
  assert.ok(voegel(regen) < 0.2 * voegel(klar), 'Regen: kaum Vögel ' + voegel(regen) + '/' + voegel(klar));
  assert.ok(regen.tropfen > 150, 'Tropfen ' + regen.tropfen);
  assert.ok(!regen.wind, 'bei Regen kein eigener Wind (wetter rauscht schon)');
  assert.ok(!klar.tropfen, 'ohne Regen keine Tropfen');
  const wind = zaehle(api, L('wind'), 600);
  assert.ok(!wind.wind, 'bei Windwetter kein zweiter Wind');
  assert.ok(voegel(wind) < 0.7 * voegel(klar));
  const schnee = zaehle(api, { h: 23, season: 'sommer', weather: 'schnee', where: 'garten', garten: 1 }, 300);
  assert.ok(!schnee.grille, 'bei Schnee keine Grillen');
  // nach dem Regen singt die Amsel
  const nach = zaehle(api, { h: 13, season: 'fruehling', weather: 'klar', where: 'garten', garten: 1, nachRegen: 5 }, 600);
  const vorher = zaehle(api, { h: 13, season: 'fruehling', weather: 'klar', where: 'garten', garten: 1 }, 600);
  assert.ok(nach.amsel > 3 * (vorher.amsel || 1), 'Amsel nach dem Regen ' + nach.amsel + '/' + vorher.amsel);
});

test('Ort: draußen am vollsten, im Garten je nach Bild, drinnen leise und gedämpft (durchs Fenster)', () => {
  const { api } = spiel();
  const L = (where, garten) => ({ h: 7, season: 'fruehling', weather: 'klar', where, garten });
  const mittel = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const d = zaehle(api, L('draussen', 1), 400), gh = zaehle(api, L('garten', 0), 400), gg = zaehle(api, L('garten', 1), 400), i = zaehle(api, L('drinnen', 0), 400);
  assert.ok(mittel(d._vol) > mittel(gh._vol) && mittel(gg._vol) > mittel(gh._vol) && mittel(gh._vol) > mittel(i._vol), 'Lautstärke draußen > Garten > drinnen');
  assert.ok(i._lp.every((lp) => lp > 0 && lp <= 1800), 'drinnen immer gedämpft');
  assert.ok(gh._lp.every((lp) => lp > 0 && lp <= 3800), 'Hausansicht leicht gedämpft');
  assert.ok(!i.wind && !i.biene, 'drinnen kein Wind und keine Bienen');
  assert.ok(Math.max(...i._vol) <= 0.5, 'drinnen höchstens halb so laut');
  assert.deepStrictEqual(plain(api.platz({ where: 'draussen' })), { v: 1, lp: 0, drin: false });
});

test('Lage aus dem Spiel: Uhrzeit, Jahreszeit, Wetter und Gartenanteil der Ansicht', () => {
  const { PS, S, api } = spiel();
  S.clock = PS.Cal.at(S, 6, 30);
  let L = api.lage(S, 'garten');
  assert.ok(Math.abs(L.h - 6.5) < 0.05, 'h ' + L.h);
  assert.strictEqual(L.season, 'fruehling');
  assert.strictEqual(L.weather, 'klar');
  S.day = 8;   // zweite Jahreszeit
  assert.strictEqual(api.lage(S, 'draussen').season, 'sommer');
  const V = PS.view, merk = { camX: V.camX, viewW: V.viewW };
  try {
    V.viewW = 200; V.camX = 100;                 // mitten im Haus
    assert.ok(api.gartenAnteil() < 0.2, 'Haus ' + api.gartenAnteil());
    V.camX = 400;                                // rechts im Garten
    assert.ok(api.gartenAnteil() > 0.8, 'Garten ' + api.gartenAnteil());
  } finally { Object.assign(V, merk); }
  assert.strictEqual(api.lage(S, 'drinnen').garten, 0);
});

test('Klänge laufen ohne echten AudioContext: sauber, leise, höchstens 2,5 s, ohne Knacken an den Rändern', () => {
  const { PS, api } = spiel();
  const def = PS.Packs.def(ID);
  const A = PS.audio.synth;
  for (const n of Object.keys(def.sounds)) {
    if (/scene_/.test(n)) continue;
    for (let k = 0; k < 25; k++) {
      const { c, st, dest } = scheinKontext();
      const t = 1;
      const end = def.sounds[n](A, c, dest, t, 1, 1);
      assert.ok(Number.isFinite(end) && end > t && end - t <= 2.0, n + ': Dauer ' + (end - t));
      assert.deepStrictEqual(st.bad, [], n);
      assert.ok(st.maxGain <= 0.2, n + ': Hüllkurve ' + st.maxGain);
      assert.ok(st.maxT <= end + 0.1, n + ': Automatisierung nach dem Ende');
      assert.strictEqual(st.starts, st.stops, n + ': jede Quelle wird gestoppt');
    }
  }
  // Rampen beginnen und enden bei (fast) 0: kein Knacken. Prüft die Hüllkurven der Grillen-Pulse.
  const { c, dest } = scheinKontext();
  const evs = [];
  const orig = c.createGain;
  c.createGain = () => { const g = orig(); for (const m of ['setValueAtTime', 'linearRampToValueAtTime']) { const f = g.gain[m]; g.gain[m] = (v, t) => { evs.push([m, v, t]); f(v, t); }; } return g; };
  def.sounds[ID + ':cricket_chirp'](A, c, dest, 0, 1, 1);
  assert.ok(evs.length > 8);
  assert.strictEqual(evs[0][1], 0, 'beginnt bei 0');
  assert.strictEqual(evs[evs.length - 1][1], 0, 'endet bei 0');
  for (let i = 1; i < evs.length; i++) assert.ok(evs[i][2] >= evs[i - 1][2] - 1e-9, 'Zeiten aufsteigend');
  assert.ok(api.stimmen && Object.keys(api.KLANG).length >= 12);
});

test('Szenen: jede Tageszeit, Jahreszeit und jedes Wetter klingt sauber und bleibt Hintergrund', () => {
  const { PS, S, api } = spiel();
  const def = PS.Packs.def(ID), A = PS.audio.synth;
  const merk = PS.state;
  PS.state = S;
  try {
    S.env = S.env || {};
    for (const season of [0, 8, 16, 24]) {
      for (const weather of ['klar', 'wolkig', 'regen', 'schnee', 'wind']) {
        S.env.weather = weather;
        S.day = season;
        for (const h of [5, 6.5, 7, 10, 13, 17, 19, 20, 23, 2]) {
          S.clock = PS.Cal.at(S, Math.floor(h), Math.round((h % 1) * 60));
          for (const n of Object.values(api.SZENE)) {
            const { c, st, dest } = scheinKontext();
            const end = def.sounds[n](A, c, dest, 3, 1, 0.33);
            assert.ok(Number.isFinite(end) && end >= 3 && end - 3 <= 2.5, n + ' ' + h + ': Dauer ' + (end - 3));
            assert.deepStrictEqual(st.bad, [], n + ' ' + h + ' ' + weather);
            assert.ok(st.maxGain <= 0.1, n + ': Szene leise ' + st.maxGain);
          }
        }
      }
    }
  } finally { PS.state = merk; }
});

test('Ton aus: eine Szene erzeugt nichts, die Untermalung steht still', () => {
  const { PS, S, api } = spiel();
  const def = PS.Packs.def(ID), merk = PS.state;
  PS.state = S;
  try {
    S.clock = PS.Cal.at(S, 7, 0);
    PS.audio.setMuted(true);
    const { c, st, dest } = scheinKontext();
    assert.strictEqual(def.sounds[api.SZENE.garten](PS.audio.synth, c, dest, 2, 1, 0.3), 2);
    assert.strictEqual(st.nodes, 0);
    PS.audio.ambient('off', api.AMB.garten);
    assert.strictEqual(PS.audio.ambientState().mode, 'off');
  } finally { PS.audio.setMuted(false); PS.state = merk; }
  // ohne Spielstand (vor dem Start) ebenfalls still
  const { c, st, dest } = scheinKontext();
  PS.state = undefined;
  try { assert.strictEqual(def.sounds[api.SZENE.draussen](PS.audio.synth, c, dest, 1, 1, 0.3), 1); } finally { PS.state = merk; }
  assert.strictEqual(st.nodes, 0);
});
