// Pack „Baustelle“ (baustelle, Welle 5, L, neuer Ort). Ordner-Pack; diese Datei registriert das Pack.
//
// ENTWURF (01 hat für Welle 5 keinen Block; Bedienung nach 01 §1/§2, Stil wie #10 spielplatz und #19 stadt)
// *Eine freundliche Baustelle: Ein kleines Haus wächst Schritt für Schritt über die Spieltage – Baugrube,
//  Fundament, Mauern, Dach, Farbe. Ist es fertig, bleibt es einen Tag stehen und zieht dann in die Häuserreihe
//  hinten ein; vorne beginnt ein neues Haus in einer neuen Farbe. Bagger, Kran, Betonmischer und Kipplaster
//  arbeiten, Spielzeug-Bauarbeiter winken, und die Kinder helfen mit (Ziegel auf die Mauer ziehen).*
// Ort 'baustelle': 640 px, eine Ebene (Boden 190), draußen: Bauzaun, Erde, Kiesweg, hinten die fertigen Häuser.
// Hin über Ortsleiste bzw. Landkarte oder von selbst (Kern-Schalter „Figuren machen allein Ausflüge“);
// zurück durchs Bauzauntor, abends oder müde mit kern:heimweg (die Familie geht zusammen, kein Kind allein).
// Sicherheit: Wer auf der Baustelle ist, trägt Helm und Warnweste (kommt beim Ankommen von selbst mit Funkeln,
// beim Gehen wieder ab). Niemand klettert hoch, niemand fällt, keine Unfälle; Maschinen fahren nicht herum.
// Kinder steuern nur Sitzbagger und Kran-Fernbedienung, Bagger und Kipper nur Teens und Erwachsene.
// Töne nur weich: Brummen, leise Piepser, Klopfen, kein Knall, keine Sirene.
//
// Ding (B×H)            | Aussehen                          | Tippen (ohne Figur)                 | Mit Figur            | Bed.
// haus 56×52 fest       | wächst: Grube→Fundament→Mauern→   | Staub+Klopfen; Farbe: ein Pinsel-   | mitbauen (Pose je    | S
//                       | Dach→Farbe→fertig (Fenster, Tür)  | strich; fertig: Licht, jemand winkt | Stufe, Werkzeug)     |
// bagger 44×30 fest     | gelb, Kabine, Arm mit Schaufel    | gräbt und kippt aus (Grube +1)      | baggern (ab Teen)    | S
// kran 110×100 fest     | Turm, Ausleger, Laufkatze, Haken  | hebt eine Palette aufs Haus         | Fernbedienung        | S
// mischer 26×24         | orange Trommel dreht sich         | dreht schnell, Mörtel (Fundament)   | Sand schaufeln       | S
// kipper 48×26 fest     | Kipplaster, Kies auf der Ladefl.  | piep-piep, kippt Kies (Fundament)   | kippen (ab Teen)     | S
// ziegelstapel 22×14    | Palette mit Ziegeln               | ein Ziegel fliegt auf die Mauer     | Ziegel holen         | S
// ziegel 10×6 ×2        | ein Ziegel (Ding)                 | hüpft                               | aufs Haus ziehen =   | –
//                       |                                   |                                     | einmauern; Hand-Ding |
// helmkiste 20×14       | Kiste mit Helmen und Westen       | Helm hüpft heraus                   | Helm auf/ab          | –
// sandhaufen 30×12      | Sand mit Schaufel                 | Sand fliegt (dig)                   | buddeln (Kinder)     | S
// kieshaufen 28×12      | graue Kiesel                      | Kiesel kullern                      | sortieren (Kinder)   | S
// sitzbagger 18×16      | Spielbagger zum Draufsitzen       | Schaufel nickt, Sand                | baggern (Kinder)     | S
// schubkarre 20×12      | grüne Karre mit Sand              | Rad rattert                         | schieben (Grube/Fund.)| S
// bauwagen 40×28 fest   | Bauwagen mit Ofenrohr             | Tür auf, Tee dampft                 | Brotzeit             | H
// bauarbeiter 14×26 ×3  | Spielzeugfigur mit Helm, winkt    | winkt, „hallo“                      | abklatschen          | S
// laterne 10×24 ×2      | Baustellenleuchte                 | Licht an/aus (nachts von selbst)    | –                    | –
// tor 30×34 fest        | Bauzauntor mit Helm-Schild        | rasselt, Funkeln                    | Portal nach Hause    | –
// wegweiser 14×28       | Schild (Kiste: verborgen)         | wackelt, Brummen                    | Portal zur Baustelle | –
//
// Haus-Stufen (state.stufe 0–5, Punkte je Stufe 3/3/12/4/4): Jeder neue Spieltag bringt eine Stufe (die Bauleute
// arbeiten über Nacht). Helfen bringt Punkte: Bagger (Grube), Schubkarre (Grube, Fundament), Mischer und Kipper
// (Fundament), Mischer und Ziegel (Mauern), Kran (Fundament bis Farbe, auf den Mauern 3 Ziegel auf einmal),
// Figuren am Haus (jede Stufe), Antippen des Hauses (Farbe). Ziegel vor den Mauern kommen in den Vorrat neben der
// Grube, nach den Mauern in den Schornstein: Es geht nie etwas verloren. Eine Handlung schafft höchstens eine
// Stufe. Was gerade gebraucht wird, zeigt ein kleines Rundumlicht (≤ 2 Hz, 3×2 px) auf der Maschine.
// Fertig: Fanfare, Funkeln, alle Figuren vor Ort jubeln, mit Geld 2 Münzen (Elternschalter), Gefühl „stolz“.
//
// Aktionen: baustelle:hingehen (Ausflug; Kinder nur mit Erwachsenem, nie bleibt ein Kind allein; nicht im Rad),
//   baustelle:mithelfen (Ziegel holen und vermauern bzw. an der Stufe arbeiten), baustelle:zuschauen (Kinder
//   jubeln, wenn eine Maschine arbeitet; auch der Jubel beim fertigen Haus). Heim geht es mit kern:heimweg.
// Leben: Ohne Figur arbeiten die Maschinen ab und zu von selbst (nur Bewegung, keine Punkte).
// Töne (baustelle:…): digger_rumble digger_scoop crane_whir mixer_turn truck_beep gravel_pour brick_clack
//   hammer_tap worker_hello house_done gate_rattle; Umgebung baustelle:baustelle.
// Systeme: gef (aufgeregt beim Ankommen, stolz beim Bauen, glücklich beim Abklatschen), skill basteln (Haus,
//   Ziegel) und sport (Schubkarre), geld (fertiges Haus: Münzen). Elternmenü: „Münzen, wenn ein Haus fertig ist“,
//   „Baustellen-Maschinen arbeiten von selbst“ (beide an); Ausflüge nur über den Kern-Schalter kern.ausfluege.
//
// Dateien: 00-pack (Logik, Aktionen, Posen, Töne, Partikel, Symbole, Spielstand, api), 10-ort (Ort, Kulisse,
//   Häuserreihe, Nachtlicht, Aufstellung), 20-dinge (Dinge, Hand-Ding Ziegel, Helm und Weste als charLayers).
// Bietet: Ereignisse baustelle:stufe {S, o, stufe}, baustelle:fertig {S, o, c}, baustelle:neu {S, o};
//   api: ORT, STUFEN, BEDARF, FARBEN, haus, arbeit, steinDazu, neuesHaus, naechsteStufe, helmAuf, hatHelm,
//   ziegelPruefen, kranAbladen, maschineAn, laeuft, daten, imOrt, markiere.
// Nutzt: PS.Loc (Ort, Portale), PS.Sim (Cmd.travel travelGroup walkTo busy give take puff sfx say isVisible
//   findObj findChar), PS.Cal (phase, daylight), PS.Env.weather, PS.Wallet, PS.Feelings, PS.Settings,
//   PS.Life.stage; Ereignisse dayStart nightStart locationEnter locationLeave objectMoved itemUsed.
// Optional (nur über die Kern-Dienste, für die Aktivierungsreihenfolge): geld gefuehle charakter wetter.
// Kern-Wünsche: plan/core-requests/baustelle-heimweg.md ist erledigt (Startfamilie mit home und ext, kern:heimweg
//   mit Familie); der Behelf baustelle:heimgehen ist deshalb entfallen. Sonst: Die Pose
//   am Haus hängt von der Stufe ab; use.start stellt c.use.pose um (K17 Nr. 4). Helm/Weste über charLayers.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'baustelle', ORT = 'baustelle';
  const N = (k) => ID + ':' + k;

  // Typen (Zeichnung in 20-dinge.js)
  const HAUS = N('haus'), BAGGER = N('bagger'), KRAN = N('kran'), MISCHER = N('mischer'), KIPPER = N('kipper');
  const STAPEL = N('ziegelstapel'), ZIEGEL = N('ziegel'), SCHUBKARRE = N('schubkarre'), LATERNE = N('laterne');
  const ARBEITER = N('bauarbeiter');
  const MASCHINE = { [BAGGER]: 1, [KRAN]: 1, [MISCHER]: 1, [KIPPER]: 1 };

  // Aktionen und Posen
  const HINGEHEN = N('hingehen'), MITHELFEN = N('mithelfen'), ZUSCHAUEN = N('zuschauen');
  const POSE = {
    baggern: N('baggern'), sitzbaggern: N('sitzbaggern'), schaufeln: N('schaufeln'), tragen: N('tragen'),
    mauern: N('mauern'), haemmern: N('haemmern'), streichen: N('streichen'), steuern: N('steuern'),
    schieben: N('schieben'), jubeln: N('jubeln'), winken: N('winken'), helm: N('helm_auf'),
  };

  // Töne (englisch, thema_ding; 03 §4.3). Alle weich: Geräte ≤ 0,30, Piepser/Glöckchen ≤ 0,15
  const SND = {
    rumble: N('digger_rumble'), scoop: N('digger_scoop'), kran: N('crane_whir'), mischer: N('mixer_turn'),
    piep: N('truck_beep'), kies: N('gravel_pour'), ziegel: N('brick_clack'), hammer: N('hammer_tap'),
    hallo: N('worker_hello'), fertig: N('house_done'), tor: N('gate_rattle'),
  };
  // Partikel
  const P_STAUB = N('staub'), P_KIES = N('kies'), P_ZIEGEL = N('ziegelchen'), P_FARBE = N('farbe'), P_HELM = N('helmchen');

  // Haus: Stufen und Punkte je Stufe
  const STUFEN = ['grube', 'fundament', 'mauern', 'dach', 'farbe', 'fertig'];
  const FERTIG = 5;
  const BEDARF = [3, 3, 12, 4, 4];
  // Hausfarben zum Durchwechseln (mittelhell, Spielbares nach 03 §1.3)
  const FARBEN = ['#f4a7b9', '#8ec9e8', '#f7d76a', '#9ed99a', '#c6a8ea', '#f8b98a'];
  const SIEDLUNG_MAX = 6;
  // Welche Maschine bei welcher Stufe gebraucht wird (Rundumlicht)
  const NOETIG = [[BAGGER, SCHUBKARRE], [MISCHER, KIPPER], [STAPEL, KRAN, MISCHER], [KRAN], [HAUS]];

  // Zahlen für den Integrator (99-abstimmung)
  const TUNE = { ausflugScore: 22, helfenScore: 30, zuschauScore: 34, lohn: 2, autoChance: 0.025 };

  // ---------------------------------------------------------------------------
  // Spielstand S.ext.baustelle (auch Initialisierer, 02 §4.14)
  function zahl(v, max) {
    const n = typeof v === 'number' ? v : NaN;
    return isFinite(n) ? U.clamp(Math.floor(n), 0, max) : 0;
  }
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const siedlung = [];
    if (Array.isArray(d.siedlung)) {
      for (const f of d.siedlung) {
        if (siedlung.length >= SIEDLUNG_MAX) break;
        if (typeof f === 'number' && isFinite(f)) siedlung.push(U.clamp(Math.floor(f), 0, FARBEN.length - 1));
      }
    }
    return { haeuser: zahl(d.haeuser, 1e6), siedlung, steine: zahl(d.steine, 1e6), hilfe: zahl(d.hilfe, 1e6) };
  }
  // Der Kern legt S.ext[ID] über sanitize an (neues Spiel und Laden)
  const daten = (S) => S.ext[ID];
  // Daten je Figur: c.ext.baustelle = { helm } (die Startfamilie hat in core-v2 noch kein c.ext, Kern-Wunsch)
  function figur(c) {
    const e = c.ext || (c.ext = {});
    let d = e[ID];
    if (!d || typeof d !== 'object' || Array.isArray(d)) d = e[ID] = { helm: false };
    return d;
  }
  const hatHelm = (c) => !!(c && c.ext && c.ext[ID] && c.ext[ID].helm === true);

  // Kleine Helfer
  const stufe = (c) => PS.Life.stage(c);
  const KLEIN = { baby: 1, kleinkind: 1, kind: 1 };
  const GROSS = { erwachsen: 1, senior: 1 };
  const ortVon = (e) => (e && e.loc) || PS.Loc.home;
  const imOrt = (e) => !!e && e.loc === ORT;
  const frei = (c) => c.mode === 'idle' && !(c.cmdT < 8);
  const sichtbar = (S, loc) => PS.Sim.isVisible(S, loc);
  const voll = (v) => Math.min(100, v);

  function rechteck(o) {
    const r = PS.Loc.of(o).objRect(o);
    if (r.cx == null) r.cx = r.x + r.w / 2;
    return r;
  }
  function puff(S, loc, kind, x, y, n, opts) { if (sichtbar(S, loc)) PS.Sim.puff(S, loc, kind, x, y, n, opts); }
  function ton(S, loc, name, opts) { if (sichtbar(S, loc)) PS.Sim.sfx(name, opts); }
  // Ein Punkt auf dem Weg neben einem Objekt (für walkTo)
  function stelle(o, dx) {
    const L = PS.Loc.of(o), lv = L.levels[o.level || 0];
    const w = lv && lv.walk ? lv.walk : [6, L.width - 6];
    return { loc: ortVon(o), level: o.level || 0, x: U.clamp(Math.round(o.x + dx), w[0], w[1]) };
  }
  // Erstes Objekt eines Typs im Ort (Logik, nicht im Zeichnen)
  function finde(S, loc, type) {
    for (const o of S.objects) if (o.type === type && !o.held && ortVon(o) === loc) return o;
    return null;
  }
  const haus = (S, loc) => finde(S, loc || ORT, HAUS);

  // Maschinen-Arbeitsgang: Laufzeitfelder _t0/_dur (werden nie gespeichert, fehlen nach dem Laden = Ruhe)
  function laeuft(S, o) {
    const s = o && o.state;
    return !!s && typeof s._t0 === 'number' && S.time - s._t0 >= 0 && S.time - s._t0 < (s._dur || 2);
  }
  function maschineAn(S, o, dauer) {
    if (laeuft(S, o)) return false;
    o.state._t0 = S.time;
    o.state._dur = dauer;
    return true;
  }

  // Hausdaten robust lesen (alte oder kaputte Werte → gültig)
  function hausState(o) {
    const s = o.state;
    s.stufe = zahl(s.stufe, FERTIG);
    s.punkte = s.stufe < FERTIG ? zahl(s.punkte, BEDARF[s.stufe] - 1) : 0;
    s.farbe = zahl(s.farbe, FARBEN.length - 1);
    s.vorrat = zahl(s.vorrat, 12);
    s.kamin = zahl(s.kamin, 3);
    if (typeof s.fertigAm !== 'number' || !isFinite(s.fertigAm)) s.fertigAm = -1;
    return s;
  }

  // Rundumlicht: was braucht das Haus gerade? (Laufzeitfeld _noetig auf den Dingen im selben Ort)
  function markiere(S) {
    const st = {};
    for (const o of S.objects) if (o.type === HAUS && !o.held) st[ortVon(o)] = hausState(o).stufe;
    for (const o of S.objects) {
      const s = st[ortVon(o)];
      const liste = typeof s === 'number' && s < FERTIG ? NOETIG[s] : null;
      o.state._noetig = !!liste && liste.indexOf(o.type) >= 0;
    }
  }

  // ---------------------------------------------------------------------------
  // Das Haus wächst
  function stufeEffekt(S, o, gross) {
    const r = rechteck(o);
    puff(S, o.loc, 'sparkle', r.cx, r.y + 18, gross ? 10 : 6, { spread: 20 });
    puff(S, o.loc, P_STAUB, r.cx, r.y + r.h - 4, 4, { spread: 18, vy: -14, life: 1.2 });
    ton(S, o.loc, gross ? SND.fertig : 'sparkle');
  }

  /** Eine Stufe weiter (neuer Tag oder genug Punkte). still: ohne Fanfare (über Nacht). */
  function naechsteStufe(S, o, c, still) {
    const s = hausState(o);
    if (s.stufe >= FERTIG) return false;
    s.stufe++;
    s.punkte = 0;
    if (s.stufe === 2 && s.vorrat > 0) { s.punkte = Math.min(BEDARF[2] - 1, s.vorrat); s.vorrat = 0; }
    if (s.stufe === FERTIG) fertig(S, o, c, still);
    else {
      if (!still) stufeEffekt(S, o, false);
      PS.emit(N('stufe'), { S, o, stufe: s.stufe });
    }
    markiere(S);
    return true;
  }

  function fertig(S, o, c, still) {
    const s = o.state;
    s.fertigAm = S.day || 0;
    s.on = false;
    const d = daten(S);
    d.haeuser = Math.min(1e6, d.haeuser + 1);
    if (!still) stufeEffekt(S, o, true);
    const r = rechteck(o);
    puff(S, o.loc, 'star', r.cx, r.y + 4, 4, { spread: 14, vy: -20 });
    if (TUNE.lohn > 0 && PS.Settings.get(ID, 'muenzen') !== false) {
      PS.Wallet.earn(S, Math.max(0, Math.round(TUNE.lohn)), { at: o, why: N('haus') });
    }
    // Alle vor Ort freuen sich (Jubel als kurze Pose)
    for (const x of S.chars) {
      if (ortVon(x) !== ortVon(o) || !x.needs) continue;
      PS.Feelings.cause(S, x, 'stolz', { staerke: 2, quelle: ID });
      if (frei(x) || x === c) PS.Sim.busy(S, x, { dur: 1.6, pose: POSE.jubeln, action: ZUSCHAUEN, data: { jubel: true } });
    }
    PS.emit(N('fertig'), { S, o, c: c || null });
  }

  /**
   * Arbeit am Haus: n Punkte für die aktuelle Stufe. Höchstens eine Stufe je Aufruf.
   * @returns {boolean} etwas ist vorangegangen
   */
  function arbeit(S, o, n, c) {
    if (!o || o.type !== HAUS) return false;
    const s = hausState(o);
    const r = rechteck(o);
    if (s.stufe >= FERTIG) {
      puff(S, o.loc, 'sparkle', r.cx, r.y + 20, 3, { spread: 10 });
      return false;
    }
    const d = daten(S);
    d.hilfe = Math.min(1e6, d.hilfe + 1);
    s.punkte += Math.max(1, Math.floor(n || 1));
    puff(S, o.loc, P_STAUB, r.cx, r.y + r.h - 6, 3, { spread: 16, vy: -12, life: 1 });
    ton(S, o.loc, s.stufe === 2 ? SND.ziegel : SND.hammer, { pitch: U.rand(0.92, 1.08), volume: 0.8 });
    if (c && c.needs) PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: ID });
    if (s.punkte >= BEDARF[s.stufe]) naechsteStufe(S, o, c, false);
    return true;
  }

  /** Ein Ziegel fürs Haus: Mauern +1, davor in den Vorrat, danach in den Schornstein. Nichts geht verloren. */
  function steinDazu(S, o, c) {
    if (!o || o.type !== HAUS) return false;
    const s = hausState(o);
    const d = daten(S);
    d.steine = Math.min(1e6, d.steine + 1);
    if (s.stufe === 2) return arbeit(S, o, 1, c);
    const r = rechteck(o);
    if (s.stufe < 2) s.vorrat = Math.min(12, s.vorrat + 1);
    else s.kamin = Math.min(3, s.kamin + 1);
    puff(S, o.loc, 'sparkle', s.stufe < 2 ? r.x + r.w - 6 : r.x + 42, s.stufe < 2 ? r.y + r.h - 6 : r.y + 8, 4, { spread: 4 });
    ton(S, o.loc, SND.ziegel, { pitch: U.rand(0.95, 1.1), volume: 0.7 });
    if (c && c.needs) PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: ID });
    return true;
  }

  /** Fertiges Haus zieht in die Häuserreihe, ein neues beginnt in der nächsten Farbe. */
  function neuesHaus(S, o) {
    if (!o || o.type !== HAUS) return false;
    const s = hausState(o);
    const d = daten(S);
    d.siedlung.push(s.farbe);
    while (d.siedlung.length > SIEDLUNG_MAX) d.siedlung.shift();
    s.farbe = (s.farbe + 1) % FARBEN.length;
    s.stufe = 0; s.punkte = 0; s.vorrat = 0; s.kamin = 0; s.fertigAm = -1; s.on = false;
    const r = rechteck(o);
    puff(S, o.loc, 'sparkle', r.cx, r.y + 20, 8, { spread: 22 });
    ton(S, o.loc, 'sparkle');
    PS.emit(N('neu'), { S, o });
    markiere(S);
    return true;
  }

  // Ziegel (Objekt) liegt auf dem Haus? Dann einmauern und zurück auf seinen Platz an der Palette.
  function ziegelPruefen(S, o) {
    if (!o || o.type !== ZIEGEL || o.held || o.fallY != null) return false;
    const h = haus(S, ortVon(o));
    if (!h || h.level !== o.level) return false;
    const a = rechteck(o), b = rechteck(h);
    if (a.x + a.w < b.x + 2 || a.x > b.x + b.w - 2) return false;
    steinDazu(S, h, null);
    const hx = o.state.hx;
    puff(S, o.loc, 'sparkle', a.cx, a.y, 4, { spread: 4 });
    if (typeof hx === 'number' && hx >= 0 && Math.abs(hx - o.x) > 0.5) {
      o.x = hx;
      o.state.wiggle = 0.6;
      const c = rechteck(o);
      puff(S, o.loc, 'sparkle', c.cx, c.y, 4, { spread: 4 });
    }
    return true;
  }

  // Kran: Palette ist angekommen (Ende des Hubs)
  function kranAbladen(S, o) {
    const s = o.state;
    s._lift = false;
    const h = haus(S, ortVon(o));
    if (!h) return false;
    const st = hausState(h).stufe;
    if (st === 2) { arbeit(S, h, 3, null); daten(S).steine = Math.min(1e6, daten(S).steine + 3); }
    else if (st === 3) arbeit(S, h, 2, null);
    else if (st === 1 || st === 4) arbeit(S, h, 1, null);
    else if (st === 0 && h.state.vorrat < 12) steinDazu(S, h, null);
    else puff(S, h.loc, 'sparkle', rechteck(h).cx, rechteck(h).y + 10, 4, { spread: 8 });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Helm und Weste (Sicherheit: auf der Baustelle immer)
  function helmAuf(S, c, an) {
    if (!c || !c.needs) return false;
    const f = figur(c);
    an = an !== false;
    if (f.helm === an) return false;
    f.helm = an;
    puff(S, ortVon(c), 'sparkle', c.x, c.y - 22, 5, { spread: 6, color: C.yellow });
    if (an) puff(S, ortVon(c), P_HELM, c.x, c.y - 26, 1, { vy: -20, life: 0.8 });
    ton(S, ortVon(c), an ? 'pop' : 'tap', { pitch: 1.1, volume: 0.7 });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Wer geht mit? Kinder nur mit Erwachsenem; wer zurückbleibt, ist nie ein Kind allein.
  function gruppe(S, c) {
    const wo = ortVon(c), st = stufe(c);
    if (st === 'baby') return null;
    const hier = [];
    for (const x of S.chars) if (x !== c && ortVon(x) === wo && x.mode !== 'travel') hier.push(x);   // Reisende gehen schon
    const ids = [c.id];
    if (KLEIN[st]) {
      let g = null;
      for (const x of hier) if (GROSS[stufe(x)] && frei(x)) { g = x; break; }
      if (!g) return null;
      ids.push(g.id);
    }
    if (GROSS[st]) {
      for (const x of hier) if (ids.length < 3 && KLEIN[stufe(x)] && stufe(x) !== 'baby' && frei(x) && ids.indexOf(x.id) < 0) ids.push(x.id);
    }
    let grossBleibt = false, kleinBleibt = false;
    for (const x of hier) {
      if (ids.indexOf(x.id) >= 0) continue;
      if (GROSS[stufe(x)]) grossBleibt = true;
      else if (KLEIN[stufe(x)]) kleinBleibt = true;
    }
    if (kleinBleibt && !grossBleibt) return null;
    return ids;
  }

  function stufenPose(st) {
    return st <= 1 ? POSE.schaufeln : st === 2 ? POSE.mauern : st === 3 ? POSE.haemmern : st === 4 ? POSE.streichen : POSE.jubeln;
  }

  // ---------------------------------------------------------------------------
  // Aktionen (eigene Handlungen ohne passendes Möbel, 02 §4.7)
  const actions = {
    // Von selbst zur Baustelle (Kern-Schalter „Figuren machen allein Ausflüge“; Entscheidung 15 setzt ihn künftig
    // zentral durch, die Abfrage hier schadet dann nicht), tagsüber, nicht bei Regen
    [HINGEHEN]: {
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 900,
      plan(S, c, ctx) {
        if (PS.Settings.get('kern', 'ausfluege') === false || imOrt(c)) return null;
        if (ctx.phase !== 'tag' || PS.Env.weather(S) === 'regen') return null;
        if (c.needs.fun > 75 || c.needs.hunger < 30 || c.needs.energy < 30) return null;
        const ids = gruppe(S, c);
        return ids ? { score: TUNE.ausflugScore + (75 - c.needs.fun) * 0.3, target: ids } : null;
      },
      run(S, c, plan) {
        const ids = Array.isArray(plan.target) && plan.target.length ? plan.target : [c.id];
        const ok = ids.length > 1 ? PS.Sim.travelGroup(S, ids, ORT, {}) : PS.Sim.Cmd.travel(S, c, ORT, {});
        if (ok) PS.Sim.say(c, 'excited', 2);
        return !!ok;
      },
    },
    // Mithelfen: auf den Mauern Ziegel holen und vermauern, sonst direkt am Haus arbeiten
    [MITHELFEN]: {
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 150, skill: 'basteln',
      plan(S, c, ctx) {
        if (!imOrt(c) || c.needs.hunger < 25 || c.needs.energy < 25) return null;
        let h = null;
        for (const o of ctx.objects) if (o.type === HAUS && !o.held) { h = o; break; }
        if (!h || hausState(h).stufe >= FERTIG) return null;
        return { score: TUNE.helfenScore + (h.state.stufe === 2 ? 8 : 0) + (100 - c.needs.fun) * 0.1, target: h.id };
      },
      run(S, c, plan) {
        const h = PS.Sim.findObj(S, plan.target);
        if (!h) return false;
        const user = !!plan.fromUser;
        if (hausState(h).stufe === 2) {
          const st = finde(S, ortVon(h), STAPEL);
          if (st) return !!PS.Sim.walkTo(S, c, stelle(st, 11), { action: MITHELFEN, schritt: 'holen', haus: h.id, fromUser: user });
        }
        const seite = c.x < h.x + 28 ? -5 : 61;
        return !!PS.Sim.walkTo(S, c, stelle(h, seite), { action: MITHELFEN, schritt: 'bauen', haus: h.id, fromUser: user });
      },
      arrive(S, c, goal) {
        const h = PS.Sim.findObj(S, goal.haus);
        if (!h) return;
        if (goal.schritt === 'holen') {
          PS.Sim.busy(S, c, { dur: 1.2, pose: POSE.tragen, action: MITHELFEN, data: { schritt: 'holen', haus: h.id } });
        } else {
          PS.Sim.busy(S, c, { dur: 2.4, pose: stufenPose(hausState(h).stufe), action: MITHELFEN, data: { schritt: 'bauen', haus: h.id } });
        }
      },
      done(S, c, data, interrupted) {
        if (interrupted || !data) return;
        const h = PS.Sim.findObj(S, data.haus);
        if (!h) return;
        if (data.schritt === 'holen') {
          if (!c.item) PS.Sim.give(S, c, ZIEGEL, {});   // trägt einen Ziegel (Hand-Ding), wenn der Kern das kann
          const seite = c.x < h.x + 28 ? -5 : 61;
          if (PS.Sim.walkTo(S, c, stelle(h, seite), { action: MITHELFEN, schritt: 'bauen', haus: h.id })) return;
        }
        if (c.item === ZIEGEL) PS.Sim.take(S, c);
        if (hausState(h).stufe === 2) steinDazu(S, h, c);
        else arbeit(S, h, 1, c);
        c.needs.fun = voll(c.needs.fun + 6);
      },
    },
    // Kinder schauen den Maschinen zu und jubeln (auch der Jubel beim fertigen Haus endet hier)
    [ZUSCHAUEN]: {
      band: 'wunsch', stages: ['kleinkind', 'kind'], cooldown: 200,
      plan(S, c, ctx) {
        if (!imOrt(c) || c.needs.fun > 85) return null;
        for (const o of ctx.objects) if (MASCHINE[o.type] && laeuft(S, o)) return { score: TUNE.zuschauScore, target: o.id };
        return null;
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        if (!o) return false;
        const dx = c.x < o.x ? -10 : PS.R.types[o.type].w + 10;
        return !!PS.Sim.walkTo(S, c, stelle(o, dx), { action: ZUSCHAUEN, obj: o.id, fromUser: !!plan.fromUser });
      },
      arrive(S, c, goal) {
        PS.Sim.busy(S, c, { dur: 2, pose: POSE.jubeln, action: ZUSCHAUEN, data: { obj: goal.obj } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        c.needs.fun = voll(c.needs.fun + (data && data.jubel ? 4 : 9));
        PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 1, quelle: ID });
        puff(S, ortVon(c), 'heart', c.x, c.y - 26, 1, { vy: -14 });
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Posen (Werkzeug als overlay an F.handR; höchstens 6 Rechtecke)
  const HOLZ = C.wood, METALL = C.grey, METALL_D = C.greyDark;
  const GELB = U.mix(C.yellow, C.orange, 0.3), KELLE = '#c9c3bb';
  function hand(F) { return F && F.handR ? F.handR : null; }
  // HD (plan/04 §6.4): Werkzeug als Bild pose.baustelle:<pose>.over (Pivot = Handpunkt, nach rechts gezeichnet,
  // gespiegelt bei Blick nach links); liefert die Hand nur, wenn die Rechtecke gezeichnet werden müssen.
  function werkzeug(k, c, F) {
    const h = hand(F);
    if (!h) return null;
    const name = 'pose.' + N(k) + '.over', Sp = PS.Sprites;
    return Sp && Sp.drawable(name) && PS.Art.spr(name, h.x, h.y, c.dir < 0) ? null : h;
  }
  const poses = {
    [POSE.baggern]: { sitting: true, face: 'happy', arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; } },
    [POSE.sitzbaggern]: { sitting: true, face: 'happy', arms(t) { const a = Math.floor(t * 2) % 2; return [a, a]; } },
    [POSE.schaufeln]: {
      face: 'happy', arms(t) { const a = Math.floor(t * 2) % 2; return [a, a]; },
      bob(t) { return Math.floor(t * 2) % 2; },
      overlay(S, c, F) {
        const h = werkzeug('schaufeln', c, F); if (!h) return;
        const A = PS.Art, x = Math.round(h.x), y = Math.round(h.y);
        A.R(x, y - 4, 1, 8, HOLZ); A.R(x - 1, y + 4, 3, 3, METALL); A.P(x - 1, y + 4, C.greyLight);
      },
    },
    [POSE.tragen]: {
      face: 'happy', arms() { return [1, 1]; },
      overlay(S, c, F) {
        if (c.item) return;
        const h = werkzeug('tragen', c, F); if (!h) return;
        const A = PS.Art, x = Math.round(h.x), y = Math.round(h.y);
        A.R(x - 4, y - 3, 6, 3, '#d9714f'); A.P(x - 4, y - 3, '#e89a80');
      },
    },
    [POSE.mauern]: {
      face: 'happy', arms(t) { return [0, Math.floor(t * 3) % 2]; },
      fx: { every: 1.2, run(S, c) { ton(S, ortVon(c), SND.ziegel, { pitch: U.rand(0.9, 1.1), volume: 0.5 }); } },
      overlay(S, c, F) {
        const h = werkzeug('mauern', c, F); if (!h) return;
        const A = PS.Art, x = Math.round(h.x), y = Math.round(h.y);
        A.R(x, y - 2, 1, 3, HOLZ); A.R(x - 1, y + 1, 4, 2, KELLE);
      },
    },
    [POSE.haemmern]: {
      face: 'happy', arms(t) { return [0, Math.floor(t * 4) % 2]; },
      fx: { every: 1.0, run(S, c) { ton(S, ortVon(c), SND.hammer, { pitch: U.rand(0.9, 1.1), volume: 0.5 }); } },
      overlay(S, c, F) {
        const h = werkzeug('haemmern', c, F); if (!h) return;
        const A = PS.Art, x = Math.round(h.x), y = Math.round(h.y);
        A.R(x, y - 4, 1, 5, HOLZ); A.R(x - 1, y - 5, 4, 2, METALL_D);
      },
    },
    [POSE.streichen]: {
      face: 'happy', arms(t) { return [0, Math.floor(t * 1.5) % 2]; },
      fx: { every: 1.6, run(S, c) { ton(S, ortVon(c), 'paint', { volume: 0.5 }); } },
      overlay(S, c, F) {
        const h = werkzeug('streichen', c, F); if (!h) return;
        const A = PS.Art, x = Math.round(h.x), y = Math.round(h.y);
        A.R(x, y - 3, 1, 4, HOLZ); A.R(x - 1, y - 6, 4, 3, C.white); A.R(x - 1, y - 6, 4, 1, C.blue);
      },
    },
    [POSE.steuern]: {
      face: 'happy', arms() { return [1, 1]; },
      overlay(S, c, F) {
        const h = werkzeug('steuern', c, F); if (!h) return;
        const A = PS.Art, x = Math.round(h.x), y = Math.round(h.y);
        A.R(x - 3, y - 1, 5, 4, GELB); A.R(x - 2, y - 4, 1, 3, METALL_D); A.P(x - 1, y, C.red);
      },
    },
    [POSE.schieben]: { face: 'happy', arms() { return [0, 0]; }, bob(t) { return Math.floor(t * 4) % 2; } },
    [POSE.jubeln]: { face: 'happy', arms() { return [1, 1]; }, bob(t) { return -Math.round(Math.abs(Math.sin(t * 9)) * 2); } },
    [POSE.winken]: { face: 'happy', arms(t) { return [0, 1 - (Math.floor(t * 3) % 2)]; } },
    [POSE.helm]: { face: 'happy', arms() { return [1, 1]; } },
  };

  // ---------------------------------------------------------------------------
  // Hand-Ding Ziegel: tragen, aufs Haus bringen (benutzen = einmauern, wenn ein Haus im Ort steht)
  const ZIEGEL_COL = '#d9714f', ZIEGEL_L = U.mix('#d9714f', C.white, 0.35);
  // HD: Bild item.baustelle:ziegel (Pivot = Handpunkt); draw zeichnet es selbst oder die Rechtecke (Rückfall)
  const ITEM_ZIEGEL = 'item.' + ZIEGEL;
  const items = {
    [ZIEGEL]: {
      sprite: ITEM_ZIEGEL,
      draw(x, y, dir) {
        const A = PS.Art;
        if (PS.Sprites && PS.Sprites.drawable(ITEM_ZIEGEL) && A.spr(ITEM_ZIEGEL, x, y, dir < 0)) return;
        x = Math.round(x); y = Math.round(y);
        A.R(x - 2, y - 3, 5, 3, ZIEGEL_COL); A.P(x - 2, y - 3, ZIEGEL_L);
      },
      use: { ads: { fun: 6 }, dur: 2, pose: POSE.mauern, consume: true },
      wert: 0, skill: 'basteln', objType: ZIEGEL,
      stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
    },
  };

  // ---------------------------------------------------------------------------
  // Töne (Spitzen nach 03 §4.2; nichts erschreckt: weiches Brummen, leise Piepser)
  const sounds = {
    // Bagger: weiches Motorbrummen, schwillt kurz an
    [SND.rumble](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'lowpass', f: 300 * p, q: 0.7, a: 0.08, h: 0.35, r: 0.3, v: 0.34 * v, trem: [7, 0.35] });
      return A.T(c, d, t, { w: 'triangle', f: 104 * p, f2: 120 * p, gl: 0.5, a: 0.06, h: 0.3, r: 0.3, v: 0.14 * v, lp: 600 });
    },
    // Schaufel im Sand
    [SND.scoop](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'bandpass', f: 900 * p, q: 0.9, a: 0.01, h: 0.06, r: 0.18, v: 0.42 * v });
    },
    // Kran: Seilwinde surrt
    [SND.kran](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'bandpass', f: 640 * p, q: 3, a: 0.08, h: 0.5, r: 0.3, v: 0.3 * v, trem: [12, 0.3] });
      return A.T(c, d, t, { w: 'triangle', f: 220 * p, f2: 262 * p, gl: 0.7, a: 0.06, h: 0.5, r: 0.3, v: 0.1 * v, lp: 1200 });
    },
    // Betonmischer: rumpelnde Trommel, dann ein weiches Blubb
    [SND.mischer](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'lowpass', f: 480 * p, q: 0.8, a: 0.1, h: 0.4, r: 0.3, v: 0.4 * v, trem: [5, 0.6] });
      return A.T(c, d, t + 0.35, { f: 300 * p, f2: 170 * p, gl: 0.1, a: 0.004, h: 0.02, r: 0.12, v: 0.16 * v });
    },
    // Kipper: zwei leise Rückwärts-Piepser (Sinus, kein Alarm)
    [SND.piep](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 880 * p, a: 0.006, h: 0.07, r: 0.05, v: 0.09 * v });
      return A.T(c, d, t + 0.26, { f: 880 * p, a: 0.006, h: 0.07, r: 0.05, v: 0.09 * v });
    },
    // Kies rieselt
    [SND.kies](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'bandpass', f: 2000 * p, q: 0.6, a: 0.05, h: 0.4, r: 0.35, v: 0.3 * v, trem: [18, 0.4] });
    },
    // Ziegel klackt auf die Mauer (Holzklang)
    [SND.ziegel](A, c, d, t, p, v) {
      A.T(c, d, t, { w: 'triangle', f: 700 * p, f2: 520 * p, gl: 0.03, a: 0.002, h: 0.01, r: 0.06, v: 0.2 * v });
      return A.T(c, d, t + 0.09, { w: 'triangle', f: 620 * p, f2: 460 * p, gl: 0.03, a: 0.002, h: 0.01, r: 0.06, v: 0.15 * v });
    },
    // Hammer: drei weiche Tocks
    [SND.hammer](A, c, d, t, p, v) {
      let e = t;
      for (let i = 0; i < 3; i++) e = A.T(c, d, t + i * 0.18, { w: 'triangle', f: 880 * p, f2: 600 * p, gl: 0.03, a: 0.002, h: 0.005, r: 0.05, v: 0.16 * v });
      return e;
    },
    // Bauarbeiter: zwei freundliche Silben (keine Wörter)
    [SND.hallo](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 330 * p, f2: 420 * p, gl: 0.12, a: 0.02, h: 0.06, r: 0.08, v: 0.18 * v, vib: [6, 6] });
      return A.T(c, d, t + 0.2, { f: 420 * p, f2: 350 * p, gl: 0.16, a: 0.02, h: 0.08, r: 0.12, v: 0.16 * v, vib: [6, 6] });
    },
    // Haus fertig: kleines Glockenspiel aus der C-Dur-Pentatonik (C E G C)
    [SND.fertig](A, c, d, t, p, v) {
      const f = [523, 659, 784, 1047];
      let e = t;
      for (let i = 0; i < 4; i++) {
        A.T(c, d, t + i * 0.13, { f: f[i] * 2 * p, a: 0.003, r: 0.2, v: 0.035 * v });
        e = A.T(c, d, t + i * 0.13, { f: f[i] * p, a: 0.004, r: i === 3 ? 0.7 : 0.35, v: 0.12 * v });
      }
      return e;
    },
    // Bauzaun rasselt leise
    [SND.tor](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'bandpass', f: 1800 * p, q: 1.2, a: 0.005, h: 0.12, r: 0.15, v: 0.32 * v, trem: [22, 0.6] });
    },
  };

  const ambients = {
    [N('baustelle')]: { day: [['bird', 2], [SND.hammer, 1], [SND.ziegel, 1]], night: [['cricket', 1]], gap: [5, 14] },
  };

  // ---------------------------------------------------------------------------
  // Partikel (plan/04 §5.7): Bilder p.baustelle:<name> (der Kern zeichnet sie mittig auf den Punkt); Farbspritzer
  // je Hausfarbe p.baustelle:farbe.<0-5> (Index aus p.color, sonst 1 = blau), ohne Bild als Rechteck.
  // Symbole: 7×7-Karten bleiben Rückfall, A.icon nimmt icon.baustelle:helm / icon.baustelle:ziegel aus dem Blatt.
  const particles = {
    [P_STAUB]: 'p.' + P_STAUB,
    [P_KIES]: 'p.' + P_KIES,
    [P_ZIEGEL]: 'p.' + P_ZIEGEL,
    [P_FARBE](A, p, x, y) {
      const i = FARBEN.indexOf(p.color), name = 'p.' + P_FARBE + '.' + (i >= 0 ? i : 1);
      if (!(PS.Sprites && PS.Sprites.drawable(name) && A.spr(name, x, y, false, 'oben'))) A.R(x, y, 1, 2, p.color || C.blue);
    },
    [P_HELM]: 'p.' + P_HELM,
  };
  const icons = {
    // Bauhelm (Ortsleiste, Miteinander-Rad, Wunschzettel)
    [N('helm')]: {
      rows: ['.......', '..yyy..', '.ywyyy.', '.yyyyy.', 'yyyyyyy', 'ooooooo', '.......'],
      pal: { y: GELB, w: '#fff3b0', o: C.orange },
    },
    // Ziegelmauer
    [N('ziegel')]: {
      rows: ['rrr.rrr', 'rrr.rrr', '.......', 'r.rrr.r', 'r.rrr.r', '.......', 'rrr.rrr'],
      pal: { r: ZIEGEL_COL },
    },
  };

  // ---------------------------------------------------------------------------
  // 1× je Spielsekunde: Helme auf, Kran-Hübe abschließen, Ziegel auf dem Haus, Maschinen leben, Rundumlicht
  function tickSlow(S) {
    for (const c of S.chars) if (imOrt(c) && !hatHelm(c) && c.mode !== 'travel') helmAuf(S, c, true);
    const auto = PS.Settings.get(ID, 'maschinen') !== false;
    let ziegel = 0, stapel = null;
    for (const o of S.objects) {
      if (o.type === ZIEGEL && ortVon(o) === ORT) ziegel++;
      else if (o.type === STAPEL && ortVon(o) === ORT && !o.held) stapel = o;
    }
    // Nachschub: Wurde ein Ziegel einer Figur gegeben und vermauert, liegt bald ein neuer an der Palette
    if (stapel && ziegel < 2 && U.chance(0.1)) {
      const z = PS.World.addObject(S, { type: ZIEGEL, loc: ORT, level: stapel.level || 0, x: Math.max(0, stapel.x - 12 * (ziegel + 1)) });
      if (z) {
        z.state.hx = z.x;
        const r = rechteck(z);
        puff(S, ORT, 'sparkle', r.cx, r.y, 4, { spread: 4 });
      }
    }
    for (const o of S.objects) {
      if (o.type === KRAN && o.state._lift && !laeuft(S, o)) kranAbladen(S, o);
      else if (o.type === ZIEGEL && ortVon(o) === ORT && typeof o.state.hx === 'number' && o.state.hx >= 0 && Math.abs(o.x - o.state.hx) > 4) ziegelPruefen(S, o);
      else if (auto && MASCHINE[o.type] && ortVon(o) === ORT && !laeuft(S, o) && U.chance(TUNE.autoChance)) {
        maschineAn(S, o, o.type === KRAN ? 4.2 : 2.6);      // die Bauleute arbeiten: nur Bewegung, keine Punkte
      }
    }
    markiere(S);
  }

  // Aufstellung: Varianten der Bauarbeiter, Heimplatz der Ziegel, Rundumlicht (newGame / added / loaded)
  function einrichten(S) {
    let v = 0;
    for (const o of S.objects) {
      if (!o.state) continue;
      if (o.type === ARBEITER && !(typeof o.state.variant === 'number' && o.state.variant >= 0)) o.state.variant = v++ % 3;
      if (o.type === ZIEGEL && !(typeof o.state.hx === 'number' && o.state.hx >= 0)) o.state.hx = o.x;
      if (o.type === HAUS) hausState(o);
    }
    markiere(S);
  }

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Baustelle', canDisable: true,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['baustelle:rundum'],
    requires: ['grundhaus'], optional: ['geld', 'gefuehle', 'charakter', 'wetter'],

    items, actions, poses, sounds, ambients, particles, icons,

    on: {
      // Neuer Tag: das Haus wächst eine Stufe; ein fertiges Haus zieht nach einem Tag in die Häuserreihe
      dayStart(e) {
        const S = e.S, tag = typeof e.day === 'number' ? e.day : (S.day || 0);
        for (const o of S.objects) {
          if (o.type === LATERNE) o.state.on = false;
          if (o.type !== HAUS) continue;
          const s = hausState(o);
          if (s.stufe >= FERTIG) { if (tag - s.fertigAm >= 2) neuesHaus(S, o); }
          else naechsteStufe(S, o, null, true);
        }
      },
      nightStart(e) { for (const o of e.S.objects) if (o.type === LATERNE) o.state.on = true; },
      // Ankommen: Helm und Weste auf, Freude
      locationEnter(e) {
        const c = e.e;
        if (e.to !== ORT || !c || !c.needs) return;
        helmAuf(e.S, c, true);
        PS.Feelings.cause(e.S, c, 'aufgeregt', { staerke: 1, quelle: ID });
        if (sichtbar(e.S, ORT)) PS.Sim.say(c, 'happy', 2);
      },
      // Gehen: Helm und Weste bleiben auf der Baustelle
      locationLeave(e) {
        const c = e.e;
        if (e.from === ORT && c && c.needs && hatHelm(c)) figur(c).helm = false;
      },
      // Ein Ziegel wurde verschoben (Kind hat ihn gezogen): liegt er auf dem Haus?
      objectMoved(e) { if (e.o && e.o.type === ZIEGEL) ziegelPruefen(e.S, e.o); },
      // Hand-Ding Ziegel benutzt: einmauern, wenn ein Haus im Ort steht
      itemUsed(e) {
        if (e.item !== ZIEGEL || !e.c) return;
        const h = haus(e.S, ortVon(e.c));
        if (h) steinDazu(e.S, h, e.c);
      },
    },

    tickSlow,
    newGame: einrichten, added: einrichten, loaded: einrichten,

    ui: {
      settings: {
        muenzen: { label: 'Münzen, wenn ein Haus fertig ist', type: 'toggle', default: true },
        maschinen: { label: 'Baustellen-Maschinen arbeiten von selbst', type: 'toggle', default: true },
      },
    },

    save: { sanitize(d) { return sanitize(d); } },

    api: {
      ORT, STUFEN, BEDARF, FARBEN, FERTIG, NOETIG, SND, POSE, P_STAUB, P_KIES, P_ZIEGEL, P_FARBE, P_HELM,
      haus, arbeit, steinDazu, neuesHaus, naechsteStufe, helmAuf, hatHelm, ziegelPruefen, kranAbladen,
      maschineAn, laeuft, daten, imOrt, markiere, hausState, rechteck, puff, ton, stufenPose,
    },
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
