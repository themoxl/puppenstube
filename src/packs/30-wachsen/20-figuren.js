// Pack wachsen, Teil 3: Posen (Babys zeichnet das Pack selbst: Kopf 8×7, Augen 1×1, Liegendes = Kopf plus Decke),
// Kugelbauch und Bündel (charLayers), Ankunft als Überblendung (Render-Hook), Töne.
// HD (plan/04 §6.2/§6.4): Posen mit draw liefern sprite(c, S, F) → pose.wachsen:<pose>.k8[.<n>] (Körper, Decke,
// Tablett; Pivot = Fußpunkt) und head(c, F) → linke obere Ecke des Kopfs (Werte = KOPF in art-src/wachsen.mjs);
// Kopf und Gesicht kommen dann aus den Kern-Ebenen. charLayers liefern sprite(c, S, F) → fig.rumpf.<b>.wachsen:…
// Beides wertet erst die HD-Figuren-Pipeline aus (hd/figuren); bis dahin zeichnen draw wie bisher (2×2-gepixelt).
// Nur Babys/Kleinkinder (Kopfklasse k8) und Rumpf b8x8 (Bauch) bzw. b6x3 (Bündel) haben Bilder, sonst null → draw.
// Code-Bilder mit Frames schon heute: Löffel am Hochstuhl (pose.wachsen:hochstuhl.over.<n>), Breischälchen
// (pose.wachsen:fuettern.over), Sterne der Ankunft (p.wachsen:stern.0/.1); ohne Bild die alten Rechtecke.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box, map = A.map;
  const ID = 'wachsen';
  const sfx = (S, c, name, opts) => { if (PS.Sim.isVisible(S, c.loc)) PS.Sim.sfx(name, opts); };
  const puff = (S, c, kind, x, y, n, opts) => PS.Sim.puff(S, c.loc, kind, x, y, n, opts);

  const DECKE = U.mix(C.pink, C.white, 0.55), DECKE_L = U.mix(C.pink, C.white, 0.8), DECKE_D = U.mix(C.pink, C.ink, 0.15);
  const WOOD_L = C.woodLight, MUND = '#a3443f', HAUT = '#f6d0b1', NACHT = '#1d2350', STERN = '#fff3b0';
  // Hellere Töne je Farbe nur einmal mischen
  const HELL = {}, PAL = {};
  const hell = (col) => HELL[col] || (HELL[col] = U.mix(col, C.white, 0.35));
  const pal = (col) => PAL[col] || (PAL[col] = { k: C.ink, s: col, h: hell(col), d: U.mix(col, C.ink, 0.22) });

  // Rahmen F der Figuren-Pipeline (41-figuren.js): Kleid F.out, Aussehen F.look, Fußpunkt F.x/F.y, Zeit F.t
  const stoff = (c, F) => F.out.shirt;
  const haut = (c, F) => F.look.skin || HAUT;
  const haar = (c, F) => F.look.hair || C.brown;
  const ax = (c, F) => F.x;
  const ay = (c, F) => F.y;
  // Trefferfläche um die Füße (links, rechts, oben, unten)
  const hit = (l, r, o, u) => function (c) { return { x0: c.x - l, x1: c.x + r, y0: c.y - o, y1: c.y + u }; };
  const zeit = (c, F) => F.t;
  // Bild zeichnen, wenn da und dekodiert (sonst false → alter Code); x, y logisch, Anker nach Frame (Pivot)
  function bild(name, x, y, flip, anchor) {
    const Sp = PS.Sprites;
    return !!Sp && Sp.drawable(name) && A.spr(name, x, y, flip, anchor);
  }
  // HD-Ganzkörperposen (k8): Frame-Name bzw. Tag je Pose, Kopf links oben relativ zum Fußpunkt
  const POSE_FR = {}, KOPF = {
    sitzen: [-4, -15], nickerchen: [-9, -8], wiege: [-4, -10], gewickelt: [-11, -8], strampeln: [-10, -8],
    im_wagen: [-4, -9], hochstuhl: [-4, -15],
  };
  for (const n of Object.keys(KOPF)) POSE_FR[n] = 'pose.' + ID + ':' + n + '.k8';
  const ANIM_POSE = { sitzen: 1, gewickelt: 1, strampeln: 1 };   // Tags pose.wachsen:<n>.k8 (.0/.1)
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');
  // sprite(c, S, F) und head(c, F) einer Pose mit draw; nur Kopfklasse k8 (sonst null: draw zeichnet)
  function poseHD(n) {
    const fr = POSE_FR[n], k = KOPF[n], at = { x: 0, y: 0 };
    return {
      sprite(c, S, F) { return F && F.k === 'k8' ? (ANIM_POSE[n] ? anim(fr, zeit(c, F)) : fr) : null; },
      head(c, F) { at.x = F.x + k[0]; at.y = F.y + k[1]; return at; },
    };
  }

  // Babykopf (Breite 8 nach 03 §2.1; Kleinkind nutzt F.hw/F.hh)
  function kopf(c, F, hx, hy, face) {
    const hw = F.hw || 8, hh = F.hh || 7, sk = haut(c, F), hr = haar(c, F);
    R(hx - 1, hy - 1, hw + 2, hh + 2, C.ink);
    R(hx, hy, hw, hh, sk);
    R(hx + 2, hy - 1, 3, 1, hr); P(hx + 4, hy - 2, hr); P(hx + 2, hy, hr);
    const ey = hy + Math.floor(hh / 2) - 1, e1 = hx + 2, e2 = hx + hw - 3, mx = hx + Math.floor(hw / 2) - 1;
    if (face === 'sleep') { R(e1 - 1, ey, 2, 1, C.ink); R(e2, ey, 2, 1, C.ink); }
    else { P(e1, ey, C.ink); P(e2, ey, C.ink); }
    P(hx + 1, ey + 1, C.cheek); P(hx + hw - 2, ey + 1, C.cheek);
    P(mx, ey + 2, face === 'open' ? MUND : face === 'sleep' ? C.inkSoft : MUND);
    if (face === 'open') P(mx + 1, ey + 2, MUND);
  }
  const gesicht = (c, t) => (c.talkT > 0 && Math.floor(t * 6) % 2 ? 'open' : 'happy');

  // Sitzendes Baby (Füße/Po bei x, y)
  function sitzend(c, F, x, y, t, armsUp) {
    const st = stoff(c, F), sk = haut(c, F), b = Math.floor(t * 2) % 2;
    R(x - 4, y - 2, 3, 2, st); R(x + 1, y - 2, 3, 2, st); P(x - 5, y - 1, sk); P(x + 4, y - 1, sk);
    R(x - 3, y - 8, 6, 1, C.ink); R(x - 4, y - 7, 8, 6, C.ink);
    R(x - 3, y - 7, 6, 5, st); R(x - 3, y - 7, 6, 1, hell(st));
    const l = armsUp ? 1 : b, r = armsUp ? 1 : 1 - b;
    R(x - 5, y - 6 - l, 1, 2, st); P(x - 5, y - 7 - l, sk);
    R(x + 4, y - 6 - r, 1, 2, st); P(x + 4, y - 7 - r, sk);
    kopf(c, F, x - 4, y - 15, gesicht(c, t));
  }
  // Liegendes Baby: Kopf links, Körper rechts; strampeln = Arme und Beine hoch
  function liegend(c, F, x, y, t, decke, strampeln, face) {
    const st = stoff(c, F), sk = haut(c, F);
    if (decke) {
      box(x - 1, y - 5, 11, 5, DECKE);
      R(x, y - 4, 9, 1, DECKE_L); P(x + 3, y - 2, DECKE_D); P(x + 7, y - 2, DECKE_D);
    } else {
      box(x - 1, y - 5, 8, 5, st);
      R(x, y - 4, 6, 1, hell(st));
      R(x + 3, y - 4, 3, 3, C.white); // Windel
      const k = strampeln ? Math.floor(t * 4) % 2 : 0;
      R(x + 6, y - 6 - k, 1, 3, sk); R(x + 8, y - 6 - (1 - k), 1, 3, sk);
      P(x, y - 6 - (1 - k), sk); P(x + 2, y - 6 - k, sk);
    }
    kopf(c, F, x - 9, y - 8, face);
  }

  // Flugzeug-Löffel am Hochstuhl: 8 feste Punkte, 3 pro Sekunde
  const LX = [11, 10, 8, 6, 4, 2, 6, 10], LY = [-19, -22, -22, -20, -17, -13, -16, -19];
  const LOEFFEL = LX.map((_, i) => 'pose.' + ID + ':hochstuhl.over.' + i);
  const SCHALE = 'pose.' + ID + ':fuettern.over';

  // Posen: Babys mit eigenem draw, Große mit Armen, Gesicht, Effekten
  const poses = {
    [ID + ':sitzen']: Object.assign(poseHD('sitzen'), {
      sitting: true, face: 'happy',
      draw(S, c, F) { const t = zeit(c, F); sitzend(c, F, ax(c, F), ay(c, F), t, false); },
      box: hit(7, 7, 18, 2),
    }),
    [ID + ':nickerchen']: Object.assign(poseHD('nickerchen'), {
      sleep: true, face: 'sleep',
      draw(S, c, F) { liegend(c, F, ax(c, F), ay(c, F), zeit(c, F), true, false, 'sleep'); },
      box: hit(11, 11, 12, 2),
      fx: { every: 3.2, run(S, c) { puff(S, c, 'zzz', c.x - 2, c.y - 12, 1, { vx: 5, vy: -9, life: 2.2 }); } },
    }),
    [ID + ':wiege']: Object.assign(poseHD('wiege'), {
      sleep: true, behind: true, face: 'sleep',
      draw(S, c, F) {
        const x = ax(c, F), y = ay(c, F);
        R(x - 5, y - 3, 11, 3, DECKE); R(x - 5, y - 3, 11, 1, DECKE_L);
        kopf(c, F, x - 4, y - 10, 'sleep');
      },
      box: hit(8, 8, 14, 4),
      fx: { every: 3.4, run(S, c) { puff(S, c, 'zzz', c.x + 3, c.y - 14, 1, { vx: 5, vy: -9, life: 2.2 }); } },
    }),
    [ID + ':gewickelt']: Object.assign(poseHD('gewickelt'), {
      face: 'happy',
      draw(S, c, F) { const t = zeit(c, F); liegend(c, F, ax(c, F) - 2, ay(c, F), t, false, true, gesicht(c, t)); },
      box: hit(12, 9, 12, 2),
      fx: { every: 1.1, run(S, c) { puff(S, c, ID + ':puder', c.x + 2, c.y - 6, 3, { spread: 4, vy: -8, life: 1.1 }); } },
    }),
    [ID + ':im_wagen']: Object.assign(poseHD('im_wagen'), {
      behind: true, sleep: true, face: 'sleep',
      draw(S, c, F) { const x = ax(c, F), y = ay(c, F); kopf(c, F, x - 4, y - 9, 'sleep'); R(x - 4, y - 2, 9, 2, DECKE); },
      box: hit(8, 8, 13, 4),
    }),
    [ID + ':strampeln']: Object.assign(poseHD('strampeln'), {
      face: 'happy',
      draw(S, c, F) { const t = zeit(c, F); liegend(c, F, ax(c, F) - 1, ay(c, F), t, false, true, gesicht(c, t)); },
      box: hit(12, 10, 12, 2),
      fx: { every: 1.6, run(S, c) { puff(S, c, 'star', c.x, c.y - 12, 1, { vy: -12 }); } },
    }),
    [ID + ':hochstuhl']: Object.assign(poseHD('hochstuhl'), {
      sitting: true, face: 'happy',
      draw(S, c, F) {
        const x = ax(c, F), y = ay(c, F), t = zeit(c, F), ph = Math.floor(t * 3) % 8;
        const st = stoff(c, F);
        R(x - 4, y - 8, 8, 7, C.ink); R(x - 3, y - 7, 6, 6, st); R(x - 3, y - 7, 6, 1, hell(st));
        kopf(c, F, x - 4, y - 15, ph === 5 ? 'open' : 'happy');
        box(x - 6, y - 3, 12, 2, WOOD_L); // Tablett vor dem Bauch (Löffel: overlay)
      },
      // Flugzeug-Löffel: Bild pose.wachsen:hochstuhl.over.<ph> (Pivot = Fußpunkt), sonst 3 Rechtecke
      overlay(S, c, F) {
        const x = ax(c, F), y = ay(c, F), ph = Math.floor(zeit(c, F) * 3) % 8;
        if (bild(LOEFFEL[ph], x, y)) return;
        const sx = x + LX[ph] - 8, sy = y + LY[ph] + 8;
        R(sx, sy, 3, 1, C.grey); P(sx + 3, sy - 1, C.grey); P(sx, sy - 1, C.orange);
      },
      box: hit(7, 7, 18, 2),
      fx: { every: 2.6, run(S, c) { sfx(S, c, 'eat', { pitch: 1.4, volume: 0.5 }); } },
    }),
    // Hand-Dinge (Körper zeichnet der Kern)
    [ID + ':trinken']: { sitting: true, face: 'happy', arms() { return [1, 1]; } },
    [ID + ':rasseln']: { sitting: true, face: 'happy', arms(t) { const a = Math.floor(t * 4) % 2; return [0, a]; },
      fx: { every: 0.9, run(S, c) { sfx(S, c, ID + ':baby_rattle', { volume: 0.5 }); } } },
    [ID + ':nuckeln']: { sitting: true, face: 'sleep', arms() { return [0, 1]; } },
    // Große beim Versorgen
    [ID + ':fuettern']: { face: 'happy', arms() { return [0, 1]; },
      overlay(S, c, F) {
        if (!F || !F.handR) return;
        const x = F.handR.x, y = F.handR.y;
        if (bild(SCHALE, x, y)) return;             // Pivot = Handpunkt
        R(x, y - 1, 3, 2, C.white); P(x + 3, y - 1, '#e8c27a');
      } },
    [ID + ':wiegen']: { face: 'happy', arms() { return [0, 0]; }, bob(t) { return Math.round(Math.sin(t * 3)); },
      fx: { every: 2.2, run(S, c) { sfx(S, c, ID + ':baby_musicbox', { volume: 0.45 }); } } },
    [ID + ':kuscheln']: { face: 'happy', arms() { return [0, 0]; }, bob(t) { return Math.round(Math.sin(t * 2.5)); },
      fx: { every: 1.3, run(S, c) { puff(S, c, 'heart', c.x, c.y - 26, 1, { vy: -14 }); } } },
    [ID + ':guckguck']: {
      arms(t) { const a = Math.floor(t * 1.5) % 2; return [a, a]; },
      face(c) { return Math.floor((c.anim || 0) * 1.5) % 2 ? 'sleep' : 'wow'; },
    },
    [ID + ':wickeln']: { face: 'happy', arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; },
      fx: { every: 1.0, run(S, c) { puff(S, c, ID + ':puder', c.x + c.dir * 6, c.y - 10, 2, { spread: 3, vy: -6, life: 1 }); } } },
    [ID + ':schieben']: { face: 'happy', arms() { return [0, 0]; }, bob(t) { return Math.floor(t * 4) % 2 ? -1 : 0; } },
    [ID + ':bauch_halten']: { face: 'happy', arms() { return [0, 0]; }, bob(t) { return Math.round(Math.sin(t * 1.5) * 0.6); } },
    [ID + ':streicheln']: { face: 'happy', arms(t) { return [0, Math.floor(t * 2) % 2]; },
      fx: { every: 1.0, run(S, c) { puff(S, c, 'heart', c.x + c.dir * 8, c.y - 18, 1, { vy: -12 }); } } },
    [ID + ':lauschen']: { face: 'wow', arms() { return [0, 0]; }, bob() { return 1; } },
    [ID + ':staunen']: { face: 'happy', arms(t) { return Math.floor(t * 2) % 2 ? [1, 1] : [1, 0]; },
      fx: { every: 1.2, run(S, c) { puff(S, c, 'sparkle', c.x, c.y - 28, 2, { spread: 5 }); } } },
  };

  // Kugelbauch (03 §2.2): Stufe n hängt n px unter die Taille, Glanz oben links, Schatten unten rechts.
  // Ab Stufe 2 ragt er 1 px über den Rumpf, damit er auch auf Kleidern (gleiche Farbe oben und unten) zu sehen ist.
  // Bündel beim Tragen.
  const BELLY = [null,
    ['.hsss...', 'ksssssdk', '.kkkkkk.'],
    ['..hsss....', '.hssssssd.', 'kssssssddk', '.kssssddk.', '..kkkkkk..'],
    ['..hsss....', '.hsssssss.', 'kssssssssk', 'kssssssdsk', 'ksssssddsk', '.kssssddk.', '..kkkkkk..'],
  ];
  const BAUCH_FR = [null, 1, 2, 3].map((n) => (n ? 'fig.rumpf.b8x8.' + ID + ':bauch.' + n : null));
  const BUENDEL_FR = 'fig.rumpf.b6x3.' + ID + ':buendel';
  const charLayers = [
    { id: ID + ':bauch', z: 'koerper',
      when(c) { return !!(c.ext && c.ext.wachsen && c.ext.wachsen.bauch); },
      // HD: fig.rumpf.b8x8.wachsen:bauch.<1-3> (umgefärbt mit cloth1, Pivot = (F.bx, F.bodyTop)); andere Rümpfe: draw
      sprite(c, S, F) { return F && F.b === 'b8x8' ? BAUCH_FR[U.clamp(c.ext.wachsen.bauch | 0, 1, 3)] : null; },
      draw(S, c, F) {
        const n = U.clamp(c.ext.wachsen.bauch | 0, 1, 3), rows = BELLY[n];
        const wx = c._wackelBis > (S.time || 0) && Math.floor((S.time || 0) * 8) % 2 ? 1 : 0;
        map(F.bx + wx - (rows[0].length - F.bw) / 2, F.bodyTop + F.bh + n - (rows.length - 1), rows, pal(stoff(c, F)));
      } },
    { id: ID + ':buendel', z: 'ueber',
      when(c) { return c.mode === 'carried' && PS.Life.stage(c) === 'baby'; },
      sprite(c, S, F) { return F && F.b === 'b6x3' ? BUENDEL_FR : null; },
      draw(S, c, F) {
        box(F.bx - 1, F.bodyTop - 1, F.bw + 2, F.bh + (F.lh || 2) + 2, DECKE);
        R(F.bx, F.bodyTop, F.bw, 1, DECKE_L);
      } },
  ];

  // Ankunft: Überblendung ins Nachtblau (höchstens 60 %, ≥ 1 s), Sterne blinken langsam (≤ 2 Hz).
  const SX = [0.06, 0.14, 0.22, 0.31, 0.38, 0.47, 0.55, 0.63, 0.71, 0.79, 0.86, 0.93, 0.1, 0.27, 0.5, 0.68, 0.83, 0.42];
  const SY = [0.12, 0.3, 0.08, 0.22, 0.4, 0.15, 0.33, 0.09, 0.26, 0.18, 0.38, 0.11, 0.48, 0.52, 0.45, 0.5, 0.56, 0.6];
  const STERN_FR = ['p.' + ID + ':stern.0', 'p.' + ID + ':stern.1'];   // Punkt, Funkeln
  function ankunft(A2, S, view) {
    const d = S.ext && S.ext.wachsen, sz = d && d.szene;
    if (!sz) return;
    if (sz.loc && view.loc !== sz.loc) return;
    const t = sz.t, a = t < 1 ? t : t < 2.4 ? 1 : Math.max(0, 1 - (t - 2.4) / 2);
    if (a <= 0) return;
    const g = A2.g();
    const camX = view.camX, w = view.viewW, top = -view.extra, h = view.H + view.extra;
    g.globalAlpha = 0.6 * a;
    A2.R(camX, top, w, h, NACHT);
    g.globalAlpha = a;
    const tw = Math.floor((S.time || 0) * 1.5);
    const hd = !!PS.Sprites && PS.Sprites.drawable(STERN_FR[0]) && PS.Sprites.drawable(STERN_FR[1]);
    for (let i = 0; i < SX.length; i++) {
      const sx = camX + Math.floor(SX[i] * w), sy = top + Math.floor(SY[i] * h);
      if (hd) { A2.spr(STERN_FR[(tw + i) % 3 === 0 ? 1 : 0], sx + 0.5, sy + 0.5); continue; }   // Pivot = Sternmitte
      A2.P(sx, sy, STERN);
      if ((tw + i) % 3 === 0) { A2.P(sx - 1, sy, STERN); A2.P(sx + 1, sy, STERN); A2.P(sx, sy - 1, STERN); A2.P(sx, sy + 1, STERN); }
    }
    g.globalAlpha = 1;
  }
  const render = [{ id: ID + ':ankunft', z: PS.Z.BUBBLES + 2, loc: null, draw: ankunft }];

  // Töne (03 §4): weich, kurz, Spitze ≤ 0,20; Spieluhr in C-Dur-Pentatonik, eigenes Motiv.
  const UHR = [1047, 1319, 1568, 1319, 1175, 1047];
  const sounds = {
    [ID + ':baby_heartbeat'](Z, c, d, t, p, v) { // bum-bum
      Z.T(c, d, t, { f: 170 * p, f2: 110 * p, gl: 0.08, a: 0.004, r: 0.12, v: 0.45 * v, lp: 500 });
      return Z.T(c, d, t + 0.2, { f: 150 * p, f2: 100 * p, gl: 0.08, a: 0.004, r: 0.14, v: 0.35 * v, lp: 500 });
    },
    [ID + ':baby_musicbox'](Z, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < UHR.length; i++) {
        Z.T(c, d, t + i * 0.22, { f: UHR[i] * p * 2, a: 0.002, r: 0.25, v: 0.04 * v });
        end = Z.T(c, d, t + i * 0.22, { f: UHR[i] * p, a: 0.003, r: 0.5, v: 0.2 * v });
      }
      return end;
    },
    [ID + ':baby_coo'](Z, c, d, t, p, v) { // „uuh“
      return Z.VO(c, d, t, { w: 'triangle', fc: [[0, 420 * p], [0.16, 560 * p], [0.3, 480 * p]],
        F: [[0, 650, 1100], [0.3, 480, 950]], q: 4, a: 0.03, h: 0.12, r: 0.15, v: 0.5 * v, lp: 2400 });
    },
    [ID + ':baby_giggle'](Z, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 4; i++) {
        const f = (600 + i * 45) * p;
        end = Z.VO(c, d, t + i * 0.09, { fc: [[0, f], [0.07, f * 0.85]], F: [[0, 520, 2000]], q: 3, a: 0.006, h: 0.015, r: 0.05, v: 0.55 * v, lp: 2600 });
      }
      return end;
    },
    [ID + ':baby_rattle'](Z, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 3; i++) end = Z.N(c, d, t + i * 0.07, { f: 2800 * p, q: 2, a: 0.002, r: 0.04, v: 0.45 * v });
      return end;
    },
    [ID + ':baby_mobile'](Z, c, d, t, p, v) {
      Z.T(c, d, t, { f: 1568 * p, a: 0.003, r: 0.35, v: 0.12 * v });
      Z.T(c, d, t + 0.12, { f: 2093 * p, a: 0.003, r: 0.35, v: 0.1 * v });
      return Z.T(c, d, t + 0.24, { f: 1760 * p, a: 0.003, r: 0.4, v: 0.1 * v });
    },
    [ID + ':baby_spoon'](Z, c, d, t, p, v) {
      Z.T(c, d, t, { f: 2200 * p, a: 0.001, r: 0.06, v: 0.14 * v });
      return Z.T(c, d, t + 0.09, { f: 2600 * p, a: 0.001, r: 0.07, v: 0.12 * v });
    },
    [ID + ':baby_powder'](Z, c, d, t, p, v) {
      return Z.N(c, d, t, { ft: 'lowpass', f: 1400 * p, a: 0.02, r: 0.25, v: 0.35 * v });
    },
  };

  PS.Packs.addTo(ID, { poses, charLayers, render, sounds });
})(globalThis.PS = globalThis.PS || {});
