// Pack „Schwimmbad“ (schwimmbad, Welle 5, L, neuer Ort). Ordner-Pack; diese Datei registriert das Pack.
//
// ENTWURF (01 hat für Welle 5 keinen Block; Stil wie #10 spielplatz, #33 strand, #36 wasserspass)
// *Hallenbad mit hellen Fliesen: Planschbecken mit kleiner Elefantenrutsche, große blaue Rutsche (Wusch und
//  Platsch), sanftes Wellenbecken, Schwimmen mit Schwimmflügeln, Ringe tauchen, Umkleidekabinen, warme Dusche,
//  Kiosk mit Handtuch und Snacks, Bademeisterstuhl.*
// Ort 'schwimmbad': 780 px, eine Ebene (Boden 158, Decke 64), drinnen (kein Himmel, Fenster oben). Hin über
// Ortsleiste bzw. Landkarte oder von selbst (Ausflug nach der Kern-Regel PS.Loc.excursionOk); zurück durch die
// Glastür, nach einer Weile mit schwimmbad:heimgehen oder abends mit kern:heimweg. Die Becken liegen im Boden:
// Figuren im Wasser zeigen Kopf und Schultern (Pose behind, anchor), das Wasser bleibt flach, alle stehen sicher
// auf dem Grund. Niemand geht unter, niemand ertrinkt: Wer ins Wasser geht, zieht von selbst Badezeug an, Kinder
// (Kleinkind, Kind) tragen IMMER Schwimmflügel.
// Ringe tauchen heißt: kurz den Kopf eintauchen (nie ganz), Ring hochhalten, Funkeln.
//
// Ding (B×H) | Aussehen | Tippen (ohne Figur) | Mit Figur | Bed.
// eingang 26×36 fest | Glastür, Wellenschild | Tür geht auf, Gong | Portal nach Hause | –
// kiosk 34×30 fest | Bude, blau-weiße Markise, Schild | Glocke, Schild wechselt (Handtuch, Pommes, Eis, Brezel) | holt das Ding vom Schild (Hand-Ding) | H
// kabine 20×36 ×2 fest | Vorhang, Badezeug am Haken | Vorhang auf, nächste Badezeug-Farbe | Badezeug an / wieder aus | –
// dusche 16×40 fest | Stange, Brausekopf | warmes Wasser an/aus, Dampf | warm duschen | R
// elefant 30×20 fest | kleiner Elefant, Rüssel als Rutsche | Rüssel hoch, Fontäne, Tröten | rutschen (Kleinkind, Kind) | S
// planschbecken 56×8 fest | flach, zwei Gummienten | Enten hüpfen, Plitsch | planschen (Kleinkind, Kind) | S, R
// rutsche 46×62 fest | Leiter, blaue Röhre bis ins Becken | Gummiente saust herunter | rutschen: Wusch, Platsch | S
// becken 248×8 fest | zwei Bahnen, Ringe am Grund, Wasserball, Leiter | Ringe hineinwerfen / Platsch, Ball hüpft | schwimmen, Ringe tauchen | S, R
// hochstuhl 18×42 fest | weißer Hochsitz, Rettungsring | Ring wackelt, leiser Pfiff | aufpassen (Teen, Erwachsene) | E
// wellenbecken 112×6 fest | Wellen laufen durchs Becken | Wellen an | in den Wellen schaukeln | S
// liege 26×10 ×2 | weiße Liege | wackelt | ausruhen | E
// lampe 12×8 ×4 (Decke) | Kuppellampe | Licht an/aus | – | –
// wegweiser 14×28 (ausgeblendet, die Landkarte ersetzt ihn) | Schild mit Schwimmring | wackelt | Portal ins Bad | –
// Hand-Dinge: handtuch (abtrocknen: nicht mehr nass), pommes, eis, brezel (Hunger).
// Badezeug: c.ext.schwimmbad.an; charLayers malen Badeanzug (für alle gleich bedeckt), Arme und Beine in Hautfarbe,
// Schwimmflügel für Kleinkind und Kind. Umgezogen wird verdeckt (Kabine) oder als Funkel-Wechsel. Wer das Bad
// verlässt, hat wieder seine Kleider an. Weich: trägt die Figur ein Kostüm (verkleiden), kommt es ab.
// Aktionen: schwimmbad:ausflug (Erwachsene nehmen Kinder ihres Zuhauses mit, nie bleibt ein Kind allein; nicht im
// Rad), schwimmbad:heimgehen (nach bleibSek gehen Große mit den Kindern ihres Zuhauses wieder heim; bliebe sonst ein
// Kind ohne Große im Bad, kommt es auch mit; kern:heimweg bringt nur nachts oder bei Not heim),
// schwimmbad:umziehen (in die Kabine, bevor es ins Wasser geht), schwimmbad:ringe_werfen (Große werfen die Ringe
// wieder ins Becken, wenn Kinder schwimmen). Becken, Rutschen, Dusche, Kiosk, Liegen, Hochstuhl laufen über
// kern:objekt (use.ads + appeal); der Hochstuhl lockt Erwachsene, sobald Kinder im Wasser sind.
// Töne (schwimmbad:…): slide_whoosh big_splash wave_swoosh ring_ding ring_plop ring_fanfare whistle_soft
// shower_rain kiosk_bell elephant_toot curtain_swish door_chime duck_squeak echo_splash drip.
// Systeme: gef (verspielt, aufgeregt, stolz, zufrieden), skill sport (Becken, Wellenbecken, Rutsche),
// geld (Kiosk je 1 Münze; reicht es nicht, schenkt es der Kiosk; Geld „aus“: gratis; Eintritt immer frei),
// verkleiden (Kostüm ab), wetter (bei Regen lieber ins Hallenbad).
// Elternmenü: „Wellenbecken macht von selbst Wellen“ (an). Ausflüge regelt der Kern (Schalter kern.ausfluege, kein
// Kind allein zu Hause, Ausflugs-Takt); plan() fragt dafür PS.Loc.excursionOk, damit nichts geplant wird, das der
// Kern beim Aufbruch ablehnt.
//
// Dateien: 00-pack (Logik, Aktionen, Töne, Partikel, Symbole, Spielstand, api), 10-dinge (Typen, Hand-Dinge,
// Posen, Badezeug), 20-ort (Ort, Aufstellung, Nacht, Lampenschein).
// Bietet: Ereignisse schwimmbad:umgezogen {S,c,an}, schwimmbad:ringe {S,c,o} (alle Ringe getaucht),
// schwimmbad:welle {S,o}; api siehe unten.
// Nutzt: PS.Loc (excursionOk groupOf), PS.Sim (walkTo busy give take useItem puff sfx say isVisible travelGroup
// Cmd.travel), PS.Cal, PS.Env.weather, PS.Life.stage/homeOf, PS.Wallet (sanft, falls der Kern es hat), PS.Feelings,
// PS.Settings; dayStart, nightStart, locationEnter, locationLeave, itemUsed; type.hit (Wasser unter der Bodenlinie).
// Optional (nur Dienste bzw. PS.Packs.api): geld gefuehle charakter verkleiden wetter.
// Offene Kern-Wünsche: keine blockierenden. Weich: Pose während des Benutzens wechseln (Tauchen, Rutschen) – bis
// dahin steuert anchor die Phasen über c.use.t.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'schwimmbad', ORT = 'schwimmbad';
  const N = (k) => ID + ':' + k;

  // Zahlen für den Integrator (99-abstimmung)
  const TUNE = {
    preis: 1,                       // Kiosk: Münzen je Ding
    ausflugScore: 20, umziehScore: 46, ringeScore: 48, heimScore: 60,
    bleibSek: 200,                  // so lange bleiben Große mit den Kindern, dann geht es heim (Spielsekunden)
    tauchSek: 3,                    // Spielsekunden je getauchtem Ring (in tickSlow gezählt)
    welleSek: 8, wellenPause: 90,   // Wellen: Dauer und Pause (Spielsekunden)
    nassSek: 24,                    // so lange tropft eine Figur nach dem Schwimmen
  };

  const T = {
    eingang: N('eingang'), kiosk: N('kiosk'), kabine: N('kabine'), dusche: N('dusche'), elefant: N('elefant'),
    planschbecken: N('planschbecken'), rutsche: N('rutsche'), becken: N('becken'), hochstuhl: N('hochstuhl'),
    wellenbecken: N('wellenbecken'), sprungbrett: N('sprungbrett'), liege: N('liege'), lampe: N('lampe'), wegweiser: N('wegweiser'),
  };
  // Wasser, in dem man schwimmt (Badezeug nötig)
  const WASSER = { [T.becken]: 1, [T.wellenbecken]: 1, [T.planschbecken]: 1, [T.rutsche]: 1, [T.elefant]: 1, [T.sprungbrett]: 1 };

  // Badezeug-Farben (Reihenfolge = Durchwechseln an der Kabine; nur hinten anhängen)
  const BADEZEUG = [C.red, C.blue, C.yellow, C.pink, C.teal, C.purple];
  // Tauchringe (Bit i = Ring i liegt am Grund)
  const RINGE = [C.red, C.yellow, C.green, C.blue, C.pink];
  const ringX = (i) => 24 + i * 52;
  const ALLE_RINGE = (1 << RINGE.length) - 1;
  // Kiosk: Durchwechseln am Schild
  const KIOSK = [
    { item: N('handtuch'), col: C.teal }, { item: N('pommes'), col: C.yellow },
    { item: N('eis'), col: C.pink }, { item: N('brezel'), col: C.brown },
  ];

  // ---------------------------------------------------------------------------
  // Spielstand S.ext.schwimmbad (auch Initialisierer, 02 §4.14)
  function zahl(v, max, std) {
    return typeof v === 'number' && isFinite(v) ? U.clamp(Math.floor(v), 0, max) : std || 0;
  }
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    return {
      kiosk: zahl(d.kiosk, 1e6), ringSpiele: zahl(d.ringSpiele, 1e6), rutschen: zahl(d.rutschen, 1e6),
      wellen: zahl(d.wellen, 1e6), wellenT: zahl(d.wellenT, 600, TUNE.wellenPause),
      farbe: zahl(d.farbe, BADEZEUG.length - 1),
      bahnen: d.bahnen === 1 ? 1 : 0,
    };
  }
  const daten = (S) => S.ext[ID];
  // Daten je Figur: c.ext.schwimmbad = { an Badezeug 0/1, f Farbe, nass Sekunden, essen 0/1, tz Tauchzeit,
  // bad Sekunden im Bad }
  function figurSauber(f) {
    f = f && typeof f === 'object' && !Array.isArray(f) ? f : {};
    const tz = typeof f.tz === 'number' && isFinite(f.tz) ? U.clamp(f.tz, 0, 10) : 0;
    return { an: f.an === 1 ? 1 : 0, f: zahl(f.f, BADEZEUG.length - 1), nass: zahl(f.nass, 60), essen: f.essen === 1 ? 1 : 0, tz,
      bad: zahl(f.bad, 1e5) };
  }
  function figur(c) {
    const e = c.ext || (c.ext = {});   // Figuren aus alten Spielständen oder anderen Packs ohne c.ext
    const f = e[ID];
    if (!f || typeof f !== 'object' || Array.isArray(f)) return (e[ID] = figurSauber(f));
    return f;
  }

  // ---------------------------------------------------------------------------
  // Kleine Helfer
  const stufe = (c) => PS.Life.stage(c);
  const KLEIN = { baby: 1, kleinkind: 1, kind: 1 };
  const GROSS = { erwachsen: 1, senior: 1 };
  const ortVon = (e) => (e && e.loc) || PS.Loc.home;
  const imBad = (e) => !!e && e.loc === ORT;
  const frei = (c) => c.mode === 'idle' && !(c.cmdT < 8);
  const sichtbar = (S, loc) => PS.Sim.isVisible(S, loc);
  const voll = (v) => Math.min(100, v);
  const heimVon = (c) => PS.Life.homeOf(c);   // null: Gast
  function gleichesZuhause(a, b) {
    const ha = heimVon(a), hb = heimVon(b);
    if (ha == null || hb == null) return false;
    const ga = PS.Loc.groupOf(ha);
    return ha === hb || (ga != null && ga === PS.Loc.groupOf(hb));
  }
  const traegtBadezeug = (c) => !!(c && c.ext && c.ext[ID] && c.ext[ID].an === 1);
  const braucht = (c) => !!KLEIN[stufe(c)];   // Schwimmflügel: Kleinkind und Kind immer

  function rechteck(o) {
    const r = PS.Loc.of(o).objRect(o);
    if (r.cx == null) r.cx = r.x + r.w / 2;
    return r;
  }
  function puff(S, loc, kind, x, y, n, opts) { if (sichtbar(S, loc)) PS.Sim.puff(S, loc, kind, x, y, n, opts); }
  // Ein Punkt auf dem Weg neben einem Objekt (für walkTo)
  function stelle(o, dx) {
    const L = PS.Loc.of(o), lv = (L.levels && L.levels[o.level || 0]) || null;
    const w = lv && lv.walk ? lv.walk : [6, L.width - 6];
    return { loc: o.loc || PS.Loc.home, level: o.level || 0, x: U.clamp(Math.round(o.x + dx), w[0], w[1]) };
  }
  // Wer benutzt o gerade (Modus use)?
  function nutzerZahl(S, o) {
    let n = 0;
    for (const c of S.chars) if (c.mode === 'use' && c.use && c.use.objId === o.id) n++;
    return n;
  }
  // Schwimmen gerade Kinder in diesem Ort?
  function kinderImWasser(S, loc) {
    for (const c of S.chars) {
      if (ortVon(c) !== loc || !KLEIN[stufe(c)] || c.mode !== 'use' || !c.use) continue;
      const o = PS.Sim.findObj(S, c.use.objId);
      if (o && WASSER[o.type]) return true;
    }
    return false;
  }

  // Bezahlen, sanft: reicht es nicht, schenkt es der Kiosk. Mit Geld „aus“ (oder ohne geld) gratis.
  // Liefert 'bezahlt' | 'geschenkt' | 'gratis'. Hat der Kern PS.Wallet.sanft (K18), gilt der.
  function bezahlen(S, preis, why) {
    preis = Math.max(0, Math.round(preis));
    if (typeof PS.Wallet.sanft === 'function') return PS.Wallet.sanft(S, preis, { why });
    if (!PS.Wallet.enabled(S) || preis === 0) return 'gratis';
    if (PS.Wallet.canPay(S, preis) && PS.Wallet.pay(S, preis, { why }) === true) return 'bezahlt';
    return 'geschenkt';
  }

  // ---------------------------------------------------------------------------
  // Badezeug an und aus (Funkel-Wechsel; still: ohne Funkeln und Ton)
  function badezeugAn(S, c, farbe, still) {
    const f = figur(c);
    if (f.an === 1) return false;
    const d = daten(S);
    if (typeof farbe === 'number' && isFinite(farbe)) f.f = ((Math.floor(farbe) % BADEZEUG.length) + BADEZEUG.length) % BADEZEUG.length;
    else { f.f = d.farbe; d.farbe = (d.farbe + 1) % BADEZEUG.length; }
    f.an = 1;
    // Weich: ein Kostüm kommt ab, damit man das Badezeug sieht
    const v = PS.Packs.api('verkleiden');
    if (v && typeof v.ausziehen === 'function') v.ausziehen(S, c, { still: true });
    if (!still && sichtbar(S, ortVon(c))) {
      PS.Sim.puff(S, ortVon(c), 'sparkle', c.x, c.y - 14, 10, { spread: 8, color: BADEZEUG[f.f] });
      PS.Sim.sfx('sparkle', { at: c });
      PS.Sim.say(c, 'excited', 2);
    }
    PS.emit(N('umgezogen'), { S, c, an: true });
    return true;
  }
  function badezeugAus(S, c, still) {
    const f = c && c.ext && c.ext[ID];
    if (!f || f.an !== 1) return false;
    f.an = 0;
    if (!still && sichtbar(S, ortVon(c))) {
      PS.Sim.puff(S, ortVon(c), 'sparkle', c.x, c.y - 14, 8, { spread: 8 });
      PS.Sim.sfx('wardrobe', { at: c });
    }
    PS.emit(N('umgezogen'), { S, c, an: false });
    return true;
  }
  // Nach dem Wasser: tropft eine Weile
  function nassMachen(c) { figur(c).nass = TUNE.nassSek; }

  // ---------------------------------------------------------------------------
  // Kiosk: das Ding vom Schild (state.schild) als Hand-Ding; danach zeigt das Schild das nächste.
  function kioskGeben(S, c, o) {
    const d = daten(S);
    let i = o && o.state && typeof o.state.schild === 'number' ? Math.floor(o.state.schild) : 0;
    i = ((i % KIOSK.length) + KIOSK.length) % KIOSK.length;
    const k = KIOSK[i];
    if (o && o.state) o.state.schild = (i + 1) % KIOSK.length;
    d.kiosk = Math.min(1e6, d.kiosk + 1);
    const wie = bezahlen(S, TUNE.preis, k.item);
    const inHand = PS.Sim.give(S, c, k.item, {}) === true;
    if (inHand) figur(c).essen = 1;   // gleich benutzen, sobald die Figur frei ist (tickSlow)
    else wirkung(S, c, k.item);       // Hand nicht frei: gleich essen bzw. abtrocknen
    if (sichtbar(S, ortVon(c))) {
      PS.Sim.puff(S, ortVon(c), 'sparkle', c.x, c.y - 20, 6, { spread: 6, color: k.col });
      if (wie === 'geschenkt') PS.Sim.puff(S, ortVon(c), 'heart', c.x, c.y - 24, 2, { vy: -14 });
      PS.Sim.sfx('pop', { pitch: 1.2, at: c });
    }
    PS.Feelings.cause(S, c, 'zufrieden', { staerke: 1, quelle: ID });
    return { item: k.item, wie, inHand };
  }
  // Wirkung eines Kiosk-Dings ohne Hand (Hand voll) und beim Abtrocknen
  function wirkung(S, c, item) {
    const n = c.needs;
    if (item === N('handtuch')) {
      figur(c).nass = 0;
      if (n.energy != null) n.energy = voll(n.energy + 5);
      if (n.hygiene != null) n.hygiene = voll(n.hygiene + 5);
      puff(S, ortVon(c), 'sparkle', c.x, c.y - 16, 5, { spread: 6, color: C.teal });
      return;
    }
    if (n.hunger != null) n.hunger = voll(n.hunger + (item === N('eis') ? 10 : 16));
    if (item === N('eis') && n.fun != null) n.fun = voll(n.fun + 6);
  }

  // ---------------------------------------------------------------------------
  // Tauchringe im Schwimmerbecken (state.ringe: Bits)
  function ringeWerfen(S, o, c) {
    if (!o || o.type !== T.becken) return false;
    o.state.ringe = ALLE_RINGE;
    if (sichtbar(S, o.loc)) {
      const r = rechteck(o), fy = r.y + r.h;
      for (let i = 0; i < RINGE.length; i++) {
        PS.Sim.puff(S, o.loc, N('ring'), r.x + ringX(i), fy - 12, 1, { vx: 0, vy: -30, g: 120, life: 1.4, floor: fy + 40, color: RINGE[i] });
      }
      PS.Sim.sfx(N('ring_plop'), { at: o.loc });
      PS.Sim.later(S, 0.3, N('ring_plop'), { pitch: 1.2, volume: 0.8 });
    }
    if (c) PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID });
    return true;
  }
  // Eine schwimmende Figur holt den nächsten Ring vom Grund. Liefert den Ring (0..4) oder -1.
  function ringHolen(S, c, o) {
    if (!o || !(o.state.ringe > 0)) return -1;
    let best = -1, bd = 1e9;
    for (let i = 0; i < RINGE.length; i++) {
      if (!((o.state.ringe >> i) & 1)) continue;
      const dd = Math.abs(o.x + ringX(i) - c.x);
      if (dd < bd) { bd = dd; best = i; }
    }
    if (best < 0) return -1;
    o.state.ringe &= ~(1 << best);
    const rest = o.state.ringe;
    if (c.needs.fun != null) c.needs.fun = voll(c.needs.fun + 4);
    if (sichtbar(S, o.loc)) {
      PS.Sim.puff(S, o.loc, N('ring'), c.x, c.y - 20, 1, { vx: 0, vy: -18, life: 1.2, color: RINGE[best] });
      PS.Sim.puff(S, o.loc, 'sparkle', c.x, c.y - 22, 5, { spread: 5, color: RINGE[best] });
      PS.Sim.puff(S, o.loc, 'bubble', c.x, c.y - 4, 3, { spread: 4, vy: -12 });
      PS.Sim.sfx(N('ring_ding'), { pitch: 1 + (RINGE.length - 1 - bitZahl(rest)) * 0.12, at: o.loc });
    }
    if (rest === 0) {
      const d = daten(S);
      d.ringSpiele = Math.min(1e6, d.ringSpiele + 1);
      if (sichtbar(S, o.loc)) {
        PS.Sim.puff(S, o.loc, 'star', c.x, c.y - 26, 4, { spread: 8, vy: -20 });
        PS.Sim.sfx(N('ring_fanfare'), { at: o.loc });
        PS.Sim.say(c, 'excited', 3);
      }
      PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
      PS.emit(N('ringe'), { S, c, o });
    }
    return best;
  }
  function bitZahl(v) { let n = 0; while (v) { n += v & 1; v >>= 1; } return n; }

  // Wellen im Wellenbecken
  function welleStarten(S, o, vonSelbst) {
    if (!o || o.type !== T.wellenbecken) return false;
    o.state.welle = TUNE.welleSek;
    const d = daten(S);
    d.wellen = Math.min(1e6, d.wellen + 1);
    if (sichtbar(S, o.loc)) {
      PS.Sim.sfx(N('wave_swoosh'), { volume: vonSelbst ? 0.6 : 1, at: o.loc });
      const r = rechteck(o);
      PS.Sim.puff(S, o.loc, N('tropfen'), r.x + 6, r.y + r.h - 2, 6, { spread: 4, vx: 20, vy: -30, g: 150, life: 0.9, floor: r.y + r.h + 2 });
    }
    PS.emit(N('welle'), { S, o });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Ausflug: wer kommt mit? Nur Erwachsene brechen auf; Kinder und Teens ihres Zuhauses kommen mit (höchstens 3
  // zusammen; Gäste nicht, so bringt heimgehen alle wieder zurück). Wer zurückbleibt, ist nie ein Kind ohne
  // Erwachsenen. Liefert Ids (erste ist c) oder null.
  function ausflugGruppe(S, c) {
    if (!GROSS[stufe(c)]) return null;
    const wo = ortVon(c);
    const ids = [c.id];
    const hier = [];
    for (const x of S.chars) if (x !== c && ortVon(x) === wo) hier.push(x);
    for (const x of hier) {
      if (ids.length >= 3) break;
      const st = stufe(x);
      if ((st === 'kind' || st === 'kleinkind' || st === 'teen') && frei(x) && gleichesZuhause(x, c)) ids.push(x.id);
    }
    let gross = false, klein = false;
    for (const x of hier) {
      if (ids.indexOf(x.id) >= 0) continue;
      if (GROSS[stufe(x)]) gross = true;
      else if (KLEIN[stufe(x)]) klein = true;
    }
    if (klein && !gross) return null;
    return ids;
  }

  // Heimweg nach dem Baden (wie kern:heimweg): die Große nimmt alle Nicht-Großen ihres Zuhauses aus dem Bad mit.
  // Bliebe danach ein Kleines (Baby, Kleinkind, Kind) ohne Große (Teen, Erwachsene) im Bad, etwa ein Gastkind, kommt
  // es auch mit (03 §6.1). Wer schon unterwegs ist oder getragen wird, zählt nicht.
  function heimGruppe(S, c) {
    const ids = [c.id], rest = [];
    let gross = false;
    for (const x of S.chars) {
      if (x === c || !imBad(x) || x.mode === 'travel' || x.mode === 'carried') continue;
      if (GROSS[stufe(x)]) gross = true;
      else if (gleichesZuhause(x, c)) ids.push(x.id);
      else if (KLEIN[stufe(x)]) rest.push(x.id);
      else gross = true;   // Teen eines anderen Zuhauses bleibt da
    }
    return gross ? ids : ids.concat(rest);
  }

  // Würde der Kern diesen Ausflug zulassen (Schalter kern.ausfluege, kein Kind allein zu Hause, Ausflugs-Takt)?
  function ausflugOk(S, ids) {
    const ents = [];
    for (const id of ids) { const x = PS.Sim.findChar(S, id); if (x) ents.push(x); }
    return PS.Loc.excursionOk(S, ents, ORT, {});
  }

  function naechstes(S, c, typ, nurFrei) {
    let best = null, bd = 1e9;
    const wo = ortVon(c);
    for (const o of S.objects) {
      if (o.type !== typ || o.held || ortVon(o) !== wo) continue;
      if (nurFrei && nutzerZahl(S, o) > 0) continue;
      const dd = Math.abs(o.x - c.x);
      if (dd < bd) { bd = dd; best = o; }
    }
    return best;
  }

  // ---------------------------------------------------------------------------
  // Aktionen
  const AUSFLUG = N('ausflug'), HEIM = N('heimgehen'), UMZIEHEN = N('umziehen'), RINGE_WERFEN = N('ringe_werfen');
  const actions = {
    // Von selbst ins Schwimmbad (Kern-Regel für Ausflüge), tagsüber; bei Regen oder Schnee lieber (Hallenbad)
    [AUSFLUG]: {
      band: 'wunsch', stages: ['erwachsen', 'senior'], cooldown: 1500,
      plan(S, c, ctx) {
        if (imBad(c) || ctx.phase !== 'tag') return null;
        if (c.needs.fun > 80 || c.needs.hunger < 35 || c.needs.energy < 35) return null;
        const ids = ausflugGruppe(S, c);
        if (!ids || !ausflugOk(S, ids)) return null;
        const w = PS.Env.weather(S);
        const drinnen = w === 'regen' || w === 'schnee' || w === 'wind' ? 1.5 : 1;
        const wochenende = PS.Cal.isWorkday(S) ? 1 : 1.3;
        return { score: Math.round((TUNE.ausflugScore + (80 - c.needs.fun) * 0.25) * drinnen * wochenende), target: ids };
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

    // Nach bleibSek im Bad gehen Große heim und nehmen die Kinder mit (kein Kind bleibt allein im Bad)
    [HEIM]: {
      band: 'wunsch', stages: ['erwachsen', 'senior'], cooldown: 30,
      plan(S, c) {
        const f = c.ext && c.ext[ID];
        if (!imBad(c) || heimVon(c) == null || !f || f.bad < TUNE.bleibSek) return null;
        return { score: TUNE.heimScore, target: heimGruppe(S, c) };
      },
      run(S, c, plan) {
        const ids = Array.isArray(plan.target) ? plan.target : [c.id], heim = heimVon(c);
        return !!(ids.length > 1 ? PS.Sim.travelGroup(S, ids, heim, {}) : PS.Sim.Cmd.travel(S, c, heim, {}));
      },
    },

    // Im Bad ohne Badezeug: erst in die Kabine
    [UMZIEHEN]: {
      band: 'wunsch', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 30,
      plan(S, c, ctx) {
        if (!imBad(c) || traegtBadezeug(c)) return null;
        if (ctx.dl < 0.4) return null;
        const o = naechstes(S, c, T.kabine, true);
        return o ? { score: TUNE.umziehScore + (KLEIN[stufe(c)] ? 10 : 0), target: o.id } : null;
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        if (!o) return false;
        return !!PS.Sim.walkTo(S, c, stelle(o, 10), { action: UMZIEHEN, obj: o.id, fromUser: !!plan.fromUser });
      },
      arrive(S, c, goal) {
        const o = PS.Sim.findObj(S, goal.obj);
        if (o) { o.state.open = 1.2; PS.Sim.sfx(N('curtain_swish'), { at: c }); }
        PS.Sim.busy(S, c, { dur: 1.6, pose: N('umziehen'), action: UMZIEHEN, data: { obj: goal.obj } });
      },
      done(S, c, data, interrupted) {
        const o = PS.Sim.findObj(S, data && data.obj);
        const farbe = o && typeof o.state.farbe === 'number' ? o.state.farbe : null;
        if (o) { o.state.open = 1.2; o.state.farbe = ((Math.floor(o.state.farbe || 0) + 1) % BADEZEUG.length + BADEZEUG.length) % BADEZEUG.length; }
        if (!interrupted) badezeugAn(S, c, farbe, false);
      },
    },

    // Große werfen die Ringe wieder ins Becken, wenn Kinder schwimmen und keine Ringe mehr am Grund liegen
    [RINGE_WERFEN]: {
      band: 'wunsch', stages: ['teen', 'erwachsen', 'senior'], cooldown: 40,
      plan(S, c) {
        if (!imBad(c)) return null;
        for (const o of S.objects) {
          if (o.type !== T.becken || o.held || o.loc !== c.loc || o.state.ringe > 0) continue;
          if (nutzerZahl(S, o) > 0) return { score: TUNE.ringeScore, target: o.id };
        }
        return null;
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        if (!o) return false;
        return !!PS.Sim.walkTo(S, c, stelle(o, -6), { action: RINGE_WERFEN, obj: o.id, fromUser: !!plan.fromUser });
      },
      arrive(S, c, goal) {
        c.dir = 1;
        PS.Sim.busy(S, c, { dur: 2, pose: N('werfen'), action: RINGE_WERFEN, data: { obj: goal.obj } });
      },
      done(S, c, data, interrupted) {
        if (!interrupted) ringeWerfen(S, PS.Sim.findObj(S, data && data.obj), c);
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Töne (03 §4.2: Aktion ≤ 0,30, Höhepunkt ≤ 0,20, Umgebung ≤ 0,15). Signatur (A, ctx, dest, t, pitch, volume).
  const sounds = {
    [N('slide_whoosh')](A, c, d, t, p, v) {   // Wuuusch die Röhre hinunter
      return A.N(c, d, t, { ft: 'bandpass', fc: [[0, 700 * p], [0.45, 2200 * p], [0.7, 1500 * p]], q: 1.2, a: 0.08, h: 0.25, r: 0.3, v: 0.4 * v });
    },
    [N('big_splash')](A, c, d, t, p, v) {     // weicher Platsch
      A.N(c, d, t, { ft: 'lowpass', f: 1600 * p, q: 0.7, a: 0.005, r: 0.35, v: 0.5 * v });
      return A.T(c, d, t + 0.02, { f: 420 * p, f2: 180 * p, gl: 0.15, a: 0.004, r: 0.15, v: 0.16 * v });
    },
    [N('wave_swoosh')](A, c, d, t, p, v) {    // Welle rollt an und aus
      return A.N(c, d, t, { ft: 'lowpass', fc: [[0, 500 * p], [0.6, 1300 * p], [1.3, 600 * p]], q: 0.8, a: 0.4, h: 0.3, r: 0.6, v: 0.35 * v });
    },
    [N('ring_ding')](A, c, d, t, p, v) {      // heller Ring-Klang (C-Dur-Pentatonik)
      return A.T(c, d, t, { f: 1047 * p, a: 0.004, r: 0.35, v: 0.13 * v });
    },
    [N('ring_plop')](A, c, d, t, p, v) {      // Plopp ins Wasser
      return A.T(c, d, t, { f: 300 * p, f2: 700 * p, gl: 0.06, a: 0.003, r: 0.08, v: 0.18 * v });
    },
    [N('ring_fanfare')](A, c, d, t, p, v) {   // C–E–G–C, kurz und hell
      const f = [523, 659, 784, 1047];
      let end = t;
      for (let i = 0; i < f.length; i++) end = A.T(c, d, t + i * 0.11, { f: f[i] * p, a: 0.004, r: 0.22, v: 0.12 * v });
      return end;
    },
    [N('whistle_soft')](A, c, d, t, p, v) {   // freundliches „tü-tüt“, leise
      A.T(c, d, t, { f: 1568 * p, a: 0.01, h: 0.06, r: 0.06, v: 0.07 * v, vib: [24, 30] });
      return A.T(c, d, t + 0.2, { f: 1760 * p, a: 0.01, h: 0.08, r: 0.08, v: 0.07 * v, vib: [24, 30] });
    },
    [N('shower_rain')](A, c, d, t, p, v) {    // Brause: Rauschen, kurz
      return A.N(c, d, t, { ft: 'bandpass', f: 2000 * p, q: 0.7, a: 0.1, h: 0.5, r: 0.4, v: 0.2 * v });
    },
    [N('kiosk_bell')](A, c, d, t, p, v) {     // Glöckchen E–A
      A.T(c, d, t, { f: 1319 * p, a: 0.003, r: 0.35, v: 0.11 * v });
      return A.T(c, d, t + 0.13, { f: 1760 * p, a: 0.003, r: 0.45, v: 0.1 * v });
    },
    [N('elephant_toot')](A, c, d, t, p, v) {  // kleines Tröten, weich gefiltert
      return A.T(c, d, t, { w: 'sawtooth', fc: [[0, 330 * p], [0.08, 420 * p], [0.35, 380 * p], [0.5, 300 * p]], a: 0.04, h: 0.22, r: 0.2,
        v: 0.09 * v, lp: 1400, vib: [6, 8] });
    },
    [N('curtain_swish')](A, c, d, t, p, v) {  // Vorhang zur Seite
      return A.N(c, d, t, { ft: 'bandpass', fc: [[0, 2400 * p], [0.18, 1500 * p]], q: 1.5, a: 0.02, r: 0.16, v: 0.3 * v });
    },
    [N('door_chime')](A, c, d, t, p, v) {     // Gong der Glastür
      A.T(c, d, t, { f: 784 * p, a: 0.004, r: 0.5, v: 0.1 * v });
      return A.T(c, d, t + 0.18, { f: 659 * p, a: 0.004, r: 0.6, v: 0.09 * v });
    },
    [N('duck_squeak')](A, c, d, t, p, v) {    // Quietscheente
      return A.T(c, d, t, { w: 'triangle', fc: [[0, 900 * p], [0.06, 1300 * p], [0.14, 1000 * p]], a: 0.004, r: 0.1, v: 0.14 * v });
    },
    [N('echo_splash')](A, c, d, t, p, v) {    // ferner Platsch mit Hall (Umgebung, leise)
      A.N(c, d, t, { ft: 'lowpass', f: 1100 * p, a: 0.01, r: 0.25, v: 0.12 * v });
      return A.N(c, d, t + 0.18, { ft: 'lowpass', f: 900 * p, a: 0.01, r: 0.3, v: 0.05 * v });
    },
    [N('drip')](A, c, d, t, p, v) {           // Tropfen (Nacht)
      return A.T(c, d, t, { f: 1200 * p, f2: 1900 * p, gl: 0.04, a: 0.002, r: 0.06, v: 0.06 * v });
    },
  };

  const ambients = {
    [N('halle')]: {
      day: [[N('echo_splash'), 3], ['splash', 1], ['giggle', 1], [N('duck_squeak'), 1]],
      night: [[N('drip'), 1]], gap: [4, 11],
    },
  };

  // Partikel: HD-Bilder p.schwimmbad:* (plan/04 §5.7; Pivot = altes (x, y)). Tropfen und Spritzer zeichnet der Kern
  // über den Frame-Namen; der Ring wählt sein Bild nach der Farbe (p.color aus RINGE), ohne Bild die alten
  // Rechtecke (höchstens 3). Symbole: icon.<name> im Blatt, { rows, pal } (7×7) bleibt als Rückfall.
  const ringBild = (col) => 'p.' + N('ring') + '.' + Math.max(0, RINGE.indexOf(col));
  const particles = {
    [N('tropfen')]: 'p.' + N('tropfen'),
    [N('spritzer')]: 'p.' + N('spritzer'),
    [N('ring')](A, p, x, y) {
      const col = p.color || C.red, n = ringBild(col);
      if (PS.Sprites && PS.Sprites.drawable(n)) { A.spr(n, p.x, p.y); return; }
      A.R(x - 1, y, 4, 1, col); A.P(x - 1, y + 1, col); A.P(x + 2, y + 1, col);
    },
  };

  const RING_ROSA = C.pink, RING_HELL = U.mix(C.pink, C.white, 0.5), WASSER_I = '#7fd0ea';
  const icons = {
    // Ortssymbol und Rad: Schwimmring auf einer Welle
    [N('schwimmring')]: { rows: ['..ppp..', '.phwhp.', 'pp...pp', 'pw...pp', '.ppppp.', 'b.b.b.b', '.b.b.b.'], pal: { p: RING_ROSA, h: RING_HELL, w: C.white, b: WASSER_I } },
    [N('welle')]: { rows: ['.......', '..bb...', '.b..b..', 'b....bb', '.......', 'bb.bb.b', '..b..b.'], pal: { b: C.blue } },
  };

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Schwimmbad', canDisable: true,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (Render-Haken glanz)
    extraFrames: ['schwimmbad:schein'],
    requires: ['grundhaus'],
    optional: ['geld', 'gefuehle', 'charakter', 'verkleiden', 'wetter'],

    actions, sounds, ambients, particles, icons,

    on: {
      // Lampen gehen abends an und morgens aus (das Kind kann sie jederzeit selbst schalten)
      nightStart(e) { for (const o of e.S.objects) if (o.type === T.lampe) o.state.on = true; },
      dayStart(e) { for (const o of e.S.objects) if (o.type === T.lampe) o.state.on = false; },
      // Ankunft im Bad: Vorfreude
      locationEnter(e) {
        const c = e.e;
        if (e.to !== ORT || !c || !c.needs) return;
        figur(c).bad = 0;
        PS.Feelings.cause(e.S, c, 'aufgeregt', { staerke: 1, quelle: ID });
        if (sichtbar(e.S, ORT)) { PS.Sim.puff(e.S, ORT, 'sparkle', c.x, c.y - 22, 4, { spread: 6 }); PS.Sim.say(c, 'happy', 2); }
      },
      // Wer geht, hat wieder seine Kleider an
      locationLeave(e) { if (e.from === ORT && e.e && e.e.needs) badezeugAus(e.S, e.e, false); },
      // Handtuch benutzt: trocken
      itemUsed(e) { if (e.item === N('handtuch') && e.c) { figur(e.c).nass = 0; puff(e.S, ortVon(e.c), 'sparkle', e.c.x, e.c.y - 16, 5, { spread: 6, color: C.teal }); } },
    },

    // 1× je Spielsekunde: Wellen von selbst, Ringe tauchen, Abtropfen, Gekauftes benutzen, Badezeug außerhalb des Bads ab
    tickSlow(S) {
      const d = daten(S);
      if (PS.Settings.get(ID, 'wellen') !== false) {
        d.wellenT = Math.max(0, d.wellenT - 1);
        if (d.wellenT <= 0) {
          d.wellenT = TUNE.wellenPause;
          for (const o of S.objects) if (o.type === T.wellenbecken && !o.held && !(o.state.welle > 0)) welleStarten(S, o, true);
        }
      }
      for (const c of S.chars) {
        // Ringe tauchen: wer im Schwimmerbecken schwimmt, holt alle tauchSek einen Ring vom Grund
        if (c.mode === 'use' && c.use) {
          const o = PS.Sim.findObj(S, c.use.objId);
          if (o && o.type === T.becken && o.state.ringe > 0) {
            const fz = figur(c);
            fz.tz = Math.min(10, fz.tz + 1);
            if (fz.tz >= TUNE.tauchSek) { fz.tz = 0; ringHolen(S, c, o); }
          }
        }
        const f = c.ext && c.ext[ID];
        if (!f) continue;
        if (imBad(c) && f.bad < 1e5) f.bad++;
        if (f.nass > 0) {
          f.nass--;
          if (f.nass % 3 === 0 && c.mode !== 'use') puff(S, ortVon(c), N('tropfen'), c.x, c.y - 10, 2, { spread: 4, vy: 6, g: 120, life: 0.7, floor: c.y });
        }
        if (f.essen === 1) {
          let unsers = false;
          for (const k of KIOSK) if (c.item === k.item) unsers = true;
          if (!unsers) f.essen = 0;
          else if (c.mode === 'idle') { f.essen = 0; PS.Sim.useItem(S, c); }
        }
        if (f.an === 1 && !imBad(c) && c.mode !== 'travel') badezeugAus(S, c, true);
      }
    },

    // Nach dem Laden: Figurendaten säubern (c.ext.schwimmbad)
    loaded(S) {
      for (const c of S.chars) if (c.ext && c.ext[ID] !== undefined) c.ext[ID] = figurSauber(c.ext[ID]);
      // Feste Möbel folgen den Platzierungen. Bewegliche Liegen nur im
      // alten Spielstand einmal von ihren ursprünglichen Standorten versetzen.
      const d = daten(S);
      if (!d.bahnen) {
        for (const o of S.objects) if (o.loc === ORT && o.type === T.liege &&
          ((o.id === N('liege1') && o.x === 530) || (o.id === N('liege2') && o.x === 566))) o.x += 128;
        d.bahnen = 1;
      }
    },

    ui: {
      settings: {
        wellen: { label: 'Wellenbecken macht von selbst Wellen', type: 'toggle', default: true },
      },
    },

    save: { sanitize(d) { return sanitize(d); } },

    api: {
      ORT, T, BADEZEUG, RINGE, ALLE_RINGE, KIOSK, TUNE,
      daten, figur, figurSauber, traegtBadezeug, braucht, badezeugAn, badezeugAus, nassMachen,
      kioskGeben, wirkung, ringX, ringeWerfen, ringHolen, welleStarten, bezahlen, ausflugGruppe, heimGruppe, ausflugOk, imBad, stelle,
      kinderImWasser, nutzerZahl, stufe,
    },
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
