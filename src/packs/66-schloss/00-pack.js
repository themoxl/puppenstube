// Pack „Märchenschloss“ (schloss, Welle 5, L, neuer Ort). Ordner-Pack; diese Datei registriert das Pack.
// ENTWURF (01 hat für Welle 5 keinen Block; Stil wie #28 grosseltern, #35 zauber; Bedienmuster 01 §2.3):
// *Ein pastellfarbenes Märchenschloss zum Besuchen: auf dem Thron eine Krone tragen, im Ballsaal zur Spieluhr
//  tanzen, von der Riesentorte naschen, im Turm durchs Fernrohr schauen und im Himmelbett schlafen, am Springbrunnen
//  planschen, mit dem weißen Pony Kutsche fahren. Eine freundliche Schlosskatze streift durch die Säle.*
// Ort 'schloss' (600 px, Schnitt wie das Puppenhaus, Boden 190/116): Garten | EG Küche, Halle mit Treppe, Ballsaal |
//   OG Turmzimmer, Galerie, Thronsaal | Terrasse; Wimpel antippen = Fanfare. Hin über Ortsleiste/Landkarte oder von
//   selbst (Ausflugsregel des Kerns); zurück durchs Tor oder mit kern:heimweh. Kein Text, keine Ziffern.
// Nie: Hochzeit, Küssen, Romantik (nur Herzen, Hofknicks), Waffen, Drachen, Verlies, Kerzen. Jede Figur darf jede
//   Krone und jedes Gewand tragen.
// Dinge (Tippen → mit Figur): tor (Glöckchen → Portal heim), laterne, springbrunnen (Fontäne, Regenbogen →
//   planschen), kutsche (Pony wiehert → Fahrt im Garten, sanft 1 Münze), hecke, schlossofen (→ Törtchen backen),
//   riesentorte (Sorte, neue Torte → naschen), wandleuchte, kronleuchter, spieluhr (→ Ball), tanzflaeche (→ Walzer),
//   schlosskatze (→ streicheln), himmelbett (→ schlafen), teleskop (Sternschnuppe → schauen), kleidertruhe (→ Gewand
//   durchwechseln), thron ×2 (Fanfare → thronen mit Krone), kronkissen (Krone durchwechseln → auf/ab), wegweiser
//   (Portal ins Schloss, nur für alte Spielstände). Hand-Dinge: tortenstueck, toertchen. Maße, Zustände: 10-dinge.
// Kronen und Gewänder (Ballkleid, Prinzenrock, Königsumhang) sind charLayers mit c.ext.schloss = { k, g }, nur im
//   Schloss: beim Verlassen kommen sie still ab, beim Zubettgehen die Krone. Weich mit verkleiden: Kostüm wird vorher
//   still ausgezogen, keine zweite Krone.
// Aktionen: schloss:ausflug (Erwachsene nehmen Kinder ihres Zuhauses mit; ob es losgeht, entscheidet
//   PS.Loc.excursionOk: Schalter kern.ausfluege, kein Kind allein zu Hause, Takt), schloss:ball (Spieluhr → tanzen),
//   schloss:hofknicks (vor jemandem auf dem Thron; Rad nur im Schloss oder vor einer gekrönten Figur). Töne schloss:royal_fanfare musicbox_melody crystal_tinkle
//   pony_neigh hoof_clop carriage_bells fountain_splash fountain_trickle telescope_twinkle curtain_swish crown_ding
//   oven_ding. Systeme: gefuehle, geld (Geld „aus“: gratis), skill lernen/musik/kochen, ring, Life.bump.
// Dateien: 00-pack (Logik, Aktionen, Posen, charLayers, Töne, Partikel, Symbole, Spielstand, api), 10-dinge
//   (Typen, Hand-Dinge), 20-ort (Ort, Aufstellung, Nachtglanz).
// Bietet: Ereignisse schloss:gekroent {S,c,krone,vorher}, schloss:umgezogen {S,c,gewand,vorher}, schloss:ball
//   {S,o,c}, schloss:kutschfahrt {S,o,c}; api (unten). Nutzt: PS.Loc (excursionOk), PS.Sim, PS.Cal, PS.Env,
//   PS.Wallet.sanft, PS.World.moveObject (Kutsche, Katze), PS.Feelings, PS.Life (stage, homeOf); dayStart,
//   nightStart, objectUseStart, locationEnter/Leave, hotspotTapped.
//   Optional nur über Dienste bzw. PS.Packs.api: verkleiden geld gefuehle charakter miteinander wetter fahrzeuge.
// coreApi 2. Kern-Wünsche: keine.
// HD (plan/04): Bilder in art/schloss.* und art/ort-schloss.* (Generatoren in art-src/). Typen, Hand-Dinge (10-dinge),
//   Ortsbild, Wimpel, Falter, Nachtglanz (20-ort), Kronen und Gewänder (charLayers.sprite), Partikel (hier).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'schloss', ORT = 'schloss';
  const N = (k) => ID + ':' + k;

  // Zahlen für den Integrator (99-abstimmung)
  const TUNE = {
    kutschPreis: 1,
    ausflugScore: 20, ballScore: 55, knicksScore: 26,
    spieluhrSek: 30,           // Sekunden Musik nach dem Aufziehen
    fahrtTempo: 18,            // px/s der Kutsche
  };

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KLEIN = { baby: 1, kleinkind: 1, kind: 1 };
  const GROSS = { erwachsen: 1, senior: 1 };

  // Farben (auch für 10-dinge über api.FARBE)
  const GOLD = '#f2c14e', GOLD_D = U.mix(GOLD, C.ink, 0.3), GOLD_L = U.mix(GOLD, C.white, 0.4);
  const SILBER = '#dfe2ee', SILBER_D = U.mix(SILBER, C.ink, 0.25);
  const ROSA = '#f4a8c8', ROSA_D = U.mix(ROSA, C.ink, 0.22), ROSA_L = U.mix(ROSA, C.white, 0.4);
  const BLAU = '#6f93dc', BLAU_D = U.mix(BLAU, C.ink, 0.25);
  const ROT = '#d9555a', ROT_D = U.mix(ROT, C.ink, 0.25);
  const HERMELIN = C.white;
  const KRONE_FARBE = [C.yellow, GOLD, '#bfe8ff', C.pink];
  const GEWAND_FARBE = [C.yellow, ROSA, BLAU, ROT];

  // Spielstand S.ext.schloss (auch Initialisierer, 02 §4.14)
  function zahl(v, max) {
    const n = typeof v === 'number' ? v : NaN;
    return isFinite(n) ? U.clamp(Math.floor(n), 0, max) : 0;
  }
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    return {
      kronen: zahl(d.kronen, 1e6), gewaender: zahl(d.gewaender, 1e6), fahrten: zahl(d.fahrten, 1e6),
      torten: zahl(d.torten, 1e6), baelle: zahl(d.baelle, 1e6), sterne: zahl(d.sterne, 1e6),
    };
  }
  function daten(S) {
    const d = S.ext[ID];
    return d && typeof d === 'object' && !Array.isArray(d) ? d : (S.ext[ID] = sanitize(undefined));
  }
  function zaehle(S, feld) { const d = daten(S); d[feld] = Math.min(1e6, (d[feld] | 0) + 1); return d[feld]; }

  // Daten je Figur: c.ext.schloss = { k: Krone 0–3, g: Gewand 0–3 }
  function figur(c) {   // die Startfamilie hat bis zum ersten Laden kein c.ext (core-v2)
    const e = c.ext || (c.ext = {});
    let d = e[ID];
    if (!d || typeof d !== 'object' || Array.isArray(d)) d = e[ID] = { k: 0, g: 0 };
    return d;
  }
  function lesen(c) {
    const d = c && c.ext ? c.ext[ID] : null;
    return d && typeof d === 'object' ? d : null;
  }
  const stil = (v) => (typeof v === 'number' && v >= 1 && v <= 3 ? Math.floor(v) : 0);
  function kroneVon(c) { const d = lesen(c); return d ? stil(d.k) : 0; }
  function gewandVon(c) { const d = lesen(c); return d ? stil(d.g) : 0; }

  // Kleine Helfer
  const stufe = (c) => PS.Life.stage(c);
  const ortVon = (e) => (e && e.loc) || PS.Loc.home;
  const imSchloss = (e) => !!e && e.loc === ORT;
  const frei = (c) => c.mode === 'idle' && !(c.cmdT < 8);
  const sichtbar = (S, loc) => PS.Sim.isVisible(S, loc);
  const voll = (v) => Math.min(100, v);
  function hoehe(c) { const m = PS.Life.metrics(c); return (m && m.h) || 24; }
  const kopfY = (c) => c.y - hoehe(c) - 2;
  function rechteck(o) {
    const r = PS.Loc.of(o).objRect(o);
    if (r.cx == null) r.cx = r.x + r.w / 2;
    return r;
  }
  function puff(S, loc, kind, x, y, n, opts) { if (sichtbar(S, loc)) PS.Sim.puff(S, loc, kind, x, y, n, opts); }
  function stelle(o, dx) {
    const L = PS.Loc.of(o), lv = (L.levels && L.levels[o.level || 0]) || null;
    const w = lv && lv.walk ? lv.walk : [6, (L.width || 504) - 6];
    return { loc: ortVon(o), level: o.level || 0, x: U.clamp(Math.round(o.x + dx), w[0], w[1]) };
  }
  function findeTyp(S, typ, wo, pred) {
    for (const o of S.objects) if (o.type === typ && !o.held && ortVon(o) === wo && (!pred || pred(o))) return o;
    return null;
  }

  // Sanft bezahlen (Kern K18) → 'bezahlt' | 'geschenkt' (reicht nicht) | 'gratis' (Geld „aus“)
  const bezahlen = (S, preis, why) => PS.Wallet.sanft(S, preis, { why });

  // Kronen und Gewänder
  // Krone aufsetzen (1 Krone, 2 Diadem, 3 Blumenkranz) oder ab (0); opts.still; Ereignis schloss:gekroent
  function setzeKrone(S, c, k, opts) {
    if (!c) return 0;
    k = stil(k);
    const f = figur(c), vorher = stil(f.k);
    f.k = k;
    if (k) zaehle(S, 'kronen');
    if (!(opts && opts.still) && sichtbar(S, ortVon(c))) {
      PS.Sim.puff(S, ortVon(c), 'sparkle', c.x, kopfY(c), k ? 7 : 4, { spread: 5, vy: -18, color: KRONE_FARBE[k] });
      PS.Sim.sfx(N('crown_ding'), { at: c, pitch: k ? 1 + k * 0.06 : 0.85 });
    }
    if (k && k !== vorher) PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: ID });
    PS.emit(N('gekroent'), { S, c, krone: k, vorher });
    return k;
  }

  // Gewand an (1 Ballkleid, 2 Prinzenrock, 3 Königsumhang) oder ab (0); ein verkleiden-Kostüm kommt still ab
  function setzeGewand(S, c, g, opts) {
    if (!c) return 0;
    g = stil(g);
    const f = figur(c), vorher = stil(f.g);
    if (g) {
      const v = PS.Packs.api('verkleiden');
      if (v && typeof v.kostuem === 'function' && typeof v.ausziehen === 'function' && v.kostuem(S, c)) v.ausziehen(S, c, { still: true });
      zaehle(S, 'gewaender');
    }
    f.g = g;
    if (!(opts && opts.still) && sichtbar(S, ortVon(c))) {
      PS.Sim.puff(S, ortVon(c), 'sparkle', c.x, c.y - hoehe(c) / 2, 10, { spread: 8, color: GEWAND_FARBE[g] });
      PS.Sim.sfx('wardrobe', { at: c });
      if (g) PS.Sim.say(c, 'excited', 3);
      c.emote = { kind: 'happy', t: 0, dur: 1.2 };
    }
    if (g) PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
    PS.emit(N('umgezogen'), { S, c, gewand: g, vorher });
    return g;
  }
  const naechstesGewand = (S, c, opts) => setzeGewand(S, c, (gewandVon(c) + 1) % 4, opts);

  // Krone aus verkleiden? Dann keine zweite zeichnen
  function fremdeKrone(S, c) {
    const v = PS.Packs.api('verkleiden');
    return !!(v && typeof v.kostuem === 'function' && v.kostuem(S, c) === 'krone');
  }

  // Ausflug: wer kommt mit? Nur Erwachsene brechen auf; freie Kinder und Teens desselben Zuhauses kommen mit
  // (höchstens 3 zusammen). Ob die Gruppe los darf (Schalter kern.ausfluege, kein Kind allein zu Hause,
  // Ausflugs-Takt), entscheidet der Kern: ausflugOk fragt dieselbe Regel ab wie der Aufbruch. Liefert Ids oder null.
  const MIT = { kleinkind: 1, kind: 1, teen: 1 };
  const heimGruppe = (c) => { const h = PS.Life.homeOf(c); return h == null ? null : PS.Loc.groupOf(h); };
  function ausflugGruppe(S, c) {
    if (!GROSS[stufe(c)]) return null;
    const wo = ortVon(c), hg = heimGruppe(c), ids = [c.id];
    for (const x of S.chars) {
      if (ids.length >= 3 || hg == null) break;   // Gäste nehmen kein Kind mit (es bliebe beim Heimgehen zurück)
      if (x !== c && ortVon(x) === wo && MIT[stufe(x)] && frei(x) && heimGruppe(x) === hg) ids.push(x.id);
    }
    return ids;
  }
  const ausflugOk = (S, ids) => PS.Loc.excursionOk(S, ids.map((id) => PS.Sim.findChar(S, id)), ORT);

  const SPIELUHR = N('spieluhr'), TANZ = N('tanzflaeche'), THRON = N('thron');
  const LICHT = { [N('laterne')]: 1, [N('kronleuchter')]: 1, [N('wandleuchte')]: 1 };
  function spielendeUhr(S, wo) { return findeTyp(S, SPIELUHR, wo, (o) => o.state.spielt > 2); }

  /** Spieluhr starten (aufgezogen oder angetippt). Ereignis schloss:ball. */
  function spieluhrAn(S, o, c, sek) {
    if (!o) return false;
    o.state.spielt = sek || TUNE.spieluhrSek;
    o.state.lied = 0;
    zaehle(S, 'baelle');
    if (sichtbar(S, o.loc)) {
      PS.Sim.sfx(N('musicbox_melody'), { at: o });
      const r = rechteck(o);
      PS.Sim.puff(S, ortVon(o), 'note', r.cx, r.y - 4, 2, { vy: -16 });
    }
    PS.emit(N('ball'), { S, o, c: c || null });
    return true;
  }

  // Wer sitzt nahebei auf einem Thron?
  function thronendeFigur(S, c, weit) {
    for (const o of S.objects) {
      if (o.type !== THRON || o.held || ortVon(o) !== ortVon(c) || (o.level | 0) !== (c.level | 0)) continue;
      if (Math.abs(o.x + 9 - c.x) > (weit || 90) || !o.occ) continue;
      for (const id of o.occ) {
        if (!id || id === c.id) continue;
        const b = PS.Sim.findChar(S, id);
        if (b && b.mode === 'use' && b.use && b.use.objId === o.id) return b;
      }
    }
    return null;
  }

  // Aktionen (02 §4.7)
  const AUSFLUG = N('ausflug'), BALL = N('ball'), KNICKS = N('hofknicks');
  const P_WALZER = N('walzer'), P_KNICKS = N('knicks');
  const actions = {
    // von selbst ins Schloss, tagsüber, nicht bei Regen; Schalter und „kein Kind allein“ prüft der Kern
    [AUSFLUG]: {
      band: 'wunsch', stages: ['erwachsen', 'senior'], cooldown: 1500,
      plan(S, c, ctx) {
        if (imSchloss(c) || ctx.phase !== 'tag' || PS.Env.weather(S) === 'regen') return null;
        if (c.needs.fun > 80 || c.needs.hunger < 35 || c.needs.energy < 35) return null;
        const ids = ausflugGruppe(S, c);
        if (!ids || !ausflugOk(S, ids)) return null;
        const wochenende = PS.Cal.isWorkday(S) ? 1 : 1.4;
        return { score: Math.round((TUNE.ausflugScore + (80 - c.needs.fun) * 0.25) * wochenende), target: ids };
      },
      run(S, c, plan) {
        let ids = [c.id];
        if (Array.isArray(plan.target)) ids = plan.target.length ? plan.target : ids;
        else if (typeof plan.target === 'string' && plan.target !== c.id) ids = [c.id, plan.target];
        const ok = ids.length > 1 ? PS.Sim.travelGroup(S, ids, ORT, {}) : PS.Sim.Cmd.travel(S, c, ORT, {});
        if (ok) PS.Sim.say(c, 'excited', 2);
        return !!ok;
      },
    },

    // spielt eine Spieluhr, kommen alle zum Tanzen
    [BALL]: {
      band: 'wunsch', stages: ALLE, cooldown: 30, skill: 'musik',
      plan(S, c) {
        const wo = ortVon(c);
        const uhr = spielendeUhr(S, wo);
        if (!uhr) return null;
        const flaeche = findeTyp(S, TANZ, wo, (o) => (o.level | 0) === (c.level | 0)) || findeTyp(S, TANZ, wo);
        const ziel = flaeche || uhr;
        return { score: Math.round(TUNE.ballScore * (KLEIN[stufe(c)] ? 1.15 : 1)), target: ziel.id };
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        if (!o) return false;
        const t = PS.R.types[o.type] || { w: 14 };
        const dx = o.type === TANZ ? 8 + U.randi(0, Math.max(0, t.w - 16)) : t.w + U.randi(4, 14);
        return !!PS.Sim.walkTo(S, c, stelle(o, dx), { action: BALL, obj: o.id, fromUser: !!plan.fromUser });
      },
      arrive(S, c, goal) {
        PS.Sim.busy(S, c, { dur: 8, pose: P_WALZER, action: BALL, data: { obj: goal.obj } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        c.needs.fun = voll(c.needs.fun + 10);
        PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
        puff(S, ortVon(c), 'heart', c.x, kopfY(c), 1, { vy: -14 });
      },
    },

    // vor jemandem auf dem Thron (von selbst) oder vor der Zielfigur (Rad)
    [KNICKS]: {
      band: 'wunsch', stages: ALLE, cooldown: 90,
      ring: { icon: N('krone'), on: 'char', minHerzen: 0, when(S, a, b) { return !!b && b !== a && (imSchloss(a) || kroneVon(b) > 0); } },
      plan(S, c) {
        if (!frei(c)) return null;
        const b = thronendeFigur(S, c, 90);
        return b ? { score: TUNE.knicksScore, target: b.id } : null;
      },
      run(S, c, plan) {
        const b = PS.Sim.findChar(S, plan.target);
        if (!b || b === c) return false;
        c.dir = Math.sign(b.x - c.x) || 1;
        return !!PS.Sim.busy(S, c, { dur: 1.8, pose: P_KNICKS, action: KNICKS, data: { mit: b.id } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        const b = PS.Sim.findChar(S, data && data.mit);
        if (b) {
          PS.Life.bump(S, c, b, 2);
          puff(S, ortVon(c), 'heart', (c.x + b.x) / 2, kopfY(c) - 2, 2, { vy: -14 });
          if (U.chance(0.5)) PS.Sim.say(b, 'happy', 2);
          PS.Feelings.cause(S, b, 'gluecklich', { staerke: 1, quelle: ID });
        }
        PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID });
      },
    },
  };

  // Posen (02 §4.5)
  const ort = (c) => c.loc || PS.Loc.home;
  // Sitzplatz in der Kutsche (gespiegelt nach state.dir)
  function kutschSitzX(o, slot) {
    const dir = o.state && o.state.dir < 0 ? -1 : 1;
    const dx = slot ? 21 : 10;
    return dir > 0 ? dx : 52 - dx;
  }
  const poses = {
    [N('thronen')]: {
      sitting: true, face: 'happy',
      arms(t) { return [0, Math.floor(t * 0.8) % 3 === 0 ? Math.floor(t * 3) % 2 : 0]; },   // winkt ab und zu
      fx: { every: 3, run(S, c) { PS.Sim.puff(S, ort(c), 'sparkle', c.x, kopfY(c), 2, { spread: 4, color: GOLD }); } },
    },
    [P_WALZER]: {
      face: 'happy',
      arms(t) { const a = Math.floor(t * 2) % 2; return [a, 1 - a]; },
      bob(t) { return Math.round(Math.sin(t * 6)); },
      fx: { every: 1.2, run(S, c) {
        PS.Sim.puff(S, ort(c), 'note', c.x, c.y - 26, 1, { vy: -16 });
        if (U.chance(0.3)) PS.Sim.puff(S, ort(c), 'sparkle', c.x, c.y - 10, 2, { spread: 6, color: ROSA });
      } },
    },
    [N('gucken')]: {
      face: 'happy',
      arms() { return [1, 1]; },
      fx: { every: 2.5, run(S, c) {
        if (PS.Cal.daylight(S) < 0.5) PS.Sim.puff(S, ort(c), N('sternschnuppe'), c.x - 16, c.y - 40, 1, { vx: -22, vy: 8, life: 1.2 });
        else PS.Sim.puff(S, ort(c), 'sparkle', c.x - 10, c.y - 30, 2, { spread: 4 });
      } },
    },
    [N('kutsche')]: {
      sitting: true, behind: true, face: 'happy',
      arms(t) { return [0, Math.floor(t * 1.2) % 4 === 0 ? 1 : 0]; },
      bob(t) { return Math.floor(t * 6) % 2; },
      anchor(S, c, o) {
        if (!o) return null;
        const L = PS.Loc.of(o);
        const slot = c.use && c.use.slot ? 1 : 0;
        return { x: Math.round(o.x + kutschSitzX(o, slot)), y: L.floorY(o.level | 0) - 8 };
      },
    },
    [N('streicheln')]: {
      face: 'happy',
      arms(t) { return [0, Math.floor(t * 2) % 2]; },
      bob(t) { return Math.floor(t * 2) % 2; },
      fx: { every: 1.3, run(S, c) { PS.Sim.puff(S, ort(c), 'heart', c.x + c.dir * 7, c.y - 14, 1, { vy: -14 }); } },
    },
    [N('kroenen')]: { face: 'happy', arms() { return [1, 1]; } },
    [N('aufziehen')]: { face: 'happy', arms(t) { return [0, Math.floor(t * 4) % 2]; } },
    [N('umziehen')]: { hidden: true },
    [N('naschen')]: {
      face: 'happy',
      arms(t) { return [0, Math.floor(t * 2.5) % 2]; },
      fx: { every: 1.5, run(S, c) {
        PS.Sim.sfx('eat', { at: c, volume: 0.6, pitch: U.rand(0.92, 1.08) });
        PS.Sim.puff(S, ort(c), N('streusel'), c.x + c.dir * 5, c.y - 14, 2, { spread: 2, vy: -10, g: 120, life: 0.7, floor: c.y });
      } },
    },
    [N('planschen')]: {
      face: 'happy',
      arms(t) { const a = Math.floor(t * 4) % 2; return [a, 1 - a]; },
      fx: { every: 1, run(S, c) {
        PS.Sim.puff(S, ort(c), N('tropfen'), c.x + c.dir * 6, c.y - 12, 3, { spread: 3, vy: -30, g: 160, life: 0.8, floor: c.y });
        if (U.chance(0.25)) PS.Sim.sfx('giggle', { at: c, volume: 0.5 });
      } },
    },
    [P_KNICKS]: {
      face: 'happy',
      arms() { return [0, 0]; },
      bob(t) { return t % 1.8 < 1 ? 2 : 0; },     // einmal tief, dann wieder hoch
    },
  };

  // charLayers: Krone, Gewand, Umhang (dahinter), nur im Schloss
  const SCHLEIFE = U.mix(ROSA, C.white, 0.2), STERN = '#fff3b0', BLATT = C.green;
  function kroneZeichnen(S, c, F) {
    const k = kroneVon(c);
    const R = PS.Art.R, P = PS.Art.P;
    const hw = F.hw, hx = Math.round(F.x - Math.floor(hw / 2)), top = Math.round(F.headTop), mid = hx + (hw >> 1);
    if (k === 1) {   // Krone
      R(hx, top - 3, hw, 3, GOLD);
      R(hx, top - 1, hw, 1, GOLD_D);
      P(hx, top - 4, GOLD); P(mid, top - 5, GOLD); P(mid, top - 4, GOLD); P(hx + hw - 1, top - 4, GOLD);
      P(mid, top - 2, C.red); P(hx + 1, top - 3, GOLD_L);
    } else if (k === 2) {   // Diadem
      R(hx + 1, top - 2, hw - 2, 1, SILBER);
      R(mid - 1, top - 3, 3, 1, SILBER);
      P(mid, top - 4, '#bfe8ff'); P(hx + 1, top - 2, SILBER_D); P(hx + hw - 2, top - 2, SILBER_D);
    } else if (k === 3) {   // Blumenkranz
      R(hx, top - 1, hw, 1, BLATT);
      P(hx + 1, top - 2, C.pink); P(mid, top - 2, C.yellow); P(hx + hw - 2, top - 2, C.white);
      P(hx - 1, top, C.pink); P(hx + hw, top, C.yellow);
    }
  }
  function gewandZeichnen(S, c, F) {
    const g = gewandVon(c);
    const R = PS.Art.R, P = PS.Art.P;
    const bx = Math.round(F.bx), bt = Math.round(F.bodyTop), bw = F.bw, bh = F.bh, lt = Math.round(F.legTop);
    if (g === 1) {   // Ballkleid
      R(bx, bt, bw, bh, ROSA);
      R(bx, bt, bw, 1, ROSA_L);
      P(bx - 1, bt, ROSA_L); P(bx + bw, bt, ROSA_L);
      const lang = F.sitting ? 2 : Math.max(2, (F.lh | 0) - 1);
      R(bx - 2, lt - 1, bw + 4, lang + 1, ROSA);
      R(bx - 2, lt + lang - 1, bw + 4, 1, ROSA_D);
      P(bx, lt, ROSA_L); P(bx + bw - 1, lt + 1, ROSA_L);
      R(bx + (bw >> 1) - 1, bt + bh - 2, 2, 1, SCHLEIFE);
    } else if (g === 2) {   // Prinzenrock
      R(bx, bt, bw, bh, BLAU);
      R(bx, bt + bh - 1, bw, 1, BLAU_D);
      for (let i = 0; i < 3; i++) P(bx + 1 + i * 2, bt + 1 + i, ROT);
      P(bx + bw - 2, bt + 2, GOLD); P(bx + bw - 2, bt + 4, GOLD);
      R(bx - 1, bt, 2, 1, GOLD); R(bx + bw - 1, bt, 2, 1, GOLD);
    } else if (g === 3) {   // Hermelinkragen des Umhangs
      R(bx - 1, bt - 1, bw + 2, 2, HERMELIN);
      P(bx, bt, C.inkSoft); P(bx + bw - 1, bt, C.inkSoft);
      R(bx - 2, bt + 1, 1, bh, ROT); R(bx + bw + 1, bt + 1, 1, bh, ROT);
      P(bx + (bw >> 1), bt + 1, GOLD);
    }
  }
  function umhangZeichnen(S, c, F) {
    const R = PS.Art.R;
    const bx = Math.round(F.bx), bt = Math.round(F.bodyTop), bw = F.bw;
    const unten = Math.round(F.y) - 1;
    R(bx - 3, bt, bw + 6, unten - bt, ROT);
    R(bx - 3, unten - 1, bw + 6, 1, ROT_D);
    R(bx - 3, bt, 1, unten - bt, ROT_D);
    R(bx + bw + 2, bt + 1, 1, unten - bt - 1, ROT_D);
  }
  // HD (plan/04 §6.4, art/schloss.json): sprite(c, S, F) → fig.kopf.<k>.schloss:<krone> bzw.
  // fig.rumpf.<b>.schloss:<gewand>[.<länge>]; Klasse aus F ('k' + hw, 'b' + bw + 'x' + bh), Pivot = Kopf bzw. Rumpf
  // oben links. Die Figuren-Ebenen (hd/figuren) setzen das Bild an F; null oder ein fehlender Frame (Baby b6x3,
  // fremde Klasse) → draw wie bisher. Ohne Figuren-Sprites zeichnet weiter draw.
  const KRONE_BILD = ['', 'krone', 'diadem', 'blumenkranz'];
  const GEWAND_BILD = ['', 'ballkleid', 'prinzenrock', 'hermelin'];
  const UMHANG_BILD = { b6x4: [3, 7], b7x5: [5, 9], b8x7: [8, 12], b8x8: [9, 14] };   // Höhen je Rumpfklasse
  const rumpfKlasse = (F) => 'b' + F.bw + 'x' + F.bh;
  function kroneBild(c, S, F) {
    const k = kroneVon(c);
    return k && !fremdeKrone(S, c) ? 'fig.kopf.k' + F.hw + '.' + N(KRONE_BILD[k]) : null;
  }
  function gewandBild(c, S, F) {
    const g = gewandVon(c);
    if (!g) return null;
    const name = 'fig.rumpf.' + rumpfKlasse(F) + '.' + N(GEWAND_BILD[g]);
    return g === 1 ? name + '.' + U.clamp(F.sitting ? 2 : (F.lh | 0) - 1, 2, 5) : name;   // Rocklänge wie gewandZeichnen
  }
  function umhangBild(c, S, F) {
    const kl = rumpfKlasse(F), h = UMHANG_BILD[kl];
    return h ? 'fig.rumpf.' + kl + '.' + N('umhang') + '.' + U.clamp(Math.round(F.y) - 1 - Math.round(F.bodyTop), h[0], h[1]) : null;
  }
  const charLayers = [
    { id: N('umhang'), z: 'unter', when: (c) => imSchloss(c) && gewandVon(c) === 3, sprite: umhangBild, draw: umhangZeichnen },
    { id: N('gewand'), z: 'koerper', when: (c) => imSchloss(c) && gewandVon(c) > 0, sprite: gewandBild, draw: gewandZeichnen },
    {
      id: N('krone'), z: 'ueber', when: (c) => imSchloss(c) && kroneVon(c) > 0, sprite: kroneBild,
      draw(S, c, F) { if (!fremdeKrone(S, c)) kroneZeichnen(S, c, F); },
    },
  ];

  // Töne (03 §4.2), eigene Motive in C-Dur-Pentatonik
  const PENTA = [523, 587, 659, 784, 880, 1047, 1175, 1319];
  const LIED = [0, 2, 4, 3, 5, 4, 2, 3, 1, 0];   // Spieluhr-Motiv (Indizes in PENTA)
  const sounds = {
    [N('royal_fanfare')](A, c, d, t, p, v) {
      const f = [392, 523, 659, 784];
      let end = t;
      for (let i = 0; i < 4; i++) {
        end = A.T(c, d, t + i * 0.13, { w: 'triangle', f: f[i] * p, a: 0.012, h: i === 3 ? 0.22 : 0.05, r: 0.16,
          v: (i === 3 ? 0.16 : 0.12) * v, lp: 2200, vib: i === 3 ? [5, 4] : null });
      }
      return end;
    },
    [N('musicbox_melody')](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < LIED.length; i++) {
        const f = PENTA[LIED[i]] * 1.5 * p, s = t + i * 0.2;
        A.T(c, d, s, { f: f * 2, a: 0.003, r: 0.25, v: 0.025 * v });
        end = A.T(c, d, s, { f, a: 0.003, r: 0.42, v: 0.11 * v });
      }
      return end;
    },
    [N('crystal_tinkle')](A, c, d, t, p, v) {
      let end = t;
      const f = [1760, 2093, 1976];
      for (let i = 0; i < 3; i++) end = A.T(c, d, t + i * 0.07, { f: f[i] * p, a: 0.002, r: 0.3, v: 0.07 * v });
      return end;
    },
    [N('pony_neigh')](A, c, d, t, p, v) {
      return A.VO(c, d, t, { fc: [[0, 560 * p], [0.12, 760 * p], [0.45, 520 * p], [0.7, 430 * p]], F: [[0, 700, 1500], [0.5, 620, 1300]],
        q: 4, a: 0.03, h: 0.25, r: 0.3, v: 0.4 * v, lp: 2200, vib: [12, 30] });
    },
    [N('hoof_clop')](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 520 * p, f2: 300 * p, gl: 0.04, a: 0.002, r: 0.06, v: 0.09 * v });
      A.N(c, d, t, { ft: 'bandpass', f: 1200 * p, q: 2, a: 0.002, r: 0.04, v: 0.12 * v });
      return A.T(c, d, t + 0.17, { f: 480 * p, f2: 280 * p, gl: 0.04, a: 0.002, r: 0.06, v: 0.08 * v });
    },
    [N('carriage_bells')](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 4; i++) end = A.T(c, d, t + i * 0.09, { f: (i % 2 ? 1568 : 1319) * p, a: 0.002, r: 0.2, v: 0.08 * v });
      return end;
    },
    [N('fountain_splash')](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'bandpass', fc: [[0, 900 * p], [0.25, 2000 * p], [0.7, 1100 * p]], q: 0.9, a: 0.06, h: 0.2, r: 0.4, v: 0.4 * v });
      return A.T(c, d, t + 0.35, { f: 900 * p, f2: 1400 * p, gl: 0.05, a: 0.003, r: 0.08, v: 0.08 * v });
    },
    [N('fountain_trickle')](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'bandpass', f: 1600 * p, q: 1.4, a: 0.2, h: 0.4, r: 0.6, v: 0.16 * v });
      return A.T(c, d, t + 0.3, { f: 1100 * p, f2: 1500 * p, gl: 0.04, a: 0.003, r: 0.07, v: 0.04 * v });
    },
    [N('telescope_twinkle')](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 1319 * p, a: 0.003, r: 0.25, v: 0.08 * v });
      return A.T(c, d, t + 0.12, { f: 1760 * p, a: 0.003, r: 0.4, v: 0.08 * v });
    },
    [N('curtain_swish')](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'bandpass', fc: [[0, 1800 * p], [0.3, 900 * p]], q: 0.8, a: 0.05, h: 0.05, r: 0.25, v: 0.3 * v });
    },
    [N('crown_ding')](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 1568 * p, a: 0.003, r: 0.35, v: 0.09 * v });
      return A.T(c, d, t + 0.05, { f: 2093 * p, a: 0.003, r: 0.45, v: 0.06 * v });
    },
    [N('oven_ding')](A, c, d, t, p, v) {
      return A.T(c, d, t, { f: 1175 * p, a: 0.003, r: 0.6, v: 0.1 * v });
    },
  };
  const ambients = {
    [N('garten')]: { day: [['bird', 3], [N('fountain_trickle'), 2]], night: [['cricket', 1]], gap: [5, 12] },
  };

  // Partikel (≤ 3 Rechtecke, Abwechslung über p.seed). HD: ein Bild p.schloss:<name>[.<variante>] (Pivot = Zeichenpunkt
  // x, y wie die Rechtecke, Variante nach p.seed, benannt nach Farbe bzw. Seite statt .0/.1 – keine Animation); fehlt es
  // oder lädt es noch, die Rechtecke wie bisher.
  const TROPFEN = '#a9dcf7', STREU = [C.pink, C.yellow, C.blue, C.green, C.white];
  const KRISTALL = '#e6f6ff', STAUB = '#e8dcc4';
  const bild = (A, name, x, y) => !!PS.Sprites && PS.Sprites.drawable(name) && A.spr(name, x, y);
  const funf = (p) => ((Math.floor((p.seed || 0) * 5) % 5) + 5) % 5;
  const STREU_BILD = ['rosa', 'gelb', 'blau', 'gruen', 'creme'].map((f) => 'p.' + N('streusel.') + f);
  const KRISTALL_BILD = ['links', 'rechts'].map((f) => 'p.' + N('kristall.') + f);
  const particles = {
    [N('tropfen')](A, p, x, y) { if (!bild(A, 'p.' + N('tropfen'), x, y)) A.R(x, y, 1, 2, TROPFEN); },
    [N('streusel')](A, p, x, y) { const i = funf(p); if (!bild(A, STREU_BILD[i], x, y)) A.R(x, y, 1, 1, STREU[i]); },
    [N('kristall')](A, p, x, y) {
      if (bild(A, KRISTALL_BILD[p.seed > 0.5 ? 1 : 0], x, y)) return;
      A.R(x, y, 1, 2, KRISTALL); A.P(x + (p.seed > 0.5 ? 1 : -1), y, C.white);
    },
    [N('sternschnuppe')](A, p, x, y) {
      if (bild(A, 'p.' + N('sternschnuppe'), x, y)) return;
      A.R(x, y, 2, 1, STERN); A.R(x + 2, y - 1, 2, 1, C.lightWarm); A.P(x + 4, y - 2, '#d9cfa0');
    },
    [N('staub')](A, p, x, y) { if (!bild(A, 'p.' + N('staub'), x, y)) A.R(x, y, 2, 1, STAUB); },
  };

  // Symbole 7×7 (Ort, Rad); HD: icon.schloss:schloss und icon.schloss:krone (14×14) nimmt A.icon von selbst
  const icons = {
    [N('schloss')]: { rows: ['b.....b', 'w..b..w', 'w.bbb.w', 'wwwwwww', 'wbwdwbw', 'wwwdwww', 'wwwdwww'],
      pal: { b: '#8fb7e8', w: '#f5cfe0', d: C.woodDark } },
    [N('krone')]: { rows: ['.......', 'y..y..y', 'yy.y.yy', 'yyyyyyy', 'yryyyry', 'yyyyyyy', '.......'],
      pal: { y: GOLD, r: C.red } },
  };

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Märchenschloss', canDisable: true,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['schloss:schein'],
    requires: ['grundhaus'],
    optional: ['verkleiden', 'geld', 'gefuehle', 'charakter', 'miteinander', 'wetter', 'fahrzeuge'],

    actions, poses, charLayers, sounds, ambients, particles, icons,

    on: {
      // Laternen und Leuchter abends an, morgens aus; nachts endet die Musik; morgens eine neue Torte
      nightStart(e) {
        for (const o of e.S.objects) {
          if (LICHT[o.type]) o.state.on = true;
          else if (o.type === SPIELUHR) o.state.spielt = 0;
        }
      },
      dayStart(e) {
        for (const o of e.S.objects) {
          if (LICHT[o.type]) o.state.on = false;
          else if (o.type === N('riesentorte')) o.state.stueck = 0;
        }
      },
      // wer schlafen geht, legt die Krone ab
      objectUseStart(e) {
        const c = e.c, o = e.o;
        if (!c || !o || !kroneVon(c)) return;
        const t = PS.R.types[o.type];
        if (t && t.tags && t.tags.indexOf('bett') >= 0) setzeKrone(e.S, c, 0, { still: true });
      },
      // Ankunft im Schloss: Fanfare und Vorfreude
      locationEnter(e) {
        const c = e.e;
        if (e.to !== ORT || !c || !c.needs) return;
        PS.Feelings.cause(e.S, c, 'aufgeregt', { staerke: 1, quelle: ID });
        if (sichtbar(e.S, ORT)) {
          PS.Sim.puff(e.S, ORT, 'sparkle', c.x, c.y - 22, 4, { spread: 6 });
          PS.Sim.say(c, 'happy', 2);
        }
      },
      // Krone und Gewand gibt es nur im Schloss: beim Verlassen still ablegen (ohne Ereignis)
      locationLeave(e) {
        const d = e.from === ORT ? lesen(e.e) : null;
        if (d) d.k = d.g = 0;
      },
    },

    save: { sanitize(d) { return sanitize(d); } },

    tune: TUNE,

    api: {
      ORT, TUNE, sanitize, daten, figur, krone: (S, c) => kroneVon(c), gewand: (S, c) => gewandVon(c),
      setzeKrone, setzeGewand, naechstesGewand, fremdeKrone, bezahlen, ausflugGruppe, spieluhrAn, spielendeUhr,
      thronendeFigur, kutschSitzX, stelle, rechteck, zaehle, kopfY,
      FARBE: { GOLD, GOLD_D, GOLD_L, SILBER, SILBER_D, ROSA, ROSA_D, ROSA_L, BLAU, BLAU_D, ROT, ROT_D },
    },
  });
})(globalThis.PS = globalThis.PS || {});
