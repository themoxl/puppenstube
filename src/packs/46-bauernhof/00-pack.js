// Pack „Ponyhof & Hühnerstall“ (bauernhof, 01 §3 Nr. 34). Ordner-Pack, diese Datei registriert das Pack.
//
// Tut: neuer Ort 'bauernhof' (der Hof, 600 px) mit Scheune samt Heuboden (Ebene 1, Leiter), Hühnerstall mit Auslauf,
//      Ponykoppel, Weide, Matschpfütze, Traktor und Hofladen. Tiere sind Objekte (keine pets, 02 §4.11):
//      Pony (bürsten, füttern, Schleife flechten, reiten – Durchwechseln), Kuh (melken), Schaf (scheren,
//      Wolle wächst nach), Schwein (streicheln, suhlt sich in der Pfütze), Hühner (Körner streuen, legen
//      Eier), Küken (schlüpfen morgens ab und zu, folgen der Henne, werden zu Hühnern).
//      Eier, Milch und Wolle wandern als Hand-Dinge in den Hofladen und werden dort verkauft (sanftes Geld).
//      Erwachsene holen Eier, füttern morgens, verkaufen; Familien fahren ab und zu von selbst auf den Hof.
// Dateien: 00-pack.js (Registrierung, Klänge, Partikel, Spielstand, API, Ausflug), 10-tiere.js (Tiere),
//          20-hof.js (Stall, Laden, Pfütze, Heu, Traktor, Laterne, Hand-Dinge, Hof-Aktionen),
//          30-ort.js (Ort 'bauernhof': Geometrie, Kulisse, Nachtschein).
// Bietet: PS.Packs.api('bauernhof') = { ORT, laden(S), liefern(S, art, n), nehmen(S, art, n),
//          eierImStall(S), sammeln(S, c, o), verkaufen(S, c, o) }; Ereignisse 'bauernhof:verkauft' {S, c, art, n},
//          'bauernhof:geschluepft' {S, o}, 'bauernhof:eier' {S, c, n}.
// Nutzt: PS.Loc (Ort, Reisen), PS.Sim.walkTo/busy/give/take/puff/sfx/isVisible, PS.World.addObject/removeObject,
//        PS.Cal (daylight, phase), PS.Env.weather, PS.Wallet.earn (Hofladen; ohne geld neutral),
//        PS.Feelings.cause (gluecklich, verspielt), PS.Skills.has (tierlieb); Tag 'skill:gaertnern'.
//        Ereignisse dayStart, nightStart. Weich (optional): geld, gefuehle, charakter, kochen, haushalt,
//        grosseltern, wetter, fahrzeuge – alles nur über Kern-Dienste bzw. PS.Packs.api mit Rückfall.
//        Für kochen: Hand-Dinge eier/milch/moehre mit Feld zutat, Typen eierkorb/milchkanne mit Tag zutat:<z>;
//        für berufe: Möhrenkiste mit Tag arbeitsplatz:gaertnerei.
// Ausflüge: kein eigener Schalter; es gilt der Kern-Schalter kern.ausfluege (Entscheidung 15). Die Regel
//        „kein Kind allein zu Hause“ setzt der Kern durch (PS.Loc.excursionOk); ausflugPlan prüft sie vorab, damit
//        keine Reise geplant wird, die der Kern ablehnt. Heimfahren nimmt alle Kinder mit (wie kern:heimweg).
// Stil: Farben aus PS.C bzw. gemischt, Umriss über box(), Tiere von der Seite (03 §2.7), kein Text.
(function (PS) {
  'use strict';
  const U = PS.U;
  const ID = 'bauernhof';
  const ORT = 'bauernhof';   // Orts-Id = Pack-Id (02 §4.1: Name '<packId>'); im Plan „Ort hof“
  const ARTEN = ['eier', 'milch', 'wolle'];
  const MAX = { eier: 24, milch: 12, wolle: 12 };

  // ---------------------------------------------------------------------------
  // Spielstand S.ext.bauernhof (auch Initialisierer, 02 §4.14)
  function zahl(v, max) {
    const n = Number(v);
    return isFinite(n) ? U.clamp(Math.floor(n), 0, max) : 0;
  }
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const l = d.laden && typeof d.laden === 'object' ? d.laden : {};
    return {
      laden: { eier: zahl(l.eier, MAX.eier), milch: zahl(l.milch, MAX.milch), wolle: zahl(l.wolle, MAX.wolle) },
      verkauft: zahl(d.verkauft, 1e6),
      geschluepft: zahl(d.geschluepft, 1e4),
    };
  }
  const daten = (S) => S.ext[ID];   // legt der Kern über sanitize an (neues Spiel, Laden, Pack neu dazu)

  // ---------------------------------------------------------------------------
  // API (Hofladen-Vorrat): andere Packs (kochen, grosseltern) dürfen liefern und nehmen
  function liefern(S, art, n) {
    if (ARTEN.indexOf(art) < 0) return 0;
    const l = daten(S).laden;
    const vorher = l[art];
    l[art] = U.clamp(vorher + Math.max(0, Math.floor(n || 1)), 0, MAX[art]);
    return l[art] - vorher;
  }
  function nehmen(S, art, n) {
    if (ARTEN.indexOf(art) < 0) return 0;
    const l = daten(S).laden;
    const k = Math.min(l[art], Math.max(0, Math.floor(n || 1)));
    l[art] -= k;
    return k;
  }

  // ---------------------------------------------------------------------------
  // Ausflug auf den Hof: Erwachsene (und ein Kind, das mitkommt) fahren von selbst hin, nie bleibt ein
  // Kind allein zurück (03 §7 „Verhalten“). Nach Hause: heimfahren (unten) und kern:heimweg.
  const KINDER = ['baby', 'kleinkind', 'kind'];
  const stufe = (c) => PS.Life.stage(c);
  const ortVon = (e) => e.loc || PS.Loc.home;
  const frei = (c) => c.mode === 'idle' || c.mode === 'walk';
  const klein = (c) => KINDER.indexOf(stufe(c)) >= 0;
  // Braucht c etwas, das es auf dem Hof nicht gibt? (Essen, Bad, Schlaf; Spaß gibt es hier genug)
  function knapp(c, unter) {
    for (const n of PS.NEEDS) if (n !== 'fun' && c.needs[n] < unter && PS.Sim.needApplies(c, n)) return true;
    return false;
  }

  function ausflugPlan(S, c, ctx) {
    if (!PS.Loc.get(ORT) || ortVon(c) === ORT) return null;
    if (PS.Settings.get('kern', 'ausfluege') === false) return null;   // Kern-Schalter (Entscheidung 15)
    if (ctx.dl < 0.9 || ctx.phase !== 'tag') return null;
    if (klein(c) || knapp(c, 70)) return null;   // erst satt und ausgeschlafen los
    // Wer bleibt am Ort? Ein Kind nie ohne Erwachsenen.
    const hier = ortVon(c);
    let kind = null, kinder = 0, grosse = 0;
    for (const x of S.chars) {
      if (x === c || ortVon(x) !== hier) continue;
      if (klein(x)) {
        kinder++;
        if (!kind && stufe(x) !== 'baby' && frei(x)) kind = x;
      } else grosse++;
    }
    const bleibenKinder = kinder - (kind ? 1 : 0);
    if (bleibenKinder > 0 && grosse === 0) return null;
    const spass = c.needs && typeof c.needs.fun === 'number' ? c.needs.fun : 50;
    const wochenende = PS.Cal.isWorkday(S) ? 1 : 1.5;
    return { score: Math.round(U.clamp((80 - spass) * 0.3, 4, 18) * wochenende), target: kind ? kind.id : null };
  }

  function ausflugRun(S, c, plan) {
    const ids = [c.id];
    if (plan.target) ids.push(plan.target);
    if (ids.length > 1 && PS.Sim.travelGroup(S, ids, ORT, {})) return true;
    return !!PS.Sim.Cmd.travel(S, c, ORT, {});
  }

  // Heimfahren: ab 18 Uhr oder wenn etwas knapp wird (unter tune.heimKnapp 50). kern:heimweg allein reicht auf
  // dem Hof nicht (gemessen 18.12.2026, Seeds 1–5): er geht erst unter 25 bzw. ab etwa 19:40 los. Morgens
  // angekommen fiel der Hunger so auf 9–14 (über 70 s wach und hungrig), nachmittags angekommen blieb die
  // Familie 20–64 s im Dunkeln auf dem Hof. Große fahren auch, wenn ein Kind etwas braucht; Kinder warten auf
  // einen Großen. Gruppe wie kern:heimweg (03 §6.1): alle Kleinen desselben Zuhauses fahren mit, auch wenn sie
  // gerade reiten oder ein Baby sind. Gäste (home null) regelt der Kern; Zuhause über PS.Life.homeOf.
  const heimVon = (c) => PS.Life.homeOf(c);
  const gruppe = (l) => (l == null ? null : PS.Loc.groupOf(l));
  const daheimBei = (x, heim) => x.mode !== 'travel' && x.mode !== 'carried' && gruppe(heimVon(x)) === gruppe(heim);
  function heimPlan(S, c, ctx) {
    const heim = heimVon(c);
    if (ctx.loc !== ORT || heim == null || !PS.Loc.get(heim) || PS.Loc.groupOf(heim) === ORT) return null;
    const grenze = PS.Packs.def(ID).tune.heimKnapp;
    let will = ctx.phase === 'abend' || ctx.phase === 'nacht' || ctx.dl < 0.5 || knapp(c, grenze);
    for (const x of ctx.chars) {
      if (x === c || !daheimBei(x, heim)) continue;
      if (klein(c) && !klein(x)) return null;            // ein Großer ist da und nimmt mich mit
      if (!klein(c) && klein(x) && knapp(x, grenze)) will = true;
    }
    return will ? { score: 60, target: heim } : null;
  }
  function heimRun(S, c, plan) {
    const L = PS.Loc.get(plan.target), ids = [c.id];
    if (!L) return false;
    if (!klein(c)) {
      for (const x of S.chars) if (x !== c && ortVon(x) === ORT && klein(x) && daheimBei(x, plan.target)) ids.push(x.id);
    }
    // nie allein los, wenn Kinder mitmüssen (der Kern lehnt die Gruppe ab: später nochmal versuchen)
    if (ids.length > 1) return !!PS.Sim.travelGroup(S, ids, plan.target, {});
    return !!PS.Sim.walkTo(S, c, { loc: plan.target, level: L.entry.level, x: L.entry.x }, { action: ID + ':heimfahren' });
  }

  // ---------------------------------------------------------------------------
  // Klänge (03 §4.2: Tiere ≤ 0,30, Glocke ≤ 0,15, Umgebung leise). Signatur (A, ctx, dest, t, pitch, volume).
  const sounds = {
    'bauernhof:farm_neigh'(A, c, d, t, p, v) {   // sanftes Wiehern mit Flattern
      return A.VO(c, d, t, { fc: [[0, 620 * p], [0.12, 880 * p], [0.55, 460 * p]], F: [[0, 700, 1500], [0.3, 620, 1250], [0.6, 520, 1000]],
        q: 4, a: 0.03, h: 0.28, r: 0.3, v: 0.55 * v, lp: 2200 });
    },
    'bauernhof:farm_cluck'(A, c, d, t, p, v) {   // gack-gack-gaak
      let end = t;
      for (let i = 0; i < 3; i++) {
        end = A.VO(c, d, t + i * 0.12, { fc: [[0, (i === 2 ? 520 : 420) * p], [0.05, (i === 2 ? 470 : 380) * p]], F: [[0, 850, 1900]],
          q: 4, a: 0.005, h: 0.025, r: 0.05, v: 0.45 * v, lp: 2600 });
      }
      return end;
    },
    'bauernhof:farm_moo'(A, c, d, t, p, v) {
      return A.VO(c, d, t, { fc: [[0, 150 * p], [0.3, 172 * p], [0.9, 132 * p]], F: [[0, 380, 900], [0.45, 620, 1050], [0.9, 360, 820]],
        q: 3, body: 0.5, a: 0.1, h: 0.45, r: 0.38, v: 0.75 * v, lp: 1500 });
    },
    'bauernhof:farm_baa'(A, c, d, t, p, v) {
      return A.VO(c, d, t, { fc: [[0, 360 * p], [0.35, 340 * p]], F: [[0, 700, 1700], [0.35, 820, 1900]],
        q: 4, a: 0.03, h: 0.26, r: 0.24, v: 0.5 * v, lp: 2400 });
    },
    'bauernhof:farm_oink'(A, c, d, t, p, v) {    // zwei weiche Grunzer, niedlich
      A.VO(c, d, t, { fc: [[0, 180 * p], [0.08, 230 * p], [0.14, 170 * p]], F: [[0, 520, 1100]], q: 3, a: 0.01, h: 0.06, r: 0.08, v: 0.6 * v, lp: 1600 });
      return A.VO(c, d, t + 0.2, { fc: [[0, 200 * p], [0.08, 250 * p], [0.14, 190 * p]], F: [[0, 560, 1150]], q: 3, a: 0.01, h: 0.05, r: 0.08, v: 0.5 * v, lp: 1600 });
    },
    'bauernhof:farm_tractor'(A, c, d, t, p, v) { // Tuckern ≤ 1,5 s
      A.N(c, d, t, { ft: 'lowpass', f: 170 * p, q: 1.2, a: 0.12, h: 0.75, r: 0.4, v: 0.9 * v, trem: [12, 0.75] });
      return A.T(c, d, t, { w: 'triangle', f: 105 * p, a: 0.1, h: 0.75, r: 0.4, v: 0.12 * v, trem: [12, 0.6], lp: 700 });
    },
    'bauernhof:farm_bell'(A, c, d, t, p, v) {    // Ladenglöckchen, leise
      A.T(c, d, t, { f: 1980 * p, a: 0.003, r: 0.3, v: 0.04 * v });
      return A.T(c, d, t, { f: 1320 * p, a: 0.003, r: 0.55, v: 0.11 * v });
    },
    'bauernhof:farm_mud'(A, c, d, t, p, v) {     // Blubb-blubb
      let end = t;
      for (let i = 0; i < 3; i++) end = A.T(c, d, t + i * 0.11, { fc: [[0, (170 + i * 30) * p], [0.07, (420 + i * 40) * p]], a: 0.005, r: 0.08, v: 0.22 * v });
      return end;
    },
    'bauernhof:farm_hay'(A, c, d, t, p, v) {     // Heu raschelt
      return A.N(c, d, t, { f: 3000 * p, q: 0.8, a: 0.04, h: 0.12, r: 0.28, v: 0.22 * v });
    },
    'bauernhof:farm_chick'(A, c, d, t, p, v) {   // piep-piep
      A.T(c, d, t, { fc: [[0, 2500 * p], [0.05, 3000 * p]], a: 0.005, h: 0.02, r: 0.05, v: 0.08 * v });
      return A.T(c, d, t + 0.14, { fc: [[0, 2600 * p], [0.05, 3100 * p]], a: 0.005, h: 0.02, r: 0.05, v: 0.07 * v });
    },
    'bauernhof:farm_milk'(A, c, d, t, p, v) {    // pss-pss
      A.N(c, d, t, { f: 1800 * p, q: 2, a: 0.005, r: 0.07, v: 0.25 * v });
      return A.N(c, d, t + 0.18, { f: 1700 * p, q: 2, a: 0.005, r: 0.07, v: 0.22 * v });
    },
    'bauernhof:farm_egg'(A, c, d, t, p, v) {     // fröhliches Plopp: ein Ei ist da
      return A.T(c, d, t, { f: 880 * p, f2: 1320 * p, gl: 0.08, a: 0.005, r: 0.14, v: 0.12 * v });
    },
  };

  // ---------------------------------------------------------------------------
  // Partikel: HD-Bilder p.<art> (plan/04 §5.7, Pivot = Partikelpunkt), der Kern zeichnet sie mittig auf (x, y)
  const C = PS.C;
  const particles = {};
  for (const n of ['heu', 'feder', 'matsch', 'wolle', 'korn', 'milch', 'moehre']) particles[ID + ':' + n] = 'p.' + ID + ':' + n;

  // ---------------------------------------------------------------------------
  // Symbole 7×7
  const icons = {
    'bauernhof:scheune': { rows: ['...d...', '..ddd..', '.ddddd.', '.rwrwr.', '.rrwrr.', '.rwrwr.', '.rrrrr.'],
      pal: { d: C.roofDark, r: C.red, w: C.white } },
    'bauernhof:ei': { rows: ['.......', '..www..', '.wwwww.', '.whwww.', '.wwwww.', '..www..', '.......'],
      pal: { w: C.white, h: '#ffffff' } },
    'bauernhof:pony': { rows: ['.....mm', '....mbb', 'bbbbbbk', 'bbbbbb.', 'b.b..b.', 'b.b..b.', '.......'],
      pal: { b: C.wood, m: C.yellow, k: C.ink } },
  };

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Ponyhof & Hühnerstall', canDisable: true,
    requires: ['grundhaus'],
    optional: ['geld', 'gefuehle', 'charakter', 'kochen', 'haushalt', 'grosseltern', 'wetter', 'fahrzeuge'],

    sounds, particles, icons,
    ambients: {
      'bauernhof:hof': { day: [['bauernhof:farm_cluck', 3], ['bird', 2], ['bauernhof:farm_moo', 1], ['bauernhof:farm_baa', 1]],
        night: [['cricket', 1]], gap: [5, 14] },
    },

    actions: {
      'bauernhof:ausflug': {   // ab und zu fährt jemand (mit Kind) auf den Hof
        band: 'wunsch', stages: ['teen', 'erwachsen', 'senior'], cooldown: 900,
        plan: ausflugPlan, run: ausflugRun,
      },
      'bauernhof:heimfahren': { band: 'routine', cooldown: 20, plan: heimPlan, run: heimRun },
    },

    ui: {
      settings: {
        kueken: { label: 'Auf dem Hof schlüpfen Küken', type: 'toggle', default: true },
      },
    },

    save: { sanitize },

    api: {
      ORT,
      /** Vorrat im Hofladen (Kopie): { eier, milch, wolle } */
      laden(S) { const l = daten(S).laden; return { eier: l.eier, milch: l.milch, wolle: l.wolle }; },
      /** art: 'eier' | 'milch' | 'wolle'; liefert die angenommene Menge */
      liefern,
      /** nimmt bis zu n aus dem Vorrat (z. B. Eier fürs Backen); liefert die Menge */
      nehmen,
      // eierImStall, sammeln, verkaufen ergänzt 20-hof.js
    },
    tune: { eierJeMinute: 1, kuekenChance: 0.5, heimKnapp: 50 },
  });
})(globalThis.PS = globalThis.PS || {});
