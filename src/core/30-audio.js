/* Puppenstube – Ton (core/30-audio.js, Spur C)
 * Every sound is synthesized at runtime with the Web Audio API (no assets, no network).
 * Classic script: attaches PS.audio. Loads silently in Node, where every call is a no-op.
 * Chain: voices -> channel (music, ambient or actions) -> master gain (0.5) -> soft lowpass -> compressor -> speakers.
 *
 * Packs (02 §4.15): sounds name(A, ctx, dest, t, pitch, vol) -> end, A = PS.audio.synth; loops { start(A, ctx, dest)
 * -> stop }, at most 2, 'radio' built in, 0.3 s fades, kept over mute; ambients { day, night: [[sound, weight]],
 * gap: [min, max] }, chosen by L.ambient and day/night (boot/main.js). Errors count for the pack's quarantine.
 */
(function (PS) {
  'use strict';

  var G = typeof globalThis !== 'undefined' ? globalThis : {};
  var AC = G.AudioContext || G.webkitAudioContext || null;
  var MASTER = 0.5, MAX_ACTIVE = 24, STEP_GAP_MS = 120, EIGHTH = 0.3; // 100 BPM

  var forceMute = !!(G.location && /[?&]stumm\b/.test(G.location.search || ''));
  var ctx = null, master = null, muted = forceMute, muteSet = false, active = 0, lastStep = 0, hooked = false;
  // Unity gain = the original mix. The global mute still overrides all channels independently.
  // hd-7: kern.tonMusik is THE one music volume (parents menu and the music button's 1-3 bars of musik-ruhig read and
  // write it; musik-ruhig plays its score at a fixed gain on this bus, so nothing attenuates twice). Default 'Leise'
  // (50 %): the score sounds as loud as the former default "leise"; the radio shares the bus and stays above it.
  var keys = { music: 'tonMusik', ambient: 'tonUmgebung', actions: 'tonAktionen' };
  var defaults = { music: '50', ambient: '100', actions: '100' };
  var levels = { music: 0.5, ambient: 1, actions: 1 }, buses = {};
  // hd-8: Up to hd-6 the radio played at unity straight into the master. On the music bus with the default 'Leise' it
  // lost 6 dB; this make-up gain keeps it as loud as before at the default (and lets tonMusik scale it like the score).
  var RADIO = 100 / Number(defaults.music);
  var choices = [['0', 'Aus'], ['25', '25 %'], ['50', '50 %'], ['75', '75 %'], ['100', '100 %']];
  var musicChoices = [['0', 'Aus'], ['25', 'Sehr leise'], ['50', 'Leise'], ['75', 'Mittel'], ['100', 'Laut']];
  var unlockSrc = null;   // the one pending silent unlock sample (plan/07 §5: never more than one)

  /* ---------- small helpers ---------- */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function num(x, d) { return typeof x === 'number' && isFinite(x) ? x : d; }
  function warn(e) { try { if (G.console) G.console.warn('[PS.audio]', e); } catch (_) { /* ignore */ } }
  function later(fn, ms) { return typeof setTimeout === 'function' ? setTimeout(fn, ms) : null; }
  function cancel(id) { if (id != null && typeof clearTimeout === 'function') clearTimeout(id); }

  function disc() {
    for (var i = 0; i < arguments.length; i++) {
      var n = arguments[i];
      if (n) { try { n.disconnect(); } catch (e) { /* already disconnected */ } }
    }
  }
  function discAll(list) { disc.apply(null, list); }

  function ramp(param, value, seconds) {
    var n = ctx.currentTime;
    // Cancel & hold when available; the older Safari-compatible fallback still avoids a sudden value jump.
    if (typeof param.cancelAndHoldAtTime === 'function') {
      try { param.cancelAndHoldAtTime(n); } catch (e) { param.cancelScheduledValues(n); param.setValueAtTime(param.value, n); }
    } else { param.cancelScheduledValues(n); param.setValueAtTime(param.value, n); }
    param.linearRampToValueAtTime(value, n + seconds);
  }

  // Persisted in the core pack's settings (the parents menu calls this also while the game is paused).
  function applyVolumes() {
    var prevAmbient = levels.ambient;
    Object.keys(keys).forEach(function (name) {
      var value = PS.Settings && PS.Settings.get('kern', keys[name]);
      var next = Number(choices.some(function (c) { return c[0] === value; }) ? value : defaults[name]) / 100;
      if (next === levels[name]) return;
      levels[name] = next;
      if (buses[name] && ctx) ramp(buses[name].gain, next, 0.12);
    });
    if (prevAmbient !== levels.ambient && (!prevAmbient || !levels.ambient)) ambSchedule();
    return { music: levels.music, ambient: levels.ambient, actions: levels.actions };
  }

  // "Music" = background score/title music and radio. Played instruments, toy sounds, chatter and
  // the sounds a child triggers directly belong to actions, so they still answer with music disabled.
  // Ambient calls distinguish a background bird from the same sound used as a reaction to a tap.
  function soundChannel(name) { return /^musik-ruhig:/.test(name) ? 'music' : 'actions'; }
  function loopChannel(name) {
    if (name === 'radio') return 'music';
    var choice = packLoops[name] && packLoops[name].channel;
    return own(keys, choice) ? choice : 'ambient'; // existing loops: rain, wind, waves
  }

  // One white-noise buffer per context (the live context gets exactly one, reused forever).
  function noiseBuf(c) {
    if (!c._psNoise) {
      var n = Math.floor(c.sampleRate * 2), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      c._psNoise = b;
    }
    return c._psNoise;
  }

  function filt(c, type, f, q) {
    var n = c.createBiquadFilter();
    n.type = type; n.frequency.value = f; n.Q.value = q || 0.7;
    return n;
  }

  // pts = [[dt, value], ...]: first value is set, the rest are exponential ramps.
  function curve(param, t, pts) {
    param.setValueAtTime(pts[0][1], t + pts[0][0]);
    for (var i = 1; i < pts.length; i++) param.exponentialRampToValueAtTime(pts[i][1], t + pts[i][0]);
  }
  function points(o, len) {
    if (o.fc) return o.fc;
    var p = [[0, o.f]];
    if (o.f2) p.push([o.gl || len, o.f2]);
    return p;
  }
  function span(o) { return num(o.a, 0.005) + num(o.h, 0) + num(o.r, 0.1); }

  // Linear attack, hold, exponential release. Returns the end time.
  function env(param, t, a, h, r, v) {
    param.setValueAtTime(0.0001, t);
    param.linearRampToValueAtTime(Math.max(v, 0.0001), t + a);
    if (h > 0) param.setValueAtTime(Math.max(v, 0.0001), t + a + h);
    param.exponentialRampToValueAtTime(0.0001, t + a + h + r);
    return t + a + h + r;
  }

  function lfo(c, param, t, end, rate, depth) {
    var o = c.createOscillator(), g = c.createGain();
    o.frequency.value = rate; g.gain.value = depth;
    o.connect(g); g.connect(param);
    o.start(t); o.stop(end + 0.05);
    o.onended = function () { disc(o, g); };
  }

  // head -> envelope gain [-> tremolo] [-> static filter] -> dest; frees all nodes when src ends.
  function out(c, src, head, nodes, d, t, o) {
    var g = c.createGain(), last = g;
    var end = env(g.gain, t, num(o.a, 0.005), num(o.h, 0), num(o.r, 0.1), o.v);
    nodes.push(src, g);
    head.connect(g);
    if (o.trem) {
      var tg = c.createGain();
      tg.gain.value = 1 - o.trem[1];
      lfo(c, tg.gain, t, end, o.trem[0], o.trem[1]);
      last.connect(tg); last = tg; nodes.push(tg);
    }
    if (o.lp || o.bp) {
      var fl = filt(c, o.bp ? 'bandpass' : 'lowpass', o.bp || o.lp, o.fq || 0.7);
      last.connect(fl); last = fl; nodes.push(fl);
    }
    last.connect(d);
    src.stop(end + 0.03);
    src.onended = function () { discAll(nodes); };
    return end;
  }

  // Tone: {w wave, f, f2, gl | fc, a, h, r, v, vib:[rate,depthHz], trem:[rate,depth], lp|bp, fq}
  function T(c, d, t, o) {
    var osc = c.createOscillator(), len = span(o);
    osc.type = o.w || 'sine';
    curve(osc.frequency, t, points(o, len));
    if (o.vib) lfo(c, osc.frequency, t, t + len, o.vib[0], o.vib[1]);
    osc.start(t);
    return out(c, osc, osc, [], d, t, o);
  }

  // Filtered noise: {ft filter type (bandpass), f, f2, gl | fc (filter sweep), q, a, h, r, v, trem}
  function N(c, d, t, o) {
    var src = c.createBufferSource(), len = span(o);
    var f = filt(c, o.ft || 'bandpass', o.fc ? o.fc[0][1] : o.f, o.q || 1);
    src.buffer = noiseBuf(c); src.loop = true;
    curve(f.frequency, t, points(o, len));
    src.connect(f);
    src.start(t, Math.random() * 1.5);
    return out(c, src, f, [f], d, t, o);
  }

  // Vowel-ish voice: source through two formant bandpasses plus a warm "body" lowpass.
  // {w, f/f2/fc pitch, F:[[dt,F1,F2],...], q, body, a, h, r, v, lp}
  function VO(c, d, t, o) {
    var osc = c.createOscillator(), len = span(o), fp = points(o, len), mix = c.createGain(), nodes = [mix];
    osc.type = o.w || 'sawtooth';
    curve(osc.frequency, t, fp);
    for (var k = 1; k <= 2; k++) {
      var bp = filt(c, 'bandpass', o.F[0][k], o.q || 5), bg = c.createGain();
      bg.gain.value = k === 1 ? 1 : 0.55;
      curve(bp.frequency, t, o.F.map(function (x) { return [x[0], x[k]]; }));
      osc.connect(bp); bp.connect(bg); bg.connect(mix);
      nodes.push(bp, bg);
    }
    var body = filt(c, 'lowpass', fp[0][1] * 1.5, 0.7), bgn = c.createGain();
    bgn.gain.value = o.body == null ? 0.35 : o.body;
    osc.connect(body); body.connect(bgn); bgn.connect(mix);
    nodes.push(body, bgn);
    osc.start(t);
    return out(c, osc, mix, nodes, d, t, { a: o.a, h: o.h, r: o.r, v: o.v, lp: o.lp || 2600 });
  }

  function max(a, b) { return a > b ? a : b; }

  /* ---------- the sound effects: (ctx, dest, t, pitch, volume) -> end time ---------- */
  var V = {
    tap: function (c, d, t, p, v) {
      return T(c, d, t, { f: 760 * p, f2: 420 * p, gl: 0.05, a: 0.002, r: 0.07, v: 0.5 * v });
    },
    pop: function (c, d, t, p, v) {
      T(c, d, t, { f: 240 * p, f2: 860 * p, gl: 0.08, a: 0.003, r: 0.1, v: 0.5 * v });
      return T(c, d, t + 0.035, { f: 1250 * p, f2: 1650 * p, gl: 0.04, a: 0.002, r: 0.05, v: 0.1 * v });
    },
    pickup: function (c, d, t, p, v) {
      return T(c, d, t, { w: 'triangle', f: 190 * p, f2: 600 * p, gl: 0.24, a: 0.01, h: 0.06, r: 0.2, v: 0.4 * v, vib: [16, 22 * p] });
    },
    drop: function (c, d, t, p, v) {
      return T(c, d, t, { f: 1000 * p, f2: 300 * p, gl: 0.5, a: 0.02, h: 0.12, r: 0.36, v: 0.25 * v, vib: [7, 12 * p] });
    },
    land: function (c, d, t, p, v) {
      N(c, d, t, { ft: 'lowpass', f: 280 * p, a: 0.003, r: 0.12, v: 0.8 * v });
      return T(c, d, t, { f: 150 * p, f2: 55 * p, gl: 0.15, a: 0.003, r: 0.2, v: 0.6 * v });
    },
    eat: function (c, d, t, p, v) {
      var n = 2 + (Math.random() * 2 | 0), end = t;
      for (var i = 0; i < n; i++) {
        var s = t + i * 0.17, q = p * rnd(0.9, 1.1);
        N(c, d, s, { f: 900 * q, q: 1.2, a: 0.004, r: 0.07, v: 0.7 * v });
        end = T(c, d, s, { w: 'triangle', f: 260 * q, f2: 130 * q, gl: 0.07, a: 0.004, r: 0.08, v: 0.35 * v });
      }
      return end;
    },
    fridge: function (c, d, t, p, v) {
      N(c, d, t, { ft: 'lowpass', f: 380, a: 0.004, r: 0.1, v: 0.7 * v });
      T(c, d, t, { f: 130 * p, f2: 70 * p, gl: 0.1, a: 0.004, r: 0.14, v: 0.5 * v });
      T(c, d, t + 0.12, { w: 'triangle', f: 110 * p, a: 0.12, h: 0.35, r: 0.3, v: 0.14 * v, lp: 500 });
      return T(c, d, t + 0.12, { f: 220 * p, a: 0.12, h: 0.35, r: 0.3, v: 0.04 * v });
    },
    stove: function (c, d, t, p, v) {
      var end = N(c, d, t, { f: 2600 * p, q: 0.7, a: 0.12, h: 0.55, r: 0.35, v: 0.35 * v, trem: [13, 0.5] });
      for (var i = 0; i < 7; i++) N(c, d, t + rnd(0.05, 0.85), { f: rnd(2200, 3400) * p, q: 2, a: 0.002, r: 0.02, v: 0.3 * v });
      return end;
    },
    flush: function (c, d, t, p, v) {
      var end = N(c, d, t, { f: 1600 * p, f2: 260 * p, gl: 1.1, q: 0.9, a: 0.12, h: 0.35, r: 0.75, v: 0.9 * v });
      N(c, d, t + 0.05, { ft: 'lowpass', f: 500 * p, a: 0.2, h: 0.3, r: 0.6, v: 0.45 * v });
      for (var i = 0; i < 4; i++) {
        T(c, d, t + 0.75 + i * 0.1 + rnd(0, 0.04), { f: rnd(260, 380) * p, f2: rnd(500, 700) * p, gl: 0.06, a: 0.005, r: 0.07, v: 0.12 * v });
      }
      return end;
    },
    splash: function (c, d, t, p, v) {
      var end = N(c, d, t, { f: 1600 * p, f2: 450 * p, gl: 0.4, q: 0.8, a: 0.006, h: 0.03, r: 0.38, v: 0.9 * v });
      for (var i = 0; i < 5; i++) {
        end = max(end, T(c, d, t + rnd(0.04, 0.35), { f: rnd(700, 1100) * p, f2: rnd(1300, 1800) * p, gl: 0.05, a: 0.003, r: 0.06, v: 0.12 * v }));
      }
      return end;
    },
    bubbles: function (c, d, t, p, v) {
      var end = t;
      for (var i = 0; i < 10; i++) {
        var f = rnd(380, 820) * p;
        end = max(end, T(c, d, t + i * 0.085 + rnd(0, 0.05), { f: f, f2: f * 1.9, gl: 0.06, a: 0.004, r: 0.07, v: 0.28 * v }));
      }
      return end;
    },
    wash: function (c, d, t, p, v) {
      var end = N(c, d, t, { f: 1300 * p, q: 1.6, a: 0.06, h: 0.4, r: 0.3, v: 0.55 * v, trem: [9, 0.35] });
      for (var i = 0; i < 6; i++) {
        var f = rnd(900, 1400) * p;
        T(c, d, t + rnd(0.05, 0.6), { f: f, f2: f * 1.4, gl: 0.04, a: 0.003, r: 0.05, v: 0.08 * v });
      }
      return end;
    },
    snore: function (c, d, t, p, v) {
      N(c, d, t, { ft: 'lowpass', f: 320 * p, q: 5, a: 0.55, h: 0.05, r: 0.3, v: 1.2 * v, trem: [24, 0.6] });
      N(c, d, t + 0.9, { f: 1100 * p, f2: 700 * p, gl: 0.55, q: 0.9, a: 0.15, r: 0.45, v: 0.3 * v });
      return T(c, d, t + 0.92, { f: 820 * p, f2: 640 * p, gl: 0.5, a: 0.12, r: 0.42, v: 0.025 * v });
    },
    yawn: function (c, d, t, p, v) {
      return VO(c, d, t, { fc: [[0, 360 * p], [0.25, 440 * p], [1.0, 220 * p]], F: [[0, 750, 1200], [0.35, 850, 1250], [1.0, 450, 800]],
        q: 4, a: 0.2, h: 0.35, r: 0.5, v: 1.0 * v, lp: 2000 });
    },
    tv_on: function (c, d, t, p, v) {
      T(c, d, t, { f: 170 * p, f2: 680 * p, gl: 0.12, a: 0.005, h: 0.03, r: 0.15, v: 0.45 * v });
      return T(c, d, t + 0.08, { f: 1480 * p, a: 0.03, h: 0.1, r: 0.25, v: 0.03 * v });
    },
    tv_off: function (c, d, t, p, v) {
      return T(c, d, t, { w: 'triangle', f: 760 * p, f2: 140 * p, gl: 0.16, a: 0.004, r: 0.2, v: 0.4 * v });
    },
    door: function (c, d, t, p, v) {
      T(c, d, t, { w: 'sawtooth', f: 240 * p, f2: 360 * p, gl: 0.5, a: 0.05, h: 0.25, r: 0.25, v: 0.3 * v, bp: 950, fq: 2.5, trem: [26, 0.85] });
      N(c, d, t + 0.56, { ft: 'lowpass', f: 300, a: 0.004, r: 0.1, v: 0.5 * v });
      return T(c, d, t + 0.56, { f: 140 * p, f2: 70 * p, gl: 0.1, a: 0.004, r: 0.14, v: 0.4 * v });
    },
    ding: function (c, d, t, p, v) {
      function bell(s, f) {
        T(c, d, s, { f: f * 2, a: 0.003, r: 0.45, v: 0.08 * v });
        T(c, d, s, { f: f * 3, a: 0.002, r: 0.18, v: 0.03 * v });
        return T(c, d, s, { f: f, a: 0.004, r: 1.0, v: 0.32 * v });
      }
      bell(t, 659 * p);
      return bell(t + 0.42, 523 * p);
    },
    meow: function (c, d, t, p, v) {
      return VO(c, d, t, { fc: [[0, 520 * p], [0.16, 760 * p], [0.6, 430 * p]], F: [[0, 600, 2300], [0.2, 950, 1600], [0.6, 500, 1000]],
        q: 4, a: 0.05, h: 0.25, r: 0.35, v: 0.9 * v, lp: 2400 });
    },
    purr: function (c, d, t, p, v) {
      N(c, d, t, { ft: 'lowpass', f: 200 * p, q: 1.5, a: 0.2, h: 0.12, r: 0.2, v: 1.6 * v, trem: [23, 0.8] });
      return N(c, d, t + 0.55, { ft: 'lowpass', f: 260 * p, q: 1.5, a: 0.15, h: 0.1, r: 0.22, v: 1.3 * v, trem: [25, 0.8] });
    },
    swing: function (c, d, t, p, v) {
      return N(c, d, t, { fc: [[0, 300 * p], [0.28, 1000 * p], [0.65, 380 * p]], q: 1.4, a: 0.28, r: 0.37, v: 0.9 * v });
    },
    dig: function (c, d, t, p, v) {
      var end = t;
      for (var k = 0; k < 2; k++) {
        for (var i = 0; i < 6; i++) {
          end = max(end, N(c, d, t + k * 0.2 + i * 0.022 + rnd(0, 0.01), { f: rnd(1300, 2400) * p, q: 1, a: 0.002, r: rnd(0.02, 0.04), v: rnd(0.3, 0.6) * v }));
        }
      }
      return end;
    },
    paint: function (c, d, t, p, v) {
      N(c, d, t, { f: 2400 * p, f2: 1500 * p, gl: 0.25, q: 1.1, a: 0.08, h: 0.04, r: 0.14, v: 0.45 * v });
      return N(c, d, t + 0.26, { f: 1500 * p, f2: 2300 * p, gl: 0.25, q: 1.1, a: 0.08, h: 0.04, r: 0.16, v: 0.4 * v });
    },
    toys: function (c, d, t, p, v) {
      var notes = [523, 659, 784, 1047, 1319], end = t;
      for (var i = 0; i < notes.length; i++) {
        var s = t + i * 0.09, f = notes[i] * p;
        T(c, d, s, { w: 'triangle', f: f * 2, a: 0.001, r: 0.04, v: 0.06 * v });
        end = T(c, d, s, { f: f, a: 0.002, r: i === notes.length - 1 ? 0.5 : 0.28, v: 0.3 * v });
      }
      return end;
    },
    rock: function (c, d, t, p, v) {
      function clop(s, f) {
        T(c, d, s, { f: f, f2: f * 0.7, gl: 0.04, a: 0.002, r: 0.05, v: 0.35 * v });
        N(c, d, s, { f: f * 2, q: 3, a: 0.002, r: 0.03, v: 0.3 * v });
      }
      clop(t, 760 * p);
      clop(t + 0.16, 560 * p);
      return T(c, d, t + 0.3, { w: 'sawtooth', f: 300 * p, f2: 380 * p, gl: 0.3, a: 0.04, h: 0.1, r: 0.18, v: 0.2 * v, bp: 1000, fq: 3, trem: [30, 0.85] });
    },
    wardrobe: function (c, d, t, p, v) {
      var sc = [784, 880, 1047, 1175, 1319, 1568, 1760, 2093];
      var end = T(c, d, t, { w: 'triangle', f: 523 * p, a: 0.25, h: 0.2, r: 0.45, v: 0.07 * v });
      for (var i = 0; i < sc.length; i++) {
        var s = t + i * 0.065, f = sc[i] * p;
        T(c, d, s, { f: f, a: 0.004, r: 0.3, v: 0.14 * v });
        end = max(end, T(c, d, s + 0.01, { f: f * 1.006, a: 0.004, r: 0.25, v: 0.07 * v }));
      }
      return end;
    },
    sparkle: function (c, d, t, p, v) {
      var fs = [1568, 2093, 2637], end = t;
      for (var i = 0; i < fs.length; i++) end = T(c, d, t + i * 0.06, { f: fs[i] * p, a: 0.003, r: 0.22, v: 0.17 * v, vib: [12, 8] });
      return end;
    },
    lamp: function (c, d, t, p, v) {
      N(c, d, t, { f: 2500 * p, q: 1.5, a: 0.001, r: 0.015, v: 0.6 * v });
      return T(c, d, t, { w: 'triangle', f: 600 * p, f2: 400 * p, gl: 0.02, a: 0.001, r: 0.03, v: 0.25 * v });
    },
    step: function (c, d, t, p, v) {
      var q = p * rnd(0.9, 1.1);
      N(c, d, t, { ft: 'lowpass', f: 650 * q, a: 0.004, r: 0.05, v: 0.22 * v });
      return T(c, d, t, { f: 130 * q, f2: 85 * q, gl: 0.05, a: 0.003, r: 0.05, v: 0.12 * v });
    },
    giggle: function (c, d, t, p, v) {
      var shape = [1, 1.12, 1.05, 1.18, 1.08, 1.0, 0.92], n = 5 + (Math.random() * 3 | 0), end = t;
      for (var i = 0; i < n; i++) {
        var f = 560 * p * shape[i] * rnd(0.97, 1.03);
        end = VO(c, d, t + i * 0.085, { fc: [[0, f], [0.07, f * 0.82]], F: [[0, 480, 2000]], q: 3, a: 0.006, h: 0.015, r: 0.05, v: 0.75 * v, lp: 2800 });
      }
      return end;
    },
    happy: function (c, d, t, p, v) {
      var n = [523, 659, 784], end = t;
      for (var i = 0; i < 3; i++) {
        var s = t + i * 0.11, r = i === 2 ? 0.45 : 0.14;
        T(c, d, s, { f: n[i] * 2 * p, a: 0.005, r: r * 0.6, v: 0.06 * v });
        end = T(c, d, s, { w: 'triangle', f: n[i] * p, a: 0.005, h: 0.04, r: r, v: 0.32 * v });
      }
      return end;
    },
    letter: function (c, d, t, p, v) {
      function chord(s, fs, h, r) {
        var e = s;
        for (var i = 0; i < fs.length; i++) e = T(c, d, s, { w: 'square', f: fs[i] * p, a: 0.006, h: h, r: r, v: 0.06 * v, lp: 2000 });
        return e;
      }
      chord(t, [392, 494, 587], 0.04, 0.12);
      return chord(t + 0.16, [523, 659, 784, 1047], 0.25, 0.5);
    },
    leaves: function (c, d, t, p, v) {
      var end = N(c, d, t, { f: 2500 * p, q: 0.7, a: 0.1, h: 0.2, r: 0.3, v: 0.15 * v });
      for (var i = 0; i < 9; i++) {
        end = max(end, N(c, d, t + rnd(0, 0.55), { f: rnd(1800, 3200) * p, q: 0.9, a: rnd(0.01, 0.03), r: rnd(0.04, 0.12), v: rnd(0.2, 0.45) * v }));
      }
      return end;
    },
    bird: function (c, d, t, p, v) {
      T(c, d, t, { fc: [[0, 2000 * p], [0.05, 2900 * p], [0.12, 2300 * p]], a: 0.01, h: 0.04, r: 0.07, v: 0.16 * v, vib: [30, 60 * p] });
      return T(c, d, t + 0.17, { fc: [[0, 2400 * p], [0.06, 3100 * p]], a: 0.006, h: 0.02, r: 0.05, v: 0.12 * v });
    },
    whee: function (c, d, t, p, v) {
      return T(c, d, t, { w: 'triangle', f: 300 * p, f2: 950 * p, gl: 0.5, a: 0.03, h: 0.2, r: 0.3, v: 0.3 * v, vib: [9, 18 * p], lp: 2400 });
    },
    cricket: function (c, d, t, p, v) { // used by ambient('night')
      var end = t;
      for (var k = 0; k < 2; k++) {
        for (var i = 0; i < 3; i++) end = T(c, d, t + k * 0.32 + i * 0.06, { f: 3600 * p, a: 0.006, h: 0.015, r: 0.025, v: 0.07 * v });
      }
      return end;
    }
  };

  // Public test view: name -> (ctx, dest, t0, opts) -> duration in seconds.
  var voices = {};
  Object.keys(V).forEach(function (k) {
    voices[k] = function (c, d, t0, o) {
      o = o || {};
      return V[k](c, d, t0, clamp(num(o.pitch, 1), 0.25, 4), clamp(num(o.volume, 1), 0, 1)) - t0;
    };
  });

  /* ---------- babble ---------- */
  var VOWELS = [[800, 1200], [500, 1800], [330, 2200], [500, 900], [400, 1000]]; // a e i o u
  var MOODS = {
    //       pitch mul, tempo, contour start/end, jitter, glide, syllables, vol, length, last-syllable
    happy:   { pm: 1.08, sp: 1.0, con: [0, 0.12], jit: 0.12, gl: 0.05, n: [3, 6], v: 0.9, len: 1.0, last: 1.2 },
    neutral: { pm: 1.0, sp: 1.0, con: [0, -0.03], jit: 0.07, gl: 0, n: [3, 6], v: 0.9, len: 1.0, last: 1.1 },
    sad:     { pm: 0.86, sp: 0.75, con: [0.02, -0.15], jit: 0.04, gl: -0.08, n: [3, 5], v: 0.75, len: 1.3, last: 1.5 },
    sleepy:  { pm: 0.8, sp: 0.6, con: [0, -0.2], jit: 0.03, gl: -0.1, n: [2, 4], v: 0.6, len: 1.5, last: 1.6 },
    excited: { pm: 1.22, sp: 1.35, con: [0, 0.2], jit: 0.18, gl: 0.1, n: [5, 8], v: 0.85, len: 0.85, last: 1.3 }
  };

  function babbleInto(c, d, t0, voice, mood, syllables) {
    voice = voice || {};
    var m = MOODS[mood] || MOODS.neutral;
    var base = clamp(num(voice.pitch, 220), 60, 900) * m.pm;
    var sp = clamp(num(voice.speed, 1), 0.3, 3) * m.sp;
    var n = Math.round(num(syllables, 0));
    if (!(n >= 1)) n = m.n[0] + Math.floor(Math.random() * (m.n[1] - m.n[0] + 1));
    n = Math.min(n, 30);
    var fs = clamp(Math.sqrt(base / 200), 0.85, 1.45); // smaller voices -> higher formants
    var t = t0, end = t0, prev = -1;
    for (var i = 0; i < n; i++) {
      var k = n > 1 ? i / (n - 1) : 0;
      var f = base * (1 + m.con[0] + (m.con[1] - m.con[0]) * k) * (1 + rnd(-m.jit, m.jit));
      var dur = 0.1 * m.len / sp * rnd(0.85, 1.2) * (i === n - 1 ? m.last : 1);
      var vi;
      do { vi = (Math.random() * VOWELS.length) | 0; } while (vi === prev);
      prev = vi;
      end = VO(c, d, t, {
        fc: [[0, f], [dur, f * (1 + m.gl + rnd(-0.03, 0.03))]],
        F: [[0, VOWELS[vi][0] * fs, VOWELS[vi][1] * fs]],
        q: 4, body: 0.45, a: 0.008, h: dur * 0.3, r: dur * 0.7, v: m.v, lp: 2400
      });
      t += dur + (0.03 + (Math.random() < 0.15 ? 0.07 : 0)) / sp;
    }
    return end - t0;
  }

  /* ---------- radio: original 16-bar chiptune loop, C major, 100 BPM ---------- */
  var MEL =
    'E5:2 G5:2 E5:1 D5:1 C5:2  A4:2 C5:2 E5:3 -:1  F5:2 E5:1 D5:1 C5:2 A4:2  G4:2 B4:2 D5:3 -:1 ' +
    'E5:1 F5:1 G5:2 A5:2 G5:2  E5:2 C5:2 A4:2 C5:2  A4:2 C5:2 B4:2 D5:2  C5:4 -:2 G4:1 -:1 ' +
    'C5:1 D5:1 F5:2 F5:1 E5:1 D5:2  B4:1 C5:1 D5:2 D5:1 C5:1 B4:2  G4:2 B4:2 E5:2 G5:2  A5:3 G5:1 E5:2 C5:2 ' +
    'F5:2 A5:2 G5:1 F5:1 E5:2  D5:2 G5:2 F5:1 E5:1 D5:2  E5:1 G5:1 C6:2 G5:2 E5:2  D5:2 B4:2 G4:2 -:2';
  // One root per half bar; each half bar plays root, octave, fifth, octave in eighths.
  var BASS = 'C3 C3 A2 A2 F2 F2 G2 G2 C3 C3 A2 A2 F2 G2 C3 C3 F2 F2 G2 G2 E2 E2 A2 A2 F2 F2 G2 G2 C3 C3 G2 G2';
  var SONG = null, LOOP = 128;

  function midi(s) {
    var m = /^([A-G])(#?)(\d)$/.exec(s);
    return 12 * (+m[3] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0);
  }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function song() {
    if (SONG) return SONG;
    var s = [], pos = 0, i;
    for (i = 0; i < LOOP; i++) s.push([]);
    MEL.trim().split(/\s+/).forEach(function (tok) {
      var p = tok.split(':'), len = +p[1];
      if (p[0] !== '-') s[pos % LOOP].push({ mel: true, f: hz(midi(p[0])), len: len });
      pos += len;
    });
    BASS.split(' ').forEach(function (r, h) {
      var b = midi(r);
      [0, 12, 7, 12].forEach(function (iv, j) { s[(h * 4 + j) % LOOP].push({ mel: false, f: hz(b + iv), len: 1 }); });
    });
    SONG = s;
    return s;
  }

  function playStep(c, d, at, step) {
    var evs = song()[step % LOOP];
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      if (e.mel) T(c, d, at, { w: 'square', f: e.f, a: 0.008, h: e.len * EIGHTH * 0.45, r: 0.12 + e.len * 0.06, v: 0.075, lp: 2200 });
      else T(c, d, at, { w: 'triangle', f: e.f, a: 0.006, h: 0.08, r: 0.16, v: 0.22 });
    }
  }

  // Test hook: schedule `steps` eighths of the song onto any destination. Returns duration.
  function radioInto(c, d, t0, steps) {
    var n = Math.max(1, Math.round(num(steps, 8)));
    for (var i = 0; i < n; i++) playStep(c, d, t0 + i * EIGHTH, i);
    return n * EIGHTH + 0.3;
  }

  var R = { wanted: false, timer: null, gain: null, step: 0, next: 0 };

  function radioTick() {
    R.timer = null;
    if (!ctx || !R.gain) return;
    try {
      var now = ctx.currentTime;
      if (R.next < now) R.next = now + 0.05; // fell behind (throttled timers): resync instead of bursting
      while (R.next < now + 0.2) {
        playStep(ctx, R.gain, R.next, R.step);
        R.step = (R.step + 1) % LOOP;
        R.next += EIGHTH;
      }
    } catch (e) { warn(e); }
    R.timer = later(radioTick, 40);
  }

  function radioStart() {
    if (!ctx || muted || R.gain) return;
    wake();
    var n = ctx.currentTime;
    R.gain = ctx.createGain();
    R.gain.gain.setValueAtTime(0.0001, n);
    R.gain.gain.linearRampToValueAtTime(RADIO, n + 0.3);
    R.gain.connect(buses.music);
    R.step = 0;
    R.next = n + 0.1;
    radioTick();
  }

  function radioStop() {
    cancel(R.timer); R.timer = null;
    var g = R.gain;
    R.gain = null;
    if (!g || !ctx) return;
    var n = ctx.currentTime;
    g.gain.cancelScheduledValues(n);
    g.gain.setValueAtTime(g.gain.value, n);
    g.gain.linearRampToValueAtTime(0, n + 0.3);
    later(function () { disc(g); }, 450);
  }

  /* ---------- ambient ---------- */
  var A = { mode: 'off', name: null, timer: null };

  // Default ambient (no L.ambient): single birds by day, crickets at night.
  var DEFAULT_AMBIENT = { day: [['bird', 1]], night: [['cricket', 1]], gapDay: [4, 12], gapNight: [2, 7] };

  // Weighted pick from [[sound, weight], ...]; null if nothing playable.
  function pickWeighted(list) {
    var total = 0, i;
    for (i = 0; i < (list || []).length; i++) if (has(list[i][0])) total += Math.max(0, num(list[i][1], 1));
    if (!(total > 0)) return null;
    var r = Math.random() * total;
    for (i = 0; i < list.length; i++) {
      if (!has(list[i][0])) continue;
      r -= Math.max(0, num(list[i][1], 1));
      if (r <= 0) return list[i][0];
    }
    return list[list.length - 1][0];
  }

  // The ambient definition in use: a registered one by name, otherwise null (default).
  function ambientDef(name) {
    return (name && own(packAmbients, name) && packAmbients[name]) || null;
  }

  function ambSchedule() {
    cancel(A.timer); A.timer = null;
    if (A.mode === 'off' || !ctx || muted || !levels.ambient) return;
    var day = A.mode === 'day', def = ambientDef(A.name);
    var gap = def && Array.isArray(def.gap) ? def.gap : day ? DEFAULT_AMBIENT.gapDay : DEFAULT_AMBIENT.gapNight;
    var lo = clamp(num(gap[0], 4), 1, 60), hi = clamp(num(gap[1], lo + 4), lo, 120);
    A.timer = later(function () {
      A.timer = null;
      if (!ctx || muted || !levels.ambient || A.mode === 'off') return;
      if (ctx.state === 'running') {
        var list = def ? def[A.mode] : DEFAULT_AMBIENT[A.mode];
        var name = pickWeighted(list);
        // soft and varied (03 §4.1: repeated sounds +-10 % pitch, volume <= 0.6)
        if (name) sfxNow(name, { pitch: rnd(0.9, 1.12), volume: day ? rnd(0.25, 0.4) : rnd(0.35, 0.5) }, 'ambient');
      }
      ambSchedule();
    }, rnd(lo, hi) * 1000);
  }

  /* ---------- context management ---------- */
  function wake() {
    if (ctx && ctx.state !== 'running') {
      try {
        var pr = ctx.resume();
        if (pr && pr.catch) pr.catch(function () { /* needs a gesture; retried on next tap */ });
      } catch (e) { /* ignore */ }
    }
  }

  function track(dur) {
    active++;
    later(function () { active = Math.max(0, active - 1); }, dur * 1000 + 60);
  }

  function play(name, opts, channel) {
    var o = opts || {}, vol = clamp(num(o.volume, 1), 0, 1);
    channel = channel || soundChannel(name);
    // Keep the score's sequencer advancing at zero volume so changing the slider does not restart a song.
    if (vol <= 0 || active >= MAX_ACTIVE || (channel !== 'music' && !levels[channel])) return;
    wake();
    var t = ctx.currentTime + 0.005, dest = buses[channel];
    if (own(voices, name)) { track(voices[name](ctx, dest, t, { pitch: o.pitch, volume: vol })); return; }
    var fn = packSounds[name], p = clamp(num(o.pitch, 1), 0.25, 4), end;
    try {
      end = fn(synth, ctx, dest, t, p, vol);
    } catch (e) {
      var P = PS.Packs, id = P && P.owner ? P.owner('sounds', name) : null;
      if (P && P.fail) P.fail(id, e, 'sounds.' + name); else warn(e);
      return;
    }
    track(clamp(num(end, t + 0.5) - t, 0.05, 2.5));
  }

  // After the first unlock, keep the context alive: retry resume on later gestures / when visible.
  function hookResume() {
    if (hooked || typeof document === 'undefined' || !document.addEventListener) return;
    hooked = true;
    var kick = function () { if (ctx && ctx.state !== 'running') unlock(); };
    ['pointerdown', 'touchend', 'keydown'].forEach(function (ev) { document.addEventListener(ev, kick, true); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
  }

  function unlock() {
    applyVolumes();
    if (!AC || forceMute) return;
    try {
      if (!ctx) {
        if (!muteSet) {
          var settings = PS.UI && PS.UI.settings || (PS.Save && PS.Save.settings ? PS.Save.settings() : {});
          muted = !!settings.muted;
        }
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : MASTER;
        Object.keys(keys).forEach(function (name) {
          var g = buses[name] = ctx.createGain();
          g.gain.value = levels[name];
          g.connect(master);
        });
        var soft = filt(ctx, 'lowpass', 9000, 0.5), comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4;
        comp.attack.value = 0.004; comp.release.value = 0.2;
        master.connect(soft); soft.connect(comp); comp.connect(ctx.destination);
        hookResume();
        loopsResume();
        ambSchedule();
      }
      wake();
      // iOS unlock trick: play one silent sample inside the gesture. While the context is suspended the sample never
      // ends, so a new gesture replaces the pending one instead of piling up nodes (one per tap before).
      if (unlockSrc) {
        var old = unlockSrc;
        unlockSrc = null;
        old.onended = null;
        try { old.stop(0); } catch (e2) { /* never started or already stopped */ }
        disc(old);
      }
      var s = ctx.createBufferSource();
      s.buffer = ctx.createBuffer(1, 1, 22050);
      s.connect(ctx.destination);
      s.onended = function () { if (unlockSrc === s) unlockSrc = null; disc(s); };
      unlockSrc = s;
      s.start(0);
    } catch (e) { warn(e); }
  }

  function setMuted(m) {
    applyVolumes();
    muteSet = true;
    m = forceMute || !!m;
    if (m === muted) return;
    muted = m;
    if (!ctx) return;
    try {
      ramp(master.gain, m ? 0 : MASTER, 0.06);
      if (m) { loopsStopAll(); cancel(A.timer); A.timer = null; }
      else { loopsResume(); ambSchedule(); }
    } catch (e) { warn(e); }
  }

  function sfx(name, opts) {
    if (!ctx || muted || !has(name)) return;
    if (name === 'step') {
      var ms = Date.now();
      if (ms - lastStep < STEP_GAP_MS) return;
      lastStep = ms;
    }
    sfxNow(name, opts);
  }
  function sfxNow(name, opts, channel) {
    try { play(name, opts, channel); } catch (e) { warn(e); }
  }

  function babble(voice, mood, syllables) {
    if (!ctx || muted || !levels.actions) return 0;
    try {
      wake();
      var dur = babbleInto(ctx, buses.actions, ctx.currentTime + 0.02, voice, mood, syllables);
      track(dur);
      return dur;
    } catch (e) { warn(e); return 0; }
  }

  // Ambient on/off: mode 'day' | 'night' | 'off', name = registered ambient (L.ambient) or null (default).
  function ambient(mode, name) {
    mode = mode === 'day' || mode === 'night' ? mode : 'off';
    name = name || null;
    if (mode === A.mode && name === A.name && (mode === 'off' || A.timer || !ctx)) return;
    A.mode = mode;
    A.name = name;
    try { ambSchedule(); } catch (e) { warn(e); }
  }

  /* ---------- registry for packs (02 §4.15) ---------- */
  var packSounds = {}, packLoops = {}, packAmbients = {};
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  var synth = { T: T, N: N, VO: VO, filt: filt, noiseBuf: noiseBuf, curve: curve, env: env, rnd: rnd };
  /** Register a sound effect fn(A, ctx, dest, t, pitch, volume) -> end time. Core names stay. @returns {boolean} */
  function define(name, fn) {
    if (typeof name !== 'string' || !name || typeof fn !== 'function' || own(V, name)) return false;
    packSounds[name] = fn;
    return true;
  }
  /** Does a sound effect with this name exist (core or pack)? */
  function has(name) { return own(V, name) || own(packSounds, name); }
  /** Register a loop { start(A, ctx, dest) -> stop(), channel?: 'music'|'ambient'|'actions' }. 'radio' is built in. @returns {boolean} */
  function defineLoop(name, def) {
    if (typeof name !== 'string' || !name || !def || typeof def.start !== 'function' || name === 'radio') return false;
    packLoops[name] = def;
    return true;
  }
  /** Register an ambient { day: [[sound, weight]], night: [...], gap: [min, max] }. @returns {boolean} */
  function defineAmbient(name, def) {
    if (typeof name !== 'string' || !name || !def || typeof def !== 'object') return false;
    packAmbients[name] = def;
    return true;
  }
  function hasLoop(name) { return name === 'radio' || own(packLoops, name); }

  /* ---------- loops: at most PS.LIMITS.loops at once, 0.3 s fades, survive mute ---------- */
  var wanted = [];             // loop names in start order
  var running = {};            // name -> { gain, stop } | { radio: true }
  function maxLoops() { return (PS.LIMITS && PS.LIMITS.loops) || 2; }

  function loopStart(name) {
    if (!ctx || muted || running[name]) return;
    if (name === 'radio') { radioStart(); running[name] = { radio: true }; return; }
    wake();
    var n = ctx.currentTime, g = ctx.createGain(), stop = null;
    g.gain.setValueAtTime(0.0001, n);
    g.gain.linearRampToValueAtTime(1, n + 0.3);
    g.connect(buses[loopChannel(name)]);
    try {
      stop = packLoops[name].start(synth, ctx, g);
    } catch (e) {
      disc(g);
      var P = PS.Packs, id = P && P.owner ? P.owner('loops', name) : null;
      if (P && P.fail) P.fail(id, e, 'loops.' + name); else warn(e);
      return;
    }
    running[name] = { gain: g, stop: typeof stop === 'function' ? stop : null };
  }

  function loopStop(name) {
    var r = running[name];
    if (!r) return;
    delete running[name];
    if (r.radio) { radioStop(); return; }
    if (!ctx) return;
    try {
      var n = ctx.currentTime, g = r.gain;
      g.gain.cancelScheduledValues(n);
      g.gain.setValueAtTime(g.gain.value, n);
      g.gain.linearRampToValueAtTime(0, n + 0.3);
      later(function () {
        try { if (r.stop) r.stop(); } catch (e) { warn(e); }
        disc(g);
      }, 350);
    } catch (e) { warn(e); }
  }

  function loopsStopAll() { for (var k in running) if (own(running, k)) loopStop(k); }
  function loopsResume() { for (var i = 0; i < wanted.length; i++) loopStart(wanted[i]); }

  // Loop on/off (at most PS.LIMITS.loops). Node: silent, the wish is kept. Returns false if unknown / limit reached.

  function loop(name, on) {
    if (!hasLoop(name)) return false;
    var i = wanted.indexOf(name);
    if (on) {
      if (i < 0) {
        if (wanted.length >= maxLoops()) return false;
        wanted.push(name);
      }
      try { loopStart(name); } catch (e) { warn(e); }
      return true;
    }
    if (i < 0) return false;
    wanted.splice(i, 1);
    try { loopStop(name); } catch (e) { warn(e); }
    return true;
  }

  // The radio is a loop now; radio(on) stays as the old way in (PS.hooks.radio) until grundhaus uses loop('radio').
  function radio(on) { loop('radio', !!on); }

  PS.audio = {
    define: define,
    has: has,
    defineLoop: defineLoop,
    defineAmbient: defineAmbient,
    hasLoop: hasLoop,
    hasAmbient: function (name) { return own(packAmbients, name); },
    loop: loop,
    /** loops that are wanted right now (in start order) */
    loops: function () { return wanted.slice(); },
    // the synth helpers for pack sounds, unchanged (02 §4.15)
    synth: synth,
    unlock: unlock,
    /** pending silent unlock samples (0 or 1; tests) */
    _unlockPending: function () { return unlockSrc ? 1 : 0; },
    setMuted: setMuted,
    isMuted: function () { return muted; },
    applyVolumes: applyVolumes,
    sfx: sfx,
    babble: babble,
    radio: radio,
    ambient: ambient,
    /** current ambient { mode, name } */
    ambientState: function () { return { mode: A.mode, name: A.name }; },
    _voices: voices,
    _packSounds: packSounds,
    _babbleInto: babbleInto,
    _radioInto: radioInto,
    /** make-up gain of the radio on the music bus (hd-8: 2, i.e. unity at the default 'Leise') */
    _radioGain: RADIO,
    _pickWeighted: pickWeighted
  };

  if (PS.Packs && PS.Packs.addTo) {
    var labels = { music: 'Musik (ruhige Musik, Titelmusik und Radio; auch über den Musik-Knopf des Kindes)',
      ambient: 'Umgebung und Natur', actions: 'Spielgeräusche und Stimmen' }, defs = {};
    Object.keys(keys).forEach(function (name) {
      defs[keys[name]] = { label: labels[name], type: 'choice', choices: name === 'music' ? musicChoices : choices, default: defaults[name] };
    });
    PS.Packs.addTo('kern', { ui: { settings: defs } });
  }
})(globalThis.PS = globalThis.PS || {});
