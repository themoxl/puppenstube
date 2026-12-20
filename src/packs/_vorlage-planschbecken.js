// Pack „Planschbecken“ – Vorlage für neue Packs (02 §10). Wegen des Unterstrichs wird die Datei nicht gebaut,
// ihr Test (test/packs/_vorlage-planschbecken.test.js) läuft aber immer mit. So bleibt die Vorlage gültig,
// wenn sich die API weiterentwickelt. Benutzen: kopieren nach src/packs/NN-<id>.js, ID/TYP umbenennen.
//
// Tut: Wasserbecken für draußen. Kinder planschen (Spaß, etwas Sauberkeit); Wasser wird weniger,
//      Antippen oder Erwachsene füllen es auf; im Winter ist es leer (abschaltbar).
// Bietet: Ereignis 'planschbecken:regenbogen'; api.auffuellen(S, o).
// Nutzt: dayStart, PS.Cal.season, PS.Env.weather, PS.Feelings (optional), PS.Settings, PS.Sim.walkTo/busy.
// Echte Nutzung: Pack wasserspass (15) baut danach seinen Typ 'wasserspass:becken' (01).
// Stil (03): Farben aus PS.C bzw. gemischt, Umriss über box(), Licht von links oben, höchstens 60 Rechtecke;
//      kein Text, kein Zufall beim Zeichnen.
// Offene Kern-Wünsche: keine.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'planschbecken', TYP = ID + ':becken';                      // Typen immer <packId>:<kurzname>
  const POSE = ID + ':planschen', TROPFEN = ID + ':tropfen';
  const PLATSCH = ID + ':pool_splash', FUELLEN = ID + ':pool_fill';    // Töne englisch, thema_ding (03 §4.3)
  const WASSER = U.mix(C.glass, C.blue, 0.35);   // einmal berechnet, nicht pro Frame

  function auffuellen(S, o) {
    o.state.wasser = 1;
    PS.Sim.sfx(FUELLEN, { at: o });
    const r = PS.Loc.of(o).objRect(o);
    PS.Sim.puff(S, o.loc, TROPFEN, r.x + r.w / 2, r.y, 8, { spread: 10, vy: -40, g: 160, life: 0.9, floor: r.y + r.h });
  }

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Planschbecken', canDisable: true,
    requires: ['grundhaus'], optional: ['wetter'],   // grundhaus: Ort 'zuhause' und Pose 'wash'

    types: {
      [TYP]: {
        w: 30, h: 9, movable: true, layer: PS.LAYER.SMALL, place: 'aussen',
        state: { wasser: 1 }, persist: ['wasser'], tags: ['wasser'],
        catalog: { group: 'draussen', order: 40, price: 6 },           // KW10: Preis in Münzen (ohne geld gratis)
        draw(x, y, w, h, s, S) {
          const A = PS.Art;
          A.box(x, y + 2, w, h - 2, C.blue);                          // Rand mit Umriss
          A.R(x + 2, y + 3, w - 4, 1, '#88bdf0');                      // Lichtkante
          const wy = y + 4 + Math.round((1 - s.wasser) * 2);
          if (s.wasser > 0.05) A.R(x + 2, wy, w - 4, y + h - 1 - wy, WASSER);
          if (s.wiggle > 0) A.P(x + 8 + Math.round(Math.sin(S.time * 20) * 3), wy, C.white);
          A.R(x + w - 8, y + 1, 3, 2, C.yellow); A.P(x + w - 6, y, C.yellow); A.P(x + w - 5, y + 1, C.orange);  // Ente
        },
        tap(S, o, r) {
          if (o.state.wasser < 0.3) return auffuellen(S, o);
          o.state.wiggle = 1;
          PS.Sim.sfx(PLATSCH, { at: o });
          PS.Sim.puff(S, o.loc, TROPFEN, r.cx, r.y + 2, 6, { spread: 10, vy: -40, g: 160, life: 0.9, floor: r.y + r.h });
        },
        use: {
          ads: { fun: 13, hygiene: 3 }, dur: 7, pose: POSE, slots: [9, 21], sitY: 2,
          stages: ['kleinkind', 'kind', 'teen'], sfx: PLATSCH,
          appeal(S) {   // Sommer lockt, Regen nicht; ohne Wetter-Pack ist es immer 'klar'
            return (PS.Cal.season(S) === 'sommer' ? 1.6 : 1) * (PS.Env.weather(S) === 'regen' ? 0.3 : 1);
          },
          rateMod(S, c, o) { return o.state.wasser > 0.2 ? 1 : 0.3; },
          end(S, c, o, interrupted) {
            o.state.wasser = Math.max(0, o.state.wasser - 0.15);
            if (interrupted) return;
            const d = S.ext[ID];
            d.platscher++;
            PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });   // ohne gefuehle: tut nichts
            if (d.platscher % 10 === 0) {
              PS.Sim.puff(S, o.loc, 'sparkle', c.x, c.y - 20, 12, { spread: 14, color: C.yellow });
              PS.emit(ID + ':regenbogen', { S, o, c });
            }
          },
        },
      },
    },

    placements: [
      { id: TYP, type: TYP, loc: 'zuhause', level: 0, x: 4, ifFree: true },          // Garten ist voll → meist Kiste
      { id: ID + ':park', type: TYP, loc: 'spielplatz', level: 0, x: 120 },          // nur falls der Ort existiert
    ],

    poses: {
      [POSE]: {
        sitting: true, behind: true, face: 'happy',
        arms(t) { const a = Math.floor(t * 4) % 2; return [a, 1 - a]; },
        fx: { every: 1.1, run(S, c, o) {
          PS.Sim.puff(S, o.loc, TROPFEN, c.x, c.y - 8, 3, { vy: -30, g: 160, life: 0.8, floor: c.y });
          if (U.chance(0.4)) PS.Sim.sfx(PLATSCH, { volume: 0.6, at: c });
        } },
      },
    },

    particles: { [TROPFEN](A, p, x, y) { A.R(x, y, 1, 2, '#88bdf0'); } },

    sounds: {
      [PLATSCH](A, c, d, t, p, v) {
        A.N(c, d, t, { ft: 'bandpass', f: 1400 * p, q: 0.8, a: 0.004, r: 0.18, v: 0.7 * v });
        return A.T(c, d, t + 0.02, { f: 500 * p, f2: 250 * p, gl: 0.1, a: 0.003, r: 0.1, v: 0.2 * v });
      },
      [FUELLEN](A, c, d, t, p, v) {
        return A.N(c, d, t, { ft: 'lowpass', f: 900 * p, a: 0.15, h: 0.6, r: 0.4, v: 0.5 * v });
      },
    },

    actions: {
      [ID + ':auffuellen']: {   // Erwachsene füllen ein leeres Becken auf
        band: 'routine', stages: ['teen', 'erwachsen', 'senior'], cooldown: 60,
        plan(S, c, ctx) {
          if (ctx.dl < 0.5 || PS.Cal.season(S) === 'winter') return null;
          const o = ctx.nearest(c, (x) => x.type === TYP && x.state.wasser < 0.3, { free: false });
          return o ? { score: 35, target: o.id } : null;
        },
        run(S, c, plan) {
          return PS.Sim.walkTo(S, c, PS.Sim.findObj(S, plan.target), { action: ID + ':auffuellen', obj: plan.target });
        },
        arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 2.5, pose: 'wash', action: ID + ':auffuellen', data: { obj: goal.obj } }); },
        done(S, c, data, interrupted) {
          const o = PS.Sim.findObj(S, data.obj);
          if (o && !interrupted) auffuellen(S, o);
        },
      },
    },

    on: {
      dayStart(e) {   // im Winter leer (Elterneinstellung)
        if (PS.Cal.season(e.S) !== 'winter' || !PS.Settings.get(ID, 'winterLeer')) return;
        for (const o of e.S.objects) if (o.type === TYP) o.state.wasser = 0;
      },
    },

    ui: { settings: { winterLeer: { label: 'Planschbecken im Winter leer', type: 'toggle', default: true } } },

    save: {
      sanitize(d) {   // auch Initialisierer: d ist bei neuem Spiel undefined
        d = d && typeof d === 'object' ? d : {};
        const n = Number(d.platscher);
        return { platscher: isFinite(n) ? U.clamp(Math.floor(n), 0, 1e6) : 0 };
      },
    },

    api: { auffuellen },
  });
})(globalThis.PS = globalThis.PS || {});
