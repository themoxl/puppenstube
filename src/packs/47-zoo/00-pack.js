// Pack „Zoo“ (zoo, Welle 4, L, neuer Ort). Ordner-Pack; diese Datei registriert das Pack.
//
// ENTWURF (01 hat für Welle 4 keinen Block; Stil wie #10 spielplatz und #34 bauernhof)
// *Ausflug in den Zoo: Ziegen und Kaninchen streicheln und füttern, die Giraffe frisst aus der Hand, der Elefant
//  duscht mit dem Rüssel, Robben zeigen Kunststücke, Pinguine rutschen, Affen machen alles nach, Flamingos stehen
//  auf einem Bein. Dazu Eis am Kiosk und eine Mütze als Tierpflegerin.*
// Ort 'zoo': 760 px, Talweg und Hochterrasse (190/98), draußen. Hin über Ortsleiste/Landkarte, Zoo-Wegweiser (nur Kiste,
// Portal) oder von selbst; zurück durchs Zootor, nach dem Besuch (zoo:heimgehen) oder abends (kern:heimweg).
// Keine Raubtiere (Löwe, Tiger, Bär, Wolf, Krokodil, Schlange, Hai), nichts Unheimliches. Tiere beißen nicht, laufen nie weg (herausgetragene hoppeln zurück) und
// hungern nie (sie schauen höchstens zum Futter; über Nacht füttert das Zoo-Team).
//
// Ding (B×H) | Aussehen | Tippen (ohne Figur) | Mit Figur | Bed.
// tor 30×36 fest | Holzbogen, Fähnchen, Tierbildchen | Glöckchen, Fähnchen | Portal nach Hause | –
// karte 24×28 fest | Tafel mit 8 Tierbildchen | nächstes Bild leuchtet, das Tier meldet sich | anschauen (lernen) | S
// kiosk 32×32 | Bude, Markise, Eisschild | Glocke, Schild wechselt die Sorte | Eis (1 Münze oder geschenkt) | H
// futterautomat 10×22 | Kurbelkasten | Körner, Ziegen kommen | Futtertüte (1 Münze oder geschenkt) | S
// ziege 16×14 ×2 | weiß/braun | meckert, hüpft | streicheln; mit Tüte füttern | S
// kaninchen 10×8 ×2 | hell/grau | hoppelt, Ohren wackeln | kuscheln (im Arm) | S
// flamingos 40×24 | Teich, 3 auf einem Bein | Beinwechsel, Flattern, Feder | auf einem Bein stehen | S
// giraffe 24×46 fest | gefleckt | Hals senkt sich, knabbert, zwinkert | Blätter füttern | S
// elefant 42×30 fest | grau, große Ohren | Rüssel hoch, Fontäne, Tröten | Rüsseldusche | R
// pflegerhaus 28×30 | Hütte, Mütze am Haken | Tür auf, Eimer mit Fischen | Pflegermütze an/aus | –
// robben 56×22 fest | Becken, Fels, 2 Robben | Ball / Klatschen / Sprung | Fische werfen, Mini-Show | S
// pinguine 46×22 fest | Eisscholle, 3 Pinguine | einer rutscht ins Wasser | Fische füttern | S
// affen 40×48 fest | Kletterbaum, Seil, 2 Affen | schwingt / winkt / kratzt sich | nachmachen (sie hüpfen mit) | S
// schildkroeten 32×10 | Sandbett, 2 Schildkröten | Kopf kommt raus, Blubb | Panzer streicheln, Salat | S
// bank 26×10 ×2 | Parkbank | wackelt | sitzen | E
// laterne 10×30 ×3 | Laterne | Licht an/aus (nachts von selbst) | – | –
// wegweiser 14×28 (nur Kiste) | Pfeil mit Giraffe | wackelt, leises Tröten | Portal in den Zoo | –
// Hand-Dinge: eis_banane/erdbeere/minze/schoko (Hunger), futtertuete (füttern; anderswo: Körner streuen).
// Rolle Tierpflege: Figur ins Pflegerhaus → grüne Mütze und Weste (charLayers), noch einmal → ab. Erwachsene mit
// Mütze füttern hungrige Tiere und machen die Robbenshow; Kinder tragen sie zum Spielen. Weich: kennt berufe einen
// Beruf 'zoo', wird er mitgesetzt; das Pflegerhaus trägt Tag arbeitsplatz:zoo.
// Aktionen: zoo:ausflug (Erwachsene nehmen Kinder mit; ob die Gruppe los darf, entscheidet die Ausflugsregel des
// Kerns: Schalter kern.ausfluege, kein Kind allein zu Hause, Ausflugs-Takt), zoo:tiere_fuettern (wer eine Futtertüte
// hält), zoo:pflegen, zoo:robbenshow (11 und 15 Uhr), zoo:zuschauen (Kinder klatschen), zoo:heimgehen (nur die eigene
// Verweildauer besuchDauer, Große nehmen die Jüngeren ihres Zuhauses mit; schaut das Kind zu, bleibt man). Abends, bei
// Not und für Gäste bringt kern:heimweg (mit Familie) alle heim.
// Töne (zoo:…): goat_bleat rabbit_hop elephant_toot water_spray giraffe_munch seal_bark penguin_honk monkey_ooh
// flamingo_honk turtle_blub feed_rattle kiosk_bell gate_bell show_clap map_ding.
// Systeme: gef (aufgeregt, glücklich, verspielt, stolz), geld (Eis, Futter je 1 Münze; reicht es nicht, schenkt es
// der Zoo; Geld „aus“: gratis), skill:lernen (Karte). Kein Rad-Eintrag: Reisen über Ortsleiste und Landkarte.
// Elternmenü: „Robbenshow um 11 und 15 Uhr“ (an). Allein-Ausflüge schaltet der Kern-Schalter kern:ausfluege.
//
// Dateien: 00-pack (Logik, Aktionen, Töne, Partikel, Symbole, Spielstand, api), 10-tiere, 20-dinge (Dinge,
// Hand-Dinge, Posen, Pflegerkleidung), 30-ort (Ort, Aufstellung, Nachtschein).
// Bietet: Ereignisse zoo:gefuettert {S,c,o}, zoo:show {S,c,o}, zoo:pfleger {S,c,an}; api siehe unten.
// Nutzt: PS.Loc (excursionOk), PS.Sim (walkTo busy give take useItem puff sfx say isVisible travelGroup Cmd.travel),
// PS.World.moveObject (Ziegen und Kaninchen laufen), PS.Cal, PS.Env.weather, PS.Wallet.sanft, PS.Feelings,
// PS.Settings, PS.Life (stage, homeOf); dayStart, nightStart, locationEnter.
// Optional (nur Dienste bzw. PS.Packs.api): geld gefuehle charakter miteinander berufe wetter fahrzeuge.
// Feature-Abfragen (Kernpflege): Tipp-Punkt r.tx in tap (K17.2).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'zoo', ORT = 'zoo';
  const N = (k) => ID + ':' + k;

  // Zahlen für den Integrator (99-abstimmung)
  const TUNE = {
    eisPreis: 1, futterPreis: 1,
    ausflugScore: 22, fuetternScore: 55, pflegeScore: 38, showScore: 50, zuschauScore: 70, heimScore: 40,
    besuchDauer: 120,              // Spielsekunden im Zoo, dann geht es heim (schaut das Kind zu: bis kern:heimweg)
    hungerProSek: 0.0035,          // satt sinkt je Spielsekunde (≈ 4 min von satt bis „schaut zum Futter“)
    showDauer: 9,
  };

  // Tiere, die gefüttert werden (Typ → Futter-Partikel); die Typen stehen in 10-tiere.js
  const TIERE = {
    [N('ziege')]: N('heu'), [N('kaninchen')]: N('moehre'), [N('giraffe')]: N('blatt'), [N('elefant')]: N('heu'),
    [N('flamingos')]: N('krabbe'), [N('robben')]: N('fisch'), [N('pinguine')]: N('fisch'), [N('affen')]: N('banane'),
    [N('schildkroeten')]: N('salat'),
  };
  // Kleine Tiere im Streichelgehege (Futtertüte, laufen umher)
  const KLEINTIER = { [N('ziege')]: 1, [N('kaninchen')]: 1 };

  // Eis: vier Sorten zum Durchwechseln (jede ein eigenes Hand-Ding)
  const EIS = [
    { item: N('eis_banane'), col: '#f7e07a' }, { item: N('eis_erdbeere'), col: C.pink },
    { item: N('eis_minze'), col: '#8fdcc0' }, { item: N('eis_schoko'), col: C.brown },
  ];
  const FUTTER = N('futtertuete');

  // Spielstand S.ext.zoo (auch Initialisierer, 02 §4.14; der Kern legt S.ext an)
  function zahl(v, max) {
    const n = typeof v === 'number' ? v : NaN;
    return isFinite(n) ? U.clamp(Math.floor(n), 0, max) : 0;
  }
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    return {
      eisSorte: zahl(d.eisSorte, EIS.length - 1),
      eis: zahl(d.eis, 1e6), futter: zahl(d.futter, 1e6), gefuettert: zahl(d.gefuettert, 1e6), shows: zahl(d.shows, 1e6),
      showTag: typeof d.showTag === 'number' && isFinite(d.showTag) ? Math.floor(d.showTag) : -1,
      showMal: zahl(d.showMal, 2),
    };
  }
  const daten = (S) => S.ext[ID] || (S.ext[ID] = sanitize(undefined));
  // Daten je Figur: c.ext.zoo = { pfleger, eisJetzt, seit } (seit = Ankunft im Zoo in Spielzeit; Startfiguren haben bis zum ersten Laden noch kein c.ext)
  function figur(c) {
    const e = c.ext || (c.ext = {});
    let d = e[ID];
    if (!d || typeof d !== 'object' || Array.isArray(d)) d = e[ID] = { pfleger: false, eisJetzt: false };
    return d;
  }

  // Kleine Helfer
  const stufe = (c) => PS.Life.stage(c);
  const KLEIN = { baby: 1, kleinkind: 1, kind: 1 };
  const GROSS = { erwachsen: 1, senior: 1 };
  const MIT = { kleinkind: 1, kind: 1, teen: 1 };   // wer zum Ausflug mitkommt
  const ortVon = (e) => (e && e.loc) || PS.Loc.home;
  const imZoo = (e) => !!e && e.loc === ORT;
  const frei = (c) => c.mode === 'idle' && !(c.cmdT < 8);
  const sichtbar = (S, loc) => PS.Sim.isVisible(S, loc);
  const voll = (v) => Math.min(100, v);

  function rechteck(o) {
    const r = PS.Loc.of(o).objRect(o);
    if (r.cx == null) r.cx = r.x + r.w / 2;
    return r;
  }
  function puff(S, o, kind, x, y, n, opts) { if (sichtbar(S, o.loc)) PS.Sim.puff(S, o.loc, kind, x, y, n, opts); }
  // Ein Punkt auf dem Weg neben einem Objekt (für walkTo)
  function stelle(o, dx) {
    const L = PS.Loc.of(o), lv = (L.levels && L.levels[o.level || 0]) || null;
    const w = lv && lv.walk ? lv.walk : [6, L.width - 6];
    return { loc: o.loc || PS.Loc.home, level: o.level || 0, x: U.clamp(Math.round(o.x + dx), w[0], w[1]) };
  }
  function istPfleger(S, c) { return !!(c && c.ext && c.ext[ID] && c.ext[ID].pfleger === true); }

  // Bezahlen, sanft (Kern K18): 1 Münze, reicht es nicht, schenkt es der Zoo. Mit Geld „aus“ (oder ohne geld) gratis.
  // Liefert 'bezahlt' | 'geschenkt' | 'gratis'.
  const bezahlen = (S, preis, why) => PS.Wallet.sanft(S, preis, { why });

  // Eis vom Kiosk: Sorte nach dem Schild (state.sorte), danach die nächste. Als Hand-Ding; geht das nicht, gleich essen.
  function eisGeben(S, c, o) {
    const d = daten(S);
    let i = o && o.state && typeof o.state.sorte === 'number' ? Math.floor(o.state.sorte) : d.eisSorte;
    i = ((i % EIS.length) + EIS.length) % EIS.length;
    const e = EIS[i];
    if (o && o.state) o.state.sorte = (i + 1) % EIS.length;
    d.eisSorte = (i + 1) % EIS.length;
    d.eis = Math.min(1e6, d.eis + 1);
    const wie = bezahlen(S, TUNE.eisPreis, N('eis'));
    const inHand = PS.Sim.give(S, c, e.item, {}) === true;
    if (inHand) figur(c).eisJetzt = true;   // gleich essen, sobald die Figur frei ist (tickSlow)
    else { c.needs.hunger = voll(c.needs.hunger + 15); if (c.needs.fun != null) c.needs.fun = voll(c.needs.fun + 4); }
    if (sichtbar(S, c.loc)) {
      PS.Sim.puff(S, c.loc, 'sparkle', c.x, c.y - 20, 6, { spread: 6, color: e.col });
      if (wie === 'geschenkt') PS.Sim.puff(S, c.loc, 'heart', c.x, c.y - 24, 2, { vy: -14 });
      PS.Sim.sfx('pop', { pitch: 1.2, at: c });
    }
    PS.Feelings.cause(S, c, 'zufrieden', { staerke: 1, quelle: ID });
    return { item: e.item, wie, inHand };
  }

  // Das nächste kleine Tier (Ziege/Kaninchen) im selben Ort
  function naechstesKleintier(S, c, x) {
    let best = null, bd = 1e9;
    const wo = ortVon(c), L = PS.Loc.of(c);
    for (const o of S.objects) {
      if (!KLEINTIER[o.type] || o.held || ortVon(o) !== wo) continue;
      const dd = L.distance(c.level || 0, x, o.level || 0, o.x);
      if (dd < bd) { bd = dd; best = o; }
    }
    return best;
  }

  /**
   * Ein Tier füttern: satt, mampft, Futter-Partikel, Herzen, Gefühl. Ereignis zoo:gefuettert.
   * @returns {boolean}
   */
  function fuettern(S, c, o) {
    if (!o || !TIERE[o.type]) return false;
    const s = o.state;
    s.satt = 1;
    s.trick = 1.6;
    s.mampf = 2;
    const d = daten(S);
    d.gefuettert = Math.min(1e6, d.gefuettert + 1);
    if (sichtbar(S, o.loc)) {
      const r = rechteck(o);
      PS.Sim.puff(S, o.loc, TIERE[o.type], r.cx, r.y + 2, 4, { spread: 6, vy: -24, g: 140, life: 1, floor: r.y + r.h });
      PS.Sim.puff(S, o.loc, 'heart', r.cx, r.y - 4, 2, { vy: -14 });
      PS.Sim.sfx(N('giraffe_munch'), { pitch: U.rand(0.9, 1.1), volume: 0.8 });
      const t = PS.R.types[o.type];
      if (t && t.stimme && U.chance(0.6)) PS.Sim.sfx(t.stimme, { pitch: U.rand(0.92, 1.08), volume: 0.8 });
    }
    if (c) {
      if (c.needs && c.needs.fun != null) c.needs.fun = voll(c.needs.fun + 6);
      PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
    }
    PS.emit(N('gefuettert'), { S, c: c || null, o });
    return true;
  }

  // Futtertüte am Automaten: Hand-Ding; geht das nicht, füttert die Figur gleich das nächste kleine Tier
  function futterGeben(S, c, o) {
    const d = daten(S);
    d.futter = Math.min(1e6, d.futter + 1);
    const wie = bezahlen(S, TUNE.futterPreis, FUTTER);
    let inHand = false;
    if (c.item !== FUTTER) inHand = PS.Sim.give(S, c, FUTTER, {}) === true;
    if (!inHand) fuettern(S, c, naechstesKleintier(S, c, o ? o.x : c.x));
    if (sichtbar(S, c.loc)) {
      PS.Sim.sfx(N('feed_rattle'), { at: c });
      if (wie === 'geschenkt') PS.Sim.puff(S, c.loc, 'heart', c.x, c.y - 24, 2, { vy: -14 });
    }
    return { wie, inHand };
  }

  // Rolle Tierpflege an/aus (Mütze und Weste). Weich: berufe mit Beruf 'zoo'.
  function setzePfleger(S, c, an) {
    const f = figur(c);
    f.pfleger = !!an;
    const b = PS.Packs.api('berufe');   // JOBS: Liste von { id, tag, … }
    if (b && Array.isArray(b.JOBS) && b.JOBS.some((j) => j && j.id === 'zoo') && typeof b.setzeBeruf === 'function') {
      const jetzt = typeof b.beruf === 'function' ? b.beruf(S, c) : null;
      if (an) b.setzeBeruf(S, c, 'zoo', true);
      else if (jetzt === 'zoo') b.setzeBeruf(S, c, null, true);
    }
    if (sichtbar(S, c.loc)) {
      PS.Sim.puff(S, c.loc, 'sparkle', c.x, c.y - 22, 8, { spread: 7, color: an ? C.green : C.yellow });
      PS.Sim.sfx('wardrobe', { at: c });
      PS.Sim.say(c, 'excited', 2);
    }
    if (an) PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: ID });
    PS.emit(N('pfleger'), { S, c, an: !!an });
    return f.pfleger;
  }

  // Robbenshow beginnen (Becken o). Zählt die Shows des Tages.
  function showStarten(S, o, c, dauer) {
    if (!o) return false;
    o.state.show = dauer || TUNE.showDauer;
    o.state.trick = 0;
    const d = daten(S);
    const tag = typeof S.day === 'number' ? S.day : 0;
    if (d.showTag !== tag) { d.showTag = tag; d.showMal = 0; }
    d.showMal = Math.min(2, d.showMal + 1);
    if (sichtbar(S, o.loc)) {
      PS.Sim.sfx(N('seal_bark'), { pitch: 1.05 });
      PS.Sim.sfx(N('kiosk_bell'), { pitch: 1.3, volume: 0.6 });
    }
    PS.emit(N('show'), { S, c: c || null, o });
    return true;
  }

  // Ausflug: wer kommt mit? Nur Erwachsene brechen auf; freie Kinder und Teens kommen mit (höchstens 3 zusammen).
  // Ob die Gruppe los darf (kein Kind allein zu Hause, Schalter, Takt), entscheidet der Kern. Liefert Ids (erste ist c) oder null.
  function ausflugGruppe(S, c) {
    if (!GROSS[stufe(c)]) return null;
    const wo = ortVon(c), ids = [c.id];
    for (const x of S.chars) {
      if (ids.length >= 3) break;
      if (x !== c && ortVon(x) === wo && MIT[stufe(x)] && frei(x)) ids.push(x.id);
    }
    return ids;
  }
  const ausflugOk = (S, ids) => PS.Loc.excursionOk(S, ids.map((id) => PS.Sim.findChar(S, id)), ORT);

  // Heimweg nach dem Besuch: die Große nimmt die Jüngeren ihres Zuhauses aus dem Zoo mit. Liefert Ids (erste ist c).
  function heimGruppe(S, c, home) {
    const ids = [c.id];
    for (const x of S.chars) {
      if (x === c || !imZoo(x) || GROSS[stufe(x)] || x.mode === 'travel' || x.mode === 'carried') continue;
      if (PS.Life.homeOf(x) === home) ids.push(x.id);
    }
    return ids;
  }

  function findeTyp(S, typ, wo) {
    for (const o of S.objects) if (o.type === typ && !o.held && ortVon(o) === wo) return o;
    return null;
  }
  function stunde(S) { const t = PS.Cal.time(S); return t.h + t.m / 60; }

  // Aktionen
  const AUSFLUG = N('ausflug'), TF = N('tiere_fuettern'), PFLEGEN = N('pflegen');
  const SHOW = N('robbenshow'), ZUSCHAUEN = N('zuschauen'), HEIM = N('heimgehen');
  const actions = {
    // Von selbst in den Zoo, tagsüber, nicht bei Regen; am Wochenende lieber. Die Ausflugsregel des Kerns
    // (Entscheidung 15) fragt plan nur ab, damit niemand einen Ausflug wählt, den die Reise dann ablehnt.
    [AUSFLUG]: {
      band: 'wunsch', stages: ['erwachsen', 'senior'], cooldown: 1200,
      plan(S, c, ctx) {
        if (imZoo(c) || ctx.phase !== 'tag' || PS.Env.weather(S) === 'regen') return null;
        if (c.needs.fun > 80 || c.needs.hunger < 35 || c.needs.energy < 35) return null;
        const ids = ausflugGruppe(S, c);
        if (!ids || !ausflugOk(S, ids)) return null;
        const wochenende = PS.Cal.isWorkday(S) ? 1 : 1.4;
        return { score: Math.round((TUNE.ausflugScore + (80 - c.needs.fun) * 0.25) * wochenende), target: ids };
      },
      run(S, c, plan) {
        const ids = Array.isArray(plan.target) && plan.target.length ? plan.target : [c.id];
        const ok = ids.length > 1 ? PS.Sim.travelGroup(S, ids, ORT, {}) : PS.Sim.Cmd.travel(S, c, ORT, {});
        if (ok) PS.Sim.say(c, 'excited', 2);
        return !!ok;
      },
    },

    // Heim nach dem Besuch (eigene Verweildauer): nach besuchDauer, solange das Kind nicht in den Zoo schaut.
    // Abends, bei Not und für Gäste sorgt kern:heimweg (mit Familie).
    [HEIM]: {
      band: 'routine', stages: ['erwachsen', 'senior'], cooldown: 30,
      plan(S, c) {
        const home = PS.Life.homeOf(c);
        if (!imZoo(c) || home == null || sichtbar(S, ORT)) return null;
        const f = figur(c);
        if (typeof f.seit !== 'number' || !isFinite(f.seit)) f.seit = PS.Sim.gameNow(S);
        if (PS.Sim.gameNow(S) - f.seit < TUNE.besuchDauer) return null;
        return { score: TUNE.heimScore, target: heimGruppe(S, c, home) };
      },
      run(S, c, plan) {
        const home = PS.Life.homeOf(c);
        const ziel = typeof home === 'string' && PS.Loc.get(home) ? home : PS.Loc.home;
        const ids = Array.isArray(plan.target) && plan.target.length ? plan.target : [c.id];
        return !!(ids.length > 1 ? PS.Sim.travelGroup(S, ids, ziel, {}) : PS.Sim.Cmd.travel(S, c, ziel, {}));
      },
    },

    // Wer eine Futtertüte hält, füttert im Zoo die nächste Ziege oder das nächste Kaninchen
    [TF]: {
      band: 'wunsch', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 20,
      plan(S, c) {
        if (c.item !== FUTTER || !imZoo(c)) return null;
        const o = naechstesKleintier(S, c, c.x);
        return o ? { score: TUNE.fuetternScore, target: o.id } : null;
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        if (!o) return false;
        return !!PS.Sim.walkTo(S, c, stelle(o, o.x > c.x ? -6 : (PS.R.types[o.type] || { w: 10 }).w + 6),
          { action: TF, obj: o.id, fromUser: !!plan.fromUser });
      },
      arrive(S, c, goal) {
        const o = PS.Sim.findObj(S, goal.obj);
        if (o) c.dir = o.x + 6 > c.x ? 1 : -1;
        PS.Sim.busy(S, c, { dur: 3, pose: N('fuettern'), action: TF, data: { obj: goal.obj } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        const o = PS.Sim.findObj(S, data && data.obj);
        if (c.item === FUTTER) PS.Sim.take(S, c);
        fuettern(S, c, o);
      },
    },

    // Pflegerinnen und Pfleger füttern das hungrigste Tier
    [PFLEGEN]: {
      band: 'routine', stages: ['teen', 'erwachsen', 'senior'], cooldown: 45,
      plan(S, c, ctx) {
        if (!imZoo(c) || !istPfleger(S, c)) return null;
        if (ctx.dl < 0.5) return null;
        let best = null;
        for (const o of S.objects) {
          if (!TIERE[o.type] || o.held || o.loc !== ORT) continue;
          const satt = typeof o.state.satt === 'number' ? o.state.satt : 1;
          if (satt < 0.7 && (!best || satt < best.state.satt)) best = o;
        }
        if (!best) return null;
        return { score: Math.round(TUNE.pflegeScore + (1 - best.state.satt) * 30), target: best.id };
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        if (!o) return false;
        return !!PS.Sim.walkTo(S, c, stelle(o, -6), { action: PFLEGEN, obj: o.id, fromUser: !!plan.fromUser });
      },
      arrive(S, c, goal) {
        c.dir = 1;
        PS.Sim.busy(S, c, { dur: 3.5, pose: N('fuettern'), action: PFLEGEN, data: { obj: goal.obj } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        fuettern(S, c, PS.Sim.findObj(S, data && data.obj));
      },
    },

    // Robbenshow um 11 und um 15 Uhr: lieber mit Pflegermütze, sonst eine erwachsene Figur
    [SHOW]: {
      band: 'wunsch', stages: ['teen', 'erwachsen', 'senior'], cooldown: 240,
      plan(S, c) {
        if (!imZoo(c) || PS.Settings.get(ID, 'robbenshow') === false) return null;
        const h = stunde(S);
        const slot = h >= 11 && h < 12.5 ? 1 : h >= 15 && h < 16.5 ? 2 : 0;
        if (!slot) return null;
        const d = daten(S), tag = typeof S.day === 'number' ? S.day : 0;
        if (d.showTag === tag && d.showMal >= slot) return null;
        const o = findeTyp(S, N('robben'), ORT);
        if (!o || o.state.show > 0) return null;
        return { score: TUNE.showScore + (istPfleger(S, c) ? 25 : 0), target: o.id };
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        if (!o) return false;
        return !!PS.Sim.walkTo(S, c, stelle(o, 4), { action: SHOW, obj: o.id, fromUser: !!plan.fromUser });
      },
      arrive(S, c, goal) {
        const o = PS.Sim.findObj(S, goal.obj);
        c.dir = 1;
        showStarten(S, o, c, TUNE.showDauer);
        PS.Sim.busy(S, c, { dur: TUNE.showDauer, pose: N('werfen'), action: SHOW, data: { obj: goal.obj } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        daten(S).shows = Math.min(1e6, daten(S).shows + 1);
        PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
        if (sichtbar(S, c.loc)) PS.Sim.puff(S, c.loc, 'star', c.x, c.y - 28, 3, { vy: -16 });
      },
    },

    // Läuft eine Show, kommen alle Kleinen und klatschen
    [ZUSCHAUEN]: {
      band: 'wunsch', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 60,
      plan(S, c) {
        if (!imZoo(c)) return null;
        const o = findeTyp(S, N('robben'), ORT);
        if (!o || !(o.state.show > 2.5)) return null;
        const f = KLEIN[stufe(c)] ? 1 : 0.5;
        return { score: Math.round(TUNE.zuschauScore * f), target: o.id };
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        if (!o) return false;
        const t = PS.R.types[o.type] || { w: 56 };
        return !!PS.Sim.walkTo(S, c, stelle(o, t.w + U.randi(4, 18)), { action: ZUSCHAUEN, obj: o.id, fromUser: !!plan.fromUser });
      },
      arrive(S, c, goal) {
        const o = PS.Sim.findObj(S, goal.obj);
        const rest = o && o.state.show > 0 ? o.state.show : 2;
        c.dir = -1;
        PS.Sim.busy(S, c, { dur: Math.max(1.5, rest), pose: N('klatschen'), action: ZUSCHAUEN, data: { obj: goal.obj } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        c.needs.fun = voll(c.needs.fun + 12);
        PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 2, quelle: ID });
      },
    },
  };

  // Töne (03 §4.2: Tiere ≤ 0,30, Glocken ≤ 0,15, Umgebung leise). Signatur (A, ctx, dest, t, pitch, volume).
  const sounds = {
    [N('goat_bleat')](A, c, d, t, p, v) {   // mäh-äh-äh mit Zittern
      return A.VO(c, d, t, { fc: [[0, 420 * p], [0.12, 470 * p], [0.4, 400 * p]], F: [[0, 700, 1700], [0.35, 760, 1850]],
        q: 4, a: 0.02, h: 0.2, r: 0.2, v: 0.48 * v, lp: 2400, vib: [11, 18] });
    },
    [N('rabbit_hop')](A, c, d, t, p, v) {   // weiches Hopp-hopp
      A.T(c, d, t, { f: 380 * p, f2: 620 * p, gl: 0.06, a: 0.004, r: 0.08, v: 0.12 * v });
      return A.T(c, d, t + 0.16, { f: 420 * p, f2: 680 * p, gl: 0.06, a: 0.004, r: 0.08, v: 0.1 * v });
    },
    [N('elephant_toot')](A, c, d, t, p, v) {   // freundliches, kurzes Tröten (weich, gefiltert)
      return A.T(c, d, t, { w: 'sawtooth', fc: [[0, 260 * p], [0.08, 330 * p], [0.5, 300 * p], [0.7, 240 * p]], a: 0.05, h: 0.35, r: 0.28,
        v: 0.1 * v, lp: 1300, vib: [6, 8] });
    },
    [N('water_spray')](A, c, d, t, p, v) {   // Fontäne: Rauschen auf und ab
      return A.N(c, d, t, { ft: 'bandpass', fc: [[0, 900 * p], [0.3, 2200 * p], [0.8, 1200 * p]], q: 0.9, a: 0.08, h: 0.3, r: 0.4, v: 0.45 * v });
    },
    [N('giraffe_munch')](A, c, d, t, p, v) {   // mampf-mampf
      let end = t;
      for (let i = 0; i < 3; i++) end = A.N(c, d, t + i * 0.15, { ft: 'lowpass', f: 900 * p, q: 1, a: 0.006, r: 0.07, v: 0.5 * v });
      return end;
    },
    [N('seal_bark')](A, c, d, t, p, v) {   // ark-ark, freundlich
      const b = (s, f) => A.VO(c, d, s, { fc: [[0, f * p], [0.08, f * 1.15 * p], [0.16, f * 0.9 * p]], F: [[0, 600, 1300]], q: 4,
        a: 0.01, h: 0.05, r: 0.09, v: 0.5 * v, lp: 2000 });
      b(t, 300);
      return b(t + 0.22, 330);
    },
    [N('penguin_honk')](A, c, d, t, p, v) {   // kleines Trompeten
      return A.VO(c, d, t, { fc: [[0, 520 * p], [0.1, 610 * p], [0.25, 480 * p]], F: [[0, 800, 1500]], q: 5, a: 0.01, h: 0.08, r: 0.12,
        v: 0.4 * v, lp: 2400 });
    },
    [N('monkey_ooh')](A, c, d, t, p, v) {   // uh-uh-ah
      let end = t;
      for (let i = 0; i < 3; i++) {
        const f = (i === 2 ? 640 : 460 + i * 60) * p;
        end = A.VO(c, d, t + i * 0.16, { fc: [[0, f], [0.08, f * 1.2]], F: [[0, 450, 900], [0.1, 650, 1200]], q: 4, a: 0.01, h: 0.04, r: 0.07,
          v: 0.42 * v, lp: 2200 });
      }
      return end;
    },
    [N('flamingo_honk')](A, c, d, t, p, v) {   // leises Gackern-Trompeten
      A.VO(c, d, t, { fc: [[0, 700 * p], [0.1, 640 * p]], F: [[0, 900, 1900]], q: 5, a: 0.008, h: 0.05, r: 0.08, v: 0.32 * v, lp: 2600 });
      return A.VO(c, d, t + 0.15, { fc: [[0, 660 * p], [0.1, 600 * p]], F: [[0, 880, 1850]], q: 5, a: 0.008, h: 0.05, r: 0.08, v: 0.28 * v, lp: 2600 });
    },
    [N('turtle_blub')](A, c, d, t, p, v) {   // blubb
      return A.T(c, d, t, { f: 220 * p, f2: 480 * p, gl: 0.09, a: 0.005, r: 0.12, v: 0.18 * v });
    },
    [N('feed_rattle')](A, c, d, t, p, v) {   // Kurbel und Körner
      let end = t;
      for (let i = 0; i < 4; i++) end = A.N(c, d, t + i * 0.07, { f: 2600 * p, q: 2.5, a: 0.003, r: 0.04, v: 0.3 * v });
      return end;
    },
    [N('kiosk_bell')](A, c, d, t, p, v) {   // Glöckchen G–C (C-Dur-Pentatonik)
      A.T(c, d, t, { f: 784 * p, a: 0.004, r: 0.4, v: 0.14 * v });
      return A.T(c, d, t + 0.15, { f: 1047 * p, a: 0.004, r: 0.5, v: 0.13 * v });
    },
    [N('gate_bell')](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 1320 * p, a: 0.003, r: 0.35, v: 0.1 * v });
      return A.T(c, d, t + 0.12, { f: 1568 * p, a: 0.003, r: 0.45, v: 0.09 * v });
    },
    [N('show_clap')](A, c, d, t, p, v) {   // leises Klatschen
      let end = t;
      for (let i = 0; i < 4; i++) end = A.N(c, d, t + i * 0.13 + (i % 2) * 0.02, { f: 1500 * p, q: 1.2, a: 0.003, r: 0.05, v: 0.35 * v });
      return end;
    },
    [N('map_ding')](A, c, d, t, p, v) {
      return A.T(c, d, t, { f: 880 * p, f2: 1175 * p, gl: 0.06, a: 0.004, r: 0.2, v: 0.12 * v });
    },
  };

  const ambients = {
    [N('zoo')]: {
      day: [['bird', 3], [N('goat_bleat'), 1], [N('penguin_honk'), 1], [N('monkey_ooh'), 1], [N('flamingo_honk'), 1], [N('seal_bark'), 1]],
      night: [['cricket', 1]], gap: [5, 14],
    },
  };

  // Partikel: HD-Bilder p.zoo:<name> (plan/04 §5.7, art/zoo.json, Pivot = Partikelpunkt; der Kern zeichnet sie auf
  // Halbpixel). Früher je 1–3 Rechtecke (Heu, Möhre, Blatt, Fisch, Banane, Salat, Krabbe, Tropfen, Feder, Korn).
  const particles = {};
  for (const k of ['heu', 'moehre', 'blatt', 'fisch', 'banane', 'salat', 'krabbe', 'tropfen', 'feder', 'korn']) particles[N(k)] = 'p.' + N(k);

  // Symbole (7×7); im HD-Bild als icon.zoo:<name> (14×14), das A.icon von selbst nimmt

  const GIR = '#f2c063', GIR_F = '#b8763a';
  const icons = {
    // Ortssymbol und Rad: Giraffenkopf
    [N('giraffe')]: { rows: ['.k.k...', '.yyy...', '.yfyy..', '..yyyyy', '..yf.yy', '..yy...', '..yf...'], pal: { y: GIR, f: GIR_F, k: C.ink } },
    [N('elefant')]: { rows: ['.......', '..ggg..', '.gggggg', 'pgkgggg', 'pggggg.', '.g.g.g.', '.g.g.g.'], pal: { g: C.grey, p: C.cheek, k: C.ink } },
    [N('eis')]: { rows: ['..yyy..', '.yywyy.', '.yyyyy.', '..www..', '..www..', '...w...', '.......'], pal: { y: '#f7e07a', w: '#e0a75e' } },
  };

  PS.Packs.register({
    id: ID, version: 2, coreApi: 2, title: 'Zoo', canDisable: true,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['zoo:affen', 'zoo:elefant', 'zoo:flamingos', 'zoo:giraffe', 'zoo:kaninchen', 'zoo:pinguine', 'zoo:robben', 'zoo:schildkroeten', 'zoo:ziege'],
    requires: ['grundhaus'],
    optional: ['geld', 'gefuehle', 'charakter', 'miteinander', 'berufe', 'wetter', 'fahrzeuge'],

    actions, sounds, ambients, particles, icons,

    on: {
      objectUseStart(e) {
        if (e.fromUser && e.o.type === N('karte')) PS.Packs.api(ID).tierkarte(e.S, e.o, e.c);
      },
      // Laternen gehen abends an und morgens aus (das Kind kann sie jederzeit selbst schalten)
      nightStart(e) { for (const o of e.S.objects) if (o.type === N('laterne')) o.state.on = true; },
      dayStart(e) {
        for (const o of e.S.objects) {
          if (o.type === N('laterne')) o.state.on = false;
          // über Nacht hat das Zoo-Team gefüttert: kein Tier hungert
          else if (TIERE[o.type] && !(o.state.satt >= 0.6)) o.state.satt = 0.6;
        }
      },
      // Ankunft im Zoo: Vorfreude; die Besuchszeit beginnt
      locationEnter(e) {
        const c = e.e;
        if (e.to !== ORT || !c || !c.needs) return;
        figur(c).seit = PS.Sim.gameNow(e.S);
        PS.Feelings.cause(e.S, c, 'aufgeregt', { staerke: 1, quelle: ID });
        if (sichtbar(e.S, ORT)) {
          PS.Sim.puff(e.S, ORT, 'sparkle', c.x, c.y - 22, 4, { spread: 6 });
          PS.Sim.say(c, 'happy', 2);
        }
      },
    },

    // 1× je Spielsekunde: Eis essen, Tiere werden langsam hungrig, kleine Kunststücke von selbst
    tickSlow(S) {
      for (const c of S.chars) {
        const x = c.ext && c.ext[ID];
        if (!x || !x.eisJetzt) continue;
        let istEis = false;
        for (const e of EIS) if (c.item === e.item) istEis = true;
        if (!istEis) { x.eisJetzt = false; continue; }
        if (c.mode !== 'idle') continue;
        x.eisJetzt = false;
        PS.Sim.useItem(S, c);
      }
      const zeigen = sichtbar(S, ORT);
      for (const o of S.objects) {
        if (!TIERE[o.type] || o.held) continue;
        const s = o.state;
        s.satt = U.clamp((typeof s.satt === 'number' ? s.satt : 1) - TUNE.hungerProSek, 0, 1);
        if (KLEINTIER[o.type]) {
          // neues Ziel in der Nähe des Heimplatzes (hx); wer herausgetragen wurde, kehrt zurück
          const hx = typeof s.hx === 'number' && s.hx >= 0 ? s.hx : o.x;
          const weit = o.type === N('ziege') ? 16 : 10;
          if (Math.abs(o.x - hx) > weit + 4) s.zx = hx;
          else if (U.chance(0.18)) s.zx = Math.round(hx + U.rand(-weit, weit));
        }
        if (zeigen && ortVon(o) === ORT && !(s.trick > 0) && U.chance(0.025)) {
          s.trick = 1.6;
          s.tv = U.randi(0, 2);
        }
      }
    },

    ui: {
      settings: {
        robbenshow: { label: 'Robbenshow um 11 und 15 Uhr', type: 'toggle', default: true },
      },
    },

    save: { sanitize(d) { return sanitize(d); } },

    api: {
      ORT, EIS, TIERE, FUTTER, daten, istPfleger, setzePfleger, eisGeben, futterGeben, fuettern, showStarten,
      imZoo, ausflugGruppe, naechstesKleintier, bezahlen, stelle,
    },
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
