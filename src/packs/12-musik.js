// Pack „Musik & Tanz“ (musik, 01 §3 Block 23, Welle 2).
// Tut: Instrumente zum Klimpern (Xylophon, Klavier, Trommel, Gitarre, Mikrofon, Rasseln), Discokugel mit
//   langsam wandernden Lichtpunkten und ein Tanzteppich.
//   - Ohne Figur ist jedes Instrument sofort spielbar: 8 Töne in C-Dur-Pentatonik (03 §4.5). Kennt der Kern
//     die Tipp-Stelle (r.tx), wählt sie den Ton, sonst klingt bei jedem Tippen der nächste (Durchwechseln).
//   - Mit Figur spielt sie ein eigenes kurzes Motiv; ab 2 und 4 Sternen Können „musik“ wird es länger.
//   - Ab zwei Spielenden im selben Ort setzt das Radio als Begleitung ein (Elternschalter), Zuschauer kommen
//     dazu und klatschen. Läuft Musik (Radio, Discokugel, Band), tanzen Figuren auf dem Teppich mit.
//   - Stopptanz: Radio antippen (aus) → alle Tanzenden erstarren; wieder an → sie tanzen kichernd weiter.
//   - Miteinander-Rad: „tanzen“ (zu zweit) und „Ständchen“ (singt für jemanden).
// Bietet: Ereignisse 'musik:konzert' {S, loc, spieler} und 'musik:stopptanz' {S, loc, an, n};
//   api: istInstrument(o), spielt(S, c), tanzt(S, c), stopptanz(S, loc, an), ton(S, o, i), motivLaenge(S, c).
// Nutzt: objectTapped (Radio, Tag 'radio'), use.start/end/fx/appeal, PS.Sim.walkTo/busy/sfx/puff/say/findObj,
//   PS.Sim.Cmd.tapObj (Radio für die Band einschalten), PS.Loc.of, PS.Skills.level ('musik'),
//   PS.Feelings.cause ('inspiriert', 'verspielt'), PS.Life.bump, PS.Settings, PS.World.hasTag; Preise über
//   catalog.price (ohne geld oder mit „Geld aus“ gratis). Keine optional-Packs nötig.
// Kern-Wünsche (offen, mit Rückfall): Tipp-Stelle im tap (r.tx/r.ty), fx der Pose auch bei busy ohne Objekt,
//   Freeze-Zeit in der Pose (arms bekommt S). Discokugel im Wohnzimmer erst, wenn ifFree Decke nur gegen
//   Decke prüft (K3).
// Stil: Farben aus PS.C bzw. gemischt, Umriss C.ink, höchstens ~40 Rechtecke je Ding, kein Text.
// HD (plan/04 H2 Teil 2): Bilder in musik/art/musik.json (Generator musik/art-src/musik.mjs). Jeder Typ hat sprite
//   (Zustand → Frame, SPR) und spriteStates; Posen-Zusätze, Rassel in der Hand und Notenpartikel zeichnen ihr Bild
//   über A.spr, Symbole kommen über icon.musik:*. Die draw-Funktionen und Rechteck-Zweige bleiben als Rückfall (H3
//   löscht sie). Code bleibt: drawLichter (wandernde Lichtpunkte, Teppich-Schein über der Nacht, jetzt R2).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'musik';
  const n = (k) => ID + ':' + k;

  // Typen
  const XYLO = n('xylophon'), KLAVIER = n('klavier'), TROMMEL = n('trommel'), GITARRE = n('gitarre');
  const MIKRO = n('mikrofon'), KUGEL = n('discokugel'), TEPPICH = n('tanzteppich'), RASSEL = n('rassel');
  // Posen
  const P_KLIMPERN = n('klimpern'), P_KLAVIER = n('klavierspielen'), P_TROMMELN = n('trommeln');
  const P_GITARRE = n('gitarrespielen'), P_SINGEN = n('singen'), P_TANZEN = n('tanzen');
  const P_KLATSCHEN = n('klatschen'), P_RASSELN = n('rasseln');
  // Aktionen
  const A_MITTANZEN = n('mittanzen'), A_ZUHOEREN = n('zuhoeren'), A_TANZEN = n('tanzen'), A_STAENDCHEN = n('staendchen');
  // Klänge (03 §4.3: englisch, thema_ding)
  const K_XYLO = n('music_xylo'), K_KLAVIER = n('music_piano'), K_TROMMEL = n('music_drum'), K_TACK = n('music_rim');
  const K_GITARRE = n('music_guitar'), K_KLATSCH = n('music_clap'), K_ECHO = n('music_echo'), K_DISCO = n('music_disco');
  const K_FELD = n('music_pad'), K_STOPP = n('music_freeze'), K_RASSEL = n('music_shaker');
  // Partikel, Symbole
  const T_NOTE = n('ton'), I_NOTE = n('note'), I_TANZ = n('tanz');

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const GROSS = ['kind', 'teen', 'erwachsen', 'senior'];

  // C-Dur-Pentatonik C5 D5 E5 G5 A5 C6 D6 E6 als Faktor auf den Grundton der Klänge
  const PITCH = [0, 2, 4, 7, 9, 12, 14, 16].map((s) => Math.pow(2, s / 12));
  // Durchwechseln ohne Tipp-Stelle: einmal hoch, einmal runter
  const LAUF = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1];
  // Eigene kurze Motive (Indizes in PITCH). Länge 4 / 6 / 8 je nach Können, danach eine Pause.
  const MOTIVE = [
    [0, 2, 3, 4, 3, 2, 1, 0],
    [4, 3, 4, 5, 4, 2, 3, 2],
    [2, 1, 0, 2, 3, 3, 1, 0],
    [5, 4, 3, 4, 2, 3, 1, 0],
    [0, 3, 2, 4, 3, 5, 4, 3],
    [3, 5, 6, 5, 4, 3, 2, 0],
  ];

  // Farben (einmal gemischt, nicht pro Bild)
  const mix = U.mix;
  const BAR = [C.red, C.orange, C.yellow, C.green, C.teal, C.blue, C.purple, C.pink];
  const BAR_H = BAR.map((c) => mix(c, C.white, 0.45));
  const BAR_D = BAR.map((c) => mix(c, C.ink, 0.3));
  const RED_H = mix(C.red, C.white, 0.35), RED_D = mix(C.red, C.ink, 0.3);
  const FELL = '#f6efe0';
  const GIT = mix(C.orange, C.wood, 0.5), GIT_H = mix(GIT, C.white, 0.35), GIT_D = mix(GIT, C.ink, 0.3);
  const LOCH = mix(C.ink, C.wood, 0.25);
  const SILBER = mix(C.greyLight, C.white, 0.4), SILBER_D = C.grey;
  const LICHT = [C.pink, C.yellow, C.teal, C.purple, C.lightWarm];
  const FELD = [C.pink, C.yellow, C.teal, C.purple].map((c) => mix(c, C.greyLight, 0.45));
  const FELD_HELL = [C.pink, C.yellow, C.teal, C.purple].map((c) => mix(c, C.white, 0.25));
  // Arme [links, rechts] fest vorberechnet (keine Listen pro Bild)
  const ARMS = [[0, 0], [1, 0], [0, 1], [1, 1]];

  // ---------------------------------------------------------------------------
  // Hilfen
  const ort = (e) => (e && e.loc ? e.loc : PS.Loc.home);
  const rect = (o) => PS.Loc.of(o).objRect(o);
  const zeit = (S) => PS.Sim.gameNow(S);
  const istRadio = (o) => PS.World.hasTag(o, 'radio');
  const spass = (S, c, d) => { if (typeof c.needs.fun === 'number') PS.Sim.setNeed(S, c, 'fun', c.needs.fun + d); };
  const istInstrument = (o) => !!(o && INSTR[o.type]);
  function hashId(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
    return h;
  }
  function tune() { const d = PS.Packs.def(ID); return (d && d.tune) || TUNE; }

  // Pack-Daten (S.ext[ID], vom Kern über save.sanitize angelegt)
  const daten = (S) => S.ext[ID] || (S.ext[ID] = sanitize());
  function sanitize(d) {
    d = d && typeof d === 'object' ? d : {};
    const zahl = (v) => { const x = Number(v); return isFinite(x) ? U.clamp(Math.floor(x), 0, 1e7) : 0; };
    return { lieder: zahl(d.lieder), konzerte: zahl(d.konzerte), radio: typeof d.radio === 'string' ? d.radio.slice(0, 80) : null };
  }

  // Laufzeitdaten einer Figur (nie gespeichert)
  function mus(c) {
    return c._musik || (c._musik = { pos: 0, motiv: 0, spielt: false, tanzt: false, hoert: false, bis: 0, stoppBis: 0 });
  }
  const spielt = (S, c) => !!(c._musik && c._musik.spielt);
  const tanzt = (S, c) => !!(c._musik && c._musik.tanzt);
  // Erstarrt (Stopptanz)? Gemessen in c.anim, weil die Pose nur (t, c) bekommt
  function gefroren(c) {
    const m = c._musik;
    return !!(m && m.stoppBis > 0 && m.stoppBis > (typeof c.anim === 'number' ? c.anim : 0));
  }

  // Höchstens 8 Töne je halbe Sekunde (01: „höchstens 8 Töne gleichzeitig“)
  function notenFrei(S) {
    if (!(S._musikT0 <= S.time && S.time - S._musikT0 < 0.5)) { S._musikT0 = S.time; S._musikN = 0; }
    if (S._musikN >= 8) return false;
    S._musikN++;
    return true;
  }

  // Einen Ton auf einem Ding: Klang, bunte Note, Stab/Taste leuchtet kurz
  function ton(S, o, i, klang, vol, pitch) {
    i = U.clamp(i | 0, 0, 7);
    const s = o.state;
    s._ton = i;
    s._hitT = S.time;
    if (!PS.Sim.isVisible(S, o.loc) || !notenFrei(S)) return false;
    PS.Sim.sfx(klang || K_XYLO, { pitch: pitch || PITCH[i], volume: vol == null ? 0.8 : vol, at: o });
    const r = rect(o);
    PS.Sim.puff(S, o.loc, T_NOTE, r.x + r.w / 2, r.y - 2, 1, { color: BAR[i], vy: -18, life: 1.4, spread: 4 });
    return true;
  }

  // Welcher Ton beim Antippen? Tipp-Stelle (Kern-Wunsch r.tx), sonst der nächste im Lauf
  function zone(o, r) {
    if (r && typeof r.tx === 'number' && r.w > 0) return U.clamp(Math.floor(((r.tx - r.x) / r.w) * 8), 0, 7);
    const s = o.state;
    const k = (((s.ton | 0) % LAUF.length) + LAUF.length) % LAUF.length;
    s.ton = (k + 1) % LAUF.length;
    return LAUF[k];
  }

  // ---------------------------------------------------------------------------
  // Spielen mit Figur: Motiv Schritt für Schritt (use.fx alle 0,6 s ≈ Viertel bei 100 BPM)
  function motivLaenge(S, c) {
    const lv = PS.Skills.level(S, c, 'musik') | 0;
    return lv >= 4 ? 8 : lv >= 2 ? 6 : 4;
  }

  function spielBeginn(S, c, o) {
    const m = mus(c);
    m.spielt = true;
    m.pos = 0;
    m.bis = zeit(S) + 30;
    m.motiv = (daten(S).lieder + hashId(c.id) + hashId(o.id)) % MOTIVE.length;
    o.state._spieler = (o.state._spieler | 0) + 1;
  }

  function spielEnde(S, c, o, interrupted) {
    const m = mus(c);
    m.spielt = false;
    o.state._spieler = Math.max(0, (o.state._spieler | 0) - 1);
    if (interrupted) return;
    PS.Feelings.cause(S, c, 'inspiriert', { staerke: 2, quelle: ID });
    if (PS.Sim.isVisible(S, c.loc)) PS.Sim.puff(S, c.loc, 'star', c.x, c.y - 26, 2, { vy: -14 });
  }

  function schritt(S, c, o) {
    const m = mus(c);
    if (gefroren(c)) return;
    const len = motivLaenge(S, c);
    const pos = m.pos % (len + 1);
    m.pos++;
    if (pos === len) return motivFertig(S, c, o);
    const i = MOTIVE[m.motiv % MOTIVE.length][pos];
    const inst = INSTR[o.type];
    if (!inst) return;
    if (inst.sing) {
      o.state._hitT = S.time;
      o.state._ton = i;
      if (!PS.Sim.isVisible(S, c.loc)) return;
      if (pos % 2 === 0) PS.Sim.say(c, 'happy', 2);
      PS.Sim.puff(S, c.loc, T_NOTE, c.x + 4, c.y - 28, 1, { color: BAR[i], vy: -16, life: 1.4 });
    } else if (inst.drum) {
      ton(S, o, i, i % 2 ? K_TACK : K_TROMMEL, 0.7, i % 2 ? 1 : 0.95 + (i % 3) * 0.05);
    } else {
      ton(S, o, i, inst.klang, 0.75);
    }
  }

  function motivFertig(S, c, o) {
    const d = daten(S), m = mus(c);
    d.lieder++;
    m.motiv = (m.motiv + 1) % MOTIVE.length;
    if (!PS.Sim.isVisible(S, c.loc)) return;
    // Zuhörer klatschen nach jedem Motiv
    for (const b of S.chars) {
      if (b !== c && b._musik && b._musik.hoert && ort(b) === ort(c)) {
        PS.Sim.sfx(K_KLATSCH, { volume: 0.6, at: b });
        break;
      }
    }
    if (d.lieder % 10 === 0) PS.Sim.puff(S, c.loc, 'sparkle', c.x, c.y - 24, 8, { spread: 10, color: C.yellow });
  }

  // ---------------------------------------------------------------------------
  // Tanzen (Teppich, Mittanzen, Rad) und Stopptanz
  function tanzBeginn(S, c) {
    const m = mus(c);
    m.tanzt = true;
    m.stoppBis = 0;
    m.bis = zeit(S) + 30;
  }
  function tanzEnde(S, c, interrupted, mehr) {
    const m = mus(c);
    m.tanzt = false;
    m.stoppBis = 0;
    if (interrupted) return;
    if (mehr) spass(S, c, mehr);
    PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
    if (PS.Sim.isVisible(S, c.loc)) PS.Sim.puff(S, c.loc, 'star', c.x, c.y - 24, 2, { vy: -14 });
  }

  /** Stopptanz: an = true → alle Tanzenden im Ort erstarren, false → weiter. @returns {number} Betroffene */
  function stopptanz(S, loc, an) {
    let k = 0;
    for (const c of S.chars) {
      if (ort(c) !== loc || !tanzt(S, c)) continue;
      const m = mus(c);
      if (an) {
        m.stoppBis = (typeof c.anim === 'number' ? c.anim : 0) + 8;   // höchstens 8 s, dann tanzen sie weiter
        k++;
      } else if (m.stoppBis > 0) {
        m.stoppBis = 0;
        k++;
        if (PS.Sim.isVisible(S, loc)) {
          PS.Sim.say(c, 'happy', 2);
          PS.Sim.puff(S, c.loc, 'star', c.x, c.y - 24, 2, { vy: -16 });
        }
      }
    }
    if (k && an) PS.Sim.sfx(K_STOPP, { volume: 0.8, at: loc });
    if (k) PS.emit(ID + ':stopptanz', { S, loc, an: !!an, n: k });
    return k;
  }

  // Läuft im Ort Musik? (Radio an, Discokugel an, jemand spielt). Tanzen allein zählt nicht, sonst hielten
  // sich Tanzende gegenseitig ewig auf dem Teppich.
  function musikImOrt(S, loc, objs, chars) {
    let p = 0;
    for (const o of objs || S.objects) {
      if (o.held || !o.state.on || ort(o) !== loc) continue;
      if (o.type === KUGEL || istRadio(o)) p++;
    }
    for (const b of chars || S.chars) if (ort(b) === loc && spielt(S, b)) p++;
    return p;
  }

  // Radio für die Band selbst antippen, ohne Stopptanz auszulösen
  let selbst = false;
  function radioTippen(S, o) {
    selbst = true;
    try { PS.Sim.Cmd.tapObj(S, o); } finally { selbst = false; }
  }

  function bandStart(S, loc, ids) {
    const d = daten(S);
    d.konzerte++;
    if (PS.Settings.get(ID, 'begleitung') !== false && !d.radio) {
      let radio = null, an = false;
      for (const o of S.objects) {
        if (o.held || ort(o) !== loc || !istRadio(o)) continue;
        if (o.state.on) an = true;
        else if (!radio) radio = o;
      }
      if (radio && !an) { radioTippen(S, radio); d.radio = radio.id; }
    }
    if (PS.Sim.isVisible(S, loc)) {
      for (const c of S.chars) if (ids.indexOf(c.id) >= 0) PS.Sim.puff(S, c.loc, 'sparkle', c.x, c.y - 26, 4, { spread: 6, color: C.yellow });
    }
    PS.emit(ID + ':konzert', { S, loc, spieler: ids });
  }

  function bandEnde(S, loc) {
    const d = daten(S);
    if (!d.radio) return;
    const o = PS.Sim.findObj(S, d.radio);
    d.radio = null;
    if (o && o.state.on && ort(o) === loc) radioTippen(S, o);
  }

  // ---------------------------------------------------------------------------
  // Antippen
  function tapXylo(S, o, r) { ton(S, o, zone(o, r), K_XYLO, 0.8); }
  function tapKlavier(S, o, r) { ton(S, o, zone(o, r), K_KLAVIER, 0.8); }
  function tapTrommel(S, o, r) {
    // Mitte = bumm, Rand = tack; ohne Tipp-Stelle: bumm, tack, tack, …
    let rand;
    if (r && typeof r.tx === 'number') rand = Math.abs(r.tx - (r.x + r.w / 2)) > r.w * 0.3;
    else { o.state.ton = ((o.state.ton | 0) + 1) % 3; rand = o.state.ton !== 1; }
    o.state.wiggle = 0.5;
    ton(S, o, rand ? 1 : 0, rand ? K_TACK : K_TROMMEL, 0.8, rand ? U.rand(0.95, 1.05) : U.rand(0.92, 1.02));
  }
  function tapGitarre(S, o, r) {
    o.state.wiggle = 0.4;
    ton(S, o, zone(o, r), K_GITARRE, 0.8);
  }
  function tapMikro(S, o) {
    o.state.wiggle = 0.6;
    o.state._hitT = S.time;
    if (!PS.Sim.isVisible(S, o.loc)) return;
    PS.Sim.sfx(K_ECHO, { pitch: U.rand(0.9, 1.15), volume: 0.8, at: o });
    const r = rect(o);
    PS.Sim.puff(S, o.loc, T_NOTE, r.x + r.w / 2, r.y - 2, 2, { color: BAR[U.randi(0, 7)], vy: -16, life: 1.4, spread: 5 });
  }
  function tapKugel(S, o) {
    const s = o.state;
    s.on = !s.on;
    if (!PS.Sim.isVisible(S, o.loc)) return;
    PS.Sim.sfx(s.on ? K_DISCO : 'lamp', { volume: 0.8, at: o });
    const r = rect(o);
    if (s.on) PS.Sim.puff(S, o.loc, 'sparkle', r.x + r.w / 2, r.y + r.h, 6, { spread: 8, vy: 10, color: LICHT[U.randi(0, 4)] });
  }
  function tapTeppich(S, o) {
    const s = o.state;
    const k = ((s.ton | 0) + 1) % 4;
    s.ton = k;
    s._feld = k;
    s._hitT = S.time;
    if (!PS.Sim.isVisible(S, o.loc) || !notenFrei(S)) return;
    PS.Sim.sfx(K_FELD, { pitch: PITCH[k * 2], volume: 0.8, at: o });
    const r = rect(o);
    PS.Sim.puff(S, o.loc, 'sparkle', r.x + 4 + k * 7, r.y, 3, { spread: 3, vy: -12, color: LICHT[k] });
  }
  function tapRassel(S, o) {
    o.state.wiggle = 1;
    if (!PS.Sim.isVisible(S, o.loc)) return;
    PS.Sim.sfx(K_RASSEL, { pitch: U.rand(0.9, 1.1), volume: 0.7, at: o });
    const r = rect(o);
    PS.Sim.puff(S, o.loc, 'sparkle', r.x + r.w / 2, r.y, 3, { spread: 5, vy: -14, color: C.yellow });
  }

  // ---------------------------------------------------------------------------
  // Zeichnen. draw(x, y, w, h, s, S, o, night); Zufall nie, Farben vorberechnet.
  const frisch = (S, s, dauer) => S.time - s._hitT < dauer;   // _hitT fehlt → NaN → false

  function drawXylo(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    const an = frisch(S, s, 0.3) ? s._ton | 0 : -1;
    for (let i = 0; i < 8; i++) { const off = Math.floor(i / 3); R(x + i * 2, y + off, 4, 7 - off, C.ink); }
    for (let i = 0; i < 8; i++) {
      const off = Math.floor(i / 3), bx = x + 1 + i * 2, d = i === an ? 1 : 0;
      const ty = y + 1 + off + d, bh = 6 - off - d;
      R(bx, ty, 2, bh, d ? BAR_H[i] : BAR[i]);
      R(bx + 1, ty + 1, 1, bh - 1, d ? BAR[i] : BAR_D[i]);
      P(bx, ty, d ? C.white : BAR_H[i]);
    }
    R(x, y + 7, w, 1, C.woodDark);
    R(x + 1, y + 8, 2, 1, C.wood); R(x + w - 3, y + 8, 2, 1, C.wood);
    R(x + 1, y + 9, 2, 1, C.ink); R(x + w - 3, y + 9, 2, 1, C.ink);
  }

  const SCHWARZ = [0, 1, 3, 4, 5, 7, 8, 10, 11, 12];
  function drawKlavier(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P, box = A.box;
    box(x + 1, y, w - 2, 15, C.wood);
    R(x + 2, y + 1, w - 4, 1, C.woodLight);
    R(x + w - 3, y + 2, 1, 12, C.woodDark);
    R(x + 8, y + 4, 14, 7, C.woodDark);                       // Notenhalter
    R(x + 9, y + 5, 12, 5, C.white);                          // Notenblatt (nur Punkte, kein Text)
    for (let k = 0; k < 4; k++) P(x + 10 + k * 3, y + 6 + (k % 2) * 2, C.inkSoft);
    R(x, y + 14, w, 5, C.ink);                                // Tastatur
    R(x + 1, y + 15, w - 2, 3, C.white);
    for (let k = 0; k < SCHWARZ.length; k++) R(x + 2 + SCHWARZ[k] * 2, y + 15, 1, 2, C.ink);
    if (frisch(S, s, 0.3)) {
      const i = s._ton | 0, kk = Math.round((i * 13) / 7);
      R(x + 1 + kk * 2, y + 16, 2, 2, BAR_H[i]);
    }
    box(x + 1, y + 18, w - 2, 5, C.wood);                     // Unterteil
    R(x + 4, y + 19, w - 8, 2, C.woodDark);
    R(x + 2, y + 23, 3, 1, C.ink); R(x + w - 5, y + 23, 3, 1, C.ink);
    R(x + 10, y + 18, 10, 2, C.red); R(x + 10, y + 18, 10, 1, RED_H);   // Hocker
    R(x + 11, y + 20, 1, 4, C.woodDark); R(x + 18, y + 20, 1, 4, C.woodDark);
  }

  function drawTrommel(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    const hit = frisch(S, s, 0.25);
    R(x, y + 3, w, h - 3, C.ink);
    R(x + 1, y + 4, w - 2, h - 5, C.red);
    R(x + 1, y + 4, w - 2, 1, RED_H);
    R(x + w - 2, y + 5, 1, h - 7, RED_D);
    R(x + 1, y + h - 2, w - 2, 1, C.yellow);
    for (let k = 0; k < 4; k++) P(x + 2 + k * 2, y + 5 + (k % 2) * 2, C.yellow);
    R(x, y, w, 4, C.ink);                                     // Fell
    R(x + 1, y + 1, w - 2, 2, hit ? C.white : FELL);
    P(x + 2, y + 1, C.white);
    if (hit) { P(x + 3, y - 1, C.yellow); P(x + w - 4, y - 1, C.yellow); }
  }

  function drawGitarre(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    R(x + 1, y + h - 4, 1, 4, C.greyDark); R(x + w - 2, y + h - 4, 1, 4, C.greyDark);   // Ständer
    R(x + 2, y + h - 5, w - 4, 1, C.greyDark);
    if ((s._spieler | 0) > 0) return;                         // die Figur hält sie gerade
    R(x + 1, y + 10, 8, 8, C.ink); R(x + 2, y + 11, 6, 6, GIT);
    R(x + 2, y + 6, 6, 5, C.ink); R(x + 3, y + 7, 4, 4, GIT);
    R(x + 2, y + 11, 1, 3, GIT_H); P(x + 3, y + 7, GIT_H);
    R(x + 7, y + 12, 1, 4, GIT_D);
    R(x + 4, y + 11, 2, 2, LOCH);
    R(x + 3, y + 15, 4, 1, C.woodDark);
    R(x + 4, y + 1, 2, 6, C.woodDark);
    R(x + 3, y, 4, 2, C.ink); P(x + 2, y, C.greyLight); P(x + 7, y + 1, C.greyLight);
    const hit = frisch(S, s, 0.8);
    R(x + 4 + (hit && Math.floor(S.time * 4) % 2 ? 1 : 0), y + 2, 1, 13, hit ? C.white : C.greyLight);
  }

  function drawMikro(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P, box = A.box;
    box(x + 1, y + h - 3, w - 2, 3, C.greyDark);
    R(x + 4, y + 7, 2, h - 10, C.greyDark); R(x + 4, y + 7, 1, h - 10, C.grey);
    R(x + 3, y + 6, 4, 2, C.ink);
    R(x + 3, y, 4, 6, C.ink); R(x + 2, y + 1, 6, 4, C.ink);
    R(x + 3, y + 1, 4, 4, C.greyLight);
    P(x + 4, y + 2, C.grey); P(x + 5, y + 3, C.grey); P(x + 4, y + 4, C.grey);
    P(x + 3, y + 1, C.white);
    const hit = frisch(S, s, 0.6);
    if (hit || (s._spieler | 0) > 0) R(x + 6, y + 9, 1, 2, C.red);   // Lämpchen leuchtet ruhig
    if (hit) { R(x + 8, y + 1, 1, 4, C.teal); R(x + 9, y, 1, 6, BAR_H[4]); }
  }

  function drawKugel(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    R(x + 4, y, 2, 2, C.greyDark);
    R(x + 3, y + 2, 4, 8, C.ink); R(x + 2, y + 3, 6, 6, C.ink); R(x + 1, y + 4, 8, 4, C.ink);
    R(x + 3, y + 3, 4, 6, SILBER); R(x + 2, y + 4, 6, 4, SILBER);
    const ph = s.on ? Math.floor(S.time * 1.5) % 2 : 0;      // Kacheln wandern langsam (< 2 Hz)
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) P(x + 2 + ph + i * 2, y + 4 + j * 2 + ((i + j) % 2), SILBER_D);
    P(x + 3, y + 4, C.white);
    if (s.on) {
      const k = Math.floor(S.time * 1.4) % LICHT.length;
      P(x + 4 + ph, y + 5, LICHT[k]); P(x + 6 - ph, y + 7, LICHT[(k + 2) % LICHT.length]);
    }
  }

  // Welches Feld leuchtet? Angetippt: dieses; beim Tanzen: eins nach dem anderen (1,5 Hz)
  function teppichFeld(S, s) {
    if (frisch(S, s, 0.6)) return s._feld | 0;
    if ((s._spieler | 0) > 0) return Math.floor(S.time * 1.5) % 4;
    return -1;
  }
  function drawTeppich(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    R(x, y, w, h, C.ink);
    const lit = teppichFeld(S, s);
    for (let i = 0; i < 4; i++) {
      const fx = x + 1 + i * 7;
      R(fx, y + 1, 7, h - 2, i === lit ? FELD_HELL[i] : FELD[i]);
      if (i === lit) R(fx + 1, y + 1, 5, 1, C.white);
      else P(fx + 1, y + 1, FELD_HELL[i]);
    }
  }

  function drawRassel(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    R(x + 2, y + 5, 1, 5, C.woodDark); R(x + 7, y + 5, 1, 5, C.woodDark);
    R(x + 1, y + 1, 3, 5, C.ink); R(x, y + 2, 5, 3, C.ink); R(x + 1, y + 2, 3, 3, C.red);       // runde Köpfe
    R(x + 6, y, 3, 5, C.ink); R(x + 5, y + 1, 5, 3, C.ink); R(x + 6, y + 1, 3, 3, C.yellow);
    P(x + 1, y + 2, RED_H); P(x + 6, y + 1, BAR_H[2]);
    P(x + 2, y + 3, C.white); P(x + 7, y + 2, C.white);
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5.4, Blatt art/musik.json, Bestand im Kopf von art-src/musik.mjs): Zustand → Frame-Name.
  // Dieselben Bedingungen wie die draw-Funktionen oben (die bleiben als Rückfall bis H3). Keine Nacht-Varianten.
  const ton8 = (s) => U.clamp(s._ton | 0, 0, 7);
  // Frame eines frameTags zur Zeit t (Dauern aus dem Blatt); ohne PS.Sprites wie früher im Takt
  function animiert(tag, t, n, hz) {
    const Sp = PS.Sprites;
    if (Sp && typeof Sp.anim === 'function') return Sp.anim(tag, t);
    return tag + '.' + ((Math.floor(t * hz) % n + n) % n);
  }
  const SPR = {
    [XYLO]: (o, S) => (frisch(S, o.state, 0.3) ? XYLO + '.ton.' + ton8(o.state) : XYLO),
    [KLAVIER]: (o, S) => (frisch(S, o.state, 0.3) ? KLAVIER + '.ton.' + ton8(o.state) : KLAVIER),
    [TROMMEL]: (o, S) => (frisch(S, o.state, 0.25) ? TROMMEL + '.ton' : TROMMEL),   // 24×24, Pivot {0,24}
    [GITARRE](o, S) {
      const s = o.state;
      if ((s._spieler | 0) > 0) return GITARRE + '.leer';                          // die Figur hält sie gerade
      return frisch(S, s, 0.8) ? animiert(GITARRE + '.ton', S.time, 2, 4) : GITARRE;
    },
    [MIKRO](o, S) {
      const s = o.state;
      if (frisch(S, s, 0.6)) return MIKRO + '.ton';
      return (s._spieler | 0) > 0 ? MIKRO + '.an' : MIKRO;
    },
    [KUGEL]: (o, S) => (o.state.on ? animiert(KUGEL + '.an', S.time, 15, 1 / 0.7) : KUGEL),
    [TEPPICH](o, S) {
      const lit = teppichFeld(S, o.state);
      return lit >= 0 ? TEPPICH + '.feld.' + U.clamp(lit, 0, 3) : TEPPICH;
    },
  };
  // Alle Zustände je Typ (Vertragspunkt 11 prüft, dass es die Frames gibt; Tags zählen mit allen Bildern)
  const reihe = (pre, k) => Array.from({ length: k }, (_, i) => pre + i);
  const SPR_STATES = {
    [XYLO]: reihe('ton.', 8), [KLAVIER]: reihe('ton.', 8), [TROMMEL]: ['ton'], [GITARRE]: ['leer', 'ton'],
    [MIKRO]: ['an', 'ton'], [KUGEL]: ['an'], [TEPPICH]: reihe('feld.', 4),
  };

  // Notenpartikel: Farbe → Bild p.musik:ton.<i> (0–7 = BAR, 8 = C.lightWarm aus LICHT); andere Farben: Code
  const NOTE_FRAMES = reihe('p.' + T_NOTE + '.', 9);
  const NOTE_BILD = new Map();
  BAR.forEach((c, i) => { if (!NOTE_BILD.has(c)) NOTE_BILD.set(c, i); });
  if (!NOTE_BILD.has(C.lightWarm)) NOTE_BILD.set(C.lightWarm, 8);

  // Posen-Zusätze und Hand-Ding als Bild (Pivot = Handpunkt bzw. Gitarren-Ecke); false = Bild fehlt, Code zeichnet
  function bild(name, x, y) {
    const Sp = PS.Sprites, A = PS.Art;
    return !!(Sp && A.spr && Sp.drawable(name) && A.spr(name, x, y));
  }

  // Lichtpunkte der Discokugeln und leuchtende Teppichfelder (selbstleuchtend: über der Nacht)
  function drawLichter(A, S, view) {
    const objs = S.objects, g = A.g();
    const R2 = A.R2 || A.R;                       // HD: Halbpixel-Raster, die Punkte gleiten feiner
    let hell = -1;
    for (let k = 0; k < objs.length; k++) {
      const o = objs[k];
      if (o.held || (view && view.loc != null && ort(o) !== view.loc)) continue;
      if (o.type === KUGEL && o.state.on) {
        const L = PS.Loc.of(o), r = L.objRect(o);
        const raum = L.roomAt(o.level, r.x + 5);
        const x0 = raum ? raum.x0 + 2 : r.x - 50, x1 = raum ? raum.x1 - 4 : r.x + 56;
        const y0 = r.y + r.h + 2, y1 = (raum ? raum.y1 : L.floorY(o.level)) - 4;
        if (y1 <= y0) continue;
        if (hell < 0) hell = PS.Sim.daylight(S.clock);
        g.globalAlpha = hell > 0.5 ? 0.55 : 0.85;   // nachts im dunklen Zimmer kräftiger
        for (let i = 0; i < 12; i++) {
          const fx = 0.5 + 0.45 * Math.sin(S.time * (0.31 + i * 0.023) + i * 1.7 + r.x * 0.1);
          const fy = 0.5 + 0.45 * Math.sin(S.time * (0.23 + i * 0.019) + i * 2.3);
          R2(x0 + fx * (x1 - x0), y0 + fy * (y1 - y0), 2, 2, LICHT[(i + Math.floor(S.time * 0.5)) % LICHT.length]);
        }
        g.globalAlpha = 1;
      } else if (o.type === TEPPICH) {
        const lit = teppichFeld(S, o.state);
        if (lit < 0) continue;
        const r = PS.Loc.of(o).objRect(o);
        g.globalAlpha = 0.6;
        R2(r.x + 1 + lit * 7, r.y + 1, 7, r.h - 2, FELD_HELL[lit]);
        g.globalAlpha = 1;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Posen (02 §4.5). arms(t, c) → [links, rechts], 0 unten, 1 hoch
  const takt = (t, f) => Math.floor(t * f) % 2;
  // Schlegel bzw. Trommelstock an jeder Hand: Bild pose.<pose>.over (Pivot = Handpunkt), sonst Rechtecke
  function schlegel(S, c, F, col, frame) {
    const A = PS.Art;
    for (let k = 0; k < 2; k++) {
      const h = k ? F.handR : F.handL;
      if (bild(frame, h.x, h.y)) continue;
      A.R(h.x, h.y - 3, 1, 3, C.woodDark);
      A.P(h.x, h.y - 4, col);
    }
  }
  const O_KLIMPERN = 'pose.' + P_KLIMPERN + '.over', O_TROMMELN = 'pose.' + P_TROMMELN + '.over';
  const O_GITARRE = 'pose.' + P_GITARRE + '.over';
  const O_RASSELN = ['pose.' + P_RASSELN + '.over.l', 'pose.' + P_RASSELN + '.over.r'];
  const ITEM_RASSEL = 'item.' + RASSEL;

  const poses = {
    [P_KLIMPERN]: { sitting: true, behind: true, face: 'happy',
      arms(t) { return ARMS[takt(t, 4) ? 1 : 2]; },
      overlay(S, c, F) { schlegel(S, c, F, C.red, O_KLIMPERN); } },
    [P_KLAVIER]: { sitting: true, face: 'happy',
      arms(t) { return ARMS[takt(t, 5) ? 1 : 2]; } },
    [P_TROMMELN]: { behind: true, face: 'happy',
      arms(t) { return ARMS[takt(t, 4) ? 1 : 2]; },
      bob(t) { return takt(t, 4) ? 0 : -1; },
      overlay(S, c, F) { schlegel(S, c, F, C.woodLight, O_TROMMELN); } },
    [P_GITARRE]: { face: 'happy',
      arms(t) { return ARMS[takt(t, 3) ? 2 : 0]; },
      overlay(S, c, F) {
        const A = PS.Art, x = F.bx - 1, y = F.bodyTop + 1;
        if (bild(O_GITARRE, x, y)) return;          // Pivot {0,0} = linke obere Ecke
        A.R(x, y, 5, 4, C.ink); A.R(x + 1, y + 1, 3, 2, GIT); A.P(x + 2, y + 1, LOCH);
        A.R(x + 5, y + 1, 5, 1, C.woodDark);
      } },
    [P_SINGEN]: { behind: true,
      face(c) { return c.anim != null && Math.floor(c.anim * 3) % 2 ? 'open' : 'happy'; },
      arms(t) { return ARMS[takt(t, 1.5) ? 3 : 2]; },
      bob(t) { return Math.round(Math.sin(t * 6) * 0.6); } },
    [P_TANZEN]: {
      face(c) { return gefroren(c) ? 'wow' : 'happy'; },
      arms(t, c) { return gefroren(c) ? ARMS[1] : ARMS[takt(t, 3) ? 1 : 2]; },
      bob(t, c) { return gefroren(c) ? 0 : Math.round(Math.sin(t * 9)); } },
    [P_KLATSCHEN]: { face: 'happy',
      arms(t) { return ARMS[takt(t, 4) ? 3 : 0]; },
      fx: { every: 1.2, run(S, c) {
        if (!PS.Sim.isVisible(S, c.loc)) return;
        PS.Sim.sfx(K_KLATSCH, { volume: 0.4, at: c });
        PS.Sim.puff(S, c.loc, 'star', c.x, c.y - 24, 1, { vy: -14 });
      } } },
    [P_RASSELN]: { face: 'happy',
      arms(t) { return ARMS[takt(t, 4) ? 1 : 2]; },
      overlay(S, c, F) {
        const A = PS.Art;
        for (let k = 0; k < 2; k++) {
          const h = k ? F.handR : F.handL;
          if (bild(O_RASSELN[k], h.x, h.y)) continue;   // links rot, rechts gelb
          A.R(h.x - 1, h.y - 4, 3, 3, k ? C.yellow : C.red);
          A.P(h.x, h.y - 1, C.woodDark);
        }
      },
      fx: { every: 0.6, run(S, c) {
        if (!PS.Sim.isVisible(S, c.loc) || !notenFrei(S)) return;
        PS.Sim.sfx(K_RASSEL, { pitch: U.rand(0.9, 1.1), volume: 0.5, at: c });
      } } },
  };

  // ---------------------------------------------------------------------------
  // Instrumente: Benutzen = Motiv spielen (use.fx), Band-Anziehung über appeal
  const INSTR = {
    [XYLO]: { klang: K_XYLO }, [KLAVIER]: { klang: K_KLAVIER }, [TROMMEL]: { klang: K_TROMMEL, drum: true },
    [GITARRE]: { klang: K_GITARRE }, [MIKRO]: { klang: K_ECHO, sing: true },
  };
  const TUNE = { rateInstrument: 11, appealBand: 2.5, appealTanz: 2.2, scoreMittanzen: 22, scoreJeQuelle: 12, scoreZuhoeren: 55 };

  // Spielt im selben Ort schon jemand? Dann lockt das freie Instrument (so entsteht eine Band)
  function appealInstrument(S, c, o) {
    for (const b of S.chars) if (b !== c && ort(b) === ort(o) && spielt(S, b)) return tune().appealBand;
    return 1;
  }
  function instrumentUse(pose, extra) {
    return Object.assign({
      need: 'fun', rate: TUNE.rateInstrument, dur: 8, pose, stages: ALLE,
      appeal: appealInstrument,
      start: spielBeginn,
      end: spielEnde,
      fx: { every: 0.6, run: schritt },
    }, extra);
  }

  const instrument = (extra) => Object.assign({
    movable: true, layer: PS.LAYER.SMALL, place: 'beides', skill: 'musik', state: { ton: 0 }, persist: ['on', 'ton'],
  }, extra);

  const types = {
    [XYLO]: instrument({ w: 18, h: 10, tags: ['musik', 'instrument', 'spielzeug'],
      catalog: { group: 'spielen', order: 60, price: 4 }, draw: drawXylo, tap: tapXylo,
      use: instrumentUse(P_KLIMPERN, { slots: [9] }) }),
    [KLAVIER]: instrument({ w: 30, h: 24, layer: PS.LAYER.FURN, place: 'innen', tags: ['musik', 'instrument'],
      catalog: { group: 'spielen', order: 61, price: 12 }, draw: drawKlavier, tap: tapKlavier,
      use: instrumentUse(P_KLAVIER, { slots: [15], sitY: 6 }) }),
    [TROMMEL]: instrument({ w: 12, h: 10, tags: ['musik', 'instrument', 'spielzeug'],
      catalog: { group: 'spielen', order: 62, price: 3 }, draw: drawTrommel, tap: tapTrommel,
      use: instrumentUse(P_TROMMELN, { slots: [6] }) }),
    [GITARRE]: instrument({ w: 10, h: 20, tags: ['musik', 'instrument'],
      catalog: { group: 'spielen', order: 63, price: 6 }, draw: drawGitarre, tap: tapGitarre,
      use: instrumentUse(P_GITARRE, { slots: [5], stages: GROSS }) }),
    [MIKRO]: instrument({ w: 10, h: 22, tags: ['musik', 'instrument'],
      catalog: { group: 'spielen', order: 64, price: 5 }, draw: drawMikro, tap: tapMikro,
      use: instrumentUse(P_SINGEN, { slots: [10] }) }),   // neben dem Mikrofon, das Gesicht bleibt frei
    [KUGEL]: { w: 10, h: 10, ceiling: true, movable: true, layer: PS.LAYER.WALL, place: 'innen',
      tags: ['musik', 'licht', 'deko'], persist: ['on'],
      catalog: { group: 'spielen', order: 65, price: 8 }, draw: drawKugel, tap: tapKugel },
    [TEPPICH]: { w: 30, h: 4, movable: true, layer: PS.LAYER.BACK, place: 'beides', tags: ['musik', 'tanzen', 'spielzeug'],
      state: { ton: 0 }, persist: ['ton'],
      catalog: { group: 'spielen', order: 66, price: 7 }, draw: drawTeppich, tap: tapTeppich,
      // flach, aber großzügig antippbar (03 §1.5: mindestens 12 px Trefferfläche)
      hit(o, x, y, r) { return x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 10 && y <= r.y + r.h + 3; },
      use: { need: 'fun', rate: 12, dur: 8, pose: P_TANZEN, slots: [6, 15, 24], stages: ALLE,
        appeal(S, c, o) { return musikImOrt(S, ort(o)) > 0 ? tune().appealTanz : 1; },
        start(S, c, o) { tanzBeginn(S, c); o.state._spieler = (o.state._spieler | 0) + 1; },
        end(S, c, o, interrupted) { o.state._spieler = Math.max(0, (o.state._spieler | 0) - 1); tanzEnde(S, c, interrupted, 0); },
        fx: { every: 1, run(S, c, o) {
          if (gefroren(c) || !PS.Sim.isVisible(S, c.loc)) return;
          PS.Sim.puff(S, c.loc, T_NOTE, c.x, c.y - 24, 1, { color: LICHT[Math.floor(S.time) % LICHT.length], vy: -16, life: 1.3 });
        } } } },
    [RASSEL]: { w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides', skill: 'musik',
      tags: ['musik', 'instrument', 'spielzeug', 'ding'], item: RASSEL,
      catalog: { group: 'spielen', order: 67, price: 2 }, draw: drawRassel, tap: tapRassel,
      use: { need: 'fun', rate: 9, dur: 5, pose: P_RASSELN, slots: [5], stages: ALLE,
        start(S, c) { tanzBeginn(S, c); }, end(S, c, o, interrupted) { tanzEnde(S, c, interrupted, 0); } } },
  };
  // HD: jedes Ding zeichnet sein Bild (sprite, oben bei SPR); draw bleibt als Rückfall, bis H3 aufräumt
  for (const k in SPR) Object.assign(types[k], { sprite: SPR[k], spriteStates: SPR_STATES[k] });
  types[RASSEL].sprite = RASSEL;

  // ---------------------------------------------------------------------------
  // Eigene Aktionen (02 §4.7)
  // Partner im Rad bleibt stehen und schaut her (läuft er nur aus eigenem Antrieb, hält er an)
  function warte(S, b, a) {
    if (b.mode === 'walk' && !(b.goal && b.goal.fromUser) && !(b.stairT > 0)) PS.Sim.cancel(S, b);
    if (b.mode !== 'idle') return;
    b.dir = a.x >= b.x ? 1 : -1;
    b.idleT = 0;
    if (!(b.autoWait > 8)) b.autoWait = 8;
  }
  function niedrig(c) {
    for (const k in c.needs) if (c.needs[k] < 25) return true;
    return false;
  }

  const actions = {
    // Läuft Musik im Ort, tanzt man mit: auf dem Teppich oder neben der Musikquelle
    [A_MITTANZEN]: { band: 'wunsch', stages: ALLE, cooldown: 90,
      plan(S, c, ctx) {
        if (ctx.dl < 0.35 || spielt(S, c) || tanzt(S, c) || niedrig(c)) return null;
        const loc = ort(c);
        const p = musikImOrt(S, loc, ctx.objects, ctx.chars);
        if (!p) return null;
        let ziel = null;
        for (const o of ctx.objects) {
          if (o.held || ort(o) !== loc || o.level !== c.level) continue;
          if (o.type === TEPPICH) { ziel = o; break; }
          if (!ziel && (istRadio(o) || o.type === KUGEL || istInstrument(o))) ziel = o;
        }
        if (!ziel) return null;
        const T = tune();
        return { score: Math.min(70, T.scoreMittanzen + p * T.scoreJeQuelle), target: ziel.id };
      },
      run(S, c, plan) {
        const o = plan && plan.target ? PS.Sim.findObj(S, plan.target) : null;
        if (!o) return false;
        const r = rect(o);
        const x = Math.round(r.x + r.w / 2 + (o.type === TEPPICH ? U.randi(-10, 10) : (c.x < r.x ? -14 : 14) + U.randi(-4, 4)));
        return PS.Sim.walkTo(S, c, { loc: o.loc, level: o.level, x }, { action: A_MITTANZEN });
      },
      arrive(S, c) {
        tanzBeginn(S, c);
        if (!PS.Sim.busy(S, c, { dur: 7, pose: P_TANZEN, action: A_MITTANZEN })) mus(c).tanzt = false;
      },
      done(S, c, data, interrupted) { tanzEnde(S, c, interrupted, 12); },
    },

    // Spielen zwei oder mehr, kommt Publikum und klatscht
    [A_ZUHOEREN]: { band: 'wunsch', stages: ALLE, cooldown: 120,
      plan(S, c, ctx) {
        if (ctx.dl < 0.35 || spielt(S, c) || tanzt(S, c) || niedrig(c)) return null;
        let k = 0, sx = 0, lv = c.level;
        for (const b of ctx.chars) {
          if (b === c || ort(b) !== ort(c) || !spielt(S, b)) continue;
          k++; sx += b.x; lv = b.level;
        }
        if (k < 2) return null;
        return { score: tune().scoreZuhoeren, target: { x: Math.round(sx / k), level: lv } };
      },
      run(S, c, plan) {
        const t = plan && plan.target;
        if (!t || typeof t.x !== 'number') return false;
        const x = t.x + (c.x < t.x ? -24 : 24) + U.randi(-4, 4);
        return PS.Sim.walkTo(S, c, { loc: ort(c), level: t.level | 0, x }, { action: A_ZUHOEREN });
      },
      arrive(S, c) {
        mus(c).hoert = true;
        mus(c).bis = zeit(S) + 20;
        PS.Sim.sfx(K_KLATSCH, { volume: 0.5, at: c });
        if (!PS.Sim.busy(S, c, { dur: 8, pose: P_KLATSCHEN, action: A_ZUHOEREN })) mus(c).hoert = false;
      },
      done(S, c, data, interrupted) {
        mus(c).hoert = false;
        if (interrupted) return;
        spass(S, c, 10);
        PS.Feelings.cause(S, c, 'inspiriert', { staerke: 1, quelle: ID });
        if (PS.Sim.isVisible(S, c.loc)) PS.Sim.puff(S, c.loc, 'heart', c.x, c.y - 24, 2, { vy: -14 });
      },
    },

    // Miteinander-Rad: zu zweit tanzen, nur wenn im Ort Musik läuft (sonst gilt miteinander:tanzen)
    [A_TANZEN]: { band: 'wunsch', stages: ALLE, cooldown: 60,
      ring: { icon: I_TANZ, on: 'char', minHerzen: 0,
        when(S, a, b) { return !!b && b !== a && PS.Life.stage(b) !== 'baby' && musikImOrt(S, ort(a)) > 0; } },
      plan() { return null; },   // nur über das Rad; allein tanzen geht über mittanzen
      run(S, a, plan) {
        const b = plan && plan.target ? PS.Sim.findChar(S, plan.target) : null;
        if (!b || b === a) return false;
        warte(S, b, a);
        const x = Math.round(b.x + (a.x < b.x ? -10 : 10));
        return PS.Sim.walkTo(S, a, { loc: ort(b), level: b.level, x }, { action: A_TANZEN, partner: b.id, fromUser: !!plan.fromUser });
      },
      arrive(S, a, goal) {
        const b = goal && goal.partner ? PS.Sim.findChar(S, goal.partner) : null;
        tanzBeginn(S, a);
        if (!PS.Sim.busy(S, a, { dur: 6, pose: P_TANZEN, action: A_TANZEN, data: { partner: b ? b.id : null } })) { mus(a).tanzt = false; return; }
        if (b) warte(S, b, a);
        if (b && b.mode === 'idle' && ort(b) === ort(a) && b.level === a.level && Math.abs(b.x - a.x) < 40) {
          tanzBeginn(S, b);
          b.dir = a.x < b.x ? -1 : 1;
          if (!PS.Sim.busy(S, b, { dur: 6, pose: P_TANZEN, action: A_TANZEN, data: { partner: a.id } })) mus(b).tanzt = false;
        }
        PS.Sim.say(a, 'excited', 2);
      },
      done(S, a, data, interrupted) {
        tanzEnde(S, a, interrupted, 10);
        const b = data && data.partner ? PS.Sim.findChar(S, data.partner) : null;
        if (!interrupted && b && a.id < b.id) PS.Life.bump(S, a, b, 2);
        if (!interrupted && PS.Sim.isVisible(S, a.loc)) PS.Sim.puff(S, a.loc, 'heart', a.x, a.y - 26, 1, { vy: -14 });
      },
    },

    // Miteinander-Rad: Ständchen singen, um jemanden aufzuheitern (oder wenn ohnehin Musik läuft)
    [A_STAENDCHEN]: { band: 'wunsch', stages: GROSS, cooldown: 60, skill: 'musik',
      ring: { icon: I_NOTE, on: 'char', minHerzen: 1,
        when(S, a, b) { return !!b && b !== a && (b.needs.fun < 50 || musikImOrt(S, ort(a)) > 0); } },
      plan() { return null; },
      run(S, a, plan) {
        const b = plan && plan.target ? PS.Sim.findChar(S, plan.target) : null;
        if (!b || b === a) return false;
        const x = Math.round(b.x + (a.x < b.x ? -14 : 14));
        return PS.Sim.walkTo(S, a, { loc: b.loc, level: b.level, x }, { action: A_STAENDCHEN, partner: b.id });
      },
      arrive(S, a, goal) {
        const b = goal && goal.partner ? PS.Sim.findChar(S, goal.partner) : null;
        if (b) a.dir = b.x < a.x ? -1 : 1;
        PS.Sim.busy(S, a, { dur: 5, pose: P_SINGEN, action: A_STAENDCHEN, data: { partner: b ? b.id : null } });
        PS.Sim.say(a, 'happy', 3);
        if (PS.Sim.isVisible(S, a.loc)) PS.Sim.puff(S, a.loc, T_NOTE, a.x, a.y - 28, 2, { color: BAR[U.randi(0, 7)], vy: -16, life: 1.4 });
      },
      done(S, a, data, interrupted) {
        if (interrupted) return;
        const b = data && data.partner ? PS.Sim.findChar(S, data.partner) : null;
        if (!b) return;
        spass(S, b, 12);
        PS.Life.bump(S, a, b, 2);
        PS.Feelings.cause(S, b, 'gluecklich', { staerke: 2, quelle: ID });
        PS.Feelings.cause(S, a, 'inspiriert', { staerke: 1, quelle: ID });
        if (PS.Sim.isVisible(S, b.loc)) {
          PS.Sim.say(b, 'happy', 2);
          PS.Sim.puff(S, b.loc, 'heart', b.x, b.y - 26, 3, { vy: -14, spread: 5 });
        }
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Klänge (02 §4.15): fn(A, ctx, dest, t, pitch, volume) → Endzeit. Spitzen ≤ 0,25 (03 §4.2).
  const pv = (p) => (typeof p === 'number' && p > 0 ? p : 1);
  const vv = (v) => (typeof v === 'number' ? v : 1);
  const sounds = {
    [K_XYLO](A, c, d, t, p, v) {   // Holzstab: heller Anschlag, kurzer Nachklang
      p = pv(p); v = vv(v);
      A.T(c, d, t, { f: 1569.75 * p, a: 0.002, r: 0.05, v: 0.04 * v });
      return A.T(c, d, t, { f: 523.25 * p, a: 0.003, r: 0.45, v: 0.2 * v });
    },
    [K_KLAVIER](A, c, d, t, p, v) {
      p = pv(p); v = vv(v);
      A.T(c, d, t, { f: 523.25 * p, a: 0.003, r: 0.35, v: 0.05 * v });
      return A.T(c, d, t, { w: 'triangle', f: 261.63 * p, a: 0.004, h: 0.04, r: 0.8, v: 0.2 * v, lp: 2000 });
    },
    [K_TROMMEL](A, c, d, t, p, v) {   // bumm
      p = pv(p); v = vv(v);
      A.N(c, d, t, { ft: 'lowpass', f: 500 * p, a: 0.003, r: 0.07, v: 0.3 * v });
      return A.T(c, d, t, { f: 170 * p, f2: 90 * p, gl: 0.14, a: 0.003, r: 0.25, v: 0.28 * v });
    },
    [K_TACK](A, c, d, t, p, v) {      // tack (Rand)
      p = pv(p); v = vv(v);
      A.N(c, d, t, { f: 2200 * p, q: 2, a: 0.002, r: 0.04, v: 0.3 * v });
      return A.T(c, d, t, { w: 'triangle', f: 820 * p, a: 0.002, r: 0.05, v: 0.12 * v });
    },
    [K_GITARRE](A, c, d, t, p, v) {   // Anschlag Grundton, Quinte, Oktave
      p = pv(p); v = vv(v);
      let end = t;
      for (let i = 0; i < 3; i++) {
        const f = 130.81 * p * (i === 0 ? 1 : i === 1 ? 1.5 : 2);
        end = A.T(c, d, t + i * 0.025, { w: 'triangle', f, a: 0.003, h: 0.02, r: 0.6, v: 0.08 * v, lp: 2200 });
      }
      return end;
    },
    [K_KLATSCH](A, c, d, t, p, v) {   // kleines Klatschen, 4 Mal
      p = pv(p); v = vv(v);
      let end = t;
      for (let i = 0; i < 4; i++) end = A.N(c, d, t + i * 0.16 + A.rnd(0, 0.03), { f: 1400 * p * A.rnd(0.9, 1.1), q: 1.2, a: 0.002, r: 0.06, v: 0.35 * v });
      return end;
    },
    [K_ECHO](A, c, d, t, p, v) {      // „la“ mit zweifachem Echo
      p = pv(p); v = vv(v);
      let end = t;
      for (let i = 0; i < 3; i++) {
        const k = i === 0 ? 1 : i === 1 ? 0.45 : 0.2;
        end = A.VO(c, d, t + i * 0.2, { fc: [[0, 330 * p], [0.12, 392 * p]], F: [[0, 700, 1150], [0.12, 420, 1900]],
          q: 4, a: 0.02, h: 0.06, r: 0.12, v: 0.6 * k * v });
      }
      return end;
    },
    [K_DISCO](A, c, d, t, p, v) {     // Glitzer: vier helle Töne aufwärts
      p = pv(p); v = vv(v);
      let end = t;
      for (let i = 0; i < 4; i++) end = A.T(c, d, t + i * 0.06, { f: 1046.5 * p * PITCH[i], a: 0.003, r: 0.25, v: 0.06 * v });
      return end;
    },
    [K_FELD](A, c, d, t, p, v) {      // Tanzfeld: weiches Boop
      p = pv(p); v = vv(v);
      A.T(c, d, t, { f: 784 * p, a: 0.004, r: 0.1, v: 0.03 * v });
      return A.T(c, d, t, { f: 392 * p, f2: 400 * p, gl: 0.1, a: 0.008, h: 0.03, r: 0.25, v: 0.16 * v });
    },
    [K_STOPP](A, c, d, t, p, v) {     // Stopptanz: zwei Töne abwärts
      p = pv(p); v = vv(v);
      A.T(c, d, t, { w: 'triangle', f: 784 * p, a: 0.004, r: 0.1, v: 0.14 * v });
      return A.T(c, d, t + 0.12, { w: 'triangle', f: 523.25 * p, a: 0.004, h: 0.05, r: 0.2, v: 0.14 * v });
    },
    [K_RASSEL](A, c, d, t, p, v) {    // Rasseln: zwei kurze Rauschstöße
      p = pv(p); v = vv(v);
      A.N(c, d, t, { f: 2600 * p, q: 1.5, a: 0.01, r: 0.06, v: 0.3 * v });
      return A.N(c, d, t + 0.12, { f: 2700 * p, q: 1.5, a: 0.01, r: 0.08, v: 0.3 * v });
    },
  };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, title: 'Musik & Tanz', canDisable: true,
    coreApi: 2,
    requires: ['grundhaus'],

    types,
    poses,
    actions,
    sounds,

    placements: [   // nur wenn frei, sonst über die Kiste (Belegungsplan: Flur vor der Haustür bleibt frei)
      { id: n('gitarre_eltern'), type: GITARRE, loc: 'zuhause', level: 1, x: 93, ifFree: true },
      { id: n('kugel_wohnen'), type: KUGEL, loc: 'zuhause', level: 0, x: 214, ifFree: true },
    ],

    items: {
      [RASSEL]: {
        sprite: ITEM_RASSEL,   // HD-Figuren (hd/figuren): Bild an F.handR, Pivot = Handpunkt
        draw(x, y) {   // an F.handR; ohne Bild die alten Rechtecke
          if (bild(ITEM_RASSEL, x, y)) return;
          const A = PS.Art;
          A.R(x - 1, y - 4, 3, 3, C.red); A.P(x - 1, y - 4, RED_H); A.P(x, y - 1, C.woodDark);
        },
        use: { ads: { fun: 10 }, dur: 4, pose: P_RASSELN },
        wert: 1, objType: RASSEL, stages: ALLE, skill: 'musik',
      },
    },

    particles: {
      [T_NOTE](A, p, x, y) {   // bunte Achtelnote: Bild p.musik:ton.<Farbe> auf Halbpixel, sonst 3 Rechtecke
        const col = p.color || C.purple;
        const i = NOTE_BILD.get(col);
        if (i != null && bild(NOTE_FRAMES[i], typeof p.x === 'number' ? p.x : x, typeof p.y === 'number' ? p.y : y)) return;
        A.R(x, y - 3, 1, 4, col); A.R(x - 2, y, 2, 2, col); A.P(x + 1, y - 3, col);
      },
    },

    icons: {
      [I_NOTE]: { rows: ['..ppppp', '..p...p', '..p...p', '.pp..pp', 'ppp.ppp', 'pp..pp.', '.......'], pal: { p: '#7a4fb0' } },
      [I_TANZ]: { rows: ['p.ooo.p', '.pooop.', '..ppp..', '..ppp..', '..p.p..', '.p...p.', 'p.....p'], pal: { p: '#d25c9a', o: '#f29b4a' } },
    },

    render: [{ id: n('lichter'), z: PS.Z.NIGHT + 2, loc: null, draw: drawLichter }],

    on: {
      // Stopptanz: Radio aus → alle Tanzenden erstarren, wieder an → weitertanzen
      objectTapped(e) {
        const o = e && e.o;
        if (selbst || !o || !e.S || !istRadio(o) || PS.Settings.get(ID, 'stopptanz') === false) return;
        stopptanz(e.S, ort(o), !o.state.on);
      },
    },

    tickSlow(S) {
      const t = zeit(S), anz = {};
      let ids = null;
      for (const c of S.chars) {
        const m = c._musik;
        if (!m) continue;
        // Sicherung, falls ein Ende verloren ging (Figur entfernt, Pack-Fehler)
        if (m.bis && t > m.bis) { m.spielt = m.tanzt = m.hoert = false; m.bis = 0; }
        if (m.stoppBis > 0 && typeof c.anim === 'number' && c.anim >= m.stoppBis) m.stoppBis = 0;
        if (m.spielt) { const l = ort(c); anz[l] = (anz[l] || 0) + 1; }
      }
      const band = S._musikBand || (S._musikBand = {});
      for (const l in anz) {
        if (anz[l] < 2 || band[l]) continue;
        band[l] = true;
        ids = [];
        for (const c of S.chars) if (ort(c) === l && spielt(S, c)) ids.push(c.id);
        bandStart(S, l, ids);
      }
      for (const l in band) if (band[l] && !(anz[l] >= 2)) { band[l] = false; bandEnde(S, l); }
    },

    loaded(S) { if (S.ext && S.ext[ID]) S.ext[ID].radio = null; S._musikBand = null; },

    ui: {
      settings: {
        begleitung: { label: 'Radio begleitet die Familienband', type: 'toggle', default: true },
        stopptanz: { label: 'Stopptanz: Radio aus lässt Tanzende erstarren', type: 'toggle', default: true },
      },
    },

    save: { sanitize },

    api: {
      istInstrument,
      spielt,
      tanzt,
      stopptanz,
      motivLaenge,
      /** Ton i (0..7) auf einem Instrument spielen, wie beim Antippen */
      ton(S, o, i) { const inst = o && INSTR[o.type]; return ton(S, o, i, inst ? inst.klang : K_XYLO, 0.8); },
    },

    tune: Object.assign({}, TUNE),
  });
})(globalThis.PS = globalThis.PS || {});
