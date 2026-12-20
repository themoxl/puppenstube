// Pack „Spielplatz im Park“ (01 §3 Nr. 10, Welle 1b, Ordner-Pack).
//   00-pack.js     Anmeldung, Eis (Hand-Dinge), Aktionen, Ereignisse, Töne, Partikel, Symbole, Spielstand, api
//   10-ort.js      Ort 'spielplatz': Wiese, Sandfläche, Hügel, Zaun, Schmetterlinge, Laternenlicht, Glühwürmchen
//   20-geraete.js  Spielgeräte mit Zeichnung, Antippen, Benutzen, Posen und der Aufstellung im Park
//
// Tut: Ein neuer Ort, der Park mit Spielplatz (500 px breit). Hin geht es über die Ortsleiste, das Gartentor aus
//      der Kiste oder von selbst; zurück durch das Parktor, nach einer Weile oder abends von selbst.
//      Rutsche (Antippen: ein Ball rollt herunter), Wippe (allein setzt sich ein Vogel auf die andere Seite),
//      Karussell (jedes Antippen dreht schneller), Klettergerüst (hochklettern und winken, Fahne flattert),
//      Trampolin (jedes Antippen bringt die Springerin höher, ganz oben ein Salto in 4 Phasen), Ententeich
//      (Wellenringe und Futter, die Küken schwimmen in einer Reihe hinter der Mama-Ente her), Eiswagen (jedes Mal
//      eine andere Sorte als Hand-Ding, kostet 1 Münze, ohne Münze schenkt er es), Parkbank, Laternen (nachts an).
//      Dazu Schaukel, Sandkasten und Apfelbaum aus dem Grundhaus. Alle Spielgeräte lassen sich auch im eigenen
//      Garten aufstellen (place 'aussen', catalog). Figuren gehen von selbst in den Park (Kern-Schalter
//      kern.ausfluege); Kinder nie allein, immer mit einem Erwachsenen, und niemand Kleines bleibt ohne
//      Erwachsenen zu Hause. Nach einer Weile, ab 18 Uhr oder hungrig geht die Familie gemeinsam heim
//      (spielplatz:heimgehen), nachts und schmutzig mit kern:heimweg.
//      Im Park spielen Kinder Fangen (auch als Eintrag im Miteinander-Rad).
// Bietet: Ereignisse 'spielplatz:salto' {S, c, o} und 'spielplatz:enten' {S, o, x}.
//         api: ORT, EIS (Sorten), eisGeben(S, c, o?), naechstesEis(S), entenFuettern(S, o, relX),
//              imPark(e), ausflugGruppe(S, c), heimGruppe(S, c), daten(S).
// Nutzt: PS.Loc (Ort, Portale, Reisen, groupOf), PS.Sim (Cmd.travel, travelGroup, walkTo, busy, give, useItem,
//        puff, sfx, say, findChar, findObj, gameNow), PS.Cal (phase, daylight, season), PS.Env.weather,
//        PS.Wallet (Eis 1 Münze), PS.Feelings (verspielt, stolz, aufgeregt), Übung über type.skill 'sport',
//        PS.Life (stage, homeOf, bump), PS.Settings; Ereignisse dayStart, nightStart, locationEnter.
// Optional: besuch, haustiere, wetter (nur über Kern-Dienste und PS.Env, nie direkt).
// Kern-Wünsche: plan/core-requests/spielplatz-heimweg.md ist erledigt (kern:heimweg über PS.Life.homeOf, mit
//        Familie); heimgehen ist kein Behelf mehr, nur noch der frühere Heimweg des Parks. Offen: der Salto
//        stellt c.use.pose kurz auf 'spielplatz:salto' um (20-geraete.js); schöner wäre ein Kern-Weg „Pose
//        während des Benutzens wechseln“.
// Stil: Farben aus PS.C bzw. einmal gemischt, Umrisse über box(), höchstens 60 Rechtecke je Ding.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'spielplatz', ORT = 'spielplatz';
  const N = (k) => ID + ':' + k;

  // Töne (englisch, thema_ding; 03 §4.3)
  const SND = {
    wippe: N('park_seesaw'), karussell: N('park_roundabout'), boing: N('park_boing'),
    quak: N('duck_quack'), piep: N('duck_peep'), bimmel: N('park_icecream_bell'),
  };
  const KRUME = N('krume'), TROPFEN = N('tropfen');
  const FANGEN = N('fangen'), HINGEHEN = N('hingehen'), HEIM = N('heimgehen');
  const JUBELN = N('jubeln'), EIS_ESSEN = N('eis_essen');

  // parkDauer: Spielsekunden im Park, bevor die Familie heimgeht (schaut das Kind zu: dreimal so lange)
  const TUNE = { eisPreis: 1, ausflugScore: 20, fangenScore: 32, parkDauer: 150 };

  // ---------------------------------------------------------------------------
  // Eis: fünf Sorten zum Durchwechseln, jede ein eigenes Hand-Ding (items.draw kennt itemData nicht)
  const WAFFEL = '#e0a75e', WAFFEL_D = U.mix('#e0a75e', C.ink, 0.3);
  const EIS = [
    ['erdbeere', '#f49ac1'], ['vanille', '#fff0c0'], ['schoko', '#9a6a44'], ['minze', '#8fdcc0'], ['zitrone', '#f7d354'],
  ].map(([name, col]) => ({ item: N('eis_' + name), col, hell: U.mix(col, C.white, 0.5), dunkel: U.mix(col, C.ink, 0.25) }));
  const IS_EIS = {};
  for (const e of EIS) IS_EIS[e.item] = true;
  const EIS_STUFEN = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const FANG_STUFEN = ['kleinkind', 'kind', 'teen'];

  // HD (plan/04 §6.4): je Sorte ein Frame item.<Sorte> (12×16, Pivot = Waffelspitze = Handpunkt). Der Figuren-Kern
  // (hd/figuren) zeichnet sprite selbst an F.handR; bis dahin nimmt draw den Frame, sonst die alten Rechtecke.
  function eisItem(e) {
    const frame = 'item.' + e.item;
    return {
      sprite: frame,
      // an der Hand (F.handR): Waffel unten, Kugel oben, höchstens 6 Rechtecke
      draw(x, y, dir) {
        const A = PS.Art;
        if (PS.Sprites && PS.Sprites.drawable(frame) && A.spr(frame, x, y, dir < 0)) return;
        x = Math.round(x); y = Math.round(y);
        A.R(x - 1, y - 3, 3, 3, WAFFEL); A.P(x, y, WAFFEL_D); A.P(x + 1, y - 2, WAFFEL_D);
        A.R(x - 2, y - 6, 5, 3, e.col); A.P(x - 1, y - 6, e.hell); A.P(x + 2, y - 4, e.dunkel);
      },
      use: { ads: { hunger: 5, fun: 3 }, dur: 4, pose: EIS_ESSEN, consume: true },   // je Sekunde
      wert: 1,
      stages: EIS_STUFEN,
    };
  }
  const items = {};
  for (const e of EIS) items[e.item] = eisItem(e);

  // ---------------------------------------------------------------------------
  // Pack-Daten (S.ext.spielplatz). sanitize ist auch der Initialisierer.
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const int = (v, max) => {
      const n = typeof v === 'number' ? v : NaN;
      return isFinite(n) ? U.clamp(Math.floor(n), 0, max) : 0;
    };
    return { eisSorte: int(d.eisSorte, EIS.length - 1), eis: int(d.eis, 1e6), salti: int(d.salti, 1e6), gefuettert: int(d.gefuettert, 1e6) };
  }
  const daten = (S) => S.ext[ID];
  // Daten an der Figur (c.ext.spielplatz: eisJetzt, seit); die Startfamilie hat c.ext erst nach dem Laden
  const figDaten = (c) => { const x = c.ext || (c.ext = {}); return x[ID] || (x[ID] = {}); };

  const imPark = (e) => !!e && e.loc === ORT;
  const stufe = (c) => PS.Life.stage(c);
  const KLEIN = { baby: 1, kleinkind: 1, kind: 1 };
  const GROSS = { erwachsen: 1, senior: 1 };
  const ortVon = (e) => PS.Life.locOf(e);
  const UNTERWEGS = { held: 1, fall: 1, carried: 1, travel: 1 };

  function rechteck(o) {
    const L = PS.Loc.of(o);
    const r = L.objRect(o);
    r.cx = r.x + r.w / 2;
    return r;
  }

  // ---------------------------------------------------------------------------
  // Eis vom Eiswagen: nächste Sorte, 1 Münze (fehlt sie, ist es geschenkt), als Hand-Ding oder gleich gegessen
  function naechstesEis(S) {
    const d = daten(S);
    const e = EIS[d.eisSorte % EIS.length];
    d.eisSorte = (d.eisSorte + 1) % EIS.length;
    return e.item;
  }

  /**
   * Eis für eine Figur. Mit Geld kostet es tune.eisPreis Münzen; reicht es nicht, schenkt es der Eiswagen.
   * Klappt das Geben (KW1) nicht, isst die Figur es sofort (Hunger +15). Es geht nie etwas verloren.
   * @returns {{item: string, bezahlt: boolean, inHand: boolean}}
   */
  function eisGeben(S, c, o) {
    const item = naechstesEis(S);
    const d = daten(S);
    d.eis = Math.min(1e6, d.eis + 1);
    const preis = Math.max(0, Math.round(TUNE.eisPreis));
    let bezahlt = false;
    if (PS.Wallet.enabled(S) && preis > 0 && PS.Wallet.canPay(S, preis)) bezahlt = PS.Wallet.pay(S, preis, { why: N('eis') }) === true;
    const geschenkt = PS.Wallet.enabled(S) && !bezahlt;
    const inHand = PS.Sim.give(S, c, item, {}) === true;
    const x = c.x, y = c.y - 20, loc = c.loc;
    if (inHand) {
      // gleich essen, sobald die Figur frei ist (tickSlow); das Kind kann es ihr vorher abnehmen
      figDaten(c).eisJetzt = true;
    } else {
      c.needs.hunger = Math.min(100, c.needs.hunger + 15);
      if (c.needs.fun != null) c.needs.fun = Math.min(100, c.needs.fun + 5);
    }
    if (PS.Sim.isVisible(S, loc)) {
      PS.Sim.puff(S, loc, 'sparkle', x, y, 6, { spread: 6, color: EIS[(d.eisSorte + EIS.length - 1) % EIS.length].col });
      if (geschenkt) PS.Sim.puff(S, loc, 'heart', x, y - 4, 2, { vy: -14 });
      PS.Sim.sfx('pop', { pitch: 1.2 });
    }
    PS.Feelings.cause(S, c, 'zufrieden', { staerke: 1, quelle: ID });
    return { item, bezahlt, inHand };
  }

  // ---------------------------------------------------------------------------
  // Enten füttern: Futter fällt ins Wasser, die Enten schwimmen hin (Zeichnung in 20-geraete.js)
  function entenFuettern(S, o, relX) {
    const s = o.state;
    s._fx = U.clamp(Math.round(relX), 6, 64);
    s._ft = S.time;
    const d = daten(S);
    d.gefuettert = Math.min(1e6, d.gefuettert + 1);
    if (PS.Sim.isVisible(S, o.loc)) {
      const r = rechteck(o);
      PS.Sim.puff(S, o.loc, KRUME, r.x + s._fx, r.y - 4, 5, { spread: 4, vy: -24, g: 160, life: 0.9, floor: r.y + 6 });
      if (U.chance(0.6)) PS.Sim.sfx(SND.quak, { pitch: U.rand(0.92, 1.08), volume: 0.8 });
      else PS.Sim.sfx(SND.piep, { pitch: U.rand(0.95, 1.1), volume: 0.7 });
    }
    PS.emit(N('enten'), { S, o, x: s._fx });
  }

  // ---------------------------------------------------------------------------
  // Ausflug: wer geht mit? Kinder nur mit Erwachsenem; niemand Kleines bleibt ohne Erwachsenen zurück.
  // Mit geht nur, wer im selben Zuhause wohnt: Ein Gast oder die Oma ginge sonst später allein heim (zu sich
  // oder per kern:heimweg) und ließe das Kind im Park zurück. Gäste (home null) machen keinen Ausflug.
  // Liefert Ids (erste ist c) oder null.
  function ausflugGruppe(S, c) {
    const wo = ortVon(c), heim = PS.Life.homeOf(c);
    if (heim == null) return null;
    const hg = PS.Loc.groupOf(heim);
    const frei = (x) => x !== c && ortVon(x) === wo && x.mode === 'idle' && !(x.cmdT < 8) &&
      PS.Life.homeOf(x) != null && PS.Loc.groupOf(PS.Life.homeOf(x)) === hg;
    const gruppe = [c];
    const hier = [];
    for (const x of S.chars) if (x !== c && ortVon(x) === wo) hier.push(x);
    if (KLEIN[stufe(c)]) {
      if (stufe(c) === 'baby') return null;
      let gross = null;
      for (const x of hier) if (GROSS[stufe(x)] && frei(x)) { gross = x; break; }
      if (!gross) return null;
      gruppe.push(gross);
    } else if (GROSS[stufe(c)]) {
      for (const x of hier) {
        if (gruppe.length >= 3) break;
        if ((stufe(x) === 'kind' || stufe(x) === 'kleinkind') && frei(x)) gruppe.push(x);
      }
    }
    // Wer zurückbleibt: Kleine nur mit einem Erwachsenen
    let grossDa = false, kleinDa = false, babyDa = false;
    const rest = [];
    for (const x of hier) {
      if (gruppe.indexOf(x) >= 0) continue;
      rest.push(x);
      if (GROSS[stufe(x)]) grossDa = true;
      else if (stufe(x) === 'baby') babyDa = true;
      else if (KLEIN[stufe(x)]) kleinDa = true;
    }
    if ((kleinDa || babyDa) && !grossDa) {
      if (babyDa) return null;
      for (const x of rest) {
        if (!KLEIN[stufe(x)]) continue;
        if (!frei(x) || gruppe.length >= 4) return null;
        gruppe.push(x);
      }
      let mitGross = false;
      for (const x of gruppe) if (GROSS[stufe(x)]) mitGross = true;
      if (!mitGross) return null;
    }
    return gruppe.map((x) => x.id);
  }

  // Heimweg aus dem Park: alle aus c's Zuhause, die im Park sind, gehen zusammen (auch wer gerade spielt).
  // Wer gerade getragen, gezogen oder vom Kind geschickt wird, bleibt; dann wartet die Familie, falls sonst ein
  // Kleines ohne Erwachsenen im Park bliebe. Liefert Ids (erste ist c) oder null.
  function heimGruppe(S, c) {
    const heim = PS.Loc.groupOf(PS.Life.homeOf(c));
    const gruppe = [c.id];
    let kleinBleibt = false, grossBleibt = false;
    for (const x of S.chars) {
      if (x === c || !imPark(x) || PS.Loc.groupOf(PS.Life.homeOf(x)) !== heim) continue;
      if (!UNTERWEGS[x.mode] && !(x.cmdT < 8)) gruppe.push(x.id);
      else if (GROSS[stufe(x)]) grossBleibt = true;
      else if (KLEIN[stufe(x)]) kleinBleibt = true;
    }
    return kleinBleibt && !grossBleibt ? null : gruppe;
  }

  // Gemeinsam reisen (ids: erste ist c)
  function reise(S, c, ids, ziel) {
    ids = Array.isArray(ids) && ids.length ? ids : [c.id];
    const ok = ids.length > 1 ? PS.Sim.travelGroup(S, ids, ziel, {}) : PS.Sim.Cmd.travel(S, c, ziel, {});
    if (ok) PS.Sim.say(c, 'excited', 2);
    return !!ok;
  }

  // ---------------------------------------------------------------------------
  // Aktionen
  const actions = {
    // Von selbst in den Park (Kern-Schalter „Figuren machen allein Ausflüge“), tagsüber, nicht bei Regen.
    // Der Kern lehnt verbotene Ausflüge zusätzlich zentral ab (travelAllowed); dann scheitert run.
    [HINGEHEN]: {
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 900,
      plan(S, c, ctx) {
        if (PS.Settings.get('kern', 'ausfluege') === false || imPark(c)) return null;
        if (ctx.phase !== 'tag' || PS.Env.weather(S) === 'regen') return null;
        if (c.needs.fun > 80 || c.needs.hunger < 50 || c.needs.energy < 40) return null;   // im Park gibt es nur Eis
        const ids = ausflugGruppe(S, c);
        return ids ? { score: TUNE.ausflugScore + (80 - c.needs.fun) * 0.3, target: ids } : null;
      },
      run(S, c, plan) { return reise(S, c, plan.target, ORT); },
    },
    // Heim aus dem Park, bevor kern:heimweg es täte: nach TUNE.parkDauer, ab 18 Uhr oder hungrig (der Eiswagen
    // ist kein Abendessen). Ohne das bliebe die Familie bis zur Dämmerung im Park, denn er füllt Spaß, Hunger
    // und Energie auf. Nachts, schmutzig und für Gäste (home null) bringt kern:heimweg sie heim.
    [HEIM]: {
      band: 'routine', cooldown: 15,
      plan(S, c, ctx) {
        const home = PS.Life.homeOf(c);
        if (!imPark(c) || home == null || PS.Loc.groupOf(home) === ORT) return null;
        const seit = figDaten(c).seit;
        const dauer = TUNE.parkDauer * (S._viewLoc === ORT ? 3 : 1);
        const zeit = ctx.phase === 'abend' || c.needs.hunger < 45;
        if (!zeit && PS.Sim.gameNow(S) - (typeof seit === 'number' ? seit : -1e9) < dauer) return null;
        const ids = heimGruppe(S, c);
        return ids ? { score: 50, target: ids } : null;
      },
      run(S, c, plan) { return reise(S, c, plan.target, PS.Life.homeOf(c)); },
    },
    // Fangen: das andere Kind läuft weg, das eine hinterher; am Ziel jubeln beide (Herzen, Spaß)
    [FANGEN]: {
      band: 'wunsch', stages: FANG_STUFEN, cooldown: 240,
      ring: {
        icon: N('fangen'), on: 'char', minHerzen: 0,
        when(S, a, b) { return imPark(a) && imPark(b) && FANG_STUFEN.indexOf(stufe(b)) >= 0; },
      },
      plan(S, c, ctx) {
        if (!imPark(c) || c.needs.fun > 85) return null;
        let b = null;
        for (const x of ctx.chars) {
          if (x !== c && x.mode === 'idle' && x.level === c.level && FANG_STUFEN.indexOf(stufe(x)) >= 0) { b = x; break; }
        }
        return b ? { score: TUNE.fangenScore, target: b.id } : null;
      },
      run(S, c, plan) {
        const b = PS.Sim.findChar(S, plan.target);
        if (!b || b === c) return false;
        const L = PS.Loc.of(b);
        const lv = L.levels[b.level] || L.levels[0];
        const mitte = (lv.walk[0] + lv.walk[1]) / 2;
        const weg = b.x < mitte ? 1 : -1;
        const x = U.clamp(Math.round(b.x + weg * U.rand(60, 110)), lv.walk[0] + 10, lv.walk[1] - 10);
        PS.Sim.walkTo(S, b, { loc: b.loc, level: b.level, x }, { action: FANGEN, rolle: 'weg', fromUser: !!plan.fromUser });
        const ok = PS.Sim.walkTo(S, c, { loc: c.loc, level: c.level, x: x - weg * 9 },
          { action: FANGEN, rolle: 'faenger', partner: b.id, fromUser: !!plan.fromUser });
        if (ok) { PS.Sim.sfx('giggle', { at: c }); PS.Sim.say(c, 'excited', 2); }
        return !!ok;
      },
      arrive(S, c, goal) {
        PS.Sim.busy(S, c, { dur: 1.6, pose: JUBELN, action: FANGEN, data: { rolle: goal.rolle || 'weg', partner: goal.partner || null } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        c.needs.fun = Math.min(100, c.needs.fun + 12);
        PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
        if (data && data.rolle === 'faenger') {
          const b = data.partner ? PS.Sim.findChar(S, data.partner) : null;
          if (b) PS.Life.bump(S, c, b, 2);
          if (PS.Sim.isVisible(S, c.loc)) {
            PS.Sim.puff(S, c.loc, 'heart', c.x, c.y - 26, 2, { vy: -14 });
            PS.Sim.sfx('giggle', { at: c });
          }
        }
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Posen, die nicht an einem Spielgerät hängen
  const poses = {
    [JUBELN]: {
      face: 'happy',
      arms() { return [1, 1]; },
      bob(t) { return -Math.round(Math.abs(Math.sin(t * 9)) * 2); },
    },
    [EIS_ESSEN]: {
      face: 'happy',
      arms(t) { return [0, Math.floor(t * 2.5) % 2]; },
      fx: { every: 1.5, run() { PS.Sim.sfx('eat', { volume: 0.7 }); } },
    },
  };

  // ---------------------------------------------------------------------------
  // Töne (Spitzen nach 03 §4.2: Geräte ≤ 0,30, Glöckchen ≤ 0,15)
  const sounds = {
    // Wippe: weiches „iii-ooo“
    [SND.wippe](A, c, d, t, p, v) {
      A.T(c, d, t, { w: 'triangle', f: 430 * p, f2: 570 * p, gl: 0.18, a: 0.02, h: 0.05, r: 0.12, v: 0.26 * v, lp: 1800 });
      return A.T(c, d, t + 0.24, { w: 'triangle', f: 540 * p, f2: 380 * p, gl: 0.2, a: 0.02, h: 0.05, r: 0.16, v: 0.22 * v, lp: 1600 });
    },
    // Karussell: Surren, das an- und abschwillt
    [SND.karussell](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'bandpass', fc: [[0, 480 * p], [0.35, 900 * p], [0.7, 560 * p]], q: 2, a: 0.1, h: 0.2, r: 0.35, v: 0.5 * v, trem: [9, 0.5] });
    },
    // Trampolin: Boing
    [SND.boing](A, c, d, t, p, v) {
      return A.T(c, d, t, { f: 160 * p, f2: 520 * p, gl: 0.25, a: 0.004, h: 0.03, r: 0.28, v: 0.42 * v, vib: [22, 30 * p] });
    },
    // Ente: zweimal „quak“
    [SND.quak](A, c, d, t, p, v) {
      const q = (s, f) => A.VO(c, d, s, { w: 'sawtooth', fc: [[0, f * p], [0.12, f * 0.8 * p]], F: [[0, 720, 1300], [0.14, 520, 1000]],
        q: 4, a: 0.01, h: 0.05, r: 0.1, v: 0.6 * v, lp: 2200 });
      q(t, 340);
      return q(t + 0.22, 310);
    },
    // Küken: zwei feine Piepser
    [SND.piep](A, c, d, t, p, v) {
      A.T(c, d, t, { fc: [[0, 2100 * p], [0.06, 2600 * p]], a: 0.006, h: 0.02, r: 0.05, v: 0.14 * v });
      return A.T(c, d, t + 0.13, { fc: [[0, 2300 * p], [0.06, 2800 * p]], a: 0.006, h: 0.02, r: 0.05, v: 0.12 * v });
    },
    // Eiswagen: Glöckchen, drei Töne aus der C-Dur-Pentatonik (G, A, C)
    [SND.bimmel](A, c, d, t, p, v) {
      const bell = (s, f) => {
        A.T(c, d, s, { f: f * 2, a: 0.003, r: 0.25, v: 0.05 * v });
        return A.T(c, d, s, { f, a: 0.004, r: 0.5, v: 0.17 * v });
      };
      bell(t, 784 * p);
      bell(t + 0.14, 880 * p);
      return bell(t + 0.28, 1047 * p);
    },
  };

  const ambients = {
    [N('park')]: { day: [['bird', 3], [SND.quak, 1], [SND.piep, 1]], night: [['cricket', 1]], gap: [4, 12] },
  };

  // ---------------------------------------------------------------------------
  // Partikel und Symbole (7×7). HD (plan/04 §5.7): Partikel sind Frames p.<name> (Kern zeichnet sie mittig über den
  // Pivot); die Symbole nimmt A.icon von selbst als icon.<name> aus dem Pack-Blatt, die 7×7-Karten sind der Rückfall.
  const particles = {
    [KRUME]: 'p.' + KRUME,
    [TROPFEN]: 'p.' + TROPFEN,
  };
  const icons = {
    // Fangen: zwei Figuren, die eine läuft der anderen nach
    [N('fangen')]: {
      rows: ['.a...b.', 'aaa.bbb', '.a...b.', 'aaa.bbb', '.a...b.', 'a.a.b.b', '.......'],
      pal: { a: C.red, b: C.blue },
    },
    // Eis (für Wunschzettel und Bildtafeln)
    [N('eis')]: {
      rows: ['..ppp..', '.ppwpp.', '.ppppp.', '..www..', '..www..', '...w...', '.......'],
      pal: { p: '#f49ac1', w: WAFFEL },
    },
  };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Spielplatz im Park', canDisable: true,
    requires: ['grundhaus'], optional: ['besuch', 'haustiere', 'wetter'],

    items, actions, poses, sounds, ambients, particles, icons,

    on: {
      // Laternen gehen abends an und morgens aus (das Kind kann sie jederzeit selbst schalten)
      nightStart(e) { for (const o of e.S.objects) if (o.type === N('laterne')) o.state.on = true; },
      dayStart(e) { for (const o of e.S.objects) if (o.type === N('laterne')) o.state.on = false; },
      // Ankunft im Park: Freude; die Uhr für den Heimweg beginnt
      locationEnter(e) {
        const c = e.e;
        if (e.to !== ORT || e.S.chars.indexOf(c) < 0) return;
        figDaten(c).seit = PS.Sim.gameNow(e.S);
        PS.Feelings.cause(e.S, c, 'aufgeregt', { staerke: 1, quelle: ID });
        if (PS.Sim.isVisible(e.S, ORT)) {
          PS.Sim.puff(e.S, ORT, 'sparkle', c.x, c.y - 22, 4, { spread: 6 });
          PS.Sim.say(c, 'happy', 2);
        }
      },
    },

    // 1× je Spielsekunde: wer ein frisches Eis vom Wagen hält und frei ist, isst es
    tickSlow(S) {
      for (const c of S.chars) {
        const x = c.ext && c.ext[ID];
        if (!x || !x.eisJetzt) continue;
        if (!c.item || !IS_EIS[c.item]) { x.eisJetzt = false; continue; }
        if (c.mode !== 'idle') continue;
        x.eisJetzt = false;
        PS.Sim.useItem(S, c);
      }
    },

    save: { sanitize(d) { return sanitize(d); } },

    api: { ORT, EIS, eisGeben, naechstesEis, entenFuettern, imPark, ausflugGruppe, heimGruppe, daten },
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
