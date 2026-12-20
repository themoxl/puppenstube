// Pack „wohnstile“ – Möbelstile Schloss, Wald, Meer, Weltraum, Bauernhaus, Bonbon (Welle 4, Entwurf nach 01 §1/§2, Block 5).
// - Je Stil sechs Dinge (Bett, Schrank/Regal, Tisch mit Hockern, Sitzmöbel, Lampe, Wandschmuck) in der Möbelkiste
//   von `einrichten` (catalog, order 110…165, 3–8 Münzen; Geld „aus“: gratis). Benutzen wie die Gegenstücke im
//   Grundhaus (need/rate, Posen, Plätze); der Lieblingsstil einer Figur lockt mehr (use.appeal).
// - Antippen: jedes Ding mit eigenem Bild und Ton; Wandbehang, Bullauge, Bonbon-Sofa, Planetenlampe wechseln durch.
// - Stil komplett: drei Dinge eines Stils im Zimmer → Funkeln, Glockenspiel (einmal), Wimpel unter der Decke.
// - Aktion rollenspiel (Kleinkind bis Teen, tagsüber): am Stilmöbel mit Krone, Blätterkranz, Mütze, Raumhelm,
//   Strohhut oder Lutscher spielen. Keine Flammen, Kerzen, Außerirdischen, Quallen; Pilze nur als Hocker.
// Feste Bildteile als Formen F(x, y, 'a0,4,2,30 b3,1'): Buchstabe = FARBE der Datei, dx,dy[,w,h].
// Typ-Feld `wohnstil` ('schloss' … 'bonbon') an allen 36 Typen: daran erkennt einrichten die Stilmöbel für den
//   Reiter „Stile“ der Möbelkiste (sonst stehen sie unter catalog.group). Dazu Tags 'wohnstile' und 'stil:<stil>'.
// Daten: S.ext.wohnstile = { komplett: ['<ort>/<zimmer>/<stil>'], gespielt }; Laufzeit S._wohnstile, S._wohnstileN.
// Bietet api: STILE, stile, stilVon, typen, lieblingsstil, komplett, pruefen, reiz, daten, werkzeug;
//   Ereignis 'wohnstile:komplett' { S, loc, room, stil }. Nutzt PS.Loc, PS.Sim (sfx, puff, say, walkTo, busy),
//   PS.Feelings.cause; optional einrichten, gefuehle. Wunsch: einrichten soll fremde Tapetenmuster annehmen
//   (dann kommen die sechs Stil-Tapeten aus Commit b897918 zurück).
// HD (plan/04 §5, H2 Teil 2): Alle 36 Typen haben sprite (Frames aus art/wohnstile.json, Namen und Herkunft im
//   Kopf von art-src/wohnstile.mjs), Lichtschein und Sternschnuppe bleiben Code (overlay, R2), Leuchtbilder als
//   glowSprite. Hüte, Partikel und Wimpel zeichnen ihre Frames mit A.spr. Die alten draw-Funktionen und
//   Rechteck-Zeichnungen bleiben als Rückfall, solange ein Bild fehlt oder noch lädt (Mischbetrieb, H3 löscht sie).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, R2 = A.R2, P2 = A.P2;
  const ID = 'wohnstile';
  const K = (n) => ID + ':' + n;
  const STILE = ['schloss', 'wald', 'meer', 'weltraum', 'bauernhaus', 'bonbon'];
  const AKTION = K('rollenspiel');
  const MAX = 60;
  const ort = (e) => PS.Loc.locId(e);
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const typ = (n) => PS.R.types[n] || null;
  const sfx = (n, opts) => PS.Sim.sfx(n, opts);
  const puff = (S, e, kind, x, y, n, opts) => PS.Sim.puff(S, ort(e), kind, x, y, n, opts);
  // HD-Bilder: nur zeichnen, wenn der Frame da und dekodiert ist; sonst false (dann zeichnet der alte Code)
  const bildDa = (n) => !!PS.Sprites && PS.Sprites.drawable(n);
  const bild = (n, x, y) => bildDa(n) && A.spr(n, x, y);

  // Daten
  const KEY = /^[A-Za-z0-9_:.~-]{1,64}\/[A-Za-z0-9_:.~-]{1,64}\/([a-z]{3,12})$/;
  function sanitize(d) {
    d = isObj(d) ? d : {};
    const out = { komplett: [], gespielt: 0 };
    for (const k of Array.isArray(d.komplett) ? d.komplett : []) {
      const m = typeof k === 'string' && KEY.exec(k);
      if (m && STILE.indexOf(m[1]) >= 0 && out.komplett.indexOf(k) < 0 && out.komplett.length < MAX) out.komplett.push(k);
    }
    const n = Number(d.gespielt);
    out.gespielt = isFinite(n) ? U.clamp(Math.floor(n), 0, 1e6) : 0;
    return out;
  }
  function daten(S) {
    const e = S.ext || (S.ext = {});
    if (!isObj(e[ID]) || !Array.isArray(e[ID].komplett)) e[ID] = sanitize(e[ID]);
    return e[ID];
  }

  // Stile
  function stilVon(type) {
    const t = typ(type);
    return t && STILE.indexOf(t.wohnstil) >= 0 ? t.wohnstil : null;
  }
  const istStilObj = (o) => !!o && !o.held && stilVon(o.type) !== null;
  function typen(stil) {
    const T = PS.R.types || {}, ord = (n) => T[n].catalog.order;
    return Object.keys(T).filter((n) => stilVon(n) && (!stil || stilVon(n) === stil)).sort((a, b) => ord(a) - ord(b));
  }
  /** Lieblingsstil einer Figur: fest aus ihrer id (ohne Zufall, ohne Speicher) */
  function lieblingsstil(c) {
    const s = c && typeof c.id === 'string' ? c.id : '';
    let h = 7;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return STILE[(h < 0 ? -h : h) % STILE.length];
  }
  function zimmerVon(o) {
    const L = PS.Loc.of(o), t = typ(o.type);
    return t ? L.roomAt(o.level, o.x + Math.floor(t.w / 2)) : null;
  }
  function inKomplett(S, o, stil) {
    const l = S._wohnstile, r = l && l.length ? zimmerVon(o) : null;
    if (!r) return false;
    for (let i = 0; i < l.length; i++) if (l[i].stil === stil && l[i].room === r.id && l[i].loc === ort(o)) return true;
    return false;
  }

  /** Zimmer neu zählen (S._wohnstile); neue komplette Stilzimmer einmal feiern. @returns {number} komplette */
  function pruefen(S) {
    const zaehl = {};
    for (const o of S.objects) {
      const stil = istStilObj(o) ? stilVon(o.type) : null, r = stil && zimmerVon(o);
      if (!r) continue;
      const loc = ort(o), key = loc + '/' + r.id + '/' + stil;
      (zaehl[key] || (zaehl[key] = { n: 0, loc, r, stil })).n++;
    }
    const l = S._wohnstile || (S._wohnstile = []), d = daten(S);
    l.length = 0;
    for (const key of Object.keys(zaehl)) {
      const z = zaehl[key], r = z.r;
      if (z.n < 3) continue;
      l.push({ loc: z.loc, room: r.id, x0: r.x0, x1: r.x1, y0: r.y0, stil: z.stil });
      if (d.komplett.indexOf(key) >= 0 || d.komplett.length >= MAX) continue;
      d.komplett.push(key);
      const cx = Math.round((r.x0 + r.x1) / 2);
      sfx(K('style_chime'), { at: z.loc });
      PS.Sim.puff(S, z.loc, 'sparkle', cx, r.y0 + 10, 12, { spread: Math.round((r.x1 - r.x0) / 3), vy: -8, life: 1.6 });
      PS.Sim.puff(S, z.loc, 'star', cx, r.y0 + 18, 3, { spread: 10, vy: -16, life: 1.4 });
      for (const c of S.chars) {
        if (ort(c) !== z.loc || c.level !== r.level || c.x < r.x0 || c.x >= r.x1) continue;
        PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
        if (c.mode === 'idle') PS.Sim.say(c, 'excited', 2);
      }
      PS.emit(K('komplett'), { S, loc: z.loc, room: r.id, stil: z.stil });
    }
    return l.length;
  }

  /** use.appeal der Stilmöbel: Lieblingsstil ×1,25, komplettes Stilzimmer ×1,2 */
  function reiz(S, c, o) {
    const stil = stilVon(o.type);
    return stil ? (lieblingsstil(c) === stil ? 1.25 : 1) * (inKomplett(S, o, stil) ? 1.2 : 1) : 1;
  }

  // ---------------------------------------------------------------------------
  // Rollenspiel: Hut oder Lutscher am Kopf (F: Rahmen der Figurenzeichnung, 02 §4.5)
  const GOLD = C.yellow, GOLD_D = U.mix(C.yellow, C.ink, 0.3), GOLD_L = '#fff3b0';
  const STROH = '#f2d27a', STROH_D = U.mix(STROH, C.ink, 0.28);
  const HELM = U.mix(C.glass, C.white, 0.3), HELM_D = U.mix(C.blue, C.white, 0.2);
  const hx = (F) => F.x - Math.floor(F.hw / 2);
  const HUETE = {
    schloss(F) {
      const x = hx(F) + 1, y = F.headTop - 4, w = F.hw - 2;
      R(x, y + 1, w, 2, GOLD); R(x, y + 3, w, 1, GOLD_D);
      P(x, y, GOLD); P(x + (w >> 1), y - 1, GOLD); P(x + w - 1, y, GOLD); P(x + (w >> 1), y + 1, C.red); P(x + 1, y + 1, GOLD_L);
    },
    wald(F) {
      const x = hx(F) - 1, y = F.headTop - 3, w = F.hw + 2;
      R(x, y + 1, w, 2, C.grassDark); R(x + 1, y, 2, 2, C.green); R(x + w - 3, y, 2, 2, C.green); R(x + (w >> 1) - 1, y - 1, 2, 2, C.grassLight);
      P(x + 3, y + 1, C.pink);
    },
    meer(F) {
      const x = hx(F), y = F.headTop - 4, w = F.hw;
      R(x - 1, y + 2, w + 2, 2, C.blue); R(x, y, w, 2, C.white); R(x + 1, y - 1, w - 2, 1, C.white); P(x + (w >> 1), y - 2, C.red);
    },
    weltraum(F) {   // Glasring um den Kopf, das Gesicht bleibt frei
      const x = hx(F) - 2, y = F.headTop - 3, w = F.hw + 4, h = F.hh + 4;
      R(x + 1, y, w - 2, 1, HELM_D); R(x, y + 1, 1, h - 2, HELM_D); R(x + w - 1, y + 1, 1, h - 2, HELM_D);
      R(x + 1, y + 1, 2, 1, HELM); P(x + 1, y + 2, C.white); R(x, y + h - 1, w, 1, C.greyDark);
    },
    bauernhaus(F) {
      const x = hx(F), y = F.headTop - 3, w = F.hw;
      R(x - 2, y + 2, w + 4, 1, STROH_D); R(x + 1, y - 1, w - 2, 3, STROH); R(x + 1, y + 1, w - 2, 1, C.red); P(x + 2, y - 1, C.white);
    },
    bonbon(F) {
      const x = F.handR.x, y = F.handR.y;
      R(x + 1, y - 4, 1, 5, C.white); R(x - 1, y - 9, 5, 5, C.pink); R(x, y - 8, 3, 3, C.white); P(x + 1, y - 7, C.purple);
    },
  };
  // HD: pose.<pose>.over.<k8|k9|k10> mit Pivot = linke obere Kopfecke; Lutscher pose.<pose>.over an der rechten Hand
  const HUT = {}, KLASSE = { 8: 'k8', 9: 'k9', 10: 'k10' };
  for (const stil of STILE) {
    HUT[stil] = {};
    for (const k of ['k8', 'k9', 'k10']) HUT[stil][k] = 'pose.' + K('spiel_' + stil) + '.over' + (stil === 'bonbon' ? '' : '.' + k);
  }
  function hut(stil, F) {
    const k = typeof F.k === 'string' && HUT[stil][F.k] ? F.k : KLASSE[F.hw];
    const n = k && HUT[stil][k];
    if (!n) return false;
    return stil === 'bonbon' ? bild(n, F.handR.x, F.handR.y) : bild(n, hx(F), F.headTop);
  }
  // Arme [links, rechts] im Takt (03 §3.1), feste Listen ohne Allokation
  const A00 = [0, 0], A11 = [1, 1], A01 = [0, 1], A10 = [1, 0];
  const takt = (t, f) => Math.floor(t * f) % 2;
  const ARME = {
    schloss: (t) => (takt(t, 1.5) ? A01 : A00), wald: (t) => (takt(t, 2) ? A11 : A00), meer: (t) => (takt(t, 2) ? A10 : A01),
    weltraum: () => A11, bauernhaus: (t) => (takt(t, 3) ? A01 : A10), bonbon: () => A01,
  };
  const FX = { schloss: ['sparkle', -28, -10], wald: ['leaf', -26, 4], meer: ['bubble', -16, -14], weltraum: ['star', -28, -12],
    bauernhaus: ['flower', -24, -14], bonbon: [K('bonbon'), -26, -20] };
  const KLANG = { schloss: K('castle_fanfare'), wald: 'bird', meer: K('ship_bell'), weltraum: K('space_beep'),
    bauernhaus: K('cuckoo'), bonbon: K('candy_pop') };
  const poses = {};
  for (const stil of STILE) {
    const f = FX[stil];
    poses[K('spiel_' + stil)] = {
      face: 'happy', arms: ARME[stil],
      bob: stil === 'weltraum' ? (t) => -takt(t, 2) : null,
      overlay(S, c, F) { if (!hut(stil, F)) HUETE[stil](F); },
      fx: { every: 1.3, run(S, c) {
        puff(S, c, f[0], c.x, c.y + f[1], 2, { spread: 6, vy: f[2], g: stil === 'wald' ? 10 : 0, life: 1.2 });
        if (U.chance(0.25)) sfx(KLANG[stil], { volume: 0.5, at: c });
      } },
    };
  }

  const actions = {
    [AKTION]: {
      band: 'wunsch', stages: ['kleinkind', 'kind', 'teen'], cooldown: 150,
      plan(S, c, ctx) {
        if (ctx.phase === 'nacht' || ctx.dl < 0.35) return null;
        const o = ctx.nearest(c, istStilObj, { free: false }), stil = o && stilVon(o.type);
        if (!stil) return null;
        return { score: 22 + (inKomplett(S, o, stil) ? 14 : 0) + (lieblingsstil(c) === stil ? 8 : 0), target: o.id };
      },
      run(S, c, plan) {
        const o = plan && PS.Sim.findObj(S, plan.target), stil = o && stilVon(o.type);
        if (!stil) return false;
        const t = typ(o.type), L = PS.Loc.of(o), m = o.x + Math.floor(t.w / 2);
        const x = L.clampX(o.level, m + (c.level === o.level && c.x < m ? -1 : 1) * (Math.floor(t.w / 2) + 6));
        return PS.Sim.walkTo(S, c, { loc: ort(o), level: o.level, x }, { action: AKTION, obj: o.id, stil });
      },
      arrive(S, c, goal) {
        const stil = goal && STILE.indexOf(goal.stil) >= 0 ? goal.stil : 'schloss', o = goal && PS.Sim.findObj(S, goal.obj);
        if (o) c.dir = o.x + Math.floor(typ(o.type).w / 2) >= c.x ? 1 : -1;
        // data.obj: ohne Objekt läuft das fx der Pose im Kern nicht (busy, 20-sim.js)
        PS.Sim.busy(S, c, { dur: 6, pose: K('spiel_' + stil), action: AKTION, data: o ? { stil, obj: o.id } : { stil } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        daten(S).gespielt++;
        PS.Sim.say(c, 'excited', 3);
        puff(S, c, 'star', c.x, c.y - 28, 3, { spread: 6, vy: -16, life: 1.2 });
        PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
      },
    },
  };

  // Partikel (≤ 3 Rechtecke); HD: p.wohnstile:bonbon.<Farbe>.<Takt>, p.wohnstile:falter.<0 gelb|1 rosa>.<Takt>,
  // p.wohnstile:perle (Pivot = Partikelpunkt, Halbpixel). Eine fremde p.color zeichnet weiter der Code.
  const BONBON = [C.pink, U.mix(C.green, C.white, 0.35), C.yellow, U.mix(C.purple, C.white, 0.2)];
  const FALTER = [C.yellow, C.pink];
  const P_BONBON = BONBON.map((c, i) => [0, 1].map((k) => 'p.' + K('bonbon') + '.' + i + '.' + k));
  const P_FALTER = FALTER.map((c, i) => [0, 1].map((k) => 'p.' + K('falter') + '.' + i + '.' + k));
  const P_PERLE = 'p.' + K('perle');
  const particles = {
    [K('bonbon')](A2, p, x, y) {
      const k = Math.floor(p.t * 6) % 2, i = p.color ? BONBON.indexOf(p.color) : Math.floor(p.seed * 4) % 4;
      if (i >= 0 && bild(P_BONBON[i][k], p.x, p.y)) return;
      const col = p.color || BONBON[i];
      A2.R(x - 1, y, 3, 2, col); A2.P(x - 2, y + k, col); A2.P(x + 2, y + 1 - k, col);
    },
    [K('falter')](A2, p, x, y) {
      const auf = Math.floor(p.t * 6) % 2, i = p.color ? FALTER.indexOf(p.color) : p.seed > 0.5 ? 0 : 1;
      if (i >= 0 && bild(P_FALTER[i][auf], p.x, p.y)) return;
      const col = p.color || FALTER[i];
      A2.R(x - 2, y - auf, 2, 2, col); A2.R(x + 1, y - auf, 2, 2, col); A2.P(x, y, C.inkSoft);
    },
    [K('perle')](A2, p, x, y) {
      if (bild(P_PERLE, p.x, p.y)) return;
      A2.R(x, y, 2, 2, C.white); A2.P(x, y, '#ffffff');
    },
  };

  // Töne (03 §4: weich, kurz; Höhepunkte ≤ 0,2)
  const tonfolge = (A2, c, d, t, p, v, fs, dt, o) => {
    let end = t;
    for (let i = 0; i < fs.length; i++) end = A2.T(c, d, t + i * dt, Object.assign({}, o, { f: fs[i] * p, v: o.v * v }));
    return end;
  };
  const sounds = {
    [K('castle_fanfare')]: (A2, c, d, t, p, v) => tonfolge(A2, c, d, t, p, v, [392, 523, 659], 0.12, { w: 'triangle', a: 0.01, h: 0.05, r: 0.2, v: 0.2 }),
    [K('style_chime')]: (A2, c, d, t, p, v) => tonfolge(A2, c, d, t, p, v, [523, 587, 659, 784, 880, 1047], 0.09, { a: 0.003, r: 0.35, v: 0.1 }),
    [K('shell_chime')]: (A2, c, d, t, p, v) => tonfolge(A2, c, d, t, p, v, [1568, 2093], 0.1, { a: 0.004, r: 0.55, v: 0.11, vib: [6, 10] }),
    [K('ship_bell')](A2, c, d, t, p, v) {
      A2.T(c, d, t, { f: 2280 * p, a: 0.002, r: 0.25, v: 0.05 * v });
      return tonfolge(A2, c, d, t, p, v, [880, 880], 0.22, { a: 0.003, r: 0.45, v: 0.15 });
    },
    [K('rocket_whoosh')](A2, c, d, t, p, v) {
      A2.T(c, d, t, { w: 'triangle', f: 170 * p, f2: 340 * p, gl: 0.5, a: 0.05, h: 0.1, r: 0.3, v: 0.12 * v });
      return A2.N(c, d, t, { f: 400 * p, f2: 2000 * p, gl: 0.6, q: 1.2, a: 0.08, h: 0.15, r: 0.35, v: 0.35 * v });
    },
    [K('space_beep')]: (A2, c, d, t, p, v) => tonfolge(A2, c, d, t, p, v, [880, 1320], 0.13, { a: 0.004, h: 0.04, r: 0.08, v: 0.12 }),
    [K('cuckoo')]: (A2, c, d, t, p, v) => tonfolge(A2, c, d, t, p, v, [784, 622], 0.26, { a: 0.02, h: 0.09, r: 0.15, v: 0.17 }),
    [K('stove_warm')](A2, c, d, t, p, v) {   // warmes Hauchen, kein Knistern
      A2.N(c, d, t, { ft: 'lowpass', f: 500 * p, f2: 300 * p, gl: 0.5, a: 0.15, h: 0.15, r: 0.35, v: 0.3 * v });
      return A2.T(c, d, t + 0.05, { w: 'triangle', f: 196 * p, a: 0.1, h: 0.1, r: 0.3, v: 0.08 * v });
    },
    [K('candy_pop')](A2, c, d, t, p, v) {
      A2.N(c, d, t, { f: 1800 * p, q: 2, a: 0.002, r: 0.03, v: 0.2 * v });
      return A2.T(c, d, t, { f: 420 * p, f2: 980 * p, gl: 0.08, a: 0.003, r: 0.12, v: 0.2 * v });
    },
  };

  // Render: Stil-Wimpel in kompletten Zimmern (bei den Wandsachen, nachts mit abgedunkelt)
  const WIMPEL = { schloss: [C.purple, GOLD], wald: [C.green, C.brown], meer: [C.blue, C.white],
    weltraum: [U.mix(C.blue, C.ink, 0.35), C.yellow], bauernhaus: [C.red, C.white], bonbon: [C.pink, U.mix(C.green, C.white, 0.4)] };
  function wimpel(A2, S, view) {
    const l = S._wohnstile;
    for (let i = 0; l && i < l.length; i++) {
      const k = l[i], w = WIMPEL[k.stil], x = k.x0 + 3, y = k.y0 + 1;
      if (k.loc !== view.loc || k.x1 < view.camX || k.x0 > view.camX + view.viewW) continue;
      if (bild(K('wimpel.' + k.stil), x, y)) continue;   // HD: wohnstile:wimpel.<stil>, Pivot = (x0 + 3, y0 + 1)
      R(x, y, 9, 1, C.woodDark); R(x + 1, y + 1, 7, 4, w[0]); R(x + 2, y + 5, 5, 1, w[0]); R(x + 3, y + 6, 3, 1, w[0]);
      P(x + 4, y + 7, w[0]); R(x + 3, y + 2, 3, 2, w[1]);
    }
  }
  // Nachts leuchten die eigenen Typen mit glow (03 §1.8). Entscheidung 9: Hat der Kern den Glanz-Durchgang für das
  // Typ-Feld glow, zeichnet er sie selbst und diese Schleife entfällt (Abfrage an den Namen im Kern anpassen).
  const kernGlanz = () => typeof PS.Render.glow === 'function' || PS.Z.GLOW != null;
  function glanz(A2, S, view) {
    if (!view.night || kernGlanz()) return;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i], t = typ(o.type);
      if (!t || !t.glow || !t.wohnstil || o.held || ort(o) !== view.loc) continue;
      const r = PS.Loc.of(o).objRect(o);
      if (r.x + t.w < view.camX || r.x > view.camX + view.viewW) continue;
      t.glow(Math.round(r.x), Math.round(r.y), t.w, t.h, o.state, S, o);
    }
    A.g().globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------
  // Werkzeug für die Stil-Dateien
  const KARO_D = U.mix(C.red, C.white, 0.1), KARO_M = U.mix(C.red, C.white, 0.55);
  const FORMEN = {};
  function form(s) {   // 'a0,4,2,30 b3,1' → { c: Farbnummern, n: [dx, dy, w, h …] }, einmal je Form
    const c = [], n = [];
    for (const teil of s.split(' ')) {
      const k = teil.charCodeAt(0), z = teil.slice(1).split(',').map(Number);
      c.push(k >= 97 ? k - 97 : k - 39);
      n.push(z[0], z[1], z.length > 2 ? z[2] : 1, z.length > 2 ? z[3] : 1);
    }
    return { c, n };
  }
  const werkzeug = {
    basis: { U, C, R, P, R2, P2, box: A.box, K, sfx, puff, L: PS.LAYER },
    bild, bildDa,
    /** Schritt i (0 … n−1) eines Takts mit f Schritten je Sekunde, wie die alten draw-Funktionen (S.time·f) */
    schritt: (S, f, n) => Math.floor((S && S.time > 0 ? S.time : 0) * f) % n,
    drei: (c) => [c, U.mix(c, C.ink, 0.3), U.mix(c, C.white, 0.35)],
    sfx, puff,
    boden: (o) => PS.Loc.of(o).floorY(o.level),
    vari: (s, n) => (((s.variant | 0) % n) + n) % n,
    weiter(o, n) { o.state.variant = (werkzeug.vari(o.state, n) + 1) % n; },

    F(x, y, s, pal) {
      const f = FORMEN[s] || (FORMEN[s] = form(s)), c = f.c, n = f.n;
      for (let i = 0, k = 0; i < c.length; i++, k += 4) R(x + n[k], y + n[k + 1], n[k + 2], n[k + 3], pal[c[i]]);
    },
    // Stilmöbel: innen, beweglich, Stil, Tags, Katalog (Stil-Nr, Platz k, Reiter, Münzen)
    typ: (stil, nr, k, group, price, tags, def) => Object.assign({ movable: true, place: 'innen', wohnstil: stil,
      tags: tags.concat([ID, 'stil:' + stil]), catalog: { group, order: 110 + nr * 10 + k, price } }, def),
    // Tipp: art wackeln|auf|an (Teilchen nur beim Einschalten), vol Zahl|Ton-Optionen, dx/dy ab r.x/r.y, opts.boden
    tipp: (art, ton, vol, teil, n, opts, dx, dy) => function (S, o, r) {
      const s = o.state;
      if (art === 'an') s.on = !s.on; else if (art === 'auf') s.open = 1.6; else s.wiggle = 1;
      sfx(ton, typeof vol === 'number' ? { volume: vol } : vol || undefined);
      if (art !== 'an' || s.on) {
        puff(S, o, teil, dx == null ? r.cx : r.x + dx, r.y + (dy || 0), n, opts.boden ? Object.assign({ floor: werkzeug.boden(o) - 1 }, opts) : opts);
      }
    },
    use: {   // wie die Gegenstücke im Grundhaus (02 §4.8: need/rate als Kurzform)
      bett2: () => ({ need: 'energy', rate: 6, dur: 0, pose: 'lie', slots: [14, 30], sitY: 9, appeal: reiz }),
      bett1: (slot) => ({ need: 'energy', rate: 7, dur: 0, pose: 'lie', slots: [slot], sitY: 8, appeal: reiz }),
      schrank: (slot) => ({ need: null, dur: 1.6, pose: 'hidden', slots: [slot], sfx: 'wardrobe', outfit: true, open: 1.4 }),
      regal: (slot) => ({ need: 'fun', rate: 7, dur: 6, pose: 'read', slots: [slot], appeal: reiz }),
      tisch: () => ({ need: 'hunger', rate: 11, dur: 6, pose: 'sit_eat', slots: [4, 36], sitY: 7, sfx: 'eat', appeal: reiz }),
      sofa: (slots, sitY) => ({ need: 'fun', rate: 7, dur: 8, pose: 'sit', slots, sitY, appeal: reiz }),
    },

    schein(x, y, w, col) { const g = A.g(); g.globalAlpha = 0.25; R(x, y, w, 20, col || C.lightWarm); g.globalAlpha = 1; },
    // HD-overlay: derselbe Lichtschein auf Halbpixel (x mit Wackeln), bleibt Code (Halbtransparenz, 04 §2.5)
    schein2(x, y, w, col) { const g = A.g(); g.globalAlpha = 0.25; R2(x, y, w, 20, col || C.lightWarm); g.globalAlpha = 1; },
    // Vichy-Karo: weiß, rote Streifen alle 4 px, dunkel an den Kreuzungen
    karo(x, y, w, h) {
      R(x, y, w, h, C.white);
      for (let i = 1; i < w; i += 4) R(x + i, y, Math.min(2, w - i), h, KARO_M);
      for (let j = 1; j < h; j += 4) {
        R(x, y + j, w, Math.min(2, h - j), KARO_M);
        for (let i = 1; i < w; i += 4) R(x + i, y + j, Math.min(2, w - i), Math.min(2, h - j), KARO_D);
      }
    },
  };

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Möbelstile',
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['wohnstile:wimpel'],
    requires: ['grundhaus'], optional: ['einrichten', 'gefuehle'], canDisable: true,
    poses, actions, particles, sounds,
    render: [{ id: K('wimpel'), z: PS.Z.WALL_OBJ, loc: null, draw: wimpel },
      { id: K('glanz'), z: PS.Z.NIGHT + 3, loc: null, draw: glanz }],
    // Zimmer alle 3 Spielsekunden zählen (Schleife nur hier, 02 §8); ein neues Stilmöbel gleich beim nächsten Mal
    tickSlow(S) { S._wohnstileN = ((S._wohnstileN | 0) + 1) % 3; if (!S._wohnstile || !S._wohnstileN) pruefen(S); },
    loaded(S) { pruefen(S); },
    on: { objectAdded(e) { if (stilVon(e.o.type)) e.S._wohnstile = null; } },
    save: { sanitize },
    api: {
      STILE: STILE.slice(), stile: () => STILE.slice(),
      stilVon, typen, lieblingsstil, pruefen, reiz, daten, werkzeug,
      /** komplette Stilzimmer [{ loc, room, stil }] */
      komplett: (S) => (S._wohnstile || []).map((k) => ({ loc: k.loc, room: k.room, stil: k.stil })),
    },
  });
})(globalThis.PS = globalThis.PS || {});
