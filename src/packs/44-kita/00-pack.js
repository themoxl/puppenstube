// Pack „Kita & Schule“: Kita mit Spielecken und Vorschulraum, eigene Schule mit Klassenzimmer und Hof.
//
// Tut: An Kita-Tagen (Standard werktags, 5 von 7, Elternschalter) packt ein Erwachsener morgens die Brotdose,
//      begleitet die Kleinkinder in die Kita und die Kinder zur Schule. In der Kita gibt es einen Morgenkreis,
//      Spielecken, Mittagessen (Brotdose oder Essenswagen), Mittagsschlaf und Hofpause. Nachmittags holt ein
//      Erwachsener ab: Die Kind-Figur rennt in die Arme und bringt ein selbst gemaltes Bild mit, das sie zu
//      Hause aufhängt. Teens gehen allein zur Schule. Zwei Betreuungspersonen und vier feste Spielkameraden
//      kommen morgens und gehen abends heim (Ablage, Gäste).
//      Mit dem Freunde-Pack sind drei davon dieselben Gesichter wie auf der Einladungs-Pinnwand.
//      Keine Noten, kein Lesen, keine Ziffern; die Trennung ist nie traurig, früher abholen geht immer.
// Dateien: 00-pack.js (Alltag), 10-moebel.js, 20-ort.js (Kita), 30-schule.js (Schule und Unterricht).
// Bietet (PS.Packs.api('kita')): kitaTag(S), offen(S), inKita(S, c), leute(S), bringen(S, erwachsener).
//   Ereignisse: 'kita:gebracht' {S, c, kinder}, 'kita:abgeholt' {S, c, kinder}, 'kita:bild' {S, c, motiv}.
// Nutzt: PS.Cal.day/time/isWorkday, PS.Env.weather, PS.Life.stage/locOf/homeOf/groupOf/spawn/recall/leave/away/
//   bump/conditions, PS.Sim.walkTo/busy/give/take/useItem/travelGroup/Cmd.use/Cmd.travel/puff/sfx/say,
//   PS.World.addObject/hasTag, PS.Feelings, PS.Settings, Tags 'kuehlschrank'/'herd'/'tisch' des Grundhauses;
//   Ereignisse locationEnter, hotspotTapped, conditionStart (ein krankes Kind bleibt daheim). Kita ist Alltag, kein
//   Ausflug: der Kern-Schalter „Ausflüge“ gilt hier nicht.
//   Eine Kind-Figur bleibt nie allein daheim (03 §6.1): Bringen und Abholen prüfen das selbst.
// HD (plan/04, H2 Teil 2): Bilder in art/kita.json (Typen, Hand-Dinge, Partikel, Symbole) und art/ort-kita.json
//   (Ortsbild, Fenster). Typen, Ort, Partikel und Symbole zeichnen sie; items.sprite nutzen erst die HD-Figuren.
// Offene Kern-Wünsche (HD): Ortssymbol als Bild (L.icon muss heute { rows, pal } sein, icon.kita:ort bleibt im
//   Ortsknopf ungenutzt); Themen-Umfärben der Ortsbilder trifft nur den Mittelton der Gras/Laub/Boden/Dach-Rampen.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'kita', SCHULE = 'kita:schule';

  // Namen (Typen deutsch, Töne englisch)
  const T = {
    garderobe: 'kita:garderobe', waschrinne: 'kita:waschrinne', morgenkreis: 'kita:morgenkreis',
    bauecke: 'kita:bauecke', puppenecke: 'kita:puppenecke', maltisch: 'kita:maltisch', bilderwand: 'kita:bilderwand',
    essenswagen: 'kita:essenswagen', matten: 'kita:schlafmatten', perlen: 'kita:perlenrahmen', turnmatte: 'kita:turnmatte',
    tafel: 'kita:schultafel', matsch: 'kita:matschkueche', kletter: 'kita:klettergeruest', sand: 'kita:sandkasten',
    laterne: 'kita:laterne', lampe: 'kita:lampe', glocke: 'kita:glocke', dose: 'kita:brotdose', bild: 'kita:bild',
  };
  const POSE = {
    klatschen: 'kita:klatschen', bauen: 'kita:bauen', wiegen: 'kita:wiegen', malen: 'kita:malen', tafel: 'kita:tafel',
    zaehlen: 'kita:zaehlen', turnen: 'kita:turnen', klettern: 'kita:klettern', matschen: 'kita:matschen',
    winken: 'kita:winken', packen: 'kita:packen', arme: 'kita:arme', zeigen: 'kita:zeigen', haengen: 'kita:aufhaengen',
    schlafen: 'kita:mittagsschlaf',
  };
  const SND = {
    bell: 'kita:kita_bell', lied: 'kita:kita_clap_song', mud: 'kita:kita_mud', nap: 'kita:kita_nap_music',
    kloetze: 'kita:block_tumble', kreide: 'kita:chalk', perle: 'kita:bead_click', matte: 'kita:mat_boing',
    puppe: 'kita:doll_coo', klatsch: 'kita:clap',
  };
  const PART = { matsch: 'kita:matsch', klotz: 'kita:klotz', kreide: 'kita:kreide' };
  const ICON = { ort: 'kita:ort', hand: 'kita:hand', dose: 'kita:brotdose', bild: 'kita:bild' };
  const ACT = {
    bringen: 'kita:bringen', winken: 'kita:winken', abholen: 'kita:abholen', rennen: 'kita:rennen',
    schulweg: 'kita:schulweg', programm: 'kita:programm', klatsch: 'kita:klatschspiel', mitklatsch: 'kita:mitklatschen',
    aufhaengen: 'kita:bild_aufhaengen',
  };

  // Tagesablauf in Stunden (PS.Cal.time); geöffnet 7:30–17:00
  const ZEIT = { auf: 7.5, zu: 17, bringen: [7, 9.5], kreis: [8.5, 10], essen: [11.5, 13], schlaf: [12.75, 14.5],
    abholen: [15, 18], heim: 17.25 };
  const KINDER = ['kleinkind', 'kind'];
  const SPIELER = ['kleinkind', 'kind', 'teen'];
  const GROSSE = ['erwachsen', 'senior'];
  const MOTIVE = 5;           // Sonne, Katze, Haus, Blume, Regenbogen
  const BILDER_MAX = 4;       // Bilderwand
  const FENSTER_X = 90, ABHOL_X = 72;

  // Beide Betreuungspersonen zuerst, damit sie auch bei wenig freien Figurenplätzen da sind.
  const LEUTE = [
    { rolle: 'fachkraft', stage: 'erwachsen', look: { skin: '#c68a5c', hair: '#2e2326', hairStyle: 'long', outfit: 5 }, pitch: 215 },
    { rolle: 'lehrkraft', ort: SCHULE, stage: 'erwachsen', look: { skin: '#e2a982', hair: '#5e3827', hairStyle: 'short', outfit: 2 }, pitch: 190 },
    { rolle: 'k1', stage: 'kind', look: { skin: '#9c6440', hair: '#2e2326', hairStyle: 'short', outfit: 2 }, pitch: 345 },
    { rolle: 'k2', ort: SCHULE, stage: 'kind', look: { skin: '#fbe3cf', hair: '#c8642e', hairStyle: 'pigtails', outfit: 3 }, pitch: 365 },
    { rolle: 'k3', stage: 'kleinkind', look: { skin: '#e2a982', hair: '#8a4b2a', hairStyle: 'short', outfit: 6 }, pitch: 390 },
    { rolle: 'k4', ort: SCHULE, stage: 'kind', look: { skin: '#6e4430', hair: '#3b2a2a', hairStyle: 'pigtails', outfit: 1 }, pitch: 335 },
  ];

  // ---------------------------------------------------------------------------
  // Hilfen
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const intIn = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? U.clamp(Math.floor(v), a, b) : d);

  function blank() {
    const leute = {};
    for (const p of LEUTE) leute[p.rolle] = null;
    return { leute, offen: -1, zu: -1, bilder: [] };
  }

  /** Pack-Daten S.ext.kita (legt der Kern über save.sanitize an) */
  const dat = (S) => S.ext[ID];
  /** Daten je Figur c.ext.kita: { rolle?, tag, weg, kreis, essen, schlaf, rucksack, winken, abholung, bild, krank } */
  function kd(c) {
    const e = c.ext || (c.ext = {});
    if (!isObj(e.kita)) e.kita = {};
    return e.kita;
  }
  const Life = PS.Life;
  const stage = (c) => Life.stage(c), locOf = (e) => Life.locOf(e), grp = (id) => Life.groupOf(id);
  const homeOf = (c) => Life.homeOf(c);
  const campus = (loc) => loc === ID || loc === SCHULE;
  const atKita = (e) => campus(locOf(e));
  const ziel = (c) => stage(c) === 'kleinkind' ? ID : SCHULE;
  const atHome = (c) => homeOf(c) != null && grp(locOf(c)) === grp(homeOf(c));
  const sameHome = (a, b) => !!homeOf(a) && grp(homeOf(a)) === grp(homeOf(b));
  const free = (c) => c.mode !== 'travel' && c.mode !== 'held' && c.mode !== 'fall' && c.mode !== 'carried';
  const isRolle = (c) => !!(c.ext && isObj(c.ext.kita) && c.ext.kita.rolle);
  function hours(S) {
    const t = PS.Cal.time(S);
    return t.h + t.m / 60;
  }
  const inside = (h, w) => h >= w[0] && h < w[1];
  const heute = (S) => PS.Cal.day(S);

  /** Kita-Tag? (Elternschalter, werktags 5 von 7) */
  function kitaTag(S) {
    return PS.Settings.get(ID, 'tage') !== 'aus' && PS.Cal.isWorkday(S);
  }
  /** Kita gerade geöffnet? */
  function offen(S) {
    const h = hours(S);
    return kitaTag(S) && h >= ZEIT.auf && h < ZEIT.zu;
  }
  // Ein Kind mit einem Zustand (Schnupfen) bleibt an diesem Tag daheim und wird dort umsorgt (hd-8): Wird es krank,
  // bevor es in der Kita ist, merkt sich das Pack den Tag (kd.krank), auch wenn es mittags schon wieder gesund ist.
  const krankHeute = (S, k) =>
    (!!k.ext && isObj(k.ext.kita) && k.ext.kita.krank === heute(S)) || PS.Life.conditions(S, k).length > 0;
  /** Ist die Figur heute in der Kita (gebracht oder selbst hingegangen)? */
  function inKita(S, c) {
    return atKita(c) && !!c.ext && isObj(c.ext.kita) && c.ext.kita.tag === heute(S);
  }

  function vis(S, loc) { return PS.Sim.isVisible(S, loc); }
  function sfx(S, name, loc, opts) {
    if (!vis(S, loc)) return;
    PS.Sim.sfx(name, Object.assign({ at: loc }, opts || {}));
  }
  function puffAt(S, e, kind, n, opts, dy) {
    if (!vis(S, locOf(e))) return;
    PS.Sim.puff(S, locOf(e), kind, e.x, e.y - (dy == null ? 20 : dy), n, opts);
  }
  const rectOf = (o) => PS.Loc.of(o).objRect(o);
  function puffObj(S, o, kind, n, opts, dy) {
    if (!vis(S, locOf(o))) return;
    const r = rectOf(o);
    PS.Sim.puff(S, locOf(o), kind, r.x + r.w / 2, r.y + (dy || 0), n, opts);
  }
  const hasTag = (o, tag) => PS.World.hasTag(o, tag);
  function emote(c, kind, dur) {
    if (c.mode === 'idle' || c.mode === 'busy') c.emote = { kind, t: 0, dur: dur || 1 };
  }
  // Motiv eines neuen Bildes: aus Tag und Figur, deterministisch, ohne Zufall
  function motiv(S, c) {
    let h = heute(S) * 7;
    const id = String(c.id);
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973;
    return h % MOTIVE;
  }
  function findChar(S, id) { return id ? PS.Sim.findChar(S, id) : null; }
  function findObj(S, id) { return id ? PS.Sim.findObj(S, id) : null; }
  const useObj = (S, c, o) => !!(o && PS.Sim.Cmd.use(S, c, o));

  // Reise mehrerer Figuren zusammen (alle oder keiner). Alltagsweg (B5, alltag-2): ohne Ausflugs-Schalter, Takt und
  // Nachtregel des Kerns; „kein Kind allein“ prüft der Kern trotzdem.
  const ALLTAG = { alltag: true };
  const reise = (S, ids, to) => PS.Sim.travelGroup(S, ids, to, ALLTAG);
  // 03 §6.1: Bliebe ohne a (und ohne die Mitgehenden) eine Kind-Figur ohne große Figur daheim?
  function alleinDaheim(S, a, mit) {
    let klein = false, gross = false;
    for (const k of S.chars) {
      if (k === a || mit.indexOf(k) >= 0 || isRolle(k) || !sameHome(a, k) || !atHome(k)) continue;
      const st = stage(k);
      if (GROSSE.indexOf(st) >= 0) gross = true;
      else if (st !== 'teen') klein = true;
    }
    return klein && !gross;
  }

  // ---------------------------------------------------------------------------
  // Fachkraft und Kita-Kinder kommen und gehen
  function imAway(S, id) {
    const list = PS.Life.away(S) || [];
    for (const a of list) if (a && a.rec && a.rec.id === id) return true;
    return false;
  }

  // Freie Plätze für Fachkraft und Kita-Kinder: 8 je Ort, Ankommende zählen mit (Loc.count). Frei bleibt
  // Platz für die Kinder der Familien, die noch kommen, und für einen Erwachsenen zum Bringen oder Abholen.
  function platz(S, ort) {
    let n = PS.LIMITS.charsPerLoc - 1 - PS.Loc.count(S, ort, 'chars');
    for (const k of S.chars) if (!isRolle(k) && homeOf(k) != null && SPIELER.indexOf(stage(k)) >= 0 &&
      ziel(k) === ort && locOf(k) !== ort && !(k.mode === 'travel' && k.travel && k.travel.to === ort)) n--;
    return n;
  }

  function ankommen(S) {
    if (PS.Settings.get(ID, 'leute') === false) return 0;
    const d = dat(S);
    let n = 0;
    LEUTE.forEach((p, i) => {
      const at = { loc: p.ort || ID, level: 0, x: p.ort ? 116 + i * 18 : 54 + i * 25 };
      const id = d.leute[p.rolle];
      const c = findChar(S, id);
      if ((c && c.home == null) || (p.stage !== 'erwachsen' && platz(S, at.loc) <= 0)) return;
      let neu = null;
      const freund = p.rolle === 'k1' ? 0 : p.rolle === 'k2' ? 1 : p.rolle === 'k4' ? 2 : -1;
      const fr = freund >= 0 && PS.Packs.api('freunde');
      // Vorhandene alte Kita-Kinder mit eigener Identität behalten. Neu verteilte Plätze können
      // Freunde aufnehmen, die sonst in einem zweiten NPC stecken würden.
      const gemeinsam = fr && typeof fr.kitaAnkommen === 'function' && typeof fr.freundId === 'function' &&
        (!id || id === fr.freundId(S, freund) || (!c && !imAway(S, id)));
      if (gemeinsam) {
        neu = fr.kitaAnkommen(S, freund, at);
        d.leute[p.rolle] = fr.freundId(S, freund);
        if (!neu) return;     // gerade zu Besuch an einem anderen Ort; keine zweite Kopie erzeugen
      } else if (id && !c && imAway(S, id)) neu = PS.Life.recall(S, id, at);
      if (!neu && !gemeinsam && (!id || c || !imAway(S, id))) {
        neu = PS.Life.spawn(S, { stage: p.stage, look: Object.assign({ accessories: [] }, p.look), voice: { pitch: p.pitch },
          home: null }, at);
        if (neu) d.leute[p.rolle] = neu.id;
      }
      if (!neu) return;
      kd(neu).rolle = p.rolle;
      for (const k of ['hunger', 'energy']) if (k in neu.needs) neu.needs[k] = Math.max(neu.needs[k], 80);   // über Nacht daheim
      n++;
    });
    if (n) for (const ort of [ID, SCHULE]) sfx(S, SND.bell, ort);
    return n;
  }

  // Abends: Kita-Kinder gehen heim; die Fachkraft erst, wenn alle Kinder der Familien abgeholt sind (B5, alltag-2)
  function heimgehen(S) {
    const d = dat(S);
    let n = 0;
    for (const p of LEUTE) {
      const c = findChar(S, d.leute[p.rolle]);
      if (c && p.stage === 'erwachsen' && nochDa(S, locOf(c)).length) continue;
      if (c && c.home == null && atKita(c) && PS.Life.leave(S, c, 'heimweg', {})) n++;
    }
    return n;
  }
  // Kinder der Familien (nicht Kita-Kinder), die noch in der Kita sind
  function nochDa(S, ort) {
    const out = [];
    for (const k of S.chars) {
      if (isRolle(k) || homeOf(k) == null || GROSSE.indexOf(stage(k)) >= 0 || stage(k) === 'teen' || locOf(k) !== ort || !free(k)) continue;
      out.push(k);
    }
    return out;
  }
  // Nach Kita-Schluss: Ist niemand gekommen, bringt die Fachkraft die Kinder einer Familie selbst heim (ab
  // ZEIT.abholen[1]); sind alle weg, geht sie auch. Ohne Fachkraft holt kern:abholen die Kinder abends ab.
  function fachkraftAbends(S, rolle) {
    const d = dat(S), f = findChar(S, d.leute[rolle]);
    if (!f || f.home != null || !atKita(f) || !free(f) || f._leave) return;
    const da = nochDa(S, locOf(f));
    if (!da.length) { PS.Life.leave(S, f, 'heimweg', {}); return; }
    const t = hours(S);
    if (t >= ZEIT.auf && t < ZEIT.abholen[1]) return;
    const h = homeOf(da[0]);
    const mit = da.filter((k) => sameHome(k, da[0])).map((k) => k.id);
    if (h && PS.Loc.get(h) && reise(S, [f.id].concat(mit), h)) {
      for (const id of mit) { const k = findChar(S, id); if (k) kd(k).abholung = heute(S); }
    }
  }

  // ---------------------------------------------------------------------------
  // Kinder einer Familie, die heute noch in die Kita müssen / dort abgeholt werden können
  function zuBringen(S, a) {
    const out = [];
    for (const k of S.chars) {
      if (k === a || isRolle(k) || KINDER.indexOf(stage(k)) < 0 || !free(k)) continue;
      if (!sameHome(a, k) || !atHome(k) || krankHeute(S, k)) continue;
      const e = k.ext && isObj(k.ext.kita) ? k.ext.kita : {};
      if (e.tag === heute(S) || e.weg === heute(S)) continue;
      out.push(k);
    }
    return out;
  }
  function zuHolen(S, a) {
    const out = [];
    for (const k of S.chars) {
      if (k === a || isRolle(k) || KINDER.indexOf(stage(k)) < 0 || !free(k) || !sameHome(a, k)) continue;
      const e = k.ext && isObj(k.ext.kita) ? k.ext.kita : {};
      if (e.tag === heute(S) && e.abholung !== heute(S) && atKita(k)) out.push(k);
    }
    return out;
  }

  /** Erwachsener packt die Brotdose und bringt alle Kita-Kinder seiner Familie hin (auch für andere Packs) */
  function bringen(S, a, ctx) {
    const kinder = zuBringen(S, a);
    if (!kinder.length || alleinDaheim(S, a, kinder)) return false;
    for (const k of kinder) kd(k).weg = heute(S);
    const ids = kinder.map((k) => k.id);
    kd(a).bringt = ids;
    let ort = null;
    if (ctx && ctx.nearest) ort = ctx.nearest(a, (o) => hasTag(o, 'kuehlschrank') || hasTag(o, 'herd') || hasTag(o, 'tisch'), { free: false });
    if (ort && PS.Sim.walkTo(S, a, ort, { action: ACT.bringen, kinder: ids })) return true;
    if (PS.Sim.busy(S, a, { dur: 2.5, pose: POSE.packen, action: ACT.bringen, data: { kinder: ids } })) return true;
    return losBringen(S, a, ids);
  }

  function losBringen(S, a, ids) {
    const mit = [];
    for (const id of ids) {
      const k = findChar(S, id);
      if (!k || !atHome(k) || !free(k)) continue;
      if (!k.item) PS.Sim.give(S, k, T.dose, { from: a });
      kd(k).tag = heute(S);
      mit.push(k.id);
    }
    if (!mit.length) return false;
    puffAt(S, a, 'sparkle', 5, { spread: 6 }, 22);
    PS.Sim.say(a, 'happy', 2);
    // Bei Geschwistern geht die ganze Gruppe zuerst zur Kita. Nach dem Winken begleitet
    // derselbe Erwachsene die Schulkinder weiter, sobald die Kleinen dort betreut sind.
    const ort = mit.some((id) => ziel(findChar(S, id)) === ID) ? ID : SCHULE;
    if (!reise(S, [a.id].concat(mit), ort)) {
      for (const id of mit) { const k = findChar(S, id); if (k) { kd(k).tag = -1; kd(k).weg = -1; } }
      return false;
    }
    kd(a).winken = heute(S);
    kd(a).winkKinder = mit;
    PS.emit(ID + ':gebracht', { S, c: a, kinder: mit });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Spielstand
  function sanitize(raw) {
    const d = blank();
    if (!isObj(raw)) return d;
    if (isObj(raw.leute)) for (const p of LEUTE) {
      const v = raw.leute[p.rolle];
      d.leute[p.rolle] = typeof v === 'string' && v.length > 0 && v.length < 64 ? v : null;
    }
    d.offen = intIn(raw.offen, -1, 1e7, -1);
    d.zu = intIn(raw.zu, -1, 1e7, -1);
    if (Array.isArray(raw.bilder)) {
      for (const b of raw.bilder) if (d.bilder.length < BILDER_MAX && typeof b === 'number' && isFinite(b)) d.bilder.push(U.clamp(Math.floor(b), 0, MOTIVE - 1));
    }
    return d;
  }

  // ---------------------------------------------------------------------------
  // Aktionen (02 §4.7)
  const actions = {
    // Morgens: Brotdose packen, Kinder hinbringen
    [ACT.bringen]: {
      band: 'routine', stages: GROSSE, cooldown: 90,
      plan(S, c) {
        if (!kitaTag(S) || !inside(hours(S), ZEIT.bringen) || !atHome(c) || isRolle(c)) return null;
        const kinder = zuBringen(S, c);
        return kinder.length && !alleinDaheim(S, c, kinder) ? { score: 70, target: kinder[0].id } : null;
      },
      run(S, c, plan, ctx) { return bringen(S, c, ctx); },
      arrive(S, c, goal) {
        if (!PS.Sim.busy(S, c, { dur: 2.5, pose: POSE.packen, action: ACT.bringen, data: { kinder: goal.kinder } })) losBringen(S, c, goal.kinder || []);
      },
      done(S, c, data, interrupted) {
        const ids = (data && Array.isArray(data.kinder)) ? data.kinder : [];
        if (interrupted) { for (const id of ids) { const k = findChar(S, id); if (k) kd(k).weg = -1; } return; }
        losBringen(S, c, ids);
      },
    },
    // In der Kita: am Fenster winken, dann heim
    [ACT.winken]: {
      band: 'routine', stages: GROSSE, cooldown: 20,
      plan(S, c) {
        const e = c.ext && isObj(c.ext.kita) ? c.ext.kita : null;
        if (!e || e.winken !== heute(S) || !atKita(c) || hours(S) >= 12) return null;
        return { score: 95, target: null };
      },
      run(S, c) {
        if (PS.Sim.walkTo(S, c, { loc: locOf(c), level: 0, x: FENSTER_X }, { action: ACT.winken })) return true;
        return actions[ACT.winken].arrive(S, c, {}) !== false;
      },
      arrive(S, c) {
        const ok = PS.Sim.busy(S, c, { dur: 2, pose: POSE.winken, action: ACT.winken, data: {} });
        const e = kd(c);
        for (const id of e.winkKinder || []) {
          const k = findChar(S, id);
          if (!k || locOf(k) !== locOf(c) || ziel(k) !== locOf(c)) continue;
          emote(k, 'wave', 1.2);
          PS.Sim.say(k, 'happy', 2);
          PS.Feelings.cause(S, k, 'gluecklich', { staerke: 1, quelle: ID });
        }
        puffAt(S, c, 'heart', 2, { vy: -14 }, 28);
        if (!ok) actions[ACT.winken].done(S, c, {}, false);
        return ok;
      },
      done(S, c) {
        const e = kd(c);
        const h = homeOf(c);
        if (locOf(c) === ID && Array.isArray(e.winkKinder)) {
          const weiter = e.winkKinder.filter((id) => {
            const k = findChar(S, id);
            return k && locOf(k) === ID && ziel(k) === SCHULE && free(k) && sameHome(c, k);
          });
          if (weiter.length) {
            if (reise(S, [c.id].concat(weiter), SCHULE)) e.winkKinder = weiter;
            return;
          }
        }
        // B5: Ohne Große bei den Kindern (Fachkraft noch nicht da) bleibt sie und winkt später noch einmal
        if (h && !PS.Sim.Cmd.travel(S, c, h, ALLTAG) && hours(S) < 12) return;
        e.winken = -1;
        e.winkKinder = null;
      },
    },
    // Nachmittags abholen: hinlaufen (mit Reise), Kind rennt in die Arme, Bild mit nach Hause
    [ACT.abholen]: {
      band: 'routine', stages: GROSSE, cooldown: 90,
      plan(S, c) {
        if (!inside(hours(S), ZEIT.abholen) || !atHome(c) || isRolle(c)) return null;
        const kinder = zuHolen(S, c);
        return kinder.length && !alleinDaheim(S, c, []) ? { score: 65, target: kinder[0].id } : null;
      },
      run(S, c) {
        const kinder = zuHolen(S, c);
        if (!kinder.length) return false;
        const ids = kinder.map((k) => k.id);
        const ort = kinder.some((k) => locOf(k) === ID) ? ID : SCHULE;
        if (!PS.Sim.walkTo(S, c, { loc: ort, level: 0, x: ABHOL_X }, { action: ACT.abholen, kinder: ids, alltag: true })) return false;
        for (const k of kinder) kd(k).abholung = heute(S);
        return true;
      },
      arrive(S, c, goal) {
        const ids = goal && Array.isArray(goal.kinder) ? goal.kinder : [];
        for (let i = 0; i < ids.length; i++) {
          const k = findChar(S, ids[i]);
          if (!k || locOf(k) !== locOf(c) || !free(k)) continue;
          PS.Sim.walkTo(S, k, { loc: locOf(c), level: c.level, x: c.x + 7 + i * 5 }, { action: ACT.rennen, zu: c.id });
          PS.Sim.say(k, 'excited', 2);
        }
        if (!PS.Sim.busy(S, c, { dur: 3, pose: POSE.arme, action: ACT.abholen, data: { kinder: ids } })) {
          actions[ACT.abholen].done(S, c, { kinder: ids }, false);
        }
      },
      done(S, c, data) {
        const ids = data && Array.isArray(data.kinder) ? data.kinder : [];
        const mit = [];
        for (const id of ids) {
          const k = findChar(S, id);
          // Die Gruppenreise sammelt Geschwister auch am zweiten Eingang ein.
          if (!k || !atKita(k) || !free(k) || !sameHome(c, k)) continue;
          mit.push(k.id);
          puffAt(S, k, 'heart', 3, { vy: -16 }, 22);
          PS.Life.bump(S, c, k, 2);
          PS.Feelings.cause(S, k, 'gluecklich', { staerke: 2, quelle: ID });
          const e = kd(k);
          if (k.item === T.dose) { PS.Sim.take(S, k); puffAt(S, k, 'sparkle', 3, { spread: 4 }, 12); }
          if (typeof e.bild === 'number' && e.bild >= 0 && !k.item && PS.Sim.give(S, k, T.bild, { data: { v: e.bild }, from: c })) {
            PS.Feelings.cause(S, k, 'stolz', { staerke: 2, quelle: ID });
            PS.emit(ID + ':bild', { S, c: k, motiv: e.bild });
            e.bild = -1;
          }
        }
        PS.Sim.say(c, 'happy', 3);
        sfx(S, 'happy', locOf(c));
        const h = homeOf(c);
        if (h && reise(S, [c.id].concat(mit), h)) {
          if (mit.length) PS.emit(ID + ':abgeholt', { S, c, kinder: mit });
        } else for (const id of mit) kd(findChar(S, id)).abholung = -1;
      },
    },
    // Kind rennt dem Abholer in die Arme (nur über abholen gestartet)
    [ACT.rennen]: {
      band: 'routine', stages: SPIELER, cooldown: 0,
      plan() { return null; },
      run() { return false; },
      arrive(S, c, goal) {
        const a = findChar(S, goal && goal.zu);
        if (a) c.dir = a.x >= c.x ? 1 : -1;
        PS.Sim.busy(S, c, { dur: 1.5, pose: POSE.arme, action: ACT.rennen, data: {} });
        puffAt(S, c, 'heart', 2, { vy: -14 }, 18);
      },
      done() {},
    },
    // Teens gehen allein zur Schule und zurück. Kinder gehen nie allein (B5): Sie warten mit der Fachkraft, die sie
    // nach ZEIT.abholen selbst heimbringt, wenn niemand kam (fachkraftAbends).
    [ACT.schulweg]: {
      band: 'routine', stages: SPIELER, cooldown: 120,
      plan(S, c) {
        if (isRolle(c) || !homeOf(c)) return null;
        const h = hours(S), st = stage(c);
        const e = c.ext && isObj(c.ext.kita) ? c.ext.kita : {};
        if (st === 'teen' && kitaTag(S) && inside(h, ZEIT.bringen) && atHome(c) && e.tag !== heute(S)) return { score: 60, target: SCHULE };
        if (st === 'teen' && atKita(c) && e.tag === heute(S) && h >= 15.5) return { score: 60, target: homeOf(c) };
        return null;
      },
      run(S, c, plan) {
        if (!PS.Sim.Cmd.travel(S, c, plan.target, ALLTAG)) return false;
        if (plan.target === SCHULE) kd(c).tag = heute(S);
        else kd(c).abholung = heute(S);
        PS.Sim.say(c, 'happy', 2);
        return true;
      },
    },
    // Tagesablauf in der Kita: Rucksack an die Garderobe, Morgenkreis, Mittagessen, Mittagsschlaf
    [ACT.programm]: {
      band: 'routine', stages: ['kleinkind', 'kind', 'teen', 'erwachsen'], cooldown: 25,
      plan(S, c, ctx) {
        if (!atKita(c) || !kitaTag(S)) return null;
        const rolle = isRolle(c), st = stage(c);
        if (st === 'erwachsen' && kd(c).rolle !== 'fachkraft' && kd(c).rolle !== 'lehrkraft') return null;
        const h = hours(S), e = kd(c), day = heute(S);
        const near = (type) => ctx.nearest(c, (o) => o.type === type, { free: true });
        if (!rolle && st !== 'erwachsen' && e.tag === day && e.rucksack !== day && h < 11) {
          const o = near(T.garderobe);
          if (o) return { score: 85, target: o.id, step: 'rucksack' };
        }
        if (locOf(c) === ID && inside(h, ZEIT.kreis) && e.kreis !== day) {
          const o = near(T.morgenkreis);
          if (o) return { score: 75, target: o.id, step: 'kreis' };
        }
        if (inside(h, ZEIT.essen) && e.essen !== day && c.needs && c.needs.hunger < 90) {
          if (c.item === T.dose) return { score: 85, target: null, step: 'dose' };
          const o = near(T.essenswagen);
          if (o) return { score: 70, target: o.id, step: 'essen' };
        }
        if (KINDER.indexOf(st) >= 0 && inside(h, ZEIT.schlaf) && e.schlaf !== day && c.needs && c.needs.energy < 92) {
          const o = near(T.matten);
          if (o) return { score: 72, target: o.id, step: 'schlaf' };
        }
        return null;
      },
      run(S, c, plan) {
        const e = kd(c);
        const step = plan.step || 'kreis';
        e[step === 'dose' ? 'essen' : step] = heute(S);
        if (step === 'dose') return !!PS.Sim.useItem(S, c);
        return useObj(S, c, findObj(S, plan.target));
      },
    },
    // Klatschspiel: zwei spielen zusammen und sammeln Herzen (auch im Miteinander-Rad)
    [ACT.klatsch]: {
      band: 'wunsch', stages: ['kleinkind', 'kind', 'teen', 'erwachsen'], cooldown: 70,
      ring: { icon: ICON.hand, on: 'char', minHerzen: 0, when(S, a, b) { return SPIELER.indexOf(stage(a)) >= 0 || SPIELER.indexOf(stage(b)) >= 0; } },
      plan(S, c, ctx) {
        if (!atKita(c)) return null;
        const st = stage(c);
        if (st === 'erwachsen' && kd(c).rolle !== 'fachkraft') return null;
        const list = ctx.chars || S.chars;
        let best = null, bestD = 1e9;
        for (const b of list) {
          if (b === c || !free(b) || b.mode === 'use' || b.mode === 'busy' || SPIELER.indexOf(stage(b)) < 0 || locOf(b) !== locOf(c)) continue;
          const dd = Math.abs(b.x - c.x) + (b.level === c.level ? 0 : 200);
          if (dd < bestD) { bestD = dd; best = b; }
        }
        return best ? { score: 30, target: best.id } : null;
      },
      run(S, c, plan) {
        const b = findChar(S, plan.target);
        if (!b || b === c) return false;
        const x = b.x + (b.x >= c.x ? -9 : 9);
        return !!PS.Sim.walkTo(S, c, { loc: locOf(b), level: b.level, x }, { action: ACT.klatsch, mit: b.id });
      },
      arrive(S, c, goal) {
        const b = findChar(S, goal && goal.mit);
        if (!b || locOf(b) !== locOf(c) || Math.abs(b.x - c.x) > 30 || !free(b)) return;
        c.dir = b.x >= c.x ? 1 : -1;
        b.dir = -c.dir;
        PS.Sim.busy(S, c, { dur: 3.5, pose: POSE.klatschen, action: ACT.klatsch, data: { mit: b.id } });
        if (b.mode !== 'use') PS.Sim.busy(S, b, { dur: 3.5, pose: POSE.klatschen, action: ACT.mitklatsch, data: { mit: c.id } });
        sfx(S, SND.klatsch, locOf(c));
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        const b = findChar(S, data && data.mit);
        if (b) PS.Life.bump(S, c, b, 3);
        puffAt(S, c, 'heart', 2, { vy: -14 }, 22);
        PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID });
        if (c.needs) c.needs.fun = Math.min(100, c.needs.fun + 10);
      },
    },
    [ACT.mitklatsch]: {
      band: 'wunsch', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 0,
      plan() { return null; },
      run() { return false; },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        if (c.needs) c.needs.fun = Math.min(100, c.needs.fun + 10);
        PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID });
      },
    },
    // Zu Hause: das mitgebrachte Bild aufhängen („Guck mal!“)
    [ACT.aufhaengen]: {
      band: 'routine', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 40,
      plan(S, c) {
        if (c.item !== T.bild || !atHome(c) || isRolle(c)) return null;
        return { score: 50, target: null };
      },
      run(S, c) {
        return !!PS.Sim.busy(S, c, { dur: 1.6, pose: POSE.zeigen, action: ACT.aufhaengen, data: {} });
      },
      done(S, c, data, interrupted) {
        if (interrupted || c.item !== T.bild) return;
        const it = PS.Sim.take(S, c);
        if (!it) return;
        const v = it.data && typeof it.data.v === 'number' ? U.clamp(Math.floor(it.data.v), 0, MOTIVE - 1) : 0;
        const L = PS.Loc.of(c);
        const x = Math.round(U.clamp(c.x - 6, 0, ((L && L.width) || PS.WORLD_W) - 12));
        const o = PS.World.addObject(S, { type: T.bild, loc: locOf(c), level: c.level, x });
        if (!o) { PS.Sim.give(S, c, T.bild, { data: it.data }); return; }
        o.state.motiv = v;
        puffObj(S, o, 'sparkle', 8, { spread: 6 });
        sfx(S, 'sparkle', locOf(c));
        PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
        PS.Sim.say(c, 'excited', 3);
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Posen (02 §4.5). fx nur im sichtbaren Ort (der Kern prüft das zusätzlich).
  const step = (t, hz) => Math.floor(t * hz) % 2;
  const SCHLAF_K = { k8: 'pose.' + POSE.schlafen + '.k8', k9: 'pose.' + POSE.schlafen + '.k9', k10: 'pose.' + POSE.schlafen + '.k10' };
  const DECKE = {};    // Decke in hellem Hemdton (Rückfall ohne Bild), je Farbe einmal gemischt
  const decke = (col) => DECKE[col] || (DECKE[col] = U.mix(col, '#ffffff', 0.35));
  const poses = {
    [POSE.klatschen]: { sitting: true, face: 'happy',
      arms(t) { const a = step(t, 4); return [a, a]; },
      fx: { every: 1.3, run(S, c) { puffAt(S, c, 'note', 1, { vy: -16 }, 24); } } },
    [POSE.bauen]: { sitting: true, face: 'happy',
      arms(t) { const a = step(t, 3); return [a, 1 - a]; },
      fx: { every: 2.2, run(S, c, o) { if (o) puffObj(S, o, 'star', 1, { vy: -14 }); sfx(S, SND.kloetze, locOf(c), { volume: 0.4 }); } } },
    [POSE.wiegen]: { sitting: true, face: 'happy',
      arms() { return [1, 1]; }, bob(t) { return step(t, 1.5); },
      fx: { every: 2.6, run(S, c) { puffAt(S, c, 'heart', 1, { vy: -12 }, 18); } } },
    [POSE.malen]: { sitting: true, face: 'happy',
      arms(t) { return [0, step(t, 3)]; },
      fx: { every: 1.7, run(S, c, o) { if (o) puffObj(S, o, 'paint', 2, { spread: 4 }); sfx(S, 'paint', locOf(c), { volume: 0.4 }); } } },
    [POSE.tafel]: { face: 'happy',
      arms() { return [0, 1]; }, bob(t) { return step(t, 3); },
      fx: { every: 1.5, run(S, c, o) { if (o) puffObj(S, o, PART.kreide, 2, { spread: 6, vy: 6, g: 20, life: 1 }, 8); sfx(S, SND.kreide, locOf(c), { volume: 0.5 }); } } },
    [POSE.zaehlen]: { face: 'happy',
      arms(t) { return [0, step(t, 2)]; },
      fx: { every: 1.1, run(S, c, o) { if (o) o.state.perlen = ((o.state.perlen | 0) + 1) % 16; sfx(S, SND.perle, locOf(c), { volume: 0.5 }); } } },
    [POSE.turnen]: { face: 'happy',
      arms() { return [1, 1]; }, bob(t) { return step(t, 3) ? -2 : 0; },
      fx: { every: 1.6, run(S, c) { puffAt(S, c, 'star', 1, { vy: -18 }, 16); sfx(S, SND.matte, locOf(c), { volume: 0.5 }); } } },
    [POSE.klettern]: { face: 'happy',
      arms(t) { const a = step(t, 2); return [a, 1 - a]; },
      anchor(S, c, o) {
        if (!o) return null;
        const r = rectOf(o), t = c.use && typeof c.use.t === 'number' ? c.use.t : 0;
        return { x: r.x + 17 + (step(t, 0.5) ? 4 : -4), y: r.y + 22 - (step(t, 1) ? 8 : 0) };
      },
      fx: { every: 2.4, run(S, c) { puffAt(S, c, 'star', 1, { vy: -16 }, 22); } } },
    [POSE.matschen]: { face: 'happy',
      arms(t) { return [step(t, 3), 0]; },
      fx: { every: 1.4, run(S, c, o) { if (o) puffObj(S, o, PART.matsch, 3, { vy: -30, g: 140, life: 0.9, floor: 190 }, 4); if (U.chance(0.5)) sfx(S, SND.mud, locOf(c), { volume: 0.5 }); } } },
    [POSE.winken]: { face: 'happy', arms(t) { return [0, step(t, 4)]; } },
    [POSE.packen]: { face: 'neutral', arms(t) { const a = step(t, 3); return [a, 1 - a]; } },
    [POSE.arme]: { face: 'happy', arms() { return [1, 1]; } },
    [POSE.zeigen]: { face: 'happy', arms() { return [0, 1]; }, bob(t) { return step(t, 2); } },
    [POSE.haengen]: { face: 'neutral', arms() { return [0, 1]; } },
    // Mittagsschlaf auf der Matte: Kopf auf dem Kissen (Stelle wie 'lie', damit Schlafmützen anderer Packs passen),
    // Decke mit Brust- und Fußbuckel, Unterarm auf dem Bauch. HD: pose.kita:mittagsschlaf.<k> (Pivot = Fußpunkt, Hemdfarbe
    // über cloth1), Kopf aus den Kern-Ebenen an head(); ohne Bild zeichnet draw dasselbe aus Rechtecken.
    [POSE.schlafen]: {
      sleep: true,
      face: () => 'sleep',
      sprite(c, S, F) { return SCHLAF_K[F.k] || SCHLAF_K['k' + F.hw] || SCHLAF_K.k9; },
      head(c, F) { return { x: F.x - 8, y: F.y - F.hh + 2 }; },
      draw(S, c, F) {
        const A = PS.Art, x = Math.round(F.x), y = Math.round(F.y);
        const hx = x - 8, hy = y - F.hh + 2, hr = hx + F.hw, top = y - F.hh + 4, end = hr + F.hw + 7;
        const d = decke(F.out.shirt);
        A.R(hx - 3, y - 1, F.hw + 5, 5, C.white);                           // Kissen
        A.drawHead(c, hx, hy, F.hw, F.hh, F.face, F.look);
        A.R(hr, top, 8, y + 4 - top, d); A.R(hr, top, 8, 1, C.ink);          // Brust und Bauch
        A.R(hr + 8, top + 2, end - hr - 11, y + 2 - top, d);                 // Beine
        A.R(end - 3, top + 1, 3, y + 3 - top, d); A.R(end - 3, top + 1, 3, 1, C.ink);   // Füße
        A.R(hr + 4, top - 1, 2, 2, F.look.skin);                             // Hand auf dem Bauch
      },
      box(c) { return { x0: c.x - 11, x1: c.x + 18, y0: c.y - 12, y1: c.y + 5 }; },
      fx: { every: 3.2, run(S, c) {
        puffAt(S, c, 'zzz', 1, { vx: 6, vy: -10, life: 2.4 }, 10);
        sfx(S, 'snore', locOf(c), { pitch: c.voice ? c.voice.pitch / 220 : 1, volume: 0.4 });
      } },
    },
  };

  // ---------------------------------------------------------------------------
  // Hand-Dinge (02 §4.20): Brotdose (Mittagessen) und das gemalte Bild. HD: sprite = Frame item.<name> (Pivot =
  // Handpunkt, Blatt art/kita.json), gezeichnet von den HD-Figuren (hd/figuren); draw bleibt Rückfall bis H3.
  const TEAL_D = U.mix(C.teal, C.ink, 0.3), BROT = '#f3d29a';
  const items = {
    [T.dose]: {
      sprite: 'item.' + T.dose,
      draw(x, y) {
        const A = PS.Art;
        A.box(x - 3, y - 3, 7, 5, C.teal);
        A.R(x - 2, y - 3, 5, 1, TEAL_D);
        A.P(x, y - 1, C.white);
      },
      use: { ads: { hunger: 16 }, dur: 4, pose: 'eat', consume: true },
      stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
    },
    [T.bild]: {
      sprite: 'item.' + T.bild,
      draw(x, y) {
        const A = PS.Art;
        A.R(x - 1, y - 6, 4, 8, C.white);
        A.R(x - 1, y - 6, 4, 1, C.greyLight);
        A.P(x, y - 4, C.yellow); A.P(x + 1, y - 2, C.red);
      },
      use: { ads: { fun: 6 }, dur: 2.5, pose: POSE.zeigen, consume: false },
      stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
    },
  };

  // ---------------------------------------------------------------------------
  // Partikel (höchstens 3 Rechtecke), Symbole (7×7). HD: Partikel zeichnen ihr Bild p.<name> (Pivot = Partikelpunkt,
  // Halbpixel; Klotz in 4 Farben nach p.seed), ohne Bild die Rechtecke wie bisher. Symbole: icon.<name> im Blatt,
  // A.icon nimmt sie von selbst (PS.R.icons bleibt Rückfall und Ortssymbol).
  const MATSCH = '#8a5a3a', MATSCH_D = U.mix('#8a5a3a', C.ink, 0.3);
  const KLOTZ = [C.red, C.yellow, C.blue, C.green];
  const pSpr = (A, name, p) => !!PS.Sprites && PS.Sprites.drawable(name) && A.spr(name, p.x, p.y);
  const P_MATSCH = 'p.' + PART.matsch, P_KREIDE = 'p.' + PART.kreide;
  const P_KLOTZ = [0, 1, 2, 3].map((i) => 'p.' + PART.klotz + '.' + i);
  const particles = {
    [PART.matsch](A, p, x, y) { if (pSpr(A, P_MATSCH, p)) return; A.R(x, y, 2, 2, MATSCH); A.P(x + 1, y + 1, MATSCH_D); },
    [PART.klotz](A, p, x, y) {
      const i = Math.floor((p.seed || 0) * 4) & 3;
      if (!pSpr(A, P_KLOTZ[i], p)) A.R(x - 1, y - 1, 3, 3, KLOTZ[i]);
    },
    [PART.kreide](A, p, x, y) { if (!pSpr(A, P_KREIDE, p)) A.P(x, y, '#fffaf2'); },
  };
  const icons = {
    [ICON.ort]: { rows: ['...r...', '..rrr..', '.rrrrr.', '.yyyyy.', '.yyyyy.', 'bbb.bbb', 'bbb.bbb'], pal: { r: C.red, y: C.yellow, b: C.blue } },
    [ICON.hand]: { rows: ['.h.h.h.', '.h.h.h.', 'hhhhhh.', 'hhhhhhh', 'hhhhhs.', '.hhhs..', '.sss...'], pal: { h: '#f6d0b1', s: '#e2a982' } },
    [ICON.dose]: { rows: ['.......', '.ddddd.', 'ttttttt', 'ttwtttt', 'ttttttt', 'ttttttt', '.......'], pal: { d: TEAL_D, t: C.teal, w: C.white } },
    [ICON.bild]: { rows: ['wwwwwww', 'wyywwww', 'wyywwww', 'wwwwwww', 'wgwwgww', 'ggggggg', 'wwwwwww'], pal: { w: C.white, y: C.yellow, g: C.green } },
  };

  // ---------------------------------------------------------------------------
  // Töne (03 §4): weich, kurz, Spitze ≤ 0,30; Lied in C-Dur-Pentatonik
  const sounds = {
    [SND.bell](A, c, d, t, p, v) {   // Glöckchen an der Tür: zwei weiche Schläge
      let end = t;
      for (let i = 0; i < 2; i++) {
        const s = t + i * 0.24, f = (i ? 1175 : 1568) * p;
        A.T(c, d, s, { f: f * 2.01, a: 0.002, r: 0.22, v: 0.03 * v });
        end = A.T(c, d, s, { f, a: 0.003, r: 0.7, v: 0.16 * v });
      }
      return end;
    },
    [SND.lied](A, c, d, t, p, v) {   // Klatschlied: eigenes Motiv, Klatscher auf 2 und 4
      const notes = [523, 659, 784, 659, 587, 523, 784, 1047];
      let end = t;
      for (let i = 0; i < notes.length; i++) {
        const s = t + i * 0.19;
        end = A.T(c, d, s, { w: 'triangle', f: notes[i] * p, a: 0.004, h: 0.05, r: 0.14, v: 0.17 * v });
        if (i % 2 === 1) A.N(c, d, s, { ft: 'bandpass', f: 1500, q: 1.2, a: 0.003, r: 0.06, v: 0.3 * v });
      }
      return end;
    },
    [SND.mud](A, c, d, t, p, v) {    // Matsch: weiches Platschen
      A.N(c, d, t, { ft: 'lowpass', f: 900 * p, f2: 300 * p, gl: 0.16, q: 1, a: 0.004, r: 0.18, v: 0.5 * v });
      return A.T(c, d, t + 0.01, { f: 240 * p, f2: 150 * p, gl: 0.12, a: 0.004, r: 0.12, v: 0.14 * v });
    },
    [SND.nap](A, c, d, t, p, v) {    // Spieluhr zum Mittagsschlaf
      const notes = [1047, 880, 784, 659, 784, 523];
      let end = t;
      for (let i = 0; i < notes.length; i++) {
        const s = t + i * 0.3;
        A.T(c, d, s, { f: notes[i] * 2 * p, a: 0.002, r: 0.2, v: 0.025 * v });
        end = A.T(c, d, s, { f: notes[i] * p, a: 0.003, r: 0.55, v: 0.11 * v });
      }
      return end;
    },
    [SND.kloetze](A, c, d, t, p, v) { // Holzklötze purzeln
      let end = t;
      for (let i = 0; i < 3; i++) {
        const s = t + i * 0.09;
        A.N(c, d, s, { ft: 'bandpass', f: 2200 * p, q: 2, a: 0.002, r: 0.04, v: 0.25 * v });
        end = A.T(c, d, s, { w: 'triangle', f: (900 - i * 160) * p, a: 0.001, r: 0.06, v: 0.16 * v });
      }
      return end;
    },
    [SND.kreide](A, c, d, t, p, v) { // Kreide: leises Kratzen, nie quietschig
      A.N(c, d, t, { ft: 'bandpass', f: 2600 * p, q: 2.5, a: 0.01, h: 0.05, r: 0.06, v: 0.22 * v });
      return A.N(c, d, t + 0.14, { ft: 'bandpass', f: 2300 * p, q: 2.5, a: 0.01, h: 0.04, r: 0.06, v: 0.18 * v });
    },
    [SND.perle](A, c, d, t, p, v) {  // Perle klickt
      A.T(c, d, t, { f: 2600 * p, a: 0.001, r: 0.03, v: 0.04 * v });
      return A.T(c, d, t, { f: 1800 * p, f2: 1500 * p, gl: 0.03, a: 0.001, r: 0.05, v: 0.13 * v });
    },
    [SND.matte](A, c, d, t, p, v) {  // Turnmatte federt
      return A.T(c, d, t, { f: 180 * p, f2: 330 * p, gl: 0.12, a: 0.004, r: 0.22, v: 0.2 * v });
    },
    [SND.puppe](A, c, d, t, p, v) {  // Puppe gluckst
      A.T(c, d, t, { w: 'triangle', f: 784 * p, f2: 880 * p, gl: 0.08, a: 0.004, r: 0.1, v: 0.12 * v });
      return A.T(c, d, t + 0.14, { w: 'triangle', f: 659 * p, f2: 587 * p, gl: 0.1, a: 0.004, r: 0.16, v: 0.12 * v });
    },
    [SND.klatsch](A, c, d, t, p, v) { // zwei Klatscher
      A.N(c, d, t, { ft: 'bandpass', f: 1500 * p, q: 1.1, a: 0.002, r: 0.06, v: 0.35 * v });
      return A.N(c, d, t + 0.16, { ft: 'bandpass', f: 1650 * p, q: 1.1, a: 0.002, r: 0.06, v: 0.35 * v });
    },
  };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 3, coreApi: 2, title: 'Kita & Schule',
    requires: ['grundhaus'],
    optional: ['uhr', 'geld', 'gefuehle', 'miteinander', 'charakter', 'fahrzeuge', 'berufe', 'basteln', 'kochen', 'wetter', 'freunde'],
    canDisable: true,

    poses, items, particles, icons, sounds, actions,
    ambients: { 'kita:hof': { day: [['bird', 2]], night: [['cricket', 1]], gap: [5, 12] } },

    on: {
      // Wer an einem Kita-Tag in die Kita kommt, ist „heute da“ (auch wenn das Kind ihn selbst schickt)
      locationEnter(e) {
        const S = e.S, c = e.e;
        if (!S || !c || !c.needs || S.chars.indexOf(c) < 0) return;
        if (isRolle(c)) {
          if (campus(e.from) && !campus(e.to) && !homeOf(c) && !offen(S)) PS.Life.leave(S, c, 'heimweg', {});
          return;
        }
        if (!campus(e.to)) return;
        if (!homeOf(c) || !offen(S)) return;
        const st = stage(c);
        if (SPIELER.indexOf(st) >= 0) {
          kd(c).tag = heute(S);
          sfx(S, SND.bell, e.to, { volume: 0.6 });
        }
      },
      conditionStart(e) {
        const S = e.S, c = e.c;
        if (S && c && KINDER.indexOf(stage(c)) >= 0 && homeOf(c) && !isRolle(c) && !atKita(c)) kd(c).krank = heute(S);
      },
      hotspotTapped(e) {
        const h = e.hotspot, S = e.S;
        if (!S || !h || grp(e.loc) !== ID) return;
        const id = typeof h === 'string' ? h : h.id;
        if (id === 'kita:tuer') sfx(S, SND.bell, ID);
        else if (id === 'kita:fenster') { sfx(S, 'sparkle', ID); if (vis(S, ID)) PS.Sim.puff(S, ID, 'sparkle', FENSTER_X, 156, 5, { spread: 7 }); }
      },
    },

    tickSlow(S) {
      const d = dat(S), h = hours(S);
      if (offen(S) && d.offen !== heute(S)) { d.offen = heute(S); ankommen(S); }
      if (d.offen === heute(S) && d.zu !== heute(S) && (h >= ZEIT.zu || h < ZEIT.auf)) {
        d.zu = heute(S);
        heimgehen(S);
        for (const o of S.objects) if (o.type === T.garderobe && atKita(o)) o.state.haken = 0;
      }
      if (!offen(S)) {
        fachkraftAbends(S, 'fachkraft');
        fachkraftAbends(S, 'lehrkraft');
      }
    },

    ui: {
      settings: {
        tage: { label: 'Kita und Schule', type: 'choice', choices: [['werktags', 'An Werktagen (5 von 7)'], ['aus', 'Aus']], default: 'werktags' },
        leute: { label: 'Betreuung, Lehrkraft und andere Kinder kommen', type: 'toggle', default: true },
      },
    },

    save: { sanitize },

    api: {
      kitaTag, offen, inKita,
      /** Ids von Fachkraft und Kita-Kindern (gerade im Spiel oder in der Ablage) */
      leute(S) { const d = dat(S); return LEUTE.map((p) => d.leute[p.rolle]).filter(Boolean); },
      /** Ein Erwachsener bringt die Kinder seiner Familie hin (z. B. aus fahrzeuge oder berufe) */
      bringen(S, a) { return bringen(S, a, null); },
      // intern für die übrigen Dateien des Packs (nicht für andere Packs)
      _k: { ID, SCHULE, T, POSE, SND, PART, ICON, ACT, ZEIT, MOTIVE, BILDER_MAX, KINDER, SPIELER, dat, kd, stage, locOf, grp,
        atKita, hours, heute, kitaTag, offen, sfx, puffObj, puffAt, rectOf, motiv, findChar, findObj, ankommen, heimgehen, sanitize, LEUTE },
    },
  });
})(globalThis.PS = globalThis.PS || {});
