// Pack „Schnupfen“ (schnupfen, Nr. 71): die milde Erkältung aus dem Elternentscheid „etwas realistischer“
// (plan/00 Z. 38, plan/03 §1.9, §3.3, §4.6, §6.1; Zustand nach plan/02 §4.21, Kern 27-zustaende.js).
//
// Tut:
// - Zustand 'schnupfen:schniefig': selten, höchstens einmal je Figur in 2 Spielwochen (14 Spieltage), im Haushalt
//   höchstens alle 3 Spieltage einer, im Herbst und Winter eher, im Sommer nie, nie in den ersten 2 Spieltagen,
//   nie für Babys und Gäste. Hält höchstens einen Spieltag (dauerMax 420 Spielsekunden, ab 7 Uhr bis nachts).
//   Nie ansteckend, nie traurig: Gesicht wie sonst, rote Nase, ab und zu kleine Schniefwölkchen und ein weiches
//   „Hatschi“ (höchstens alle 20 s, ≤ 0,2) mit Taschentuch vor der Nase. Etwas müder und schneller gelangweilt
//   (Verfall Energie ×1,3, Spaß ×1,15), läuft etwas langsamer. Kein Fieber, keine Medizin, keine Spritze.
// - Heilmittel (eines reicht, dann funkelt es und die Figur freut sich):
//   Tee (Hand-Ding mit Tag 'tee': schnupfen:tee, stadt:tee), eine Tasse an der Teekanne trinken (3 s),
//   Ausruhen im Bett oder auf dem Sofa (mind. 20 s; auf dem Sofa mit Kuscheldecke), Kuscheln (Umarmen aus
//   Kern, miteinander, gefuehle) oder die Praxis in der Stadt (Pack stadt: abhören, Sternpflaster, Tee).
//   Was das Kind tut, heilt sofort (Kern): Figur ins Bett oder aufs Sofa ziehen, ihr eine Tasse Tee geben.
// - Teekanne auf dem Herd (schnupfen:teekanne): Antippen gießt eine Tasse ein (höchstens 2 stehen herum), die das
//   Kind einer Figur geben kann. Große (Teen, Erwachsen, Senior) trinken dort selbst; Kinder stehen nicht am Herd.
// - Selbst (Aktion schnupfen:ausruhen, Band wunsch): nach 50 Spielsekunden sucht die Figur Tee, Sofa oder Bett.
//   Vorher hat das Kind Zeit, selbst zu helfen.
// - Miteinander (Aktion schnupfen:tee_bringen, auch im Miteinander-Rad): eine große Figur kocht Tee und bringt
//   ihn der schniefigen Figur, dann Herzen und Freundschaft +2.
// - Eltern: Einstellung „Schnupfen“ Selten (Standard) / Nie; Nie heilt sofort alle. Eintrag „Alle Schniefnasen
//   gesund machen“.
// Bietet: api.krank(S, c), anfangen(S, c), heilen(S, c), haeufigkeit(), daten(S); Zustand COND, tune (Häufigkeit).
// Nutzt: conditionStart/conditionEnd, objectUseStart/objectUseEnd; PS.Life.addCondition/cureCondition/hasCondition/
//   stage/homeOf/groupOf/bump, PS.Cal.day/season/phase, PS.Sim.walkTo/busy/use/useItem/give/take/puff/sfx/
//   gameNow/findChar/findObj/metricsOf/isSleeping/locOf, PS.World.addObject/hasTag, PS.Settings. Weich: stadt
//   (Praxis heilt alle Zustände selbst), miteinander (ring), gefuehle (freut sich bei conditionEnd 'geheilt').
// Spielstand S.ext.schnupfen = { zuletzt: { figurId: Spieltag }, letzterTag, beginn: { figurId: Spielzeit },
//   anzahl, geheilt }. Laufzeitfelder: c._schnNies, c._schnTuch, c._schnDecke, c._schnGeheilt, S._schnNies.
// HD (plan/04): Bilder in 71-schnupfen/art (Generator art-src/schnupfen.mjs): Teekanne, Tasse, item.schnupfen:tee,
//   Symbole, Schniefwölkchen, Nase und Taschentuch (fig.zub.<k>.schnupfen:nase|tuch), Kuscheldecke
//   (fig.rumpf.<b>.schnupfen:decke). Ohne Bild zeichnen die Rechtecke (Rückfall).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'schnupfen';
  const N = (k) => ID + ':' + k;
  const hasOwn = Object.prototype.hasOwnProperty;
  const isNum = (v) => typeof v === 'number' && isFinite(v);

  const COND = N('schniefig');
  const T_KANNE = N('teekanne'), T_TASSE = N('tasse'), TEE = N('tee');
  const A_AUSRUHEN = N('ausruhen'), A_BRINGEN = N('tee_bringen');
  const P_TRINKEN = N('trinken'), P_PUFF = N('puff');
  const I_TUCH = N('taschentuch'), I_TASSE = N('tasse');
  const SND_SCHNIEF = N('cold_sniff'), SND_NIESEN = N('cold_sneeze'), SND_GIESSEN = N('tea_pour');
  const F_TEE = 'item.' + TEE;

  const KRANK_STUFEN = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];   // nie Babys
  const GROSS = ['teen', 'erwachsen', 'senior'];                              // stehen am Herd
  const DAUER = 420;              // Spielsekunden (1 Spieltag = 480): ab 7 Uhr bis spätestens in der Nacht

  // Zahlen, die der Integrator über 99-abstimmung ändern darf (PS.Packs.tune)
  const TUNE = {
    chanceHerbst: 0.035, chanceWinter: 0.045, chanceFruehling: 0.012, chanceSommer: 0,   // je Figur und Morgen
    figurAbstand: 14,             // Spieltage: höchstens einmal je Figur in 2 Spielwochen
    familienAbstand: 3,           // Spieltage zwischen zwei Erkältungen im Haushalt
    abTag: 2,                     // die ersten Spieltage eines neuen Spiels ohne Schnupfen
    wartenSelbst: 50,             // Spielsekunden, bis die Figur selbst Tee, Sofa oder Bett sucht
    wartenHilfe: 30,              // … bis andere Tee bringen
    niesenAbstand: 20,            // höchstens alle 20 s ein „Hatschi“ je Figur (03 §4.6)
    tassenMax: 2,                 // so viele eingegossene Tassen stehen höchstens in einem Ort
  };
  const CHANCE = { herbst: 'chanceHerbst', winter: 'chanceWinter', fruehling: 'chanceFruehling', sommer: 'chanceSommer' };

  // Farben (einmal gemischt)
  const NASE = '#e5534b', NASE_HELL = '#f57f66';
  const TUCH = C.white, TUCH_D = '#e2d2c0';
  const PORZ = '#eeeef4', PORZ_D = '#d3d3e2', TEE_F = '#b0701e', HERZ = C.red;
  const DECKE = '#a596cc', DECKE_H = '#cdbfe8', DECKE_STREIF = '#f7d354';

  // ---------------------------------------------------------------------------
  // Spielstand und Einstellungen
  function sanitize(d) {
    d = d && typeof d === 'object' ? d : {};
    const tage = (m, max) => {
      const out = {};
      if (!m || typeof m !== 'object') return out;
      let n = 0;
      for (const k of Object.keys(m)) {
        const v = Number(m[k]);
        if (typeof k !== 'string' || k.length > 60 || !isFinite(v) || n >= 64) continue;
        out[k] = U.clamp(max ? Math.floor(v) : v, -1e9, 1e12);
        n++;
      }
      return out;
    };
    const lt = Number(d.letzterTag);
    const zahl = (v) => (isFinite(Number(v)) && Number(v) > 0 ? Math.min(Math.floor(Number(v)), 1e9) : 0);
    return {
      zuletzt: tage(d.zuletzt, true), beginn: tage(d.beginn, false),
      letzterTag: d.letzterTag != null && isFinite(lt) ? Math.floor(lt) : null,
      anzahl: zahl(d.anzahl), geheilt: zahl(d.geheilt),
    };
  }
  function daten(S) {
    if (!S.ext) S.ext = {};
    if (!S.ext[ID] || typeof S.ext[ID] !== 'object') S.ext[ID] = sanitize(null);
    return S.ext[ID];
  }
  /** 'selten' (Standard) oder 'nie' */
  function haeufigkeit() {
    const v = PS.Settings && PS.Settings.get(ID, 'haeufigkeit');
    return v === 'nie' ? 'nie' : 'selten';
  }

  // ---------------------------------------------------------------------------
  // Helfer
  const now = (S) => PS.Sim.gameNow(S);
  const locOf = (e) => PS.Sim.locOf(e);
  const stufe = (c) => PS.Life.stage(c);
  const krank = (S, c) => !!c && PS.Life.hasCondition(S, c, COND);
  const sichtbar = (S, loc) => PS.Sim.isVisible(S, loc);
  const hatTee = (c) => !!c && c.item === TEE;
  /** Spielsekunden seit Beginn des Schnupfens (ohne Eintrag: lange her) */
  function seit(S, c) {
    const b = daten(S).beginn[c.id];
    return isNum(b) ? now(S) - b : 1e9;
  }
  // Gehört die Figur zum Haushalt des Spiels? (Gäste ohne Zuhause und Nachbarn nicht)
  function imHaushalt(c) {
    const h = PS.Life.homeOf(c);
    return h != null && PS.Life.groupOf(h) === PS.Life.groupOf(PS.Loc.home);
  }
  // Hand-Ding mit Tag 'tee' (schnupfen:tee, stadt:tee …)?
  function teeInHand(c) {
    const it = c && c.item ? PS.Sim.itemDef(c.item) : null;
    return !!(it && Array.isArray(it.tags) && it.tags.indexOf('tee') >= 0 && it.use);
  }
  // Kann man die Figur ansprechen? (steht, geht, sitzt wach; nicht getragen, schlafend, unterwegs)
  function ansprechbar(c) {
    if (c.mode === 'idle' || c.mode === 'walk') return true;
    return c.mode === 'use' && !PS.Sim.isSleeping(c);
  }
  // Nasenspitze einer Figur (logisch), für Wölkchen
  function nase(c) {
    const m = PS.Sim.metricsOf(c), dir = c.dir >= 0 ? 1 : -1;
    const sitzt = c.mode === 'use' ? 3 : 0;
    return { x: c.x + dir * 3, y: c.y - m.h + Math.round(m.hh * 0.6) + sitzt, dir };
  }
  // Teekanne im Ort der Figur (die nächste) oder null
  function kanneBei(S, c) {
    const here = locOf(c);
    let best = null, bd = 1e9;
    for (const o of S.objects) {
      if (o.type !== T_KANNE || o.held || locOf(o) !== here) continue;
      const d = Math.abs(o.x - c.x) + (o.level === c.level ? 0 : 200);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  // ---------------------------------------------------------------------------
  // Schnupfen beginnen, heilen
  /** Würfeln am Morgen (Kern, dayStart): false = heute nicht. Die eigentliche Chance würfelt diese Funktion. */
  function darf(S, c) {
    if (haeufigkeit() === 'nie' || !imHaushalt(c)) return false;
    const d = daten(S), tag = PS.Cal.day(S);
    if (tag < TUNE.abTag) return false;
    if (d.letzterTag != null && tag - d.letzterTag < TUNE.familienAbstand && tag >= d.letzterTag) return false;
    const z = d.zuletzt[c.id];
    if (isNum(z) && tag - z < TUNE.figurAbstand && tag >= z) return false;
    const p = TUNE[CHANCE[PS.Cal.season(S)]];
    return isNum(p) && p > 0 && U.chance(p);
  }
  /** Schnupfen sofort beginnen (Tests, Eltern-QA); beachtet Lebensphase, Elternschalter und die Grenze je Figur. */
  function anfangen(S, c) {
    if (!S || !c || haeufigkeit() === 'nie') return false;
    return PS.Life.addCondition(S, c, COND, {});
  }
  /** Schnupfen sofort heilen (Funkeln). @returns {boolean} */
  function heilen(S, c) { return PS.Life.cureCondition(S, c, COND); }
  function alleHeilen(S) {
    let n = 0;
    for (const c of S.chars.slice()) if (krank(S, c) && heilen(S, c)) n++;
    return n;
  }

  // Schniefen (fx des Zustands, nur mit Zuschauer): Wölkchen, selten ein weiches Hatschi mit Taschentuch
  function schniefen(S, c) {
    if (c.mode === 'held' || c.mode === 'fall' || c.mode === 'carried' || PS.Sim.isSleeping(c)) return;
    const loc = locOf(c), n = nase(c), t = now(S);
    const zuletzt = isNum(c._schnNies) ? c._schnNies : -1e9, alle = isNum(S._schnNies) ? S._schnNies : -1e9;
    if (t - zuletzt >= TUNE.niesenAbstand && t - alle >= 6 && U.chance(0.4)) {
      c._schnNies = t;
      S._schnNies = t;
      c._schnTuch = (S.time || 0) + 1.6;                 // Taschentuch vor der Nase (echte Zeit)
      PS.Sim.puff(S, loc, P_PUFF, n.x + n.dir * 2, n.y, 4, { spread: 2, vx: n.dir * 16, vy: -6, life: 0.9 });
      PS.Sim.sfx(SND_NIESEN, { at: c, pitch: U.clamp(c.voice && isNum(c.voice.pitch) ? c.voice.pitch / 220 : 1, 0.8, 1.4) });
      return;
    }
    if (U.chance(0.6)) {
      PS.Sim.puff(S, loc, P_PUFF, n.x, n.y, 1 + (U.chance(0.5) ? 1 : 0), { spread: 1, vx: n.dir * 5, vy: -8, life: 1.2 });
      if (U.chance(0.3)) PS.Sim.sfx(SND_SCHNIEF, { at: c, volume: 0.7 });
    }
  }

  // ---------------------------------------------------------------------------
  // Tee
  // Teekanne antippen: gießt eine Tasse ein (sie hüpft funkelnd vor den Herd), höchstens TUNE.tassenMax je Ort
  function eingiessen(S, o, r) {
    const loc = locOf(o);
    o.state.wiggle = 0.6;
    PS.Sim.sfx(SND_GIESSEN, { at: o });
    PS.Sim.puff(S, loc, 'steam', r.x + r.w - 1, r.y + 1, 2, { vy: -12, life: 1.3 });
    let n = 0;
    for (const x of S.objects) if (x.type === T_TASSE && !x.held && locOf(x) === loc) n++;
    if (n >= TUNE.tassenMax) { PS.Sim.puff(S, loc, 'sparkle', r.cx, r.y, 3, { spread: 4 }); return; }
    const L = PS.Loc.of(o), tw = PS.R.types[T_TASSE].w;
    const x = U.clamp(Math.round(r.cx - tw / 2) + (n ? tw + 1 : 0), 0, L.width - tw);
    const cup = PS.World.addObject(S, { type: T_TASSE, loc, level: o.level, x, reason: 'eingegossen' });
    if (!cup) return;
    const lift = (PS.R.types[T_KANNE].wall || 0) + 4;
    cup.fallY = -lift;                                   // hüpft vom Herd herunter
    cup.fallV = 0;
    PS.Sim.puff(S, loc, 'sparkle', x + tw / 2, L.floorY(o.level) - lift, 4, { spread: 4, vy: -10 });
  }

  // Die helfende Figur übergibt ihren Tee; die schniefige trinkt sofort
  function uebergeben(S, a, b, fromUser) {
    const got = PS.Sim.take(S, a);
    if (!got || !PS.Sim.give(S, b, got.id, { data: got.data, from: a })) {
      if (got && !a.item) PS.Sim.give(S, a, got.id, { data: got.data });
      return false;
    }
    a.dir = b.x >= a.x ? 1 : -1;
    b.dir = -a.dir;
    PS.Sim.useItem(S, b, { fromUser: !!fromUser });
    const h = Math.max(PS.Sim.metricsOf(a).h, PS.Sim.metricsOf(b).h);
    PS.Sim.puff(S, locOf(b), 'heart', (a.x + b.x) / 2, b.y - h - 2, 3, { spread: 5, vy: -14, life: 1.3 });
    PS.Sim.sfx('happy', { at: b, volume: 0.6 });
    PS.Life.bump(S, a, b, 2);
    a.emote = { kind: 'happy', t: 0, dur: 1.2 };
    return true;
  }
  // Niemand mehr da, der Tee braucht: dann trinkt die helfende Figur ihn selbst
  function selbstTrinken(S, c) {
    if (hatTee(c)) PS.Sim.useItem(S, c, {});
  }
  // Bringt schon jemand Tee zu b?
  function bringtSchon(S, b, ausser) {
    for (const x of S.chars) {
      if (x === ausser) continue;
      if (x.goal && x.goal.action === A_BRINGEN && x.goal.fuer === b.id) return true;
      if (x.busy && x.busy.action === A_BRINGEN && x.busy.data && x.busy.data.fuer === b.id) return true;
    }
    return false;
  }
  function zuB(S, c, b, fromUser, n) {
    const x = Math.round(b.x + (c.x <= b.x ? -10 : 10));
    return PS.Sim.walkTo(S, c, { loc: locOf(b), level: b.level, x }, { action: A_BRINGEN, phase: 2, fuer: b.id, fromUser: !!fromUser, n: n || 0 });
  }

  // ---------------------------------------------------------------------------
  // Zeichnen (Rückfall ohne Bild; Bilder kommen aus art/)
  const spr = (name, x, y, flip) => !!PS.Sprites && PS.Sprites.drawable(name) && PS.Art.spr(name, x, y, flip);
  function teeRects(x, y) {
    const A = PS.Art;
    A.R(x - 2, y - 3, 4, 3, PORZ); A.R(x - 1, y - 3, 2, 1, TEE_F); A.P(x + 2, y - 2, PORZ_D); A.P(x - 1, y - 5, C.greyLight);
  }
  function drawKanne(x, y, w, h) {
    const A = PS.Art;
    A.box(x + 1, y + 2, w - 3, h - 2, PORZ, C.inkSoft);     // Bauch
    A.R(x + 3, y + 1, 4, 1, PORZ_D); A.P(x + 4, y, HERZ);     // Deckel, Knopf
    A.R(x + w - 2, y + 3, 2, 1, PORZ_D); A.P(x + w - 1, y + 2, PORZ_D);   // Tülle
    A.R(x, y + 3, 1, 3, PORZ_D);                             // Henkel
    A.P(x + 4, y + 5, HERZ); A.P(x + 5, y + 5, HERZ); A.P(x + 4, y + 6, HERZ);
  }
  function drawTasse(x, y, w, h) {
    const A = PS.Art;
    A.box(x, y + 1, w - 2, h - 1, PORZ, C.inkSoft);
    A.R(x + 1, y + 1, w - 4, 1, TEE_F);
    A.R(x + w - 2, y + 2, 2, 2, PORZ_D);
    A.P(x + 2, y + 3, HERZ);
  }
  // Nase und Taschentuch (Rückfall): Lage wie die Kern-Gesichter (41-figuren.js face)
  function drawNase(S, c, F) {
    const A = PS.Art, hx = F.x - Math.floor(F.hw / 2), ey = F.headTop + (F.hh >> 1), d = c.dir > 0 ? 1 : 0;
    const mx = hx + (F.hw >> 1) - 1 + d;
    if (tuchZeigen(c, S)) { A.R(mx - 1 + d, ey, 4, 3, TUCH); A.R(mx - 1 + d, ey + 2, 4, 1, TUCH_D); return; }
    A.P(mx + d, ey + 1, NASE);
  }
  function drawDecke(S, c, F) {
    if (!F.sitting) return;
    const A = PS.Art;
    A.R(F.bx - 2, F.bodyTop + 2, F.bw + 4, F.bh + 2, DECKE);
    A.R(F.bx - 2, F.bodyTop + 2, F.bw + 4, 1, DECKE_H);
    A.R(F.bx - 2, F.bodyTop + 4, F.bw + 4, 1, DECKE_STREIF);
  }
  const tuchZeigen = (c, S) => isNum(c._schnTuch) && S && isNum(S.time) && S.time < c._schnTuch;
  const nasenZeigen = (c) => !!(c.cond && hasOwn.call(c.cond, COND) && PS.R.conditions[COND]);
  const deckeZeigen = (c) => !!c._schnDecke && c.mode === 'use' && !!c.use && c.use.objId === c._schnDecke;

  // ---------------------------------------------------------------------------
  // Registrierung
  const conditions = {
    [COND]: {
      icon: I_TUCH,
      mood: { priority: 25, face: 'neutral', babble: 'sleepy' },   // nie traurig (03 §6.1)
      dauerMax: DAUER,
      needMods: { energy: 1.3, fun: 1.15 },
      walkMul: 0.9,
      fx: { every: 5, run(S, c) { schniefen(S, c); } },
      // Ein Heilmittel reicht (heiltBei 1); was das Kind tut, heilt sofort (Kern: fromUser)
      cures: [
        { itemTag: 'tee', punkte: 1 },
        { objTag: 'tee', minSek: 3, punkte: 1 },                    // eine Tasse an der Teekanne
        { objTag: 'bett', minSek: 20, punkte: 1 },
        { objTag: 'sofa', minSek: 20, punkte: 1 },
        { action: 'kern:umarmen', minSek: 1, punkte: 1 },
        { action: 'miteinander:umarmen', minSek: 1.5, punkte: 1 },
        { action: 'miteinander:troesten', minSek: 1.5, punkte: 1 },
        { action: 'gefuehle:troesten', minSek: 1.5, punkte: 1 },
        { action: 'gefuehle:umarmt', minSek: 1.5, punkte: 1 },
      ],
      heiltBei: 1,
      seek: false,                // eigene Aktion schnupfen:ausruhen (Band wunsch, erst nach TUNE.wartenSelbst)
      stages: KRANK_STUFEN,
      chancePerDay: 1,            // der Kern fragt jeden Morgen; die Chance je Jahreszeit würfelt when (darf)
      when(S, c) { return darf(S, c); },
    },
  };

  const types = {
    // Teekanne auf dem Herd (steht wie der Toaster auf einem Möbel: wall = Herdhöhe)
    [T_KANNE]: {
      w: 10, h: 9, wall: 17, movable: true, layer: PS.LAYER.WALL, place: 'innen', tags: ['tee', 'kueche'],
      catalog: { group: 'essen', order: 46 },
      sprite: T_KANNE,
      draw(x, y, w, h) { drawKanne(x, y, w, h); },
      tap(S, o, r) { eingiessen(S, o, r); },
      use: {
        dur: 4, pose: P_TRINKEN, slots: [3], stages: GROSS, sfx: SND_GIESSEN,
        end(S, c, o, interrupted) {
          if (interrupted || !isNum(c.needs.fun) || !PS.Sim.needApplies(c, 'fun')) return;
          PS.Sim.setNeed(S, c, 'fun', c.needs.fun + 3);
        },
      },
    },
    // Eingegossene Tasse: das Kind gibt sie einer Figur (Ding auf Figur ziehen), die trinkt sofort
    [T_TASSE]: {
      w: 7, h: 6, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['ding', 'getraenk'], item: TEE,
      sprite: T_TASSE,
      draw(x, y, w, h) { drawTasse(x, y, w, h); },
      tap(S, o, r) {
        o.state.wiggle = 0.6;
        PS.Sim.sfx(SND_GIESSEN, { at: o, volume: 0.4, pitch: 1.3 });
        PS.Sim.puff(S, locOf(o), 'steam', r.cx, r.y, 2, { vy: -10, life: 1.1 });
      },
    },
  };

  const items = {
    [TEE]: {
      wert: 0, stages: KRANK_STUFEN, tags: ['tee', 'getraenk', 'warm'], objType: T_TASSE, sprite: F_TEE,
      use: { ads: { energy: 4 }, dur: 3, pose: 'item', consume: true },
      draw(x, y, dir) { if (!spr(F_TEE, x, y, dir < 0)) teeRects(x, y); },
    },
  };

  const poses = {
    // An der Teekanne eine Tasse trinken: die Tasse im Takt zum Mund
    [P_TRINKEN]: {
      arms(t) { return Math.floor(t * 2) % 2 ? [0, 1] : [0, 0]; },
      overlay(S, c, F) { if (!spr(F_TEE, F.handR.x, F.handR.y, F.dir < 0)) teeRects(F.handR.x, F.handR.y); },
    },
  };

  const charLayers = [
    // Rote Nase (und beim Niesen das Taschentuch) über dem Gesicht
    { id: N('nase'), z: 'kopf',
      when(c) { return nasenZeigen(c); },
      sprite(c, S, F) { return F.k ? 'fig.zub.' + F.k + '.' + (tuchZeigen(c, S) ? N('tuch') : N('nase')) : null; },
      draw(S, c, F) { drawNase(S, c, F); } },
    // Kuscheldecke beim Ausruhen auf dem Sofa
    { id: N('decke'), z: 'ueber',
      when(c) { return deckeZeigen(c); },
      sprite(c, S, F) { return F.sitting && F.b ? 'fig.rumpf.' + F.b + '.' + N('decke') : null; },
      draw(S, c, F) { drawDecke(S, c, F); } },
  ];

  // Schniefwölkchen: Bild nach Lebenszeit (p.schnupfen:puff.0|1), sonst ein heller Tupfer
  const particles = {
    [P_PUFF](A, p, x, y) {
      const k = p.t / (p.life || 1);
      if (A.spr('p.' + P_PUFF + '.' + (k < 0.5 ? 0 : 1), x, y, false, 'mitte')) return;
      A.R(x, y, k < 0.5 ? 2 : 1, k < 0.5 ? 2 : 1, '#e2f6ff');
    },
  };

  const icons = {
    [I_TUCH]: { rows: ['...w...', '..www..', '.wwwww.', 'bbbbbbb', 'bpppppb', 'bpppppb', 'bbbbbbb'],
      pal: { w: C.white, b: C.blue, p: C.pink } },
    [I_TASSE]: { rows: ['.g..g..', '..g..g.', '.......', 'wwwwww.', 'wwrwwww', 'wwwwww.', '.wwww..'],
      pal: { w: C.white, g: C.greyLight, r: C.red } },
  };

  const sounds = {
    // zweimal kurz Luft durch die Nase, sehr leise
    [SND_SCHNIEF](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'bandpass', f: 1700 * p, f2: 2600 * p, gl: 0.12, q: 1.4, a: 0.04, r: 0.1, v: 0.12 * v });
      return A.N(c, d, t + 0.2, { ft: 'bandpass', f: 1800 * p, f2: 2800 * p, gl: 0.12, q: 1.4, a: 0.04, r: 0.12, v: 0.12 * v });
    },
    // weiches „ha-tschi“: Vokal, kurzes Zischen, i (≤ 0,2; 03 §4.6)
    [SND_NIESEN](A, c, d, t, p, v) {
      A.VO(c, d, t, { fc: [[0, 300 * p], [0.25, 360 * p]], F: [[0, 700, 1150], [0.25, 820, 1300]], q: 4, a: 0.08, h: 0.1, r: 0.12, v: 0.45 * v, lp: 1800 });
      A.N(c, d, t + 0.34, { ft: 'bandpass', f: 3400 * p, q: 1.2, a: 0.01, h: 0.04, r: 0.1, v: 0.1 * v });
      return A.VO(c, d, t + 0.4, { fc: [[0, 430 * p], [0.2, 380 * p]], F: [[0, 320, 2200], [0.2, 300, 2100]], q: 5, a: 0.02, h: 0.05, r: 0.14, v: 0.3 * v, lp: 2600 });
    },
    // Tee plätschert in die Tasse, dann ein leises Klirren
    [SND_GIESSEN](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'lowpass', f: 1100 * p, a: 0.05, h: 0.4, r: 0.2, v: 0.2 * v, trem: [14, 0.4] });
      return A.T(c, d, t + 0.62, { f: 2300 * p, a: 0.002, r: 0.12, v: 0.06 * v });
    },
  };

  const actions = {
    // Die schniefige Figur sorgt selbst für sich: Tee aus der Hand, Tasse an der Kanne (Große), Sofa, Bett
    [A_AUSRUHEN]: {
      band: 'wunsch', cooldown: 25, stages: KRANK_STUFEN,
      plan(S, c, ctx) {
        if (!krank(S, c) || seit(S, c) < TUNE.wartenSelbst) return null;
        if (teeInHand(c)) return { score: 55 + U.rand(0, 5), target: '@hand' };
        const abends = ctx.phase === 'abend' || ctx.phase === 'nacht';
        const wahl = [
          [ctx.nearest(c, (o) => o.type === T_KANNE), 46],
          [ctx.nearest(c, (o) => PS.World.hasTag(o, 'sofa')), 44],
          [ctx.nearest(c, (o) => PS.World.hasTag(o, 'bett')), abends ? 52 : 38],
        ];
        let best = null, score = 0;
        for (const [o, s] of wahl) if (o && s > score) { best = o; score = s; }
        return best ? { score: score + U.rand(0, 6), target: best.id } : null;
      },
      run(S, c, plan) {
        if (plan.target === '@hand') return PS.Sim.useItem(S, c, { fromUser: !!plan.fromUser });
        const o = typeof plan.target === 'string' ? PS.Sim.findObj(S, plan.target) : null;
        return !!o && PS.Sim.use(S, c, o, { action: A_AUSRUHEN });
      },
    },
    // Miteinander: eine große Figur kocht Tee und bringt ihn der schniefigen Figur (auch im Rad)
    [A_BRINGEN]: {
      band: 'wunsch', cooldown: 60, stages: GROSS,
      ring: { icon: I_TASSE, on: 'char', minHerzen: 0,
        when(S, a, b) { return a !== b && krank(S, b) && !krank(S, a) && !!kanneBei(S, a) && KRANK_STUFEN.indexOf(stufe(b)) >= 0; } },
      plan(S, c, ctx) {
        if (krank(S, c) || c.item || ctx.phase === 'nacht' || !kanneBei(S, c)) return null;
        let best = null, bd = 1e9;
        for (const b of ctx.chars) {
          if (b === c || !krank(S, b) || seit(S, b) < TUNE.wartenHilfe || hatTee(b) || !ansprechbar(b)) continue;
          if (bringtSchon(S, b, c)) continue;
          const d = Math.abs(b.x - c.x) + (b.level === c.level ? 0 : 120);
          if (d < bd) { bd = d; best = b; }
        }
        return best ? { score: 38 / (1 + bd / 300) + U.rand(0, 4), target: best.id } : null;
      },
      run(S, c, plan) {
        const b = PS.Sim.findChar(S, plan.target);
        if (!b || b === c || !krank(S, b)) return false;
        if (hatTee(c)) return zuB(S, c, b, plan.fromUser);
        const k = kanneBei(S, c);
        return !!k && PS.Sim.walkTo(S, c, k, { action: A_BRINGEN, phase: 1, fuer: b.id, kanne: k.id, fromUser: !!plan.fromUser });
      },
      arrive(S, c, goal) {
        if (goal.phase === 1) {
          // am Herd: Tee aufgießen (Kochpose, Dampf über der Kanne)
          if (PS.Sim.busy(S, c, { dur: 2, pose: 'cook', action: A_BRINGEN, data: { phase: 1, fuer: goal.fuer, obj: goal.kanne, fromUser: !!goal.fromUser } })) {
            PS.Sim.sfx(SND_GIESSEN, { at: c });
          }
          return;
        }
        const b = PS.Sim.findChar(S, goal.fuer);
        const nah = b && locOf(b) === locOf(c) && b.level === c.level && Math.abs(b.x - c.x) <= 30;
        if (nah && krank(S, b) && ansprechbar(b) && hatTee(c) && uebergeben(S, c, b, goal.fromUser)) return;
        // weitergelaufen (oft ein Kind, das heute daheim bleibt): hinterher, höchstens dreimal (hd-8)
        const n = (goal.n | 0) + 1;
        if (b && n <= 3 && krank(S, b) && hatTee(c) && locOf(b) === locOf(c) && zuB(S, c, b, goal.fromUser, n)) return;
        selbstTrinken(S, c);
      },
      done(S, c, data, interrupted) {
        if (interrupted || !data || data.phase !== 1) return;
        if (!PS.Sim.give(S, c, TEE)) return;
        const b = PS.Sim.findChar(S, data.fuer);
        if (b && krank(S, b) && locOf(b) === locOf(c) && zuB(S, c, b, data.fromUser)) return;
        selbstTrinken(S, c);
      },
    },
  };

  const on = {
    conditionStart(e) {
      if (e.id !== COND || !e.c) return;
      const S = e.S, d = daten(S), tag = PS.Cal.day(S);
      d.zuletzt[e.c.id] = tag;
      d.letzterTag = tag;
      d.beginn[e.c.id] = now(S);
      d.anzahl++;
      const ids = Object.keys(d.zuletzt);
      if (ids.length > 48) delete d.zuletzt[ids.sort((a, b) => d.zuletzt[a] - d.zuletzt[b])[0]];
      if (sichtbar(S, locOf(e.c))) PS.Sim.sfx(SND_SCHNIEF, { at: e.c, volume: 0.7 });
    },
    conditionEnd(e) {
      if (e.id !== COND || !e.c) return;
      const d = daten(e.S);
      delete d.beginn[e.c.id];
      if (e.reason === 'geheilt') { d.geheilt++; e.c._schnGeheilt = now(e.S); }
      delete e.c._schnTuch;
    },
    // Kuscheldecke: wer schniefig (oder gerade dadurch geheilt) aufs Sofa kommt
    objectUseStart(e) {
      const c = e.c;
      if (!c || !e.o || !PS.World.hasTag(e.o, 'sofa')) return;
      const eben = isNum(c._schnGeheilt) && now(e.S) - c._schnGeheilt < 0.5;
      if (krank(e.S, c) || eben) c._schnDecke = e.o.id;
    },
    objectUseEnd(e) { if (e.c && e.c._schnDecke) delete e.c._schnDecke; },
  };

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Schnupfen',
    requires: ['grundhaus'], optional: ['stadt', 'miteinander', 'gefuehle'],
    canDisable: true,

    conditions, types, items, poses, charLayers, particles, icons, sounds, actions, on,
    placements: [
      { id: T_KANNE, type: T_KANNE, loc: 'zuhause', level: 0, x: 68, ifFree: true },   // auf dem Herd (64–82)
    ],

    // Elternschalter „Nie“: alle sofort gesund (einmal je Spielsekunde geprüft)
    tickSlow(S) { if (haeufigkeit() === 'nie') alleHeilen(S); },

    ui: {
      parentMenu: [{
        id: N('gesund'), label: 'Alle Schniefnasen gesund machen', order: 70,
        run(S) { return alleHeilen(S) ? 'Alle sind wieder gesund.' : 'Gerade hat niemand Schnupfen.'; },
      }],
      settings: {
        haeufigkeit: { label: 'Schnupfen (rote Nase, Tee und Bett helfen; kein Fieber)', type: 'choice',
          choices: [['selten', 'Selten'], ['nie', 'Nie']], default: 'selten' },
      },
    },

    save: { sanitize(d) { return sanitize(d); } },

    api: {
      COND,
      krank,
      anfangen,
      heilen,
      haeufigkeit,
      /** Kopie der Spielstand-Daten */
      daten(S) { return sanitize(JSON.parse(JSON.stringify(daten(S)))); },
    },
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
