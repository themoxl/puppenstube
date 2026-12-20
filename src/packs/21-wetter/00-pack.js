// Pack „wetter“ – Sonne, Regen, Schnee (plan/01 Block 11, Welle 1b). Einziger Schreiber von PS.Env (02 §4.13).
// Tut: Wochenplan je Jahreszeit, „schlechtes“ Wetter höchstens einen halben Tag, Themenfarben je Jahreszeit
//   (Überblendung 3 s), Pfützen und Schneedecke, Regenbogen nach dem Regen, Regen-/Winter-/Sommersachen draußen.
//   Das Kind macht Wetter: Wolke (Regen/Schnee ↔ Sonne), Wetterhäuschen (nächstes Wetter). Dateien: 10-himmel
//   (Render-Hooks), 20-dinge (Typen, Posen, Aktionen, Kleidung), 30-toene (Klänge, Loops).
// Daten: S.ext.wetter {art, staerke, bis, pfuetze, schnee, bogen, saison, woche{start, plan[7]}, marken},
//   c.ext.wetter {k, f}, Laufzeit S._wetter.
// Bietet api: wetter, setzen, naechstes, regenbogen, bogenSichtbar, markiere, bildchen, woche, kleidung,
//   pfuetzen, schneedecke, farben, KINDS; Ereignisse 'wetter:wechsel' {S, art, prev}, 'wetter:regenbogen' {S, loc},
//   'wetter:schneemann' {S, o, c, loc} (Schneemann fertig gebaut; c fehlt, wenn das Kind ihn antippt).
// Nutzt: dayStart, seasonChange, PS.Cal, PS.Env, PS.Theme, PS.World, PS.Feelings (ohne gefuehle still).
// Kern-Wünsche: Tag/Nacht weich überblenden (toggleDay); ifFree für Wanddinge nur gegen Wanddinge gleicher Höhe
//   (K3 Nr. 1, Kernpflege): bis dahin entfallen Häuschen, Kalender und Wolke als Startplatz (Kiste geht).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'wetter';
  const KINDS = ['klar', 'wolkig', 'regen', 'schnee', 'wind'];      // nie Gewitter
  const BAD = { regen: 1, schnee: 1, wind: 1 };
  const HALF_DAY = 240;
  const TEMP = { fruehling: 13, sommer: 24, herbst: 11, winter: -1 };
  const TEMP_ART = { klar: 2, wolkig: 0, regen: -2, schnee: -4, wind: -1 };
  const PLAN = {
    fruehling: [['klar', 4], ['wolkig', 3], ['regen', 3], ['wind', 1]],
    sommer: [['klar', 7], ['wolkig', 2], ['regen', 1]],
    herbst: [['klar', 2], ['wolkig', 3], ['regen', 3], ['wind', 3]],
    winter: [['klar', 2], ['wolkig', 3], ['schnee', 5]],
  };
  const THEMES = {
    fruehling: { gras: '#86d463', grasDunkel: '#62b34c', grasHell: '#aee58a', laub: '#86d463', laubDunkel: '#5aa845', laubHell: '#b7ec93' },
    sommer: { gras: C.grass, grasDunkel: C.grassDark, grasHell: C.grassLight, laub: '#5fb24a', laubDunkel: '#468f38', laubHell: '#86cf62' },
    herbst: { gras: '#a9b95c', grasDunkel: '#879845', grasHell: '#c7cf7c', laub: '#e8a33c', laubDunkel: '#c9762e', laubHell: '#f2c14e' },
    winter: { gras: '#a9c4a0', grasDunkel: '#8aa886', grasHell: '#cddcc8', laub: '#a7bfb0', laubDunkel: '#87a191', laubHell: '#c9dad0', himmelOben: '#a6d8f2', himmelUnten: '#e6f4fb' },
  };
  const SKY = { himmelOben: C.skyDayTop, himmelUnten: C.skyDayBot };
  const STEPS = 12, FADE = 3, MAX_MARKEN = 40, PFUETZE = ID + ':pfuetze';

  const now = (S) => PS.Sim.gameNow(S);
  const isNum = (n) => typeof n === 'number' && isFinite(n);
  const D = (S) => S.ext[ID];                   // Pack-Daten (der Kern legt sie über save.sanitize an)
  // Laufzeit (nie gespeichert): weich angenäherte Stärken fürs Zeichnen, Überblendung, Loop
  function sicht(S) {
    return S._wetter || (S._wetter = { wolken: 0, regen: 0, schnee: 0, wind: 0, bogen: 0, fadeA: null, fadeB: null,
      fadeT: -1, fadeStep: -1, loop: null, sfxT: 0, regenSeit: 0, init: false });
  }
  const temperatur = (S, art) => {
    const t = (TEMP[PS.Cal.season(S)] || 15) + (TEMP_ART[art] || 0);
    return art === 'schnee' ? Math.min(t, 0) : art === 'regen' ? Math.max(t, 3) : t;
  };
  function publish(S) {
    const d = D(S);
    PS.Env.setWeather(S, d.art, d.art === 'klar' ? 0 : d.staerke, temperatur(S, d.art));
  }

  function gewichtet(list) {
    let sum = 0;
    for (const e of list) sum += e[1];
    let r = U.rand(0, sum);
    for (const e of list) { r -= e[1]; if (r <= 0) return e[0]; }
    return list[0][0];
  }
  // Wochenplan Montag..Sonntag (Wandkalender, Uhr); der erste Tag eines neuen Spiels ist sonnig
  function planeWoche(S, d) {
    const day = S.day || 0, start = day - PS.Cal.weekday(S);
    if (d.woche && d.woche.start === start) return;
    const plan = [];
    for (let i = 0; i < 7; i++) plan.push(gewichtet(PLAN[PS.Cal.season({ day: start + i, seasonOffset: S.seasonOffset || 0 })] || PLAN.sommer));
    if (day === 0) plan[PS.Cal.weekday(S)] = 'klar';
    d.woche = { start, plan };
  }
  const passt = (art, season) => (PLAN[season] || PLAN.sommer).some((e) => e[0] === art);
  // Neue Jahreszeit mitten in der Woche (Tageswechsel, „Jahreszeiten wie draußen“ beim Laden, seasonOffset): heute und
  // die restlichen Tage, deren Wetter nicht zur Jahreszeit passt, neu planen; passt das laufende Wetter nicht mehr
  // (Regen im Winter, Schnee im Frühling), wechselt es gleich zum neuen Plan. Vergangene Tage bleiben. Beim
  // Tageswechsel (wetterLassen) setzt dayStart das Wetter selbst nach dem Plan.
  function neuPlanen(S, d, wetterLassen) {
    planeWoche(S, d);
    const heute = PS.Cal.weekday(S), off = S.seasonOffset || 0;
    for (let i = heute; i < 7; i++) {
      const season = PS.Cal.season({ day: d.woche.start + i, seasonOffset: off });
      if (!passt(d.woche.plan[i], season)) d.woche.plan[i] = gewichtet(PLAN[season] || PLAN.sommer);
    }
    if (!wetterLassen && PS.Settings.get(ID, 'automatisch') !== false && !passt(d.art, PS.Cal.season(S))) {
      setzen(S, d.woche.plan[heute], { staerke: 0.6 });
    }
  }

  /** Wetter setzen; opts {staerke, dauer}. Schlechtes Wetter endet nach höchstens HALF_DAY. */
  function setzen(S, art, opts) {
    if (KINDS.indexOf(art) < 0) return false;
    opts = opts || {};
    const d = D(S), t = now(S), prev = d.art;
    d.art = art;
    d.staerke = art === 'klar' ? 0 : U.clamp(isNum(opts.staerke) ? opts.staerke : 0.75, 0.2, 1);
    const dauer = isNum(opts.dauer) ? opts.dauer : art === 'wolkig' ? U.rand(60, 150) : U.rand(150, HALF_DAY);
    d.bis = art === 'klar' ? 0 : t + U.clamp(dauer, 10, HALF_DAY);
    if (prev === 'regen' && art !== 'regen' && art !== 'schnee') regenbogen(S, 60);
    const i = d.woche ? (S.day || 0) - d.woche.start : -1;
    if (i >= 0 && i < 7) d.woche.plan[i] = art;
    publish(S);
    if (prev !== art) PS.emit(ID + ':wechsel', { S, art, prev });
    return true;
  }
  function naechstes(S) {
    const art = KINDS[(KINDS.indexOf(D(S).art) + 1) % KINDS.length];
    setzen(S, art, { staerke: 0.8 });
    return art;
  }
  function regenbogen(S, sek) {
    const d = D(S), until = now(S) + U.clamp(isNum(sek) ? sek : 40, 5, 120);
    if (until > d.bogen) d.bogen = until;
    PS.emit(ID + ':regenbogen', { S, loc: PS.Loc.home });
    return true;
  }

  // Kalender-Bildchen anderer Packs: Spieltag → Icon-Name (null löscht)
  function markiere(S, tag, bild) {
    if (!Number.isInteger(tag) || tag < 0) return false;
    const d = D(S);
    if (bild == null) { delete d.marken[tag]; return true; }
    if (typeof bild !== 'string' || !bild || bild.length > 60) return false;
    d.marken[tag] = bild;
    const keys = Object.keys(d.marken).sort((a, b) => a - b);
    for (let i = 0; i < keys.length - MAX_MARKEN; i++) delete d.marken[keys[i]];
    return true;
  }
  /** laufende Woche: [{ tag, wochentag, wetter, bild, heute }] × 7 */
  function woche(S) {
    const d = D(S), out = [];
    planeWoche(S, d);
    for (let i = 0; i < 7; i++) {
      const tag = d.woche.start + i;
      out.push({ tag, wochentag: i, wetter: d.woche.plan[i], bild: d.marken[tag] || null, heute: tag === (S.day || 0) });
    }
    return out;
  }

  // Kleidung: draußen bei Regen Regenjacke, bei Schnee oder Kälte Wintersachen, im Sommer Sonnenhut
  function draussen(c) {
    const L = PS.Loc.of(c);
    return !!(L && L.sky !== false && L.isOutdoor(c.x, c.y - 12));
  }
  function kleidung(S, c) {
    if (!c || PS.Settings.get(ID, 'kleidung') === false || !draussen(c)) return null;
    const art = PS.Env.weather(S);
    if (art === 'regen') return 'regen';
    if (art === 'schnee' || PS.Env.temp(S) < 3) return 'winter';
    return art === 'klar' && PS.Cal.season(S) === 'sommer' && PS.Cal.daylight(S) > 0.5 ? 'sonne' : null;
  }
  function umziehen(S, v) {
    for (const c of S.chars) {
      if (c.mode === 'held' || c.mode === 'fall' || c.mode === 'travel') continue;
      const want = kleidung(S, c), e = c.ext && c.ext[ID];
      if (want === (e && typeof e.k === 'string' ? e.k : null)) continue;
      let f = 0;
      for (const ch of String(c.id)) f = (f * 31 + ch.charCodeAt(0)) % 997;
      (c.ext || (c.ext = {}))[ID] = { k: want, f: f % 4 };   // Startfamilie hat (noch) kein c.ext
      const loc = PS.Sim.locOf(c);
      if (!want || !PS.Sim.isVisible(S, loc)) continue;
      PS.Sim.puff(S, loc, 'sparkle', c.x, c.y - 14, 6, { spread: 7, color: want === 'regen' ? C.yellow : want === 'winter' ? C.white : C.orange });
      if (S.time - v.sfxT > 2.5) { v.sfxT = S.time; PS.Sim.sfx('wardrobe', { volume: 0.35, pitch: 1.2 }); }
    }
  }

  // Pfützen als Objekte (antippen, hineinspringen); sie trocknen in der Sonne wieder weg. Der Garten ist voll:
  // eine Pfütze darf flach unter Schaukel und Baum liegen (dort ist der Boden frei), nie unter anderen Dingen.
  const OFFEN = ['schaukel', 'baum'];
  function pfuetzePasst(S, L, x) {
    const fy = L.floorY(0);
    if (!L.isOutdoor(x, fy - 4) || !L.isOutdoor(x + 20, fy - 4)) return false;
    for (const o of S.objects) {
      const t = PS.R.types[o.type];
      if (o.loc !== L.id || o.level || o.held || !t || t.wall || t.ceiling) continue;
      const rand = o.type === PFUETZE ? 8 : 0;   // zwei Pfützen mit Abstand
      if (o.x >= x + 20 + rand || o.x + t.w + rand <= x) continue;
      if (o.type === PFUETZE || !OFFEN.some((g) => PS.World.hasTag(o, g))) return false;
    }
    return true;
  }
  function pfuetzenPflegen(S, d) {
    let n = 0;
    for (const o of S.objects) if (o.type === PFUETZE) n++;
    const loc = PS.Loc.home, L = PS.Loc.get(loc);
    if (d.pfuetze > 0.3 && n < 2 && L) {
      let x = -1;
      for (const o of S.objects) {   // am liebsten mittig unter Schaukel oder Baum
        const t = PS.R.types[o.type], cx = t ? Math.round(o.x + t.w / 2 - 10) : -1;
        if (x < 0 && o.loc === loc && OFFEN.some((g) => PS.World.hasTag(o, g)) && pfuetzePasst(S, L, cx)) x = cx;
      }
      for (let cx = 2; cx < L.width - 22 && x < 0; cx += 3) if (pfuetzePasst(S, L, cx)) x = cx;
      if (x >= 0) PS.World.addObject(S, { type: PFUETZE, loc, level: 0, x });
    } else if (d.pfuetze < 0.04 && n) {
      for (let i = S.objects.length - 1; i >= 0; i--) {
        const o = S.objects[i];
        if (o.type !== PFUETZE || (o.occ && o.occ.some(Boolean))) continue;
        PS.Sim.puff(S, o.loc || loc, 'sparkle', o.x + 10, PS.Loc.of(o).objRect(o).y, 3, { spread: 6 });
        PS.World.removeObject(S, o.id);
      }
    }
  }

  // Jahreszeit: Themenfarben in STEPS Stufen überblenden (Paletten einmal berechnet)
  const fadeCache = {};
  function palette(a, b, step) {
    const key = a + b + step;
    if (fadeCache[key]) return fadeCache[key];
    const A = THEMES[a] || THEMES.sommer, B = THEMES[b] || THEMES.sommer, out = {};
    for (const k of PS.Theme.KEYS || []) {
      const ca = A[k] || SKY[k], cb = B[k] || SKY[k];
      if (ca && cb) out[k] = U.mix(ca, cb, step / STEPS);
    }
    return (fadeCache[key] = out);
  }
  function saisonWechsel(S, neu, sanft, wetterLassen) {
    const d = D(S), v = sicht(S), alt = d.saison;
    d.saison = neu;
    if (alt && alt !== neu) neuPlanen(S, d, wetterLassen);
    publish(S);
    if (!sanft || !alt || alt === neu) { v.fadeT = -1; PS.Theme.set(ID, palette(neu, neu, STEPS)); return; }
    v.fadeA = alt; v.fadeB = neu; v.fadeT = 0; v.fadeStep = -1;
    if (PS.Sim.isVisible(S, PS.Loc.home)) PS.Sim.sfx('sparkle', { volume: 0.5 });
  }

  // Ticks: tick nähert die Sicht an (ohne Allokation), tickSlow (1 Hz) rechnet das Wetter
  function tick(S, dt, realDt) {
    const v = sicht(S), rdt = isNum(realDt) ? realDt : dt;
    const art = PS.Env.weather(S), k = PS.Env.intensity(S) || (art === 'klar' ? 0 : 0.6), s = 0.5 + 0.5 * k;
    const tw = art === 'wolkig' ? 0.6 * s : art === 'regen' ? 0.85 * s : art === 'schnee' ? 0.75 * s : art === 'wind' ? 0.35 * s : 0;
    const tn = art === 'wind' ? s : art === 'regen' || art === 'schnee' ? 0.15 : 0;
    const d = S.ext && S.ext[ID];
    const tb = d && d.bogen > now(S) && art !== 'regen' && art !== 'schnee' ? 1 : 0;
    const tr = art === 'regen' ? k : 0, ts = art === 'schnee' ? k : 0, st = rdt * 0.4;   // Lichtschutz: ≥ 2,5 s
    if (!v.init) { v.wolken = tw; v.regen = tr; v.schnee = ts; v.wind = tn; v.bogen = tb; v.init = true; }
    v.wolken = U.approach(v.wolken, tw, st);
    v.regen = U.approach(v.regen, tr, st);
    v.schnee = U.approach(v.schnee, ts, st);
    v.wind = U.approach(v.wind, tn, st);
    v.bogen = U.approach(v.bogen, tb, rdt * 0.3);
    if (v.fadeT >= 0) {
      v.fadeT += rdt;
      const step = Math.min(STEPS, Math.floor((v.fadeT / FADE) * STEPS));
      if (step !== v.fadeStep) { v.fadeStep = step; PS.Theme.set(ID, palette(v.fadeA, v.fadeB, step)); }
      if (step >= STEPS) v.fadeT = -1;
    }
  }

  function tickSlow(S) {
    const d = D(S), v = sicht(S), t = now(S), sek = Math.floor(t);
    if (d.bis && t >= d.bis) {
      if (BAD[d.art]) setzen(S, 'wolkig', { staerke: 0.5, dauer: U.rand(40, 90) });
      else setzen(S, 'klar');
    } else if (d.art === 'klar' && PS.Settings.get(ID, 'automatisch') !== false && PS.Cal.daylight(S) > 0.5 && U.chance(1 / 500)) {
      setzen(S, 'wolkig', { staerke: 0.5, dauer: U.rand(40, 100) });
    }
    if (d.art === 'regen') d.pfuetze = Math.min(1, d.pfuetze + 0.015 * d.staerke);
    else d.pfuetze = Math.max(0, d.pfuetze - (d.art === 'klar' ? 0.005 : 0.0025));
    if (d.art === 'schnee') d.schnee = Math.min(1, d.schnee + 0.012 * d.staerke);
    else d.schnee = Math.max(0, d.schnee - (PS.Env.temp(S) > 3 ? 0.004 : 0.0007));
    if (sek % 5 === 0) pfuetzenPflegen(S, d);
    publish(S);                                 // auch Temperatur nach Jahreszeitwechsel (setWeather prüft selbst)
    const want = d.art === 'regen' ? ID + ':rain_soft' : d.art === 'wind' ? ID + ':wind_soft' : null;
    if (want !== v.loop) {
      if (v.loop) PS.Sim.loop(v.loop, false);
      if (want) PS.Sim.loop(want, true);
      v.loop = want;
    }
    if (sek % 2 === 0) umziehen(S, v);
    v.regenSeit = d.art === 'regen' ? v.regenSeit || t : 0;     // langer Regen drinnen: leicht gelangweilt
    if (v.regenSeit && t - v.regenSeit > 120 && sek % 60 === 0) {
      for (const c of S.chars) if (c.needs && c.needs.fun < 50 && !draussen(c)) PS.Feelings.cause(S, c, 'gelangweilt', { staerke: 1, quelle: ID });
    }
    const season = PS.Cal.season(S);
    if (d.saison !== season) saisonWechsel(S, season, true);
  }

  // Spielstand (auch Initialisierer: raw undefined)
  function sanitize(raw, fromVersion, S) {
    const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const num = (n, a, b, def) => (isNum(n) ? U.clamp(n, a, b) : def);
    const art = KINDS.indexOf(r.art) >= 0 ? r.art : 'klar', klar = art === 'klar';
    const out = { art, staerke: klar ? 0 : num(r.staerke, 0.2, 1, 0.6), bis: klar ? 0 : num(r.bis, 0, 1e12, 0),
      pfuetze: num(r.pfuetze, 0, 1, 0), schnee: num(r.schnee, 0, 1, 0), bogen: num(r.bogen, 0, 1e12, 0),
      saison: (PS.Cal.SEASONS || []).indexOf(r.saison) >= 0 ? r.saison : null, woche: null, marken: {} };
    const w = r.woche;
    if (w && Number.isInteger(w.start) && Array.isArray(w.plan) && w.plan.length === 7 && w.plan.every((k) => KINDS.indexOf(k) >= 0)) {
      out.woche = { start: w.start, plan: w.plan.slice() };
    }
    const m = r.marken && typeof r.marken === 'object' && !Array.isArray(r.marken) ? r.marken : {};
    let n = 0;
    for (const k of Object.keys(m)) {
      if (n < MAX_MARKEN && /^\d{1,7}$/.test(k) && typeof m[k] === 'string' && m[k] && m[k].length <= 60) { out.marken[k] = m[k]; n++; }
    }
    return out;
  }

  function start(S, neu) {
    const d = D(S);
    planeWoche(S, d);
    if (neu) setzen(S, d.woche.plan[PS.Cal.weekday(S)], { staerke: 0.6 });
    else publish(S);
    saisonWechsel(S, PS.Cal.season(S), false);
    sicht(S).init = false;
  }

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Wetter und Jahreszeiten',
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['wetter:decke', 'wetter:regenbogen', 'wetter:schmetterling', 'wetter:schmuck', 'wetter:wind'],
    requires: ['grundhaus'], optional: ['gefuehle', 'charakter', 'uhr'], canDisable: true,
    tick, tickSlow,
    newGame(S) { start(S, true); },
    added(S) { start(S, true); },
    loaded(S) { start(S, false); },
    on: {
      dayStart(e) {
        const S = e.S, d = D(S);
        planeWoche(S, d);
        for (const k of Object.keys(d.marken)) if (+k < (S.day || 0) - 7) delete d.marken[k];
        if (d.saison !== PS.Cal.season(S)) saisonWechsel(S, PS.Cal.season(S), true, true);
        const art = d.woche.plan[PS.Cal.weekday(S)];
        if (PS.Settings.get(ID, 'automatisch') !== false && art !== d.art) setzen(S, art, { staerke: U.rand(0.5, 1) });
      },
      seasonChange(e) { saisonWechsel(e.S, e.season, true); },
    },
    ui: {
      settings: {
        automatisch: { label: 'Wetter wechselt von selbst', type: 'toggle', default: true },
        kleidung: { label: 'Regen- und Wintersachen automatisch anziehen', type: 'toggle', default: true },
        teilchen: { label: 'Regen und Schnee', type: 'choice', choices: [['normal', 'Normal'], ['sparsam', 'Sparsam']], default: 'normal' },
      },
      parentMenu: [{ id: ID + ':sonne', label: 'Sonne scheinen lassen', order: 60, run(S) { setzen(S, 'klar'); return 'Die Sonne scheint.'; } }],
    },
    save: { sanitize },
    api: {
      KINDS: KINDS.slice(), setzen, naechstes, regenbogen, markiere, woche, kleidung,
      wetter: (S) => D(S).art,
      bildchen: (S, tag) => D(S).marken[tag] || null,
      bogenSichtbar: (S) => D(S).bogen > now(S),
      pfuetzen: (S) => D(S).pfuetze,                 // Nässe 0..1
      schneedecke: (S) => D(S).schnee,               // 0..1
      farben: (season) => Object.assign({}, THEMES[season] || {}),
    },
  });
})(globalThis.PS = globalThis.PS || {});
