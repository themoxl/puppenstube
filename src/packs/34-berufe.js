// Pack „Berufe“ – Arbeitstag (plan/01-inhalte.md §3 Nr. 20, Welle 2, Aufwand M).
//
// Tut:
// - Job-Tafel im Flur (Korkbrett 3×3, 8 Bilder: Bäckerei, Laden, Praxis, Feuerwehr, Gärtnerei, Werkstatt,
//   Zoo, Baustelle; das neunte Feld ist ein Häuschen = zu Hause bleiben).
//   Antippen: das nächste Bild hüpft und wird gelb (Durchwechseln). Figur auf ein Bild ziehen: Sie bekommt
//   den Beruf und die Arbeitskleidung (für alle Figuren gleich geschnitten). Dasselbe Bild noch einmal oder das
//   Häuschen: Beruf und Kleidung wieder weg (umkehrbar). Kinder verkleiden sich damit nur, sie gehen nicht arbeiten.
//   Figur ausgewählt + Tafel antippen: Sie geht hin, zeigt auf das nächste Bild und nimmt diesen Beruf.
// - Arbeitstage: werktags (PS.Cal.isWorkday, 5 von 7, Elternschalter „Arbeit“) geht eine erwachsene Figur
//   mit Beruf nach dem Frühstück winkend los (Aktion berufe:zur_arbeit, Band routine). Ohne Arbeitsplatz
//   in einem anderen Ort: PS.Life.sendAway mit Rückkehr am Nachmittag. Mit Arbeitsplatz (Tag
//   arbeitsplatz:<ort>, z. B. aus stadt, bauernhof, zoo, baustelle): walkTo dorthin, sichtbar arbeiten
//   (Pose berufe:arbeiten), heimgehen. Lehnt der Kern den Weg ab, geht die Figur über sendAway.
//   Der erste Spieltag (neues Spiel oder Pack gerade eingeschaltet) ist frei: Beim ersten Öffnen ist die
//   ganze Familie da, die Arbeit beginnt am nächsten Werktag.
// - Feierabend: Umarmung, Freude der Familie, Lohn über PS.Wallet.earn (geld macht daraus den Münzregen),
//   ein Mitbringsel als Hand-Ding (Brezel, Ball, Sticker, Autochen, Blumen, Windrad), Übung je Beruf.
// - Abzeichen: Jeder Arbeitstag zählt; ab dem 1. Tag 1 px Gold auf der Brust, ab 5 Tagen ein Stern.
//   Der Lohn steigt leicht mit den Sternen. Keine Prüfung, kein Rauswurf, Sterne sinken nie.
// - Regeln: Es ist immer jemand Großes zu Hause; solange ein Kind daheim ist, ist höchstens ein
//   Erwachsener weg. Keine Nachtarbeit (abends und morgens holt das Pack alle heim).
// - Besuch: Kommt ein Kind an den Ort, wo ein Familienmitglied gerade arbeitet, freuen sich beide.
//
// Bietet: Ereignisse berufe:gewaehlt {S, c, job}, berufe:losgegangen {S, c, job}, berufe:feierabend
//   {S, c, job, lohn, sterne}. API (PS.Packs.api('berufe')): JOBS ([{ id, tag, skill }]), kennt(jobId),
//   beruf, setzeBeruf, sterne, amArbeiten, darfGehen, lohn, feierabend, heimholen.
// Nutzt: PS.Cal.time/at/isWorkday, PS.Life.sendAway/away/recall/metrics/bump/homeOf/groupOf/atHome,
//   PS.Sim.walkTo/busy/give/say/sfx/later/puff/gameNow/poseDef, PS.Sim.Autonomy.runAction (kern:umarmen),
//   PS.World.hasTag, PS.Wallet.earn, PS.Feelings.cause, PS.Skills.practice, PS.Settings, charLayers, Ereignisse
//   dayStart, nightStart, charAway, charReturned, locationEnter. Weich: stadt, bauernhof, zoo, baustelle (Tags
//   arbeitsplatz:<beruf>), geld, gefuehle, charakter, kita, nachbarn – alles optional, ohne sie neutral.
// Daten: c.ext.berufe = { job, tage, kleidung, tag, offen, unterwegs, weg, seit }; S.ext.berufe =
//   { arbeitstage, starttag (freier erster Spieltag, -1 = keiner) }; Jobtafel: o.state.sel (hervorgehobenes
//   Bild 0..7, gespeichert; nicht v, das der Spielstand auf 0..1 begrenzt).
// HD (plan/04, Blatt berufe/art/berufe.json): Typen über sprite (Tafel: berufe:jobtafel.<job>[.hoch], Vase),
//   Hand-Dinge item.berufe:<name>, Partikel p.berufe:mehl; Hüte über charLayers.sprite (fig.kopf.<k>.berufe:<job>,
//   Pivot Kopfmitte oben, der Kern setzt und spiegelt sie); Kleidung (fig.rumpf/bein/abzeichen.*, bis zu vier
//   Bilder) setzt das Pack selbst mit A.spr an die F-Punkte. Die alten draw-Funktionen bleiben als Rückfall bis H3.
// Offene Kern-Wünsche: keine. Behelf bis K3 (Wand nur gegen Wand): tafelAufhaengen.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;

  const ID = 'berufe';
  const TAFEL = ID + ':jobtafel', VASE = ID + ':blumenvase';
  const ARBEIT = ID + ':zur_arbeit';
  const P_ZEIGEN = ID + ':zeigen', P_ARBEITEN = ID + ':arbeiten';
  const MEHL = ID + ':mehl';
  const S_BYE = ID + ':work_bye', S_HOME = ID + ':work_home', S_PIN = ID + ':board_pin';
  const S_STERN = ID + ':badge_star', S_KLEID = ID + ':dress_up';

  const ARBEITER = ['erwachsen'];                  // wer zur Arbeit geht
  const KLEIN = ['baby', 'kleinkind', 'kind'];     // nie allein daheim
  const AUFPASSER = ['erwachsen', 'senior'];       // passt auf Kleine auf

  // Zahlen für den Integrator (99-abstimmung): Uhrzeiten in Stunden, Lohn in Münzen, Zeiten in Spielsekunden
  const T = {
    abH: 8,            // frühestens losgehen
    spaetH: 11,        // spätestens losgehen
    heimH: 15,         // Feierabend (nachmittags, volle Stunde für sendAway until.h)
    fruehstueckH: 9,   // bis dahin nur nach dem Frühstück (Hunger ≥ 45)
    lohn: 3,           // Lohn mit 1 Stern
    lohnProStern: 1,   // je weiterem Stern
    score: 60,         // Wert der Aktion zur_arbeit
    minArbeit: 40,     // mindestens so lange am sichtbaren Arbeitsplatz
    uebung: 60,        // Übung je Arbeitstag (Sekunden für PS.Skills.practice)
    nieLos: 90,        // nach so vielen Sekunden ohne Weggehen gilt der Arbeitstag als abgesagt
  };

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt, nie im Bild)
  const KORK = '#d9a86c', KORK_D = U.mix(KORK, C.ink, 0.25), KORK_L = U.mix(KORK, C.white, 0.3);
  const PAPIER = C.white, PAPIER_AN = '#fff3b0';
  const BREZEL = '#b8733a', BREZEL_L = U.mix(BREZEL, C.white, 0.4);
  const ROT_D = U.mix(C.red, C.ink, 0.3), ROT_L = U.mix(C.red, C.white, 0.35);
  const STROH = '#f0cf7a', STROH_D = U.mix(STROH, C.ink, 0.3);
  const JEANS = '#4a6fa5', JEANS_D = U.mix(JEANS, C.ink, 0.3);
  const ORANGE_D = U.mix(C.orange, C.ink, 0.3);
  const CREME = '#f4efe6', CREME_D = U.mix(CREME, C.ink, 0.15);
  const FEUERJACKE = U.mix(C.blue, C.ink, 0.35), FEUERJACKE_D = U.mix(FEUERJACKE, C.ink, 0.3);
  const LILA_L = U.mix(C.purple, C.white, 0.35);
  const GRUEN_L = U.mix(C.green, C.white, 0.35), GRUEN_D = U.mix(C.green, C.ink, 0.3);
  const VASE_L = U.mix(C.blue, C.white, 0.4);
  const ZOO = '#5fae63';                               // Grün der Pflegerkleidung im Zoo
  const ZIEGEL = U.mix(C.red, C.orange, 0.5), PINK_D = U.mix(C.pink, C.ink, 0.25);

  // Berufe: Tag des Arbeitsplatzes (stadt, bauernhof, zoo, baustelle), Übung, Mitbringsel, Kleidung,
  // Kopfbedeckung (hf: Farbe), Effekt beim Arbeiten
  const JOBS = [
    { id: 'baeckerei', tag: 'arbeitsplatz:baeckerei', skill: 'kochen', item: ID + ':brezel',
      kleid: 'schuerze', farbe: CREME, licht: C.white, muster: CREME_D, hut: 'baecker', fx: MEHL },
    { id: 'laden', tag: 'arbeitsplatz:laden', skill: 'lernen', item: ID + ':ball',
      kleid: 'schuerze', farbe: C.purple, licht: LILA_L, muster: C.white, hut: null, fx: 'sparkle' },
    { id: 'praxis', tag: 'arbeitsplatz:praxis', skill: 'lernen', item: ID + ':sticker',
      kleid: 'kittel', farbe: CREME, licht: C.white, muster: C.pink, hut: null, fx: 'heart' },
    { id: 'feuerwehr', tag: 'arbeitsplatz:feuerwache', skill: 'sport', item: ID + ':autochen',
      kleid: 'jacke', farbe: FEUERJACKE, licht: C.yellow, muster: FEUERJACKE_D, hut: 'helm', hf: C.red, fx: 'bubble' },
    { id: 'gaertnerei', tag: 'arbeitsplatz:gaertnerei', skill: 'gaertnern', item: ID + ':blumen',
      kleid: 'schuerze', farbe: C.green, licht: GRUEN_L, muster: GRUEN_D, hut: 'stroh', fx: 'leaf' },
    { id: 'werkstatt', tag: 'arbeitsplatz:werkstatt', skill: 'basteln', item: ID + ':windrad',
      kleid: 'latzhose', farbe: JEANS, licht: JEANS, muster: JEANS_D, hut: 'kappe', hf: C.orange, fx: 'star' },
    // Tierpflege: Weste und Mütze wie im Zoo (zoo setzt den Beruf mit seiner Pflegerrolle)
    { id: 'zoo', tag: 'arbeitsplatz:zoo', skill: 'lernen', item: ID + ':feder',
      kleid: 'weste', farbe: ZOO, licht: C.yellow, muster: C.yellow, hut: 'kappe', hf: ZOO, fx: 'heart' },
    { id: 'bau', tag: 'arbeitsplatz:baustelle', skill: 'basteln', item: ID + ':schaufel',
      kleid: 'jacke', farbe: C.orange, licht: C.yellow, muster: ORANGE_D, hut: 'helm', hf: C.yellow, fx: 'sparkle' },
  ];
  const JOB = {};
  for (const j of JOBS) {
    JOB[j.id] = j;
    if (j.hf) { j.hd = U.mix(j.hf, C.ink, 0.3); j.hl = U.mix(j.hf, C.white, 0.35); }   // Hut: Schatten, Glanz
  }
  const HAUS = JOBS.length;                          // neuntes Feld der Tafel: Häuschen (zu Hause bleiben)
  // Startberufe für die Erwachsenen einer neuen Familie (der Reihe nach, unabhängig vom Geschlecht)
  const STARTJOBS = ['werkstatt', 'baeckerei', 'gaertnerei', 'praxis', 'laden', 'feuerwehr'];

  // ---------------------------------------------------------------------------
  // Hilfen: Lebensphase, Zuhause, Uhrzeit, Daten
  const Life = PS.Life;
  const stage = (c) => Life.stage(c);
  const homeOf = (c) => Life.homeOf(c);              // null = Gast
  const gruppe = (loc) => Life.groupOf(loc);
  const istDaheim = (c) => Life.atHome(null, c);
  function gleichesZuhause(a, b) {
    const ha = homeOf(a), hb = homeOf(b);
    return !!ha && !!hb && gruppe(ha) === gruppe(hb);
  }
  function stunde(S) {
    const t = PS.Cal.time(S);
    return t.h + t.m / 60;
  }
  const jetzt = (S) => PS.Sim.gameNow(S) || 0;
  const arbeitAn = () => PS.Settings.get(ID, 'arbeit') !== 'aus';
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);

  function neueFigur() {
    return { job: null, tage: 0, kleidung: false, tag: -1, offen: false, unterwegs: false, weg: false, heim: false, seit: 0 };
  }
  // c.ext.berufe säubern (Laden, fremde Daten); null = unbrauchbar
  function saeubereFigur(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    const job = typeof d.job === 'string' && JOB[d.job] ? d.job : null;
    return {
      job, tage: Math.floor(U.clamp(num(d.tage, 0), 0, 9999)), kleidung: !!d.kleidung && !!job,
      // unterwegs/heim bleiben beim Laden (Hin und zurück gleich); eine verlorene Reise fängt tickSlow (nieLos) bzw. der
      // Heimweg des Kerns am Abend auf
      tag: Math.floor(num(d.tag, -1)), offen: !!d.offen && !!job, unterwegs: !!d.unterwegs && !!d.offen && !!job, weg: !!d.weg,
      heim: !!d.heim && !!d.offen && !!job,
      seit: num(d.seit, 0),
    };
  }
  function figur(c) {
    const ext = c.ext || (c.ext = {});
    let d = ext[ID];
    if (!d || typeof d !== 'object') d = ext[ID] = neueFigur();
    return d;
  }
  function sanitize(d) {   // S.ext.berufe; auch Initialisierer
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    return {
      arbeitstage: Math.floor(U.clamp(num(d.arbeitstage, 0), 0, 1e6)),
      starttag: Math.floor(U.clamp(num(d.starttag, -1), -1, 1e7)),
    };
  }
  function daten(S) {
    const ext = S.ext || (S.ext = {});
    return ext[ID] || (ext[ID] = sanitize());
  }
  // Erster Spieltag (neues Spiel, Pack eingeschaltet): frei, niemand geht zur Arbeit
  const starttag = (S) => PS.Cal.day(S) === daten(S).starttag;
  function freierStarttag(S) { daten(S).starttag = PS.Cal.day(S); }
  const sterneVon = (d) => Math.min(5, d ? d.tage : 0);
  const lohnFuer = (sterne) => Math.max(0, Math.round(T.lohn + T.lohnProStern * Math.max(0, sterne - 1)));

  // ---------------------------------------------------------------------------
  // Effekte
  function ueberKopf(c) { return Math.round(c.y) - 30; }
  function puffAn(S, c, art, n, opts) { PS.Sim.puff(S, c.loc, art, Math.round(c.x), ueberKopf(c), n, opts); }
  function emote(c, kind, dur) { c.emote = { kind, t: 0, dur: dur || 1 }; }

  // Beruf wählen (Tafel, API). Gleicher Beruf noch einmal oder null (Häuschen): wieder ablegen. Babys wählen nichts.
  function waehle(S, c, jobId, still) {
    const st = stage(c);
    if (st === 'baby' || (jobId != null && !JOB[jobId])) return false;
    const d = figur(c);
    const ab = jobId == null || (d.job === jobId && d.kleidung);
    if (ab) { d.job = null; d.kleidung = false; } else { d.job = jobId; d.kleidung = true; }
    if (!still) {
      PS.Sim.sfx(S_KLEID, { at: c });
      puffAn(S, c, 'sparkle', 8, { spread: 8, color: ab ? C.white : JOB[jobId].farbe });
      PS.Sim.say(c, 'excited', 3);
      emote(c, 'happy', 1.2);
      if (!ab) PS.Feelings.cause(S, c, ARBEITER.indexOf(st) >= 0 ? 'stolz' : 'verspielt', { staerke: 2, quelle: ID });
    }
    PS.emit(ID + ':gewaehlt', { S, c, job: d.job });
    return true;
  }

  // Ein Feld der Tafel (3×3) unter dem Finger, 0..8 (8 = Häuschen)
  function bildAn(r, x, y) {
    const col = U.clamp(Math.floor((x - r.x - 1) / 7), 0, 2);
    const row = U.clamp(Math.floor((y - r.y - 1) / 6), 0, 2);
    return row * 3 + col;
  }
  const bild = (s) => U.clamp(Math.floor(num(s.sel, 0)), 0, JOBS.length - 1);

  // ---------------------------------------------------------------------------
  // Wer geht, wer bleibt?
  function bereit(S, c) {   // hat Beruf, darf arbeiten, war heute noch nicht
    const d = c.ext && c.ext[ID];
    return !!(d && d.job && JOB[d.job] && !d.offen && d.tag !== S.day && ARBEITER.indexOf(stage(c)) >= 0 &&
      homeOf(c) && istDaheim(c));
  }
  function darfGehen(S, c) {
    if (!bereit(S, c)) return false;
    let aufpasser = 0, gross = 0, klein = 0, weg = 0;
    for (const x of S.chars) {
      if (x === c || !gleichesZuhause(x, c)) continue;
      const xd = x.ext && x.ext[ID];
      if (xd && xd.offen) { weg++; continue; }
      if (!istDaheim(x)) continue;
      const st = stage(x);
      if (KLEIN.indexOf(st) >= 0) klein++;
      else { gross++; if (AUFPASSER.indexOf(st) >= 0) aufpasser++; }
    }
    for (const r of Life.away(S)) if (r.reason === 'arbeit' && gleichesZuhause(r.rec, c)) weg++;
    if (gross < 1) return false;                           // immer jemand zu Hause
    if (klein > 0 && (aufpasser < 1 || weg > 0)) return false;   // Kind nie allein, höchstens einer weg
    return true;
  }

  // Ein Arbeitsplatz in einem anderen Ort (Tag arbeitsplatz:<ort>), sonst null
  function arbeitsplatz(S, c, job) {
    const hg = gruppe(homeOf(c));
    for (const o of S.objects) {
      if (!o.loc || o.held || gruppe(o.loc) === hg || !PS.Loc.get(o.loc)) continue;
      if (PS.World.hasTag(o, job.tag)) return o;
    }
    return null;
  }

  // Spielsekunden bis zu einer Uhrzeit heute (schon vorbei: mindestens minArbeit)
  function sekundenBis(S, h) {
    let d = PS.Cal.at(S, Math.floor(h), Math.round((h % 1) * 60)) - (((S.clock % 1) + 1) % 1);
    if (d < 0) d += 1;
    if (d > 0.5) return T.minArbeit;
    return Math.max(T.minArbeit, d * PS.Cal.DAY_SECONDS);
  }

  function tschuess(S, c) {
    PS.Sim.sfx(S_BYE, { at: c });
    PS.Sim.say(c, 'happy', 2);
    emote(c, 'wave', 1.2);
    for (const x of S.chars) {
      if (x === c || !gleichesZuhause(x, c) || !istDaheim(x) || stage(x) === 'baby') continue;
      emote(x, 'wave', 1);
    }
  }

  // Losgehen (Aktion run): sichtbarer Arbeitsplatz → walkTo; sonst (oder lehnt der Kern den Weg ab, z. B.
  // Ausflugsregel) sendAway mit Rückkehr am Nachmittag
  function losgehen(S, c) {
    const d = figur(c), job = JOB[d.job];
    if (!job || !arbeitAn()) return false;
    const ziel = arbeitsplatz(S, c, job);
    const hin = !!ziel && PS.Sim.walkTo(S, c, ziel, { action: ARBEIT, phase: 'hin', obj: ziel.id });
    if (!hin && !Life.sendAway(S, c, { reason: 'arbeit', until: { day: S.day, h: T.heimH } })) return false;
    d.tag = S.day;
    d.offen = true;
    d.unterwegs = hin;
    d.weg = false;
    d.heim = false;
    d.seit = jetzt(S);
    d.kleidung = true;
    puffAn(S, c, 'sparkle', 6, { spread: 7, color: job.farbe });
    tschuess(S, c);
    PS.emit(ID + ':losgegangen', { S, c, job: d.job });
    return true;
  }

  // Heimkommen: Lohn, Mitbringsel, Abzeichen, Freude. Nur einmal je Arbeitstag (offen).
  function feierabend(S, c) {
    const d = c.ext && c.ext[ID];
    if (!d || !d.offen) return false;
    d.offen = false;
    d.unterwegs = false;
    d.weg = false;
    d.heim = false;
    const job = JOB[d.job];
    const vorher = sterneVon(d);
    d.tage = Math.min(9999, d.tage + 1);
    const sterne = sterneVon(d);
    const lohn = lohnFuer(sterne);
    const dat = daten(S);
    dat.arbeitstage = Math.min(1e6, dat.arbeitstage + 1);
    PS.Wallet.earn(S, lohn, { at: c, why: ID });
    if (job) {
      if (PS.Settings.get(ID, 'mitbringsel') !== false) PS.Sim.give(S, c, job.item, { data: null });
      PS.Skills.practice(S, c, job.skill, T.uebung);
    }
    // Freude: Heimkommen macht glücklich, die Familie freut sich mit, ein Kind wird umarmt
    PS.Sim.sfx(S_HOME, { at: c });
    PS.Sim.say(c, 'happy', 3);
    emote(c, 'happy', 1.2);
    puffAn(S, c, 'heart', 3, { vy: -14 });
    PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
    let kind = null;
    for (const x of S.chars) {
      if (x === c || !gleichesZuhause(x, c) || !istDaheim(x)) continue;
      PS.Feelings.cause(S, x, 'gluecklich', { staerke: 1, quelle: ID });
      const st = stage(x);
      if (!kind && KLEIN.indexOf(st) >= 0 && st !== 'baby') kind = x;
    }
    if (kind) {
      emote(kind, 'happy', 1.2);
      Life.bump(S, c, kind, 2);
      PS.Sim.Autonomy.runAction(S, c, 'kern:umarmen', kind.id, { fromUser: false });
    }
    if (sterne > vorher) {   // neuer Abzeichenstern
      puffAn(S, c, 'star', 3, { vy: -18, spread: 6 });
      PS.Sim.later(S, 0.5, S_STERN, { at: c });
      PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
    }
    PS.emit(ID + ':feierabend', { S, c, job: d.job, lohn, sterne });
    return true;
  }

  // Vom Arbeitsplatz nach Hause gehen (Ankunft: arrive mit phase heim bzw. locationEnter → Feierabend)
  function heimgehen(S, c) {
    const h = homeOf(c), L = h && PS.Loc.get(h);
    if (!L || !L.entry) return false;
    const ok = PS.Sim.walkTo(S, c, { loc: h, level: L.entry.level, x: L.entry.x }, { action: ARBEIT, phase: 'heim' });
    if (ok) figur(c).heim = true;
    return ok;
  }

  // Alle von der Arbeit heimholen (Elternmenü, Abend, Arbeit aus). Liefert die Zahl der Geholten.
  function heimholen(S) {
    let n = 0;
    const ids = Life.away(S).filter((r) => r.reason === 'arbeit').map((r) => r.rec.id);
    for (const id of ids) {
      const c = Life.recall(S, id);
      if (c) { n++; feierabend(S, c); }
    }
    for (const c of S.chars) {
      const d = c.ext && c.ext[ID];
      if (!d || !d.offen) continue;
      if (istDaheim(c)) { if (d.weg) { n++; feierabend(S, c); } continue; }
      if (d.heim) continue;                                  // schon auf dem Heimweg (nicht jede Sekunde neu)
      d.unterwegs = false;
      if (heimgehen(S, c)) n++;
    }
    return n;
  }

  // Besuch am Arbeitsplatz: Kind und arbeitende Figur freuen sich
  function besuch(S, c, kind) {
    emote(c, 'wave', 1.2);
    emote(kind, 'happy', 1.2);
    PS.Sim.say(kind, 'excited', 3);
    PS.Sim.sfx(S_HOME, { at: kind, pitch: 1.15 });
    puffAn(S, kind, 'heart', 2, { vy: -14 });
    puffAn(S, c, 'heart', 2, { vy: -14 });
    Life.bump(S, c, kind, 2);
    PS.Feelings.cause(S, kind, 'aufgeregt', { staerke: 2, quelle: ID });
  }

  function arbeitsFx(S, c) {
    const d = c.ext && c.ext[ID], job = d && JOB[d.job];
    if (!job) return;
    const x = Math.round(c.x), y = Math.round(c.y);
    // Arbeitsgeräte reagieren auf die Handbewegungen. Die kurzen Bildzustände
    // schließen weder Käufe ab noch verbrauchen sie Produkte oder lösen Alarme aus.
    const obj = c.busy && c.busy.data && c.busy.data.obj;
    const o = obj && PS.Sim.findObj(S, obj);
    if (o && !o.held && o.loc === c.loc && o.state && !(o.occ || []).some(Boolean)) {
      if (o.type === 'stadt:kasse' || o.type === 'stadt:liege') o.state.open = Math.max(o.state.open || 0, 0.65);
      if (o.type === 'stadt:backofen') PS.Sim.puff(S, c.loc, 'steam', o.x + 15, y - 25, 2, { vy: -8, life: 0.8 });
    }
    if (job.fx === MEHL) PS.Sim.puff(S, c.loc, MEHL, x + 4, y - 14, 3, { vy: -10, spread: 3, life: 1 });
    else if (job.fx === 'leaf') PS.Sim.puff(S, c.loc, 'leaf', x + 4, y - 12, 2, { vy: 4, g: 20, life: 1.6 });
    else PS.Sim.puff(S, c.loc, job.fx, x, y - 26, 1, { vy: -12 });
    if (U.chance(0.25)) PS.Sim.say(c, 'happy', 2);
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5, Blatt art/berufe.json): Tafel und Vase über type.sprite, Hand-Dinge über items.sprite,
  // Mehl als Frame-Name. Kleidung und Hüte zeichnen ihre Frames selbst (A.spr an F-Punkten), solange der Kern
  // die Teile der Packs noch nicht setzt (hd/figuren). Fehlt ein Bild (nicht geladen, fremde Rumpf- oder
  // Kopfklasse), zeichnen die alten Rechtecke (Mischbetrieb, die draw-Funktionen fallen in H3 weg).
  const kannBild = (name) => !!PS.Sprites && PS.Sprites.drawable(name);

  // Hüpfen des gewählten Bilds nach dem Antippen: 0 oder 1 px (0,8 s, wie im Bild)
  function hopVon(s, S) {
    const alt = num(S && S.time, 0) - num(s.tapT, -9);
    return alt >= 0 && alt < 0.8 ? Math.floor(alt * 8) % 2 : 0;
  }
  // Frame der Tafel: berufe:jobtafel.<job>[.hoch] (job = gewähltes Bild, hoch = gerade gehüpft); Nacht macht der Kern
  function tafelBild(o, S) {
    const s = (o && o.state) || {};
    return TAFEL + '.' + JOBS[bild(s)].id + (hopVon(s, S) ? '.hoch' : '');
  }

  // ---------------------------------------------------------------------------
  // Zeichnen: Job-Tafel (24×22, Wand). Bilder 6×5 auf Kork (3×3), das gewählte gelb; nach dem Antippen hüpft es.
  function zeichneBild(R, P, i, px, py, an) {
    if (an) R(px - 1, py - 1, 8, 7, C.yellow);                   // gewähltes Bild: gelber Rand
    R(px, py, 6, 5, an ? PAPIER_AN : PAPIER);
    P(px + 1, py, C.red);                                         // Pinnnadel
    switch (i) {
      case 0:   // Bäckerei: Brezel
        R(px + 1, py + 1, 2, 1, BREZEL); R(px + 4, py + 1, 2, 1, BREZEL); P(px + 1, py + 2, BREZEL);
        P(px + 3, py + 2, BREZEL); P(px + 5, py + 2, BREZEL); R(px + 2, py + 3, 3, 1, BREZEL); P(px + 1, py + 1, BREZEL_L);
        break;
      case 1:   // Laden: Korb mit Obst
        R(px + 1, py + 2, 4, 2, C.greyDark); P(px + 2, py + 1, C.red); P(px + 3, py + 1, C.green);
        R(px + 2, py + 3, 2, 1, C.grey);
        break;
      case 2:   // Praxis: Herz mit Pflaster
        R(px + 1, py + 1, 2, 1, C.pink); R(px + 3, py + 1, 2, 1, C.pink); R(px + 1, py + 2, 4, 1, C.pink);
        R(px + 2, py + 3, 2, 1, C.pink); P(px + 3, py + 2, C.white);
        break;
      case 3:   // Feuerwehr: Helm
        R(px + 2, py + 1, 3, 1, C.red); R(px + 1, py + 2, 4, 1, C.red); R(px + 1, py + 3, 5, 1, ROT_D);
        P(px + 3, py + 2, C.yellow);
        break;
      case 4:   // Gärtnerei: Blume im Topf
        R(px + 2, py + 1, 3, 1, C.pink); P(px + 3, py + 1, C.yellow); R(px + 3, py + 2, 1, 2, C.grassDark);
        P(px + 2, py + 3, C.grassDark); R(px + 2, py + 4, 3, 1, C.orange);
        break;
      case 5:   // Werkstatt: Hammer
        R(px + 1, py + 1, 4, 2, C.greyDark); P(px + 1, py + 1, C.grey); R(px + 3, py + 3, 1, 2, C.wood);
        break;
      case 6:   // Zoo: Pfote
        R(px + 2, py + 3, 2, 2, C.brown); P(px + 1, py + 2, C.brown); R(px + 2, py + 1, 2, 1, C.brown);
        P(px + 4, py + 2, C.brown);
        break;
      case 7:   // Baustelle: Bagger
        R(px + 1, py + 2, 3, 2, C.yellow); P(px + 2, py + 2, C.glass); P(px + 4, py + 1, ORANGE_D);
        P(px + 5, py + 2, ORANGE_D); P(px + 5, py + 3, C.greyDark); R(px + 1, py + 4, 3, 1, C.greyDark);
        break;
      default:  // Häuschen: zu Hause bleiben
        R(px + 2, py + 1, 2, 1, C.red); R(px + 1, py + 2, 4, 1, C.red); R(px + 1, py + 3, 4, 2, C.yellow);
        R(px + 3, py + 3, 1, 2, C.woodDark);
    }
  }

  function zeichneTafel(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    R(x, y, w, h, C.woodDark);                       // Rahmen (Umriss Holz)
    R(x + 1, y + 1, w - 2, h - 2, C.wood);
    R(x + 1, y + 1, w - 2, 1, C.woodLight);          // Lichtkante oben
    R(x + 2, y + 2, w - 4, h - 4, KORK);
    R(x + 2, y + h - 3, w - 4, 1, KORK_D);           // Schatten unten
    P(x + 8, y + 7, KORK_D); P(x + 15, y + 13, KORK_D); P(x + 3, y + 13, KORK_L);
    const sel = bild(s);
    const hop = hopVon(s, S);
    for (let i = 0; i <= HAUS; i++) {
      const px = x + 2 + (i % 3) * 7, py = y + 2 + Math.floor(i / 3) * 6 - (i === sel ? hop : 0);
      zeichneBild(R, P, i, px, py, i === sel);
    }
  }

  function zeichneVase(x, y) {
    const A = PS.Art, R = A.R;
    R(x + 1, y + 2, 1, 4, C.grassDark); R(x + 4, y + 1, 1, 5, C.grassDark); R(x + 6, y + 2, 1, 4, C.grassDark);
    R(x, y + 1, 3, 2, C.pink); R(x + 3, y, 3, 2, C.yellow); R(x + 5, y + 1, 3, 2, C.red);
    A.box(x + 1, y + 5, 6, 6, C.blue);
    R(x + 2, y + 6, 1, 3, VASE_L);
  }

  // ---------------------------------------------------------------------------
  // Arbeitskleidung (charLayers). F = Rahmen der Figur (02 §4.5).
  function traegt(c) {
    const d = c.ext && c.ext[ID];
    return !!(d && d.kleidung && JOB[d.job]);
  }
  const versteckt = (F) => !!PS.Sim.poseDef(F.pose).draw;   // Bett, Wanne & Co. zeichnen die Figur selbst

  // HD: Rumpf fig.rumpf.<b>.berufe:<job>[.sitz] (Pivot = F.bx, F.bodyTop), stehende Latzhose mit zwei Beinen
  // fig.bein.<len>.berufe:<job> (len = lh + legA/legB, Pivot = obere linke Ecke des Hosenbeins), Abzeichen
  // fig.abzeichen.berufe:punkt|stern an (bx+1, by+1). false = ein Teil fehlt, dann zeichnen die Rechtecke.
  const beinLen = (n) => (n < 1 ? 1 : n > 8 ? 8 : n);
  function kleidungBild(F, d, j) {
    let rumpf = 'fig.rumpf.b' + F.bw + 'x' + F.bh + '.' + ID + ':' + j.id;
    if (F.sitting && PS.Sprites && PS.Sprites.has(rumpf + '.sitz')) rumpf += '.sitz';   // nur wo es abweicht
    const beine = j.kleid === 'latzhose' && !F.sitting;
    const bl = beine ? 'fig.bein.' + beinLen(F.lh + F.legA) + '.' + ID + ':' + j.id : null;
    const br = beine ? 'fig.bein.' + beinLen(F.lh + F.legB) + '.' + ID + ':' + j.id : null;
    const abz = d.tage >= 5 ? 'fig.abzeichen.berufe:stern' : d.tage >= 1 ? 'fig.abzeichen.berufe:punkt' : null;
    if (!kannBild(rumpf) || (beine && !(kannBild(bl) && kannBild(br))) || (abz && !kannBild(abz))) return false;
    const spr = PS.Art.spr;
    if (beine) { spr(bl, F.bx + 1, F.legTop); spr(br, F.bx + F.bw - 3, F.legTop); }
    spr(rumpf, F.bx, F.bodyTop);
    if (abz) spr(abz, F.bx + 1, F.bodyTop + 1);
    return true;
  }

  function zeichneKleidung(S, c, F) {
    if (versteckt(F)) return;
    const A = PS.Art, R = A.R, P = A.P;
    const d = c.ext[ID], j = JOB[d.job];
    if (kleidungBild(F, d, j)) return;
    const bx = F.bx, by = F.bodyTop, bw = F.bw, bh = F.bh;
    if (j.kleid === 'schuerze') {
      R(bx + 1, by + 1, bw - 2, bh - 1, j.farbe);
      if (!F.sitting) R(bx + 1, by + bh, bw - 2, 2, j.farbe);       // reicht bis über die Knie
      R(bx + 1, by + 1, bw - 2, 1, j.licht);
      R(bx + 2, by + bh - 2, bw - 4, 1, j.muster);                  // Tasche
    } else if (j.kleid === 'kittel') {
      R(bx, by, bw, bh, j.farbe);
      if (!F.sitting) {
        R(bx - 1, by + bh, bw + 2, 3, C.ink);
        R(bx, by + bh, bw, 2, j.farbe);
      }
      R(F.x, by + 1, 1, bh + (F.sitting ? 0 : 1), C.greyLight);     // Knopfleiste
      P(bx + bw - 2, by + 2, j.muster);                             // Herz auf der Tasche
      P(bx + 1, by, C.greyDark); P(bx + bw - 2, by, C.greyDark);    // Hörrohr um den Hals
    } else if (j.kleid === 'jacke') {
      R(bx, by, bw, bh, j.farbe);
      R(bx, by + bh - 3, bw, 1, j.licht);                           // Leuchtstreifen
      R(F.x, by, 1, bh, j.muster);                                  // Reißverschluss
    } else if (j.kleid === 'weste') {   // Pflegerweste: Seitenteile, Abzeichen
      R(bx, by, 2, bh, j.farbe); R(bx + bw - 2, by, 2, bh, j.farbe);
      P(bx + bw - 2, by + 2, j.muster);
    } else {   // Latzhose (Beine laufen mit: legA/legB)
      if (F.sitting) R(bx + 1, F.legTop, bw - 2, 2, j.farbe);
      else { R(bx + 1, F.legTop, 2, Math.max(1, F.lh + F.legA - 2), j.farbe); R(bx + bw - 3, F.legTop, 2, Math.max(1, F.lh + F.legB - 2), j.farbe); }
      R(bx + 1, by + 2, bw - 2, bh - 2, j.farbe);
      R(bx + 1, by, 1, 2, j.farbe); R(bx + bw - 2, by, 1, 2, j.farbe);   // Träger
      P(bx + 1, by + 2, C.yellow); P(bx + bw - 2, by + 2, C.yellow);     // Knöpfe
      R(F.x - 1, by + 3, 2, 1, j.muster);                                // Brusttasche
    }
    // Abzeichen: 1 px Gold ab dem 1. Arbeitstag, ab 5 Tagen ein Stern mit Glanz
    if (d.tage >= 5) { R(bx + 1, by + 1, 2, 2, C.yellow); P(bx + 1, by + 1, PAPIER_AN); }
    else if (d.tage >= 1) P(bx + 1, by + 1, C.yellow);
  }

  // HD: fig.kopf.<k>.berufe:<job>, nach rechts gezeichnet, Pivot = Kopfmitte oben (hx + hw/2, F.headTop) wie alle
  // Kopfteile, die der Kern setzt (plan/04 §6.2). charLayers.sprite liefert den Namen; der Kern zeichnet ihn dort
  // und spiegelt bei dir < 0 um die Kopfmitte (Kappe: Schirm in Blickrichtung). Ohne Figuren-Bilder (F.kit) zeichnet
  // zeichneHut dasselbe Bild an dieselbe Stelle, sonst die Rechtecke.
  function hutName(c, S, F) {
    if (!F || versteckt(F)) return null;
    const j = JOB[c.ext[ID].job];
    return j && j.hut ? 'fig.kopf.k' + F.hw + '.' + ID + ':' + j.id : null;
  }
  function hutBild(c, F) {
    const name = hutName(c, null, F);
    if (!name || !kannBild(name)) return false;
    PS.Art.spr(name, F.x - Math.floor(F.hw / 2) + F.hw / 2, F.headTop, (F.dir != null ? F.dir : c.dir) < 0);
    return true;
  }

  function zeichneHut(S, c, F) {
    if (versteckt(F)) return;
    const j = JOB[c.ext[ID].job];
    if (!j.hut) return;
    const A = PS.Art, R = A.R, P = A.P;
    const hw = F.hw, hx = F.x - Math.floor(hw / 2), hy = F.headTop;
    if (hutBild(c, F)) return;
    if (j.hut === 'baecker') {
      A.box(hx - 1, hy - 6, hw + 2, 5, C.white);
      R(hx, hy - 2, hw, 1, CREME_D);
      R(hx + 1, hy - 5, 2, 1, PAPIER_AN);
    } else if (j.hut === 'helm') {
      A.box(hx - 1, hy - 4, hw + 2, 4, j.hf);
      R(hx - 2, hy - 1, hw + 4, 1, j.hd);
      R(hx + 1, hy - 3, 2, 1, j.hl);
      P(F.x, hy - 3, j.hf === C.yellow ? C.orange : C.yellow);
    } else if (j.hut === 'stroh') {
      R(hx - 3, hy - 1, hw + 6, 1, STROH_D);
      A.box(hx + 1, hy - 4, hw - 2, 4, STROH);
      R(hx + 2, hy - 2, hw - 4, 1, C.green);
      P(hx + hw - 3, hy - 3, C.pink);
    } else {   // Kappe mit Schirm in Blickrichtung
      A.box(hx, hy - 3, hw, 3, j.hf);
      R(c.dir < 0 ? hx - 2 : hx + hw - 1, hy - 1, 3, 1, j.hd);
      R(hx + 1, hy - 2, 2, 1, j.hl);
    }
  }

  // ---------------------------------------------------------------------------
  // Mitbringsel (Hand-Dinge an F.handR, je höchstens 12 Rechtecke)
  function item(draw, use, wert, extra) {
    return Object.assign({ draw, use, wert, stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'] }, extra || null);
  }
  const ITEMS = {
    [ID + ':brezel']: item(function (x, y) {
      const R = PS.Art.R;
      const P = PS.Art.P;
      R(x - 2, y - 3, 2, 1, BREZEL); R(x + 1, y - 3, 2, 1, BREZEL); P(x - 2, y - 2, BREZEL); P(x, y - 2, BREZEL);
      P(x + 2, y - 2, BREZEL); R(x - 1, y - 1, 3, 1, BREZEL); P(x - 2, y - 3, BREZEL_L);
    }, { ads: { hunger: 12 }, dur: 3, pose: 'eat', consume: true }, 2),
    [ID + ':ball']: item(function (x, y) {
      const R = PS.Art.R;
      R(x - 1, y - 3, 3, 3, C.red); R(x - 1, y - 2, 3, 1, C.white); PS.Art.P(x - 1, y - 3, ROT_L);
    }, { ads: { fun: 12 }, dur: 4, pose: 'play' }, 2),
    [ID + ':sticker']: item(function (x, y) {
      const R = PS.Art.R;
      R(x - 1, y - 2, 3, 1, C.yellow); R(x, y - 3, 1, 3, C.yellow); PS.Art.P(x - 1, y - 1, C.yellow); PS.Art.P(x + 1, y - 1, C.yellow);
    }, { ads: { fun: 8 }, dur: 2, pose: 'play', consume: true }, 1),
    [ID + ':autochen']: item(function (x, y) {
      const R = PS.Art.R;
      R(x - 2, y - 3, 5, 2, C.red); R(x - 1, y - 4, 2, 1, C.red); PS.Art.P(x - 1, y - 4, C.glass);
      PS.Art.P(x - 2, y - 1, C.ink); PS.Art.P(x + 2, y - 1, C.ink); PS.Art.P(x + 1, y - 4, C.yellow);
    }, { ads: { fun: 12 }, dur: 4, pose: 'play' }, 2),
    [ID + ':blumen']: item(function (x, y) {
      const R = PS.Art.R;
      R(x, y - 3, 1, 3, C.grassDark); R(x - 1, y - 5, 1, 2, C.pink); R(x + 1, y - 5, 1, 2, C.yellow);
      PS.Art.P(x, y - 6, C.red);
    }, { ads: { fun: 8 }, dur: 3, pose: P_ZEIGEN }, 3, { objType: VASE }),
    [ID + ':windrad']: item(function (x, y) {
      const R = PS.Art.R, P = PS.Art.P;
      R(x, y - 4, 1, 4, C.woodDark); P(x, y - 5, C.yellow); P(x - 1, y - 6, C.red); P(x + 1, y - 6, C.blue);
      P(x - 1, y - 4, C.green); P(x + 1, y - 4, C.pink);
    }, { ads: { fun: 10 }, dur: 3, pose: 'play' }, 2),
    [ID + ':feder']: item(function (x, y) {   // Flamingofeder aus dem Zoo
      const R = PS.Art.R;
      R(x, y - 6, 1, 6, PINK_D); R(x - 1, y - 5, 1, 3, C.pink); R(x + 1, y - 6, 1, 4, C.pink);
    }, { ads: { fun: 8 }, dur: 3, pose: 'play' }, 1),
    [ID + ':schaufel']: item(function (x, y) {   // Sandschaufel von der Baustelle
      const R = PS.Art.R;
      R(x, y - 6, 1, 4, C.wood); R(x - 1, y - 2, 3, 2, C.blue); R(x - 1, y - 6, 3, 1, C.woodDark);
    }, { ads: { fun: 10 }, dur: 4, pose: 'play' }, 2),
  };
  // HD: Bild item.<name> (Pivot = Handpunkt F.handR, nach rechts gezeichnet, bei dir < 0 gespiegelt). sprite nimmt
  // der Figuren-Kern (hd/figuren); bis dahin zeichnet draw das Bild selbst, ohne Bild die Rechtecke.
  for (const n of Object.keys(ITEMS)) {
    const it = ITEMS[n], alt = it.draw, name = 'item.' + n;
    it.sprite = name;
    it.draw = function (x, y, dir) {
      if (kannBild(name)) PS.Art.spr(name, x, y, dir < 0);
      else alt(x, y, dir);
    };
  }

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Berufe', canDisable: true,
    requires: ['grundhaus'],
    optional: ['stadt', 'geld', 'gefuehle', 'charakter', 'wetter', 'kita', 'nachbarn'],

    types: {
      [TAFEL]: {
        w: 24, h: 22, wall: 34, movable: true, layer: PS.LAYER.WALL, place: 'innen',
        state: { sel: 0, tapT: -9 }, persist: ['sel'],
        catalog: { group: 'deko', order: 60 },
        tags: ['jobtafel'],
        sprite: tafelBild,
        spriteStates: JOBS.map((j) => j.id).concat(JOBS.map((j) => j.id + '.hoch')),
        draw: zeichneTafel,            // Rückfall ohne Bild (fällt in H3 weg)
        // Antippen: das nächste Bild hüpft und leuchtet (Durchwechseln)
        tap(S, o, r) {
          const s = o.state;
          const i = s.sel = (bild(s) + 1) % JOBS.length;
          s.tapT = S.time;
          PS.Sim.sfx(S_PIN, { pitch: 0.9 + i * 0.05, at: o });
          const px = r.x + 2 + (i % 3) * 7, py = r.y + 2 + Math.floor(i / 3) * 6;
          PS.Sim.puff(S, o.loc, 'sparkle', px + 3, py + 2, 3, { spread: 3, color: JOBS[i].farbe });
        },
        // Figur auf ein Bild fallen lassen: diesen Beruf nehmen (gleiches Bild oder Häuschen: wieder ablegen)
        receive(S, o, c) {
          if (stage(c) === 'baby') return false;
          const r = PS.Loc.of(o).objRect(o);
          const m = Life.metrics(c);
          const i = bildAn(r, c.x, c.y - ((m && m.h) || 24) + 3);
          if (i < HAUS) o.state.sel = i;
          o.state.tapT = S.time;
          PS.Sim.sfx(S_PIN, { at: o });
          return waehle(S, c, i < HAUS ? JOBS[i].id : null);
        },
        // Mit Figur: hingehen, auf das nächste Bild zeigen, diesen Beruf nehmen. Kinder spielen „Berufe raten“.
        use: {
          ads: { fun: 5 }, dur: 2.5, pose: P_ZEIGEN, slots: [12], sfx: S_PIN,
          appeal(S, c) { return ARBEITER.indexOf(stage(c)) >= 0 ? 0 : 1; },
          start(S, c, o) { o.state.sel = (bild(o.state) + 1) % JOBS.length; o.state.tapT = S.time; },
          end(S, c, o, interrupted) { if (!interrupted) waehle(S, c, JOBS[bild(o.state)].id); },
        },
      },
      // Abgestellte Blumen (Mitbringsel Gärtnerei): Vase; auf eine Figur ziehen gibt den Strauß zurück
      [VASE]: {
        w: 8, h: 11, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        tags: ['ding', 'deko'], item: ID + ':blumen', tap: 'bloom',
        sprite: VASE,
        draw(x, y) { zeichneVase(x, y); },   // Rückfall ohne Bild (fällt in H3 weg)
      },
    },

    placements: [
      { id: TAFEL, type: TAFEL, loc: 'zuhause', level: 0, x: 320, ifFree: true },   // Flur, über dem Regal (Belegungsplan)
    ],

    poses: {
      [P_ZEIGEN]: { face: 'happy', arms() { return [0, 1]; } },
      [P_ARBEITEN]: {
        face: 'happy',
        arms(t, c) {
          const job = c && c.ext && c.ext.berufe && c.ext.berufe.job;
          const a = Math.floor(t * 3) % 2;
          if (job === 'baeckerei') return [a, a];
          if (job === 'laden') return [0, Math.floor(t * 2) % 2];
          if (job === 'praxis' || job === 'zoo') return [Math.floor(t * 1.5) % 2, 1];
          if (job === 'werkstatt' || job === 'bau') return [1, Math.floor(t * 5) % 2];
          if (job === 'feuerwehr') return [0, 1];
          return [a, 1 - a];
        },
        bob(t, c) {
          const job = c && c.ext && c.ext.berufe && c.ext.berufe.job;
          return job === 'baeckerei' || job === 'gaertnerei' ? Math.floor(t * 3) % 2 : 0;
        },
        fx: { every: 1.8, run(S, c) { arbeitsFx(S, c); } },
      },
    },

    charLayers: [
      { id: ID + ':kleidung', z: 'koerper', when: traegt, draw: zeichneKleidung },
      { id: ID + ':hut', z: 'ueber', when: traegt, sprite: hutName, draw: zeichneHut },
    ],

    items: ITEMS,

    particles: {
      [MEHL]: 'p.' + MEHL,             // 2×1 weiß, Pivot oben links (ohne Bild zeichnet der Kern 1 px weiß)
    },

    sounds: {
      // „Tschüss“: zwei weiche Töne abwärts
      [S_BYE](A, c, d, t, p, v) {
        A.T(c, d, t, { w: 'triangle', f: 784 * p, a: 0.01, h: 0.06, r: 0.16, v: 0.3 * v });
        return A.T(c, d, t + 0.17, { w: 'triangle', f: 587 * p, f2: 523 * p, gl: 0.2, a: 0.01, h: 0.06, r: 0.3, v: 0.3 * v });
      },
      // „Wieder da!“: drei Töne aufwärts mit hellem Glanz
      [S_HOME](A, c, d, t, p, v) {
        const n = [523, 659, 880];
        let end = t;
        for (let i = 0; i < 3; i++) {
          A.T(c, d, t + i * 0.1, { f: n[i] * 2 * p, a: 0.004, r: 0.12, v: 0.05 * v });
          end = A.T(c, d, t + i * 0.1, { w: 'triangle', f: n[i] * p, a: 0.006, h: 0.03, r: i === 2 ? 0.4 : 0.12, v: 0.3 * v });
        }
        return end;
      },
      // Reißzwecke in Kork: weiches Tock
      [S_PIN](A, c, d, t, p, v) {
        A.N(c, d, t, { ft: 'bandpass', f: 1800 * p, q: 2, a: 0.002, r: 0.04, v: 0.35 * v });
        return A.T(c, d, t, { f: 900 * p, f2: 600 * p, gl: 0.05, a: 0.002, r: 0.07, v: 0.25 * v });
      },
      // neuer Abzeichenstern: drei helle Töne aufwärts
      [S_STERN](A, c, d, t, p, v) {
        const n = [1047, 1319, 1568];
        let end = t;
        for (let i = 0; i < 3; i++) end = A.T(c, d, t + i * 0.08, { f: n[i] * p, a: 0.003, r: 0.25, v: 0.16 * v, vib: [10, 6] });
        return end;
      },
      // Umziehen: Rascheln und Funkeln
      [S_KLEID](A, c, d, t, p, v) {
        A.N(c, d, t, { ft: 'bandpass', f: 1200 * p, f2: 3000 * p, gl: 0.25, q: 1.2, a: 0.02, r: 0.2, v: 0.3 * v });
        A.T(c, d, t + 0.12, { f: 1568 * p, a: 0.003, r: 0.2, v: 0.12 * v });
        return A.T(c, d, t + 0.18, { f: 2093 * p, a: 0.003, r: 0.25, v: 0.1 * v });
      },
    },

    actions: {
      // Werktags nach dem Frühstück zur Arbeit; wer seltener war, geht zuerst
      [ARBEIT]: {
        band: 'routine', stages: ARBEITER, cooldown: 30,
        plan(S, c) {
          if (!arbeitAn() || !PS.Cal.isWorkday(S) || starttag(S) || !bereit(S, c)) return null;
          const h = stunde(S);
          if (h < T.abH || h >= T.spaetH) return null;
          if (h < T.fruehstueckH && c.needs && c.needs.hunger < 45) return null;   // erst frühstücken
          for (const n of Object.keys(c.needs || {})) if (c.needs[n] < 25) return null;
          if (!darfGehen(S, c)) return null;
          const d = c.ext[ID];
          let score = T.score;
          for (const x of S.chars) {
            const xd = x.ext && x.ext[ID];
            if (x !== c && xd && xd.tage < d.tage && bereit(S, x) && gleichesZuhause(x, c)) score *= 0.4;
          }
          return { score, target: null };
        },
        run(S, c) { return losgehen(S, c); },
        // am Arbeitsplatz: bis zum Feierabend arbeiten; daheim angekommen: Feierabend
        arrive(S, c, goal) {
          if (goal && goal.phase === 'heim') { feierabend(S, c); return; }
          const d = figur(c);
          if (!d.offen) return;
          // data.obj: sonst läuft das fx der Pose nicht (Mehl, Blätter, Herzen beim Arbeiten)
          PS.Sim.busy(S, c, { dur: sekundenBis(S, T.heimH), pose: P_ARBEITEN, action: ARBEIT, data: { job: d.job, obj: goal && goal.obj } });
        },
        done(S, c, data, interrupted) {
          const d = figur(c);
          d.unterwegs = false;
          if (interrupted) return;   // Feierabend gibt es beim Heimkommen (locationEnter), notfalls abends
          heimgehen(S, c);
        },
      },
    },

    on: {
      // Sicherheitsnetz: morgens und abends ist niemand mehr bei der Arbeit (keine Nachtarbeit)
      dayStart(e) { heimholen(e.S); },
      nightStart(e) {
        heimholen(e.S);
        for (const c of e.S.chars) { const d = c.ext && c.ext[ID]; if (d) d.kleidung = false; }   // abends Alltagskleidung
      },
      charAway(e) {
        const d = e.reason === 'arbeit' && e.rec && e.rec.ext && e.rec.ext[ID];
        if (d) d.weg = true;
      },
      charReturned(e) { if (e.reason === 'arbeit' && e.c) feierabend(e.S, e.c); },
      locationEnter(e) {
        const S = e.S, x = e.e;
        if (!x || !x.needs || S.chars.indexOf(x) < 0) return;   // nur Figuren
        const d = x.ext && x.ext[ID];
        if (d && d.offen && !d.unterwegs && homeOf(x) && gruppe(e.to) === gruppe(homeOf(x))) { feierabend(S, x); return; }
        const st = stage(x);
        if (KLEIN.indexOf(st) < 0 && st !== 'teen') return;
        for (const c of S.chars) {
          const cd = c.ext && c.ext[ID];
          if (c !== x && cd && cd.offen && cd.unterwegs && c.loc === e.to && gleichesZuhause(c, x)) { besuch(S, c, x); break; }
        }
      },
    },

    // 1 Hz: abgesagte oder verpasste Arbeitstage aufräumen, „Arbeit aus“ und später Nachmittag holen heim
    tickSlow(S) {
      let offen = false;
      for (const c of S.chars) {
        const d = c.ext && c.ext[ID];
        if (!d || !d.offen) continue;
        offen = true;
        if (!istDaheim(c)) continue;
        if (d.weg && !d.unterwegs) feierabend(S, c);                         // zurück, Ereignis verpasst
        else if (jetzt(S) - d.seit > T.nieLos) { d.offen = false; d.unterwegs = false; }   // nie angekommen
      }
      if (!offen && !Life.away(S).some((r) => r.reason === 'arbeit')) return;
      const h = stunde(S);
      if (!arbeitAn() || h >= T.heimH + 1 || h < T.abH - 1) heimholen(S);
    },

    newGame(S) { startberufe(S); freierStarttag(S); tafelAufhaengen(S); },
    added(S) { startberufe(S); freierStarttag(S); tafelAufhaengen(S); },
    loaded(S) {
      for (const c of S.chars) {
        if (!c.ext || c.ext[ID] === undefined) continue;
        c.ext[ID] = saeubereFigur(c.ext[ID]) || neueFigur();
      }
      daten(S);
    },

    save: { sanitize(d) { return sanitize(d); } },

    ui: {
      settings: {
        arbeit: { label: 'Arbeit', type: 'choice', choices: [['werktags', 'Werktags (5 von 7 Tagen)'], ['aus', 'Aus']], default: 'werktags' },
        mitbringsel: { label: 'Mitbringsel nach der Arbeit', type: 'toggle', default: true },
      },
      parentMenu: [{
        id: ID + ':heimholen', label: 'Alle von der Arbeit heimholen', order: 60,
        run(S) { return heimholen(S) ? 'Alle sind wieder zu Hause.' : 'Gerade ist niemand bei der Arbeit.'; },
      }],
    },

    tune: T,

    api: {
      /** Berufe als [{ id, tag, skill }] (Kopien), z. B. JOBS.some((j) => j.id === 'zoo') */
      JOBS: JOBS.map((j) => Object.freeze({ id: j.id, tag: j.tag, skill: j.skill })),
      /** Gibt es diesen Beruf? (zoo: 'zoo', baustelle: 'bau') */
      kennt(jobId) { return !!JOB[jobId]; },
      /** Beruf einer Figur oder null */
      beruf(S, c) { const d = c && c.ext && c.ext[ID]; return (d && d.job) || null; },
      /** Beruf setzen (z. B. Nachbarn); job null legt ihn ab. still: ohne Effekte. @returns {boolean} */
      setzeBeruf(S, c, job, still) {
        if (job == null) { const d = figur(c); d.job = null; d.kleidung = false; return true; }
        const d = figur(c);
        if (d.job === job && d.kleidung) return true;
        return waehle(S, c, job, still !== false);
      },
      /** Abzeichensterne 0..5 */
      sterne(S, c) { return sterneVon(c && c.ext && c.ext[ID]); },
      /** gerade bei der Arbeit (oder auf dem Weg)? */
      amArbeiten(S, c) { const d = c && c.ext && c.ext[ID]; return !!(d && d.offen); },
      darfGehen,
      /** Lohn für den nächsten Arbeitstag */
      lohn(S, c) { const d = c && c.ext && c.ext[ID]; return lohnFuer(Math.min(5, (d ? d.tage : 0) + 1)); },
      feierabend,
      heimholen,
    },
  });

  // Behelf bis K3 (core/pflege: Wandsachen nur gegen Wandsachen): Heute prüft ifFree die Wand-Tafel gegen das
  // Regal darunter, und sie entfällt. Fehlt sie nach dem Platzieren, hängt das Pack sie selbst auf, wenn dort an
  // der Wand nichts hängt. Mit K3 im Kern ist sie schon da (oder zu Recht entfallen), dann tut das nichts.
  function tafelAufhaengen(S) {
    const pl = PS.R.placements.find((p) => p.id === TAFEL), L = pl && PS.Loc.get(pl.loc);
    if (!L || S.objects.some((o) => o.id === TAFEL)) return;
    const a = L.objRect(pl);
    for (const o of S.objects) {
      const t = PS.R.types[o.type];
      if (!t || !(t.wall || t.ceiling) || o.level !== pl.level || Life.locOf(o) !== pl.loc) continue;
      const b = L.objRect(o);
      if (b.x < a.x + a.w && a.x < b.x + b.w && b.y < a.y + a.h && a.y < b.y + b.h) return;
    }
    PS.World.addObject(S, { id: TAFEL, type: TAFEL, loc: pl.loc, level: pl.level, x: pl.x, reason: 'platzierung' });
  }

  // Startfamilie: die Erwachsenen bekommen der Reihe nach einen Beruf (Kleidung erst bei der Arbeit)
  function startberufe(S) {
    let i = 0;
    for (const c of S.chars) {
      if (ARBEITER.indexOf(stage(c)) < 0 || !homeOf(c)) continue;
      const d = figur(c);
      if (!d.job) d.job = STARTJOBS[i % STARTJOBS.length];
      i++;
    }
    daten(S);
  }
})(globalThis.PS = globalThis.PS || {});
