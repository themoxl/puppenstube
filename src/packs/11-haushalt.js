// Pack „Blitzeblank“ (haushalt) – Hausarbeit als Spielzeug, das glitzert und quietscht (plan/01 §3 Block 12).
//
// Tut:
//   - Wäsche: Beim Umziehen landen bunte Teile im Wäschekorb. Korb auf die Waschmaschine ziehen (oder eine Figur
//     an die Maschine schicken): Das Bullauge dreht sich bunt, beim Schleudern hüpft die Maschine. Saubere Wäsche
//     kommt auf die Leine (Korb auf die Leine ziehen, Maschine antippen oder eine Figur hängt auf), flattert und
//     trocknet. Leine antippen, wenn sie trocken ist: Die Wäsche fliegt funkelnd in den Kleiderschrank.
//   - Dusche mit Dampf und Gesang, Zahnputzbecher mit Schaumbart (Ereignis 'haushalt:zaehne').
//   - Flecken: Krümel unter dem Tisch und Pfotenspuren, höchstens 6 je Zimmer, nach einem Tag von selbst weg.
//     Wegsaugen (Staubsauger tragen oder benutzen) oder mit dem Schwamm darüber: quietsch und Funkeln. Der Sauger
//     findet manchmal eine Münze (PS.Wallet.earn, mit „Geld aus“ nur Funkeln).
//   - Spüle (Tellerstapel nach dem Essen), Mülltonnen schlucken jedes Ding fröhlich (Hand-Ding oder Ding-Objekt,
//     das auf ihnen abgelegt wird).
//   - Figuren putzen ab und zu von selbst; wer wie gern putzt, ist zufällig verteilt (c.ext.haushalt.lust).
// Bietet: Ereignis 'haushalt:zaehne' { S, c }, 'haushalt:sauber' { S, c?, art } (Fleck, Abwasch, Wäsche);
//         api: flecken(S, loc), fleckHinzu(S, loc, level, x, art), wischen(S, loc, level, x, r, c),
//              waescheInKorb(S, at, n), laden(S, maschine, korb), aufhaengen(S, leine, n), abnehmen(S, leine).
// Nutzt: objectUseEnd (Tag 'tisch' → Teller und Krümel, Tag 'kleiderschrank' → Wäsche), objectMoved (Reise; künftig
//        Ablegen), weatherChange (Wind flattert, Regen: nasse Pfoten, Leine draußen trocknet nicht),
//        itemUsed (Schwamm), petDropped (Tier auf der Maschine landet daneben), charSpawned; PS.Loc, PS.Cal.phase,
//        PS.Env, PS.Pets.list, PS.Sim.walkTo/busy/take/puff/sfx/say, PS.World.removeObject, Dienste PS.Wallet,
//        PS.Feelings ('stolz', bei Eigenschaft 'ordentlich' doppelt), PS.Skills.has. Optional: ausbau (Keller,
//        Dachboden), wetter. Ohne sie und mit „Geld aus“ läuft alles, nur ohne Münzen.
// Kern-Wünsche (offen): objectMoved mit reason 'drop' und onObject (Ding auf Ding ablegen; heute Überlappung, in
//        tickSlow abgetastet); dokumentierte Lage eines getragenen Objekts für type.tick (heute o.heldY).
// Stil: Farben aus PS.C oder gemischt, Umriss über box(), je Objekt ≤ 60 Rechtecke, kein Text.
// HD (plan/04 §5, H2 Teil 2): Alle 9 Typen haben sprite (Funktion Zustand/Nacht/S.time → Frame, spriteStates für
//        Vertrag 11), Bewegtes steckt in den Frames (Trommel, Hüpfen, Strahlen, Flattern, Tropfen), kein overlay
//        nötig. Hand-Ding (sprite + draw mit A.spr), Posen-Zusätze, Partikel und Flecken zeichnen das Bild über
//        A.spr, wenn es da ist; der Schaumbart kommt über charLayers.sprite (Pivot Kopfmitte oben, der Kern setzt und
//        spiegelt ihn); Symbole über icon.<name>. Die alten draw-Funktionen bleiben bis H3 Rückfall.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'haushalt';
  const N = (n) => ID + ':' + n;

  // Typen, Hand-Dinge, Posen, Aktionen, Töne, Partikel
  const MASCHINE = N('waschmaschine'), KORB = N('waeschekorb'), LEINE = N('waescheleine'), DUSCHE = N('dusche'),
    SAUGER = N('staubsauger'), SPUELE = N('spuele'), TONNEN = N('muelltonnen'), SCHWAMM = N('schwamm'),
    BECHER = N('zahnbecher');
  const P_WASCHEN = N('waschen'), P_AUFHAENGEN = N('aufhaengen'), P_DUSCHEN = N('duschen'), P_SAUGEN = N('saugen'),
    P_SPUELEN = N('spuelen'), P_WEGWERFEN = N('wegwerfen'), P_WISCHEN = N('wischen'), P_ZAEHNE = N('zaehneputzen');
  const A_PUTZEN = N('putzen'), A_ABWASCH = N('abwasch'), A_WAESCHE = N('waesche'), A_ZAEHNE = N('zaehne');
  const S_SPIN = N('wash_spin'), S_RUMBLE = N('wash_rumble'), S_HUM = N('vacuum_hum'), S_SQUEAK = N('sponge_squeak'),
    S_SHOWER = N('shower_on'), S_BRUSH = N('brush_teeth'), S_LID = N('bin_lid'), S_FLAP = N('laundry_flap'),
    S_GULP = N('bin_gulp');
  const X_SOCKE = N('socke'), X_TROPFEN = N('tropfen'), X_SCHAUM = N('schaum'), X_WAESCHE = N('waesche');

  // Zahlen, die der Integrator abstimmen darf
  const tune = {
    waschDauer: 12,       // Spielsekunden je Waschgang (die letzten 3 schleudern)
    trockenSek: 40,       // so lange trocknet die Wäsche auf der Leine
    fleckTag: 480,        // Flecken verschwinden nach einem Spieltag von selbst
    fleckenJeZimmer: 6,
    muenzChance: 0.12,    // Staubsauger findet eine Münze
    pfotenChance: 0.02,   // je Tier und Spielsekunde beim Laufen (bei Regen ×3)
    kruemelChance: 0.6,   // nach dem Essen am Tisch
  };
  const SCHLEUDER = 3;

  // Farben: einmal gemischt, nie pro Bild
  const WASSER = '#7fc8f0', GLANZ = '#ffffff';
  const WM = U.mix(C.white, C.greyLight, 0.35), WM_D = U.mix(C.white, C.grey, 0.55);
  const BUNT = [C.red, C.blue, C.yellow, C.green, C.pink, C.purple];
  const PASTELL = [U.mix(C.pink, C.white, 0.45), U.mix(C.blue, C.white, 0.55), U.mix(C.yellow, C.white, 0.4),
    U.mix(C.green, C.white, 0.5)];
  const FLIESE = U.mix(C.tile, C.blue, 0.08), FLIESE_D = U.mix(C.tileDark, C.blue, 0.12);
  const SAUG = C.teal, SAUG_L = U.mix(C.teal, C.white, 0.35), SAUG_D = U.mix(C.teal, C.ink, 0.3);
  const SCHW = C.yellow, SCHW_L = U.mix(C.yellow, C.white, 0.4), SCHW_D = U.mix(C.yellow, C.ink, 0.25);
  const TONNE = [C.blue, C.yellow, C.green], TONNE_L = [], TONNE_D = [];
  for (let i = 0; i < 3; i++) { TONNE_L.push(U.mix(TONNE[i], C.white, 0.35)); TONNE_D.push(U.mix(TONNE[i], C.ink, 0.3)); }
  const KRUEMEL = U.mix(C.woodLight, C.white, 0.15), PFOTE = U.mix(C.brown, C.white, 0.45);
  const BECHER_L = U.mix(C.teal, C.white, 0.35);
  const KORB_C = U.mix(C.woodLight, C.lightWarm, 0.45), KORB_L = U.mix(KORB_C, C.white, 0.45), KORB_D = U.mix(C.woodLight, C.wood, 0.6);
  const ROT = [[0, 0], [3, 0], [3, 3], [0, 3]];       // Bullauge: Wäsche dreht sich im Kreis

  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const ortVon = (e) => (e && e.loc) || PS.Loc.home;
  const jetzt = (S) => PS.Sim.gameNow(S);
  const breite = (o) => { const t = PS.R.types[o.type]; return t ? t.w : 10; };
  const hatTag = (o, tag) => !!o && PS.World.hasTag(o, tag);
  function rect(o) {
    const L = PS.Loc.of(o);
    const r = L.objRect(o);
    r.cx = r.x + r.w / 2;
    return r;
  }
  function einstellung(key, fallback) {
    try { const v = PS.Settings.get(ID, key); return v === undefined ? fallback : v; } catch (e) { return fallback; }
  }

  // Pack-Daten (S.ext.haushalt); sanitize ist der Initialisierer, das hier nur der Rückfall
  function daten(S) {
    const ext = S.ext || (S.ext = {});
    return ext[ID] || (ext[ID] = sanitize(undefined));
  }
  // Figuren-Daten (c.ext.haushalt): lust (wie gern putzen, zufällig verteilt), schaum (Sekunden Schaumbart),
  // zp (zuletzt Zähne geputzt: 2·Tag + 0 morgens / 1 abends)
  function fig(c) {
    const ext = c.ext || (c.ext = {});
    return ext[ID] || (ext[ID] = {});
  }
  function lust(c) {
    const e = c.ext && c.ext[ID];
    const v = e && typeof e.lust === 'number' && isFinite(e.lust) ? e.lust : 1;
    return U.clamp(v, 0.3, 1.7);
  }
  function verteileLust(S) {
    for (const c of S.chars) { const e = fig(c); if (typeof e.lust !== 'number' || !isFinite(e.lust)) e.lust = Math.round(U.rand(0.4, 1.6) * 100) / 100; }
  }
  function stolz(S, c, st) {
    if (!c) return;
    PS.Feelings.cause(S, c, 'stolz', { staerke: Math.min(3, PS.Skills.has(S, c, 'ordentlich') ? st * 2 : st), quelle: ID });
  }
  function benutzt(o) {
    const occ = o.occ;
    if (!occ) return false;
    for (let i = 0; i < occ.length; i++) if (occ[i]) return true;
    return false;
  }

  // Nächstes Objekt eines Typs (oder Tags) im selben Ort, gleiche Ebene zuerst
  function naechstes(S, von, typName, tag, pred) {
    const loc = ortVon(von);
    let best = null, bestD = 1e9;
    for (const o of S.objects) {
      if (o === von || o.held || ortVon(o) !== loc) continue;
      if (typName ? o.type !== typName : !hatTag(o, tag)) continue;
      if (pred && !pred(o)) continue;
      const d = Math.abs(o.x - von.x) + (o.level === von.level ? 0 : 300);
      if (d < bestD) { best = o; bestD = d; }
    }
    return best;
  }
  // Liegt o (abgelegt) auf einem Objekt des Typs? tol: Zugabe in px (Ablegen großzügig 4, sonst echte Überlappung)
  function ueber(S, o, typName, tol) {
    const loc = ortVon(o), w = breite(o);
    for (const t of S.objects) {
      if (t === o || t.held || t.type !== typName || ortVon(t) !== loc || t.level !== o.level) continue;
      if (o.x + w >= t.x - tol && o.x <= t.x + breite(t) + tol) return t;
    }
    return null;
  }
  // Abgelegtes Ding neben das Ziel schieben, damit es nicht darauf stehen bleibt
  function daneben(S, o, ziel) {
    const W = PS.Loc.of(o).width, w = breite(o);
    let x = ziel.x + breite(ziel) + 2;
    if (x + w > W) x = ziel.x - w - 2;
    o.x = U.clamp(x, 0, W - w);
  }

  // ---------------------------------------------------------------------------
  // Flecken: S.ext.haushalt.flecken = [{ loc, l, x, k: 0 Krümel | 1 Pfote, bis }]
  function zimmer(loc, level, x) {
    const L = PS.Loc.get(loc);
    return L ? L.roomAt(level, x) : null;
  }
  function fleckHinzu(S, loc, level, x, art) {
    if (!einstellung('flecken', true)) return false;
    const z = zimmer(loc, level, x);
    if (!z) return false;                       // draußen und an Wänden gibt es keine Flecken
    const d = daten(S);
    let n = 0;
    for (const f of d.flecken) if (f.loc === loc && f.l === level && f.x >= z.x0 && f.x < z.x1) n++;
    if (n >= tune.fleckenJeZimmer || d.flecken.length >= 40) return false;
    d.flecken.push({ loc, l: level, x: Math.round(U.clamp(x, z.x0 + 2, z.x1 - 4)), k: art ? 1 : 0, bis: jetzt(S) + tune.fleckTag });
    return true;
  }
  function flecken(S, loc) {
    const d = daten(S);
    let n = 0;
    for (const f of d.flecken) if (!loc || f.loc === loc) n++;
    return n;
  }
  // Einen Fleck wegputzen: quietsch, Funkeln, vielleicht eine Münze (nur der Sauger)
  function weg(S, i, c, sauger) {
    const d = daten(S), f = d.flecken[i];
    d.flecken.splice(i, 1);
    d.geputzt++;
    const L = PS.Loc.get(f.loc), y = L ? L.floorY(f.l) - 2 : 188;
    PS.Sim.puff(S, f.loc, 'sparkle', f.x + 2, y - 2, 5, { spread: 5 });
    PS.Sim.puff(S, f.loc, X_SCHAUM, f.x + 2, y, 2, { spread: 3, vy: -14, life: 0.9 });
    sfx(sauger ? 'pop' : S_SQUEAK, { at: f.loc });
    if (sauger && U.chance(tune.muenzChance)) {
      PS.Wallet.earn(S, 1, { at: sauger, why: ID + ':fund' });
      if (PS.Wallet.enabled(S)) PS.Sim.puff(S, f.loc, 'sparkle', f.x + 2, y - 6, 6, { spread: 4, color: C.yellow });
    }
    stolz(S, c, 1);
    PS.emit(ID + ':sauber', { S, c: c || null, art: 'fleck' });
  }
  // Flecken um x (Radius r) auf einer Ebene wegputzen; höchstens max Stück. Liefert die Anzahl.
  function wischen(S, loc, level, x, r, c, max, sauger) {
    const d = daten(S);
    let n = 0;
    for (let i = d.flecken.length - 1; i >= 0 && n < (max || 99); i--) {
      const f = d.flecken[i];
      if (f.loc === loc && f.l === level && Math.abs(f.x + 2 - x) <= r) { weg(S, i, c, sauger); n++; }
    }
    return n;
  }
  // Nächster Fleck im Zimmer des Objekts (Benutzen von Sauger und Schwamm)
  function wischeImZimmer(S, o, c, sauger) {
    const loc = ortVon(o), z = zimmer(loc, o.level, o.x + breite(o) / 2), d = daten(S);
    let best = -1, bestD = 1e9;
    for (let i = 0; i < d.flecken.length; i++) {
      const f = d.flecken[i];
      if (f.loc !== loc || f.l !== o.level) continue;
      if (z ? f.x < z.x0 || f.x >= z.x1 : Math.abs(f.x - o.x) > 60) continue;
      const dd = Math.abs(f.x - o.x);
      if (dd < bestD) { best = i; bestD = dd; }
    }
    if (best >= 0) weg(S, best, c, sauger);
    return best >= 0;
  }
  // Getragener Sauger oder Schwamm über dem Boden: putzt, was darunter liegt (ohne Allokation, außer beim Treffer)
  function putzeUnter(S, o) {
    if (typeof o.heldY !== 'number') return;
    const d = daten(S), loc = ortVon(o), L = PS.Loc.get(loc), w = breite(o);
    if (!L) return;
    for (let i = d.flecken.length - 1; i >= 0; i--) {
      const f = d.flecken[i];
      if (f.loc !== loc || Math.abs(L.floorY(f.l) - o.heldY) > 20) continue;
      if (f.x + 4 >= o.x - 2 && f.x <= o.x + w + 2) weg(S, i, null, o.type === SAUGER ? o : null);
    }
  }

  // ---------------------------------------------------------------------------
  // Wäsche
  function waescheInKorb(S, at, n) {
    const k = at && at.type === KORB ? at : naechstes(S, at, KORB, null, null);
    if (!k) return false;
    k.state.teile = U.clamp((k.state.teile || 0) + (n || 1), 0, 3);
    const r = rect(k);
    PS.Sim.puff(S, ortVon(k), X_SOCKE, r.cx, r.y - 6, 2, { spread: 3, vy: -30, g: 200, life: 0.9, floor: r.y + 2 });
    return true;
  }
  // Waschgang starten; ohne Korb wäscht die Maschine Handtücher (kein Scheitern)
  function laden(S, m, korb) {
    const s = m.state;
    if (s.lauf > 0) return false;
    if (s.sauber > 0) return ausraeumen(S, m, null);
    let n = 2;
    if (korb && korb.state.teile > 0) {
      n = korb.state.teile;
      korb.state.teile = 0;
      const rk = rect(korb);
      PS.Sim.puff(S, ortVon(korb), X_SOCKE, rk.cx, rk.y, 3, { spread: 4, vx: (m.x - korb.x) * 1.2, vy: -50, g: 160, life: 0.8 });
    }
    s.ladung = U.clamp(n, 1, 3);
    s.lauf = tune.waschDauer;
    s.wiggle = 0.6;
    sfx(S_SPIN, { at: m });
    return true;
  }
  function waschTick(S, m, dt) {
    const s = m.state;
    if (!(s.lauf > 0)) return;
    const vor = s.lauf;
    s.lauf = Math.max(0, s.lauf - dt);
    if (vor > SCHLEUDER && s.lauf <= SCHLEUDER) sfx(S_RUMBLE, { at: m });
    if (s.lauf <= 0) {
      s.sauber = s.ladung > 0 ? s.ladung : 2;
      s.ladung = 0;
      const r = rect(m);
      PS.Sim.puff(S, ortVon(m), 'sparkle', r.cx, r.y + 6, 6, { spread: 6 });
      sfx('ding', { volume: 0.6, at: m });
      daten(S).waschgaenge++;
    }
  }
  // Saubere Wäsche aus der Maschine: auf eine leere Leine, sonst in den Korb, sonst gleich in den Schrank
  function ausraeumen(S, m, c) {
    const n = m.state.sauber;
    if (!(n > 0)) return false;
    m.state.sauber = 0;
    const leine = naechstes(S, m, LEINE, null, (o) => !(o.state.stuecke > 0));
    const r = rect(m);
    if (leine) {
      PS.Sim.puff(S, ortVon(m), X_WAESCHE, r.cx, r.y, 4, { spread: 3, vx: U.clamp((leine.x - m.x) * 0.8, -120, 120), vy: -60, g: 60, life: 1.1 });
      aufhaengen(S, leine, n + 1);
    } else {
      const korb = naechstes(S, m, KORB, null, null);
      if (korb) { korb.state.sauber = U.clamp(n, 1, 3); PS.Sim.puff(S, ortVon(m), X_WAESCHE, r.cx, r.y, 3, { vx: (korb.x - m.x) * 1.2, vy: -50, g: 160, life: 0.8 }); }
      else inDenSchrank(S, m, n);
    }
    sfx('pop', { at: m });
    stolz(S, c, 1);
    return true;
  }
  function aufhaengen(S, leine, n) {
    const s = leine.state;
    s.stuecke = U.clamp(Math.round(n || 2), 1, 4);
    s.nass = 1;
    s.flatterBis = S.time + 2;
    sfx(S_FLAP, { at: leine });
    return true;
  }
  function abnehmen(S, leine, c) {
    const s = leine.state;
    if (!(s.stuecke > 0)) return false;
    const n = s.stuecke;
    s.stuecke = 0;
    s.nass = 0;
    inDenSchrank(S, leine, n);
    stolz(S, c, 2);
    PS.emit(ID + ':sauber', { S, c: c || null, art: 'waesche' });
    return true;
  }
  // Die Wäsche fliegt funkelnd in den Kleiderschrank (Tag 'kleiderschrank'), ohne Schrank funkelt sie davon
  function inDenSchrank(S, von, n) {
    const r = rect(von), loc = ortVon(von);
    const schrank = naechstes(S, von, null, 'kleiderschrank', null);
    const zx = schrank ? rect(schrank).cx : r.cx;
    PS.Sim.puff(S, loc, X_WAESCHE, r.cx, r.y, U.clamp(n * 2, 2, 8), { spread: 6, vx: U.clamp((zx - r.cx) / 1.1, -160, 160), vy: -45, g: 40, life: 1.2 });
    if (schrank) { const rs = rect(schrank); PS.Sim.puff(S, loc, 'sparkle', rs.cx, rs.y + 8, 6, { spread: 8 }); schrank.state.open = 1.5; }
    sfx('sparkle', { at: von });
  }
  // Abgelegt (objectMoved, tickSlow): Korb auf Maschine/Leine, Ding auf Tonnen, Sauger/Schwamm auf Flecken
  function ablegen(S, o, tol) {
    if (!o || o.held || !o.state) return;
    if (tol == null) tol = 4;
    const s = o.state;
    if (o.type === KORB) {
      if (s.teile > 0) {
        const m = ueber(S, o, MASCHINE, tol);
        if (m && !(m.state.lauf > 0) && !(m.state.sauber > 0)) { laden(S, m, o); daneben(S, o, m); return; }
      }
      if (s.sauber > 0) {
        const l = ueber(S, o, LEINE, tol);
        if (l && !(l.state.stuecke > 0)) { aufhaengen(S, l, s.sauber + 1); s.sauber = 0; daneben(S, o, l); }
      }
      return;
    }
    if (o.type === SAUGER || o.type === SCHWAMM) {
      wischen(S, ortVon(o), o.level, o.x + breite(o) / 2, breite(o) / 2 + 4, null, 6, o.type === SAUGER ? o : null);
    }
    if (o.type !== TONNEN && hatTag(o, 'ding')) {
      const t = ueber(S, o, TONNEN, tol);
      if (t) schlucken(S, t, o);
    }
  }
  // Mülltonne schluckt fröhlich: Deckel auf, Glucks, Funkeln. Weg ist nur, was der Kern entfernen kann
  function schlucken(S, t, ding) {
    t.state.deckel = (t.state.deckel + 1) % 3;
    t.state.open = 1.4;
    t.state.wiggle = 1;
    const r = rect(t);
    PS.Sim.puff(S, ortVon(t), 'sparkle', r.x + 4 + t.state.deckel * 8, r.y, 5, { spread: 4 });
    sfx(S_GULP, { at: t });
    if (ding) PS.World.removeObject(S, ding.id);
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5, Blatt src/packs/11-haushalt/art/haushalt.json, Bestand im Kopf von art-src/haushalt.mjs).
  // Alle Namen werden hier einmal gebildet (kein Zusammensetzen im Bild). Animationen über frameTags
  // (PS.Sprites.anim mit S.time, Dauern aus dem Blatt: Eltern können sie in Aseprite ändern). Ohne Bild liefert
  // anim den Tag-Namen zurück, der Kern findet kein Bild und nimmt die alte draw (Mischbetrieb bis H3).
  const ani = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);
  // Bild zeichnen, wenn es da ist (Seite dekodiert); sonst false und der alte Code zeichnet weiter
  function bild(name, x, y, flip) {
    const Sp = PS.Sprites;
    return typeof name === 'string' && !!Sp && !!A.spr && Sp.drawable(name) && A.spr(name, x, y, flip);
  }
  // Ganze Stufe 0…max (Anzahl Teile, Teller, Wäschestücke; Unsinn → 0)
  const stufe = (v, max) => (v > 0 ? Math.min(max, Math.ceil(v)) : 0);
  const namen = (typ, list) => list.map((z) => typ + '.' + z);
  const tagNacht = (typ, z) => [typ + '.' + z, typ + '.' + z + '.nacht'];

  // Waschmaschine: aus, voll, sauber (Glitzern), waschen (3 Hz), schleudern (8 Hz, hüpft im Bild); je .nacht
  const M_AUS = tagNacht(MASCHINE, 'aus'), M_VOLL = tagNacht(MASCHINE, 'voll'), M_SAUBER = tagNacht(MASCHINE, 'sauber'),
    M_WASCHEN = tagNacht(MASCHINE, 'waschen'), M_SCHLEUDERN = tagNacht(MASCHINE, 'schleudern');
  function bildMaschine(o, S, night) {
    const s = o.state, lauf = s.lauf > 0;
    let z = M_AUS;
    if (lauf && s.lauf <= SCHLEUDER) z = M_SCHLEUDERN;
    else if (lauf || S.time < s.drehBis) z = M_WASCHEN;      // Antippen: Trommel dreht kurz bunt
    else if (s.sauber > 0) z = M_SAUBER;
    else if (s.ladung > 0) z = M_VOLL;
    return ani(z[night ? 1 : 0], S.time);
  }
  // Wäschekorb: leer, wenig/halb/voll (s.teile 1/2/3), sauber (nasse Wäsche)
  const K_TEILE = namen(KORB, ['leer', 'wenig', 'halb', 'voll']), K_SAUBER = KORB + '.sauber';
  function bildKorb(o) {
    const s = o.state;
    if (s.teile > 0) return K_TEILE[stufe(s.teile, 3)];
    return s.sauber > 0 ? K_SAUBER : K_TEILE[0];
  }
  // Wäscheleine: leer; je Anzahl Stücke 1–4 [trocken, trocken flattert, nass (Tropfen), nass flattert]
  const L_LEER = LEINE + '.leer', L_STUECKE = [null];
  for (let n = 1; n <= 4; n++) L_STUECKE.push(namen(LEINE, ['trocken' + n, 'trocken' + n + '.flattern', 'nass' + n, 'nass' + n + '.flattern']));
  function bildLeine(o, S) {
    const s = o.state, n = stufe(s.stuecke, 4);
    if (!n) return L_LEER;
    return ani(L_STUECKE[n][(s.nass > 0.4 ? 2 : 0) + (S.time < s.flatterBis ? 1 : 0)], S.time);
  }
  // Dusche: aus, an (Strahlen laufen); je .nacht (Glaskante)
  const D_AUS = tagNacht(DUSCHE, 'aus'), D_AN = tagNacht(DUSCHE, 'an');
  function bildDusche(o, S, night) { return ani((o.state.on ? D_AN : D_AUS)[night ? 1 : 0], S.time); }
  // Staubsauger: an (wippt, Staub pufft; gehalten, benutzt oder nach Antippen), sonst aus und ab und zu blinzeln
  const SG_AUS = SAUGER + '.aus', SG_BLINZELN = SAUGER + '.blinzeln', SG_AN = SAUGER + '.an';
  function bildSauger(o, S) {
    if (S.time < o.state.brummBis || o.held || benutzt(o)) return ani(SG_AN, S.time);
    return Math.floor(S.time * 1.3 + (o.x || 0)) % 7 === 0 ? SG_BLINZELN : SG_AUS;
  }
  // Spüle: Tellerstapel 0–4 [ohne, mit laufendem Wasser]
  const SP_TELLER = [[SPUELE + '.leer', SPUELE + '.leer.wasser']];
  for (let n = 1; n <= 4; n++) SP_TELLER.push([SPUELE + '.teller' + n, SPUELE + '.teller' + n + '.wasser']);
  function bildSpuele(o) { const s = o.state; return SP_TELLER[stufe(s.teller, 4)][s.open > 0 ? 1 : 0]; }
  // Mülltonnen: zu, offen0–2 (Deckel der Tonne s.deckel schwebt, sie lacht)
  const TN_ZU = TONNEN + '.zu', TN_OFFEN = namen(TONNEN, ['offen0', 'offen1', 'offen2']);
  function bildTonnen(o) {
    const s = o.state, d = s.deckel;
    return s.open > 0 && (d === 0 || d === 1 || d === 2) ? TN_OFFEN[d] : TN_ZU;
  }
  // Schwamm: mit Seifenblasen, solange er wackelt
  const SW_BLASEN = SCHWAMM + '.blasen';
  function bildSchwamm(o) { return o.state.wiggle > 0 ? SW_BLASEN : SCHWAMM; }
  // Zustände je Typ für den Vertragstest 11 (jeder Frame bzw. frameTag <typ>.<zustand> muss es geben)
  const ohneTyp = (typ, list) => list.map((n) => n.slice(typ.length + 1));
  const ZUSTAENDE = {
    [MASCHINE]: ohneTyp(MASCHINE, [].concat(M_AUS, M_VOLL, M_SAUBER, M_WASCHEN, M_SCHLEUDERN)),
    [KORB]: ohneTyp(KORB, K_TEILE.concat([K_SAUBER])),
    [LEINE]: ohneTyp(LEINE, [L_LEER].concat(...L_STUECKE.slice(1))),
    [DUSCHE]: ohneTyp(DUSCHE, D_AUS.concat(D_AN)),
    [SAUGER]: ohneTyp(SAUGER, [SG_AUS, SG_BLINZELN, SG_AN]),
    [SPUELE]: ohneTyp(SPUELE, [].concat(...SP_TELLER)),
    [TONNEN]: ohneTyp(TONNEN, [TN_ZU].concat(TN_OFFEN)),
    [SCHWAMM]: ['blasen'],
  };
  // Hand-Ding, Posen-Zusätze, Schaumbart (je Kopfklasse k8/k9/k10 = 'k' + F.hw), Partikel, Flecken
  const B_ITEM = 'item.' + SCHWAMM, B_WISCHEN = 'pose.' + P_WISCHEN + '.over', B_ZAEHNE = 'pose.' + P_ZAEHNE + '.over';
  const B_BART = { 8: 'fig.bart.k8.' + N('schaumbart'), 9: 'fig.bart.k9.' + N('schaumbart'), 10: 'fig.bart.k10.' + N('schaumbart') };
  const B_SOCKE = [0, 1, 2, 3, 4, 5].map((i) => 'p.' + X_SOCKE + '.' + i), B_WAESCHE = [0, 1, 2, 3].map((i) => 'p.' + X_WAESCHE + '.' + i);
  const B_TROPFEN = 'p.' + X_TROPFEN, B_SCHAUM = 'p.' + X_SCHAUM;
  const B_KRUEMEL = 'p.' + N('kruemel'), B_PFOTE = 'p.' + N('pfote');

  // ---------------------------------------------------------------------------
  // Zeichnen (heiße Pfade: keine Closures, keine Allokation, nur ganze px). Seit HD nur noch Rückfall, solange das
  // Bild fehlt (plan/04 §5.4); wird in H3 gelöscht.
  function drawMaschine(x, y, w, h, s, S, o, night) {
    const lauf = s.lauf > 0, schleudern = lauf && s.lauf <= SCHLEUDER;
    const dreht = lauf || S.time < s.drehBis;
    if (schleudern) y -= Math.floor(S.time * 8) % 2;              // hüpft beim Schleudern
    box(x, y, w, h, WM);
    R(x + 1, y + 1, w - 2, 1, C.white);                           // Lichtkante
    R(x + 1, y + 4, w - 2, 1, WM_D);                              // Bedienleiste
    R(x + 2, y + 2, 4, 1, lauf ? C.green : C.greyLight);          // Anzeige
    R(x + w - 5, y + 1, 3, 2, C.greyDark);                        // Drehknopf
    R(x + w - 2, y + 5, 1, h - 6, WM_D);                          // Schatten rechts
    const px = x + 3, py = y + 6, glas = night ? C.glassNight : C.glass;
    R(px + 2, py, 6, 10, C.greyDark); R(px, py + 2, 10, 6, C.greyDark); R(px + 1, py + 1, 8, 8, C.greyDark);
    R(px + 2, py + 1, 6, 8, glas); R(px + 1, py + 2, 8, 6, glas);
    if (dreht) {
      const f = Math.floor(S.time * (schleudern ? 8 : 3)) % 4;
      for (let k = 0; k < 3; k++) { const q = ROT[(f + k) % 4]; R(px + 2 + q[0], py + 2 + q[1], 3, 3, BUNT[k]); }
      R(px + 2, py + 7, 6, 1, GLANZ);                             // Schaum
    } else if (s.sauber > 0) {
      R(px + 2, py + 5, 6, 3, PASTELL[0]); R(px + 3, py + 4, 4, 1, PASTELL[1]);
      if (Math.floor(S.time * 1.5) % 2) P(px + 6, py + 3, C.white); // sauber: kleines Glitzern (< 2 Hz)
    } else if (s.ladung > 0) {
      R(px + 2, py + 5, 3, 3, BUNT[0]); R(px + 5, py + 5, 3, 3, BUNT[1]);
    }
    P(px + 3, py + 2, night ? C.lightWarm : GLANZ);                // Glanzpunkt
    R(x + 1, y + h, 2, 1, C.ink); R(x + w - 3, y + h, 2, 1, C.ink); // Füßchen
  }

  function drawKorb(x, y, w, h, s) {
    if (s.teile > 0) {                                            // bunte Teile schauen heraus
      R(x + 2, y, 4, 3, BUNT[0]);
      if (s.teile > 1) R(x + 7, y - 1, 4, 4, BUNT[1]);
      if (s.teile > 2) R(x + 10, y + 1, 3, 2, BUNT[2]);
    } else if (s.sauber > 0) {                                    // saubere, nasse Wäsche
      R(x + 2, y, 5, 3, PASTELL[1]); R(x + 7, y - 1, 5, 4, PASTELL[0]);
      P(x + 5, y - 2, WASSER); P(x + 10, y - 3, WASSER);
    }
    box(x, y + 2, w, h - 2, KORB_C);                              // Weidenkorb mit weichen Ecken unten
    R(x, y + h - 1, 1, 1, C.inkSoft); R(x + w - 1, y + h - 1, 1, 1, C.inkSoft);
    R(x + 1, y + 3, w - 2, 1, KORB_L);                            // Rand mit Lichtkante
    R(x + 1, y + 4, w - 2, 1, KORB_D);
    R(x + 1, y + 4, 2, 1, C.inkSoft); R(x + w - 3, y + 4, 2, 1, C.inkSoft);   // Grifflöcher im Rand
    for (let j = y + 5; j < y + h - 1; j += 2) {                  // Flechtmuster versetzt
      for (let i = x + 2 + ((j - y) & 2); i < x + w - 2; i += 4) R(i, j, 2, 1, KORB_D);
    }
  }

  // Wäschestücke auf der Leine: Hemd, Socke, Hose, Handtuch
  function drawStueck(i, x, y, col, nass, t) {
    const k = i % 4;
    if (k === 0) { R(x, y, 7, 2, col); R(x + 1, y + 2, 5, 5, col); }
    else if (k === 1) { R(x + 1, y, 2, 5, col); R(x + 1, y + 5, 4, 2, col); }
    else if (k === 2) { R(x, y, 6, 3, col); R(x, y + 3, 2, 5, col); R(x + 4, y + 3, 2, 5, col); }
    else { R(x, y, 6, 8, col); R(x, y + 6, 6, 1, C.white); }
    if (nass) P(x + 2, y + 8 + (Math.floor(t * 2 + i) % 3), WASSER);
  }
  function drawLeine(x, y, w, h, s, S) {
    R(x + 1, y + 2, 2, h - 2, C.woodDark); R(x + w - 3, y + 2, 2, h - 2, C.woodDark);   // Pfosten
    R(x, y + 1, 4, 2, C.wood); R(x + w - 4, y + 1, 4, 2, C.wood);
    R(x, y + h - 1, 4, 1, C.inkSoft); R(x + w - 4, y + h - 1, 4, 1, C.inkSoft);
    R(x + 3, y + 3, w - 6, 1, C.greyDark);                                             // Leine
    const n = s.stuecke > 0 ? Math.min(4, s.stuecke) : 0;
    const flattert = S.time < s.flatterBis;
    const nass = s.nass > 0.4;
    for (let i = 0; i < 4; i++) {
      const px = x + 5 + i * 8;
      if (i < n) {
        const dx = flattert ? (Math.floor(S.time * 4) + i) % 2 : 0;
        drawStueck(i, px + dx, y + 4, nass ? BUNT[i] : PASTELL[i], nass, S.time);
      }
      P(px + 2, y + 2, BUNT[(i + 2) % 6]); P(px + 2, y + 4, BUNT[(i + 2) % 6]);       // Klammern
    }
  }

  function drawDusche(x, y, w, h, s, S, o, night) {
    R(x + 1, y + 5, w - 2, h - 8, FLIESE);                      // Fliesen
    for (let j = y + 12; j < y + h - 4; j += 8) R(x + 1, j, w - 2, 1, FLIESE_D);
    R(x + 8, y + 5, 1, h - 9, FLIESE_D);
    R(x, y + 4, 1, h - 4, C.ink); R(x + w - 1, y + 4, 1, h - 4, C.ink);
    R(x, y + 4, w, 1, C.ink);
    R(x + 2, y + 1, 1, 4, C.greyDark); R(x + 2, y + 1, 8, 1, C.greyDark);            // Rohr
    R(x + 8, y + 2, 5, 2, C.grey); R(x + 9, y + 4, 3, 1, C.greyDark);                 // Brause
    R(x + w - 3, y + 7, 1, h - 12, night ? C.glassNight : C.glass);                   // Glaskante
    P(x + w - 3, y + 9, GLANZ);
    if (s.on) {                                                 // Wasser läuft: 1-px-Strahlen
      const ph = Math.floor(S.time * 10);
      for (let k = 0; k < 3; k++) {
        for (let j = 0; j < 3; j++) R(x + 9 + k, y + 6 + ((ph + j * 9 + k * 3) % (h - 12)), 1, 4, WASSER);
      }
    }
    box(x - 1, y + h - 4, w + 2, 4, C.white);                   // Duschwanne
    R(x, y + h - 3, w, 1, s.on ? WASSER : C.greyLight);
  }

  function drawSauger(x, y, w, h, s, S, o) {
    const an = S.time < s.brummBis || (o && (o.held || benutzt(o)));
    const by = y + (an ? Math.floor(S.time * 8) % 2 : 0);
    R(x + 8, by, 1, 5, C.greyDark); R(x + 6, by, 3, 1, C.grey);                       // Griff
    R(x + 1, by + 4, 8, 8, C.ink); R(x, by + 5, 10, 6, C.ink);                         // runder Körper
    R(x + 1, by + 5, 8, 6, SAUG); R(x + 2, by + 4, 6, 1, SAUG);
    R(x + 2, by + 5, 5, 1, SAUG_L);                                                    // Lichtkante
    R(x + 1, by + 10, 8, 1, SAUG_D);
    const blink = Math.floor(S.time * 1.3 + (o ? o.x : 0)) % 7 === 0;                   // blinzelt ab und zu
    if (blink) { R(x + 2, by + 7, 2, 1, C.ink); R(x + 6, by + 7, 2, 1, C.ink); }
    else { R(x + 3, by + 6, 1, 2, C.ink); R(x + 6, by + 6, 1, 2, C.ink); }
    P(x + 2, by + 9, C.cheek); P(x + 7, by + 9, C.cheek);
    R(x + 4, by + 9, 2, 1, C.ink);                                                     // Lächeln
    R(x + 1, y + 12, 2, 1, C.ink); R(x + 7, y + 12, 2, 1, C.ink);                       // Rädchen
    if (an) { P(x - 1, y + 11 - (Math.floor(S.time * 6) % 3), C.greyLight); P(x - 2, y + 10, C.greyLight); }
  }

  function drawSpuele(x, y, w, h, s) {
    const n = s.teller > 0 ? Math.min(4, s.teller) : 0;
    if (n > 0) {                                                 // Tellerstapel mit Soßenpunkt
      box(x + 11, y + 3 - n * 2, 7, n * 2 + 1, C.white);
      for (let i = 1; i < n; i++) R(x + 12, y + 3 - i * 2, 5, 1, C.greyLight);
      P(x + 14, y + 4 - n * 2, C.orange);
    }
    R(x + 4, y - 2, 1, 5, C.greyDark); R(x + 4, y - 2, 4, 1, C.greyDark); P(x + 7, y - 1, C.greyDark);   // Wasserhahn
    if (s.open > 0) { R(x + 7, y, 1, 4, WASSER); P(x + 5, y + 3, GLANZ); P(x + 9, y + 2, GLANZ); }
    R(x, y + 3, w, 3, C.ink); R(x + 1, y + 4, w - 2, 1, C.slab);                       // Arbeitsplatte
    R(x + 2, y + 4, 9, 1, C.greyLight);                                                // Becken
    box(x, y + 5, w, h - 5, C.wood);                                                   // Unterschrank
    R(x + 1, y + 6, w - 2, 1, C.woodLight);
    R(x + 9, y + 7, 1, h - 9, C.woodDark);
    P(x + 7, y + 10, C.ink); P(x + 11, y + 10, C.ink);
  }

  function drawTonnen(x, y, w, h, s) {
    for (let i = 0; i < 3; i++) {
      const bx = x + i * 8 + (i === 2 ? 1 : 0);
      const offen = s.open > 0 && s.deckel === i;
      box(bx, y + 3, 7, h - 3, TONNE[i]);
      R(bx + 1, y + 4, 1, h - 6, TONNE_L[i]);
      R(bx + 1, y + h - 2, 5, 1, TONNE_D[i]);
      if (offen) {                                              // Deckel hoch, die Tonne freut sich
        box(bx, y - 2, 7, 2, TONNE_D[i]);
        R(bx + 1, y + 3, 5, 1, C.inkSoft);
        P(bx + 2, y + 6, C.ink); P(bx + 4, y + 6, C.ink); R(bx + 2, y + 8, 3, 1, C.ink);
      } else {
        box(bx, y + 1, 7, 3, TONNE_D[i]);
        P(bx + 3, y, C.ink);                                    // Griff
      }
      P(bx + 1, y + h, C.ink); P(bx + 5, y + h, C.ink);         // Rädchen
    }
  }

  function drawSchwamm(x, y, w, h, s) {
    if (s.wiggle > 0) { R(x + 2, y, 2, 2, GLANZ); P(x + 6, y + 1, GLANZ); }        // Seifenblasen
    box(x, y + 2, w, 3, C.green);                               // Scheuerseite
    box(x, y + 4, w, h - 4, SCHW);
    R(x + 1, y + 5, w - 2, 1, SCHW_L);
    P(x + 2, y + 7, SCHW_D); P(x + 5, y + 8, SCHW_D); P(x + 7, y + 6, SCHW_D);
  }

  function drawBecher(x, y, w, h, s) {
    R(x + 3, y, 1, 6, C.pink); R(x + 2, y, 2, 1, GLANZ);        // Zahnbürsten
    R(x + 6, y + 1, 1, 5, C.green); R(x + 6, y + 1, 2, 1, GLANZ);
    box(x + 2, y + 4, 6, 6, C.teal);                            // Becher
    R(x + 3, y + 5, 1, 4, BECHER_L);
    box(x, y + h - 3, w, 3, C.wood);                            // Brettchen
  }

  // Flecken auf dem Boden (Render-Hook, nur angezeigter Ort): Krümel und kleine Pfoten in Pastell
  function drawFlecken(A2, S, view) {
    const d = S.ext && S.ext[ID];
    if (!d || !d.flecken) return;
    const L = view.L || PS.Loc.get(view.loc);
    if (!L) return;
    const loc = view.loc || PS.Loc.home;
    for (let i = 0; i < d.flecken.length; i++) {
      const f = d.flecken[i];
      if (f.loc !== loc) continue;
      const y = L.floorY(f.l) - 1, x = f.x;
      if (bild(f.k ? B_PFOTE : B_KRUEMEL, x, y + 1)) continue;   // HD: unten links auf dem Boden
      if (f.k) { A2.R(x, y - 1, 2, 1, PFOTE); A2.P(x, y - 2, PFOTE); A2.R(x + 3, y, 2, 1, PFOTE); A2.P(x + 4, y - 1, PFOTE); }
      else { A2.P(x, y, KRUEMEL); A2.P(x + 2, y - 1, KRUEMEL); A2.P(x + 4, y, KRUEMEL); }
    }
  }

  // ---------------------------------------------------------------------------
  // Antippen (ohne Figur): Bild und Ton im selben Bild
  function tapMaschine(S, o, r) {
    if (o.state.sauber > 0 && !(o.state.lauf > 0)) { ausraeumen(S, o, null); return; }
    o.state.drehBis = S.time + 2.5;                             // Trommel dreht bunt
    o.state.wiggle = 0.5;
    sfx(S_SPIN, { volume: 0.8 });
    PS.Sim.puff(S, ortVon(o), 'bubble', r.cx, r.y + 8, 3, { spread: 4, vy: -12 });
  }
  function tapKorb(S, o, r) {
    o.state.wiggle = 0.8;
    sfx('pop', { pitch: 1.2 });
    PS.Sim.puff(S, ortVon(o), X_SOCKE, r.cx, r.y, 1, { vx: 10, vy: -70, g: 300, life: 1.2, floor: r.y + 2 });
  }
  function tapLeine(S, o, r) {
    const s = o.state;
    if (s.stuecke > 0 && !(s.nass > 0)) { abnehmen(S, o, null); return; }   // trocken: ab in den Schrank
    s.flatterBis = S.time + 2.5;
    s.wiggle = s.stuecke > 0 ? 0 : 0.8;
    sfx(S_FLAP);
    if (s.nass > 0.4 && s.stuecke > 0) PS.Sim.puff(S, ortVon(o), X_TROPFEN, r.cx, r.y + 12, 3, { spread: 12, vy: 10, g: 200, life: 0.6, floor: r.y + r.h });
  }
  function tapDusche(S, o, r) {
    const s = o.state;
    if (s.on && !benutzt(o)) { s.on = false; sfx('tap'); return; }
    s.on = true;
    s.ausBis = S.time + 3;
    sfx(S_SHOWER);
    PS.Sim.puff(S, ortVon(o), 'steam', r.x + 10, r.y + 10, 3, { spread: 4, vy: -10, life: 1.4 });
  }
  function tapSauger(S, o, r) {
    o.state.brummBis = S.time + 1.2;
    o.state.wiggle = 1;
    sfx(S_HUM);
    if (!wischen(S, ortVon(o), o.level, r.cx, 26, null, 2, o)) PS.Sim.puff(S, ortVon(o), 'sparkle', r.x, r.y + r.h - 2, 2, { spread: 2 });
  }
  function tapSpuele(S, o, r) {
    const s = o.state;
    s.open = 1.5;
    sfx('wash', { volume: 0.8 });
    PS.Sim.puff(S, ortVon(o), 'bubble', r.x + 7, r.y + 3, 3, { spread: 4, vy: -12 });
    if (s.teller > 0) {                                         // ein Teller wird blitzeblank
      s.teller--;
      sfx(S_SQUEAK);
      PS.Sim.puff(S, ortVon(o), 'sparkle', r.x + 15, r.y + 2, 4, { spread: 3 });
    }
  }
  function tapTonnen(S, o, r) {
    o.state.deckel = (o.state.deckel + 1) % 3;                  // Durchwechseln: jede Tonne einmal
    o.state.open = 1.2;
    sfx(S_LID);
    PS.Sim.puff(S, ortVon(o), 'star', r.x + 4 + o.state.deckel * 8, r.y - 2, 1, { vy: -18 });
  }
  function tapSchwamm(S, o, r) {
    o.state.wiggle = 1.2;
    sfx(S_SQUEAK);
    PS.Sim.puff(S, ortVon(o), X_SCHAUM, r.cx, r.y + 2, 3, { spread: 4, vy: -16, life: 1 });
  }
  function tapBecher(S, o, r) {
    o.state.wiggle = 1.2;
    sfx(S_BRUSH, { volume: 0.7 });
    PS.Sim.puff(S, ortVon(o), X_SCHAUM, r.cx, r.y, 2, { spread: 3, vy: -14, life: 1 });
  }

  // ---------------------------------------------------------------------------
  // Posen (Arme: 0 unten, 1 oben) und ihre Effekte beim Benutzen
  const zweiHz = (t) => Math.floor(t * 4) % 2;
  const poses = {
    [P_WASCHEN]: { face: 'happy', arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; },
      fx: { every: 1.5, run(S, c, o) {
        if (!o) return;
        const r = rect(o);
        PS.Sim.puff(S, ortVon(o), X_SOCKE, c.x, c.y - 14, 1, { vx: (r.cx - c.x) * 2, vy: -40, g: 200, life: 0.6 });
        sfx('pop', { volume: 0.5 });
      } } },
    [P_AUFHAENGEN]: { face: 'happy', arms(t) { return [1, Math.floor(t * 3) % 2]; },
      fx: { every: 1.3, run(S, c, o) {
        if (!o || o.type !== LEINE) return;
        const s = o.state;
        if (!(s.stuecke >= 4)) {                                // noch ein Stück aufhängen
          const korb = naechstes(S, o, KORB, null, (k) => k.state.sauber > 0);
          if (korb) korb.state.sauber--;
          s.stuecke = (s.stuecke > 0 ? s.stuecke : 0) + 1;
          s.nass = 1;
        }
        s.flatterBis = S.time + 1.5;
        sfx(S_FLAP, { volume: 0.6 });
      } } },
    [P_DUSCHEN]: { face: 'happy', arms(t) { return [1, Math.floor(t * 3) % 2]; },
      bob(t) { return Math.floor(t * 2) % 2; },
      fx: { every: 1, run(S, c, o) {
        if (!o) return;
        const r = rect(o), loc = ortVon(o);
        PS.Sim.puff(S, loc, X_TROPFEN, r.x + 10, r.y + 6, 3, { spread: 3, vy: 40, g: 200, life: 0.7, floor: r.y + r.h - 3 });
        if (U.chance(0.5)) PS.Sim.puff(S, loc, 'steam', r.x + 8, r.y + 8, 2, { spread: 5, vy: -10, life: 1.4 });
        if (U.chance(0.35)) { PS.Sim.puff(S, loc, 'note', c.x, c.y - 26, 1, { vy: -16 }); PS.Sim.say(c, 'happy', 2); }   // Gesang
      } } },
    [P_SAUGEN]: { arms(t) { return [0, zweiHz(t)]; },
      fx: { every: 1.2, run(S, c, o) {
        if (!o) return;
        o.state.brummBis = S.time + 1.3;
        if (!wischeImZimmer(S, o, c, o)) sfx(S_HUM, { volume: 0.6 });
      } } },
    [P_SPUELEN]: { arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; },
      fx: { every: 1.4, run(S, c, o) {
        if (!o) return;
        const r = rect(o), loc = ortVon(o);
        o.state.open = 1.2;
        PS.Sim.puff(S, loc, 'bubble', r.x + 7, r.y + 3, 2, { spread: 4, vy: -10 });
        if (o.state.teller > 0) { o.state.teller--; sfx(S_SQUEAK, { volume: 0.7 }); PS.Sim.puff(S, loc, 'sparkle', r.x + 15, r.y + 2, 3, { spread: 3 }); }
      } } },
    [P_WEGWERFEN]: { face: 'happy', arms(t) { return [Math.floor(t * 2) % 2, 0]; },
      fx: { every: 0.8, run(S, c, o) {
        if (!o) return;
        o.state.deckel = (o.state.deckel + 1) % 3;
        o.state.open = 0.7;
        sfx(S_LID, { volume: 0.6 });
      } } },
    [P_WISCHEN]: { sitting: true, arms(t) { return [0, zweiHz(t)]; },
      overlay(S, c, F) { if (F.handR && !bild(B_WISCHEN, F.handR.x, F.handR.y)) R(F.handR.x - 1, F.handR.y, 3, 2, SCHW); },
      fx: { every: 1, run(S, c, o) {
        if (!wischen(S, ortVon(c), c.level, c.x, 30, c, 1, null)) { sfx(S_SQUEAK, { volume: 0.5 }); PS.Sim.puff(S, ortVon(c), X_SCHAUM, c.x + 4, c.y - 2, 2, { vy: -10 }); }
      } } },
    [P_ZAEHNE]: { face: 'happy', arms(t) { return [0, 1]; },
      overlay(S, c, F) {
        if (F.handR && !bild(ani(B_ZAEHNE, S.time), F.handR.x, F.handR.y)) R(F.handR.x, F.handR.y - 2 + zweiHz(S.time), 1, 3, C.pink);
      },
      fx: { every: 0.9, run(S, c) {
        fig(c).schaum = 6;
        sfx(S_BRUSH, { volume: 0.6 });
        PS.Sim.puff(S, ortVon(c), X_SCHAUM, c.x + 2, c.y - 16, 1, { vy: -12, life: 0.9 });
      } } },
  };

  // Schaumbart: bleibt nach dem Zähneputzen ein paar Sekunden (c.ext.haushalt.schaum, zählt in tickSlow runter).
  // HD: Bild fig.bart.<k>.haushalt:schaumbart, Klasse aus der Kopfbreite, Pivot Kopfmitte oben (hx + hw/2, headTop)
  // wie die Kopfteile des Kerns (plan/04 §6.2); der Schaum sitzt im Bild auf Mundhöhe. charLayers.sprite liefert den
  // Namen, der Kern setzt ihn und spiegelt bei dir < 0 um die Kopfmitte; ohne Figuren-Bilder (F.kit) zeichnet draw
  // dasselbe Bild an dieselbe Stelle, sonst die Rechtecke.
  const charLayers = [{
    id: N('schaumbart'), z: 'ueber',
    when(c) { const e = c.ext && c.ext[ID]; return !!(e && e.schaum > 0); },
    sprite(c, S, F) { return (F && B_BART[F.hw]) || null; },
    draw(S, c, F) {
      const my = F.headTop + F.hh - 3;
      const flip = (F.dir != null ? F.dir : c.dir) < 0;
      if (bild(B_BART[F.hw], F.x - Math.floor(F.hw / 2) + F.hw / 2, F.headTop, flip)) return;
      R(F.x - 2, my, 5, 2, GLANZ); P(F.x - 3, my + 1, GLANZ); P(F.x + 3, my, '#e8f6ff');
    },
  }];

  // ---------------------------------------------------------------------------
  // Aktionen (Figuren putzen ab und zu von selbst, nie als Pflicht)
  function nachts(ctx) { return ctx && typeof ctx.dl === 'number' && ctx.dl < 0.5; }
  function naechsterFleck(S, c) {
    const d = daten(S), loc = ortVon(c);
    let best = null, bestD = 1e9;
    for (const f of d.flecken) {
      if (f.loc !== loc) continue;
      const dd = Math.abs(f.x - c.x) + (f.l === c.level ? 0 : 200);
      if (dd < bestD) { best = f; bestD = dd; }
    }
    return best;
  }
  // Welcher Wäsche-Schritt steht an? { schritt: 'aus' | 'ab' | 'laden', obj, korb? }
  function waescheSchritt(S, c) {
    let m = null, leine = null, korb = null, freieM = null;
    const loc = ortVon(c);
    for (const o of S.objects) {
      if (o.held || ortVon(o) !== loc) continue;
      if (o.type === MASCHINE) {
        if (o.state.sauber > 0 && !(o.state.lauf > 0)) m = o;
        else if (!(o.state.lauf > 0) && !(o.state.sauber > 0)) freieM = o;
      } else if (o.type === LEINE && o.state.stuecke > 0 && !(o.state.nass > 0)) leine = o;
      else if (o.type === KORB && o.state.teile >= 2) korb = o;
    }
    if (m) return { schritt: 'aus', obj: m.id };
    if (leine) return { schritt: 'ab', obj: leine.id };
    if (korb && freieM) return { schritt: 'laden', obj: freieM.id, korb: korb.id };
    return null;
  }
  const ERWACHSENE = ['teen', 'erwachsen', 'senior'];

  const actions = {
    [A_PUTZEN]: {
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 90,
      plan(S, c, ctx) {
        if (nachts(ctx)) return null;
        const f = naechsterFleck(S, c);
        if (!f) return null;
        return { score: Math.min(60, (14 + flecken(S, f.loc) * 6) * lust(c)), target: { loc: f.loc, l: f.l, x: f.x } };
      },
      run(S, c, plan) {
        const t = plan && plan.target;
        if (!t) return false;
        return PS.Sim.walkTo(S, c, { loc: t.loc, level: t.l, x: t.x + 2 }, { action: A_PUTZEN, loc: t.loc, l: t.l, x: t.x + 2 });
      },
      // obj: irgendein Ding im Ort, damit der Kern die fx der Pose (Schaum, Quietschen) auch im busy zeigt
      arrive(S, c, goal) {
        const o = naechstes(S, c, null, 'haushalt', null) || naechstes(S, c, null, 'tisch', null);
        PS.Sim.busy(S, c, { dur: 2.5, pose: P_WISCHEN, action: A_PUTZEN, data: { loc: goal.loc, l: goal.l, x: goal.x, obj: o ? o.id : null } });
      },
      done(S, c, data, interrupted) {
        if (interrupted || !data) return;
        if (wischen(S, data.loc, data.l, data.x, 18, c, 3, null)) stolz(S, c, 1);
      },
    },
    [A_ABWASCH]: {
      band: 'routine', stages: ERWACHSENE, cooldown: 120,
      plan(S, c, ctx) {
        if (nachts(ctx)) return null;
        const o = naechstes(S, c, SPUELE, null, (x) => x.state.teller >= 3);
        return o ? { score: Math.min(55, 30 * lust(c)), target: o.id } : null;
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        return !!o && PS.Sim.walkTo(S, c, o, { action: A_ABWASCH, obj: o.id });
      },
      arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 5, pose: P_SPUELEN, action: A_ABWASCH, data: { obj: goal.obj } }); },
      done(S, c, data, interrupted) {
        const o = data && PS.Sim.findObj(S, data.obj);
        if (!o || interrupted) return;
        o.state.teller = 0;
        const r = rect(o);
        PS.Sim.puff(S, ortVon(o), 'sparkle', r.x + 14, r.y, 6, { spread: 4 });
        sfx(S_SQUEAK);
        stolz(S, c, 2);
        PS.emit(ID + ':sauber', { S, c, art: 'abwasch' });
      },
    },
    [A_WAESCHE]: {
      band: 'wunsch', stages: ERWACHSENE, cooldown: 120,
      plan(S, c, ctx) {
        if (nachts(ctx)) return null;
        const w = waescheSchritt(S, c);
        return w ? { score: Math.min(50, 26 * lust(c)), target: w } : null;
      },
      run(S, c, plan) {
        const w = plan && plan.target, o = w && PS.Sim.findObj(S, w.obj);
        return !!o && PS.Sim.walkTo(S, c, o, { action: A_WAESCHE, schritt: w.schritt, obj: w.obj, korb: w.korb || null });
      },
      arrive(S, c, goal) {
        PS.Sim.busy(S, c, { dur: 3, pose: goal.schritt === 'ab' ? P_AUFHAENGEN : P_WASCHEN, action: A_WAESCHE,
          data: { schritt: goal.schritt, obj: goal.obj, korb: goal.korb } });
      },
      done(S, c, data, interrupted) {
        const o = data && PS.Sim.findObj(S, data.obj);
        if (!o || interrupted) return;
        if (data.schritt === 'aus') ausraeumen(S, o, c);
        else if (data.schritt === 'ab') abnehmen(S, o, c);
        else if (data.schritt === 'laden') { laden(S, o, data.korb ? PS.Sim.findObj(S, data.korb) : null); stolz(S, c, 1); }
      },
    },
    [A_ZAEHNE]: {
      band: 'routine', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 200,
      // „zusammen Zähne putzen“ im Miteinander-Rad: nur morgens und abends, wenn ein Becher oder Waschbecken da ist
      ring: { icon: N('zahnbuerste'), on: 'char',
        when(S, a) { const ph = PS.Cal.phase(S); return (ph === 'morgen' || ph === 'abend') && !!zahnOrt(S, a); } },
      plan(S, c, ctx) {
        const ph = ctx && ctx.phase ? ctx.phase : PS.Cal.phase(S);
        if (ph !== 'morgen' && ph !== 'abend') return null;
        const key = (S.day || 0) * 2 + (ph === 'abend' ? 1 : 0);
        if (fig(c).zp === key) return null;
        const o = zahnOrt(S, c);
        return o ? { score: 42, target: o.id } : null;
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target) || zahnOrt(S, c);
        if (!o) return false;
        // Aus dem Miteinander-Rad: Die andere Figur putzt mit
        const b = plan && plan.fromUser && typeof plan.target === 'string' ? PS.Sim.findChar(S, plan.target) : null;
        if (b && b !== c) PS.Sim.Autonomy.runAction(S, b, A_ZAEHNE, null, { fromUser: true });
        return PS.Sim.walkTo(S, c, o, { action: A_ZAEHNE, obj: o.id, fromUser: !!(plan && plan.fromUser) });
      },
      arrive(S, c, goal) {
        fig(c).schaum = 8;
        PS.Sim.busy(S, c, { dur: 4, pose: P_ZAEHNE, action: A_ZAEHNE, data: { obj: goal.obj } });
      },
      done(S, c, data, interrupted) { if (!interrupted) zaehneFertig(S, c); },
    },
  };
  function zahnOrt(S, c) { return naechstes(S, c, BECHER, null, null) || naechstes(S, c, null, 'waschbecken', null); }
  function zaehneFertig(S, c) {
    const e = fig(c);
    const ph = PS.Cal.phase(S);
    e.zp = (S.day || 0) * 2 + (ph === 'abend' || ph === 'nacht' ? 1 : 0);
    e.schaum = Math.max(e.schaum || 0, 4);
    if (c.needs && typeof c.needs.hygiene === 'number') c.needs.hygiene = Math.min(100, c.needs.hygiene + 8);
    PS.Sim.puff(S, ortVon(c), 'sparkle', c.x + 2, c.y - 16, 4, { spread: 3 });
    sfx('sparkle', { at: c });
    daten(S).zaehne++;
    PS.emit(ID + ':zaehne', { S, c });
  }

  // ---------------------------------------------------------------------------
  // Typen
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const types = {
    [MASCHINE]: {
      w: 16, h: 18, movable: true, layer: PS.LAYER.FURN, place: 'innen',
      tags: ['waschmaschine', 'haushalt'], catalog: { group: 'haushalt', order: 10, price: 8 },
      state: { lauf: 0, ladung: 0, sauber: 0, drehBis: 0 }, persist: ['ladung', 'sauber'], resetOnLoad: { lauf: 0, on: false },
      sprite: bildMaschine, spriteStates: ZUSTAENDE[MASCHINE], draw: drawMaschine, tap: tapMaschine,
      tick(S, o, dt) { waschTick(S, o, dt); },
      // Benutzen: Die Figur steht daneben (Platz außerhalb der Maschine, 03 §6.1) und belädt sie
      use: { need: null, dur: 5, pose: P_WASCHEN, slots: [-6], stages: ALLE, sfx: S_SPIN,
        start(S, c, o) {
          if (o.state.lauf > 0) return;
          if (o.state.sauber > 0) ausraeumen(S, o, c);
          else laden(S, o, naechstes(S, o, KORB, null, (k) => k.state.teile > 0));
        } },
    },
    [KORB]: {
      w: 14, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'innen',
      tags: ['waeschekorb', 'haushalt'], catalog: { group: 'haushalt', order: 20, price: 2 },
      state: { teile: 0, sauber: 0 }, persist: ['teile', 'sauber'],
      sprite: bildKorb, spriteStates: ZUSTAENDE[KORB], draw: drawKorb, tap: tapKorb,
    },
    [LEINE]: {
      w: 40, h: 26, movable: true, layer: PS.LAYER.FURN, place: 'beides',
      tags: ['waescheleine', 'haushalt', 'garten'], catalog: { group: 'haushalt', order: 30, price: 5 },
      state: { stuecke: 0, nass: 0, flatterBis: 0 }, persist: ['stuecke', 'nass'],
      sprite: bildLeine, spriteStates: ZUSTAENDE[LEINE], draw: drawLeine, tap: tapLeine,
      use: { need: 'fun', rate: 6, dur: 5, pose: P_AUFHAENGEN, slots: [12, 28], stages: ['kind', 'teen', 'erwachsen', 'senior'], sfx: S_FLAP },
    },
    [DUSCHE]: {
      w: 16, h: 40, movable: true, layer: PS.LAYER.TALL, place: 'innen',
      tags: ['dusche', 'bad', 'waschen'], catalog: { group: 'haushalt', order: 40 },     // Grundbedarf: gratis
      state: { ausBis: 0 }, resetOnLoad: { on: false },
      sprite: bildDusche, spriteStates: ZUSTAENDE[DUSCHE], draw: drawDusche, tap: tapDusche,
      tick(S, o) { if (o.state.on && S.time > o.state.ausBis && !benutzt(o)) o.state.on = false; },
      use: { need: 'hygiene', rate: 14, dur: 6, pose: P_DUSCHEN, slots: [8], stages: ALLE, sfx: S_SHOWER, turnOn: true,
        end(S, c, o, interrupted) {
          o.state.ausBis = S.time + 0.5;
          if (interrupted) return;
          PS.Sim.puff(S, ortVon(c), 'sparkle', c.x, c.y - 18, 5, { spread: 6 });
          PS.Feelings.cause(S, c, 'zufrieden', { staerke: 1, quelle: ID });
        } },
    },
    [SAUGER]: {
      w: 10, h: 12, movable: true, layer: PS.LAYER.SMALL, place: 'innen',
      tags: ['staubsauger', 'putzen', 'haushalt'], catalog: { group: 'haushalt', order: 50, price: 6 },
      state: { brummBis: 0 },
      sprite: bildSauger, spriteStates: ZUSTAENDE[SAUGER], draw: drawSauger, tap: tapSauger,
      tick(S, o) { if (o.held) putzeUnter(S, o); },             // getragen über die Flecken ziehen
      use: { need: null, dur: 6, pose: P_SAUGEN, slots: [-5], stages: ['kind', 'teen', 'erwachsen', 'senior'], sfx: S_HUM,
        end(S, c, o, interrupted) { if (!interrupted) stolz(S, c, 1); } },
    },
    [SPUELE]: {
      w: 18, h: 18, movable: true, layer: PS.LAYER.FURN, place: 'innen',
      tags: ['spuele', 'kueche', 'haushalt'], catalog: { group: 'haushalt', order: 60, price: 6 },
      state: { teller: 2 }, persist: ['teller'],
      sprite: bildSpuele, spriteStates: ZUSTAENDE[SPUELE], draw: drawSpuele, tap: tapSpuele,
      use: { need: null, dur: 6, pose: P_SPUELEN, slots: [9], stages: ALLE, sfx: 'wash',
        end(S, c, o, interrupted) { if (!interrupted) { stolz(S, c, 1); PS.emit(ID + ':sauber', { S, c, art: 'abwasch' }); } } },
    },
    [TONNEN]: {
      w: 24, h: 14, movable: true, layer: PS.LAYER.FURN, place: 'beides',
      tags: ['muelltonnen', 'haushalt', 'garten'], catalog: { group: 'haushalt', order: 70, price: 4 },
      state: { deckel: 0 },
      sprite: bildTonnen, spriteStates: ZUSTAENDE[TONNEN], draw: drawTonnen, tap: tapTonnen,
      // Figur mit Hand-Ding auf die Tonnen: Das Ding wird fröhlich geschluckt (sonst benutzen wie immer)
      receive(S, o, c) {
        if (!c.item) return false;
        const it = PS.Sim.take(S, c);
        if (!it) return false;
        schlucken(S, o, null);
        PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID });
        return true;
      },
      use: { need: null, dur: 2.5, pose: P_WEGWERFEN, slots: [-5, 29], stages: ALLE, sfx: S_LID },
    },
    [SCHWAMM]: {
      w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'innen',
      tags: ['ding', 'schwamm', 'putzen', 'haushalt'], item: SCHWAMM, catalog: { group: 'haushalt', order: 80, price: 1 },
      sprite: bildSchwamm, spriteStates: ZUSTAENDE[SCHWAMM], draw: drawSchwamm, tap: tapSchwamm,
      tick(S, o) { if (o.held) putzeUnter(S, o); },
      use: { need: null, dur: 3, pose: P_WISCHEN, slots: [5], stages: ['kind', 'teen', 'erwachsen', 'senior'], sfx: S_SQUEAK },
    },
    [BECHER]: {
      w: 10, h: 12, wall: 22, movable: true, layer: PS.LAYER.WALL, place: 'innen',
      tags: ['zahnbecher', 'bad', 'haushalt'], catalog: { group: 'haushalt', order: 90 },   // Grundbedarf: gratis
      sprite: BECHER, draw: drawBecher, tap: tapBecher,
      use: { need: 'hygiene', rate: 6, dur: 4, pose: P_ZAEHNE, slots: [5], stages: ALLE, sfx: S_BRUSH,
        start(S, c) { fig(c).schaum = 8; },
        end(S, c, o, interrupted) { if (!interrupted) zaehneFertig(S, c); } },
    },
  };

  // Hand-Ding Schwamm: Ein Ding auf eine Figur ziehen, sie wischt sofort (itemUsed putzt um sie herum)
  const items = {
    [SCHWAMM]: {
      // HD: Bild an F.handR (Pivot = Handpunkt), gespiegelt nach Blickrichtung; sprite für hd/figuren, draw sonst
      sprite: B_ITEM,
      draw(x, y, dir) {
        if (bild(B_ITEM, x, y, dir < 0)) return;
        R(x - 2, y - 1, 5, 3, SCHW); R(x - 2, y - 2, 5, 1, C.green); P(x, y, SCHW_D);
      },
      use: { dur: 3, pose: P_WISCHEN, consume: false },
      objType: SCHWAMM, stages: ALLE,
    },
  };

  // ---------------------------------------------------------------------------
  // Töne (03 §4: weich, kurz, Spitze ≤ 0,30); Zufall nur über A.rnd
  const sounds = {
    [S_SPIN](A2, c, d, t, p, v) {
      A2.T(c, d, t, { w: 'triangle', f: 170 * p, f2: 230 * p, gl: 0.5, a: 0.08, h: 0.4, r: 0.3, v: 0.12 * v, lp: 700 });
      return A2.N(c, d, t, { f: 800 * p, f2: 1200 * p, gl: 0.6, q: 1.2, a: 0.1, h: 0.5, r: 0.3, v: 0.35 * v, trem: [6, 0.5] });
    },
    [S_RUMBLE](A2, c, d, t, p, v) {
      A2.T(c, d, t, { w: 'triangle', f: 110 * p, a: 0.05, h: 0.8, r: 0.3, v: 0.14 * v, trem: [10, 0.5], lp: 500 });
      return A2.N(c, d, t, { ft: 'lowpass', f: 380 * p, a: 0.05, h: 0.8, r: 0.3, v: 0.45 * v, trem: [12, 0.6] });
    },
    [S_HUM](A2, c, d, t, p, v) {
      A2.N(c, d, t, { f: 1500 * p, q: 0.9, a: 0.08, h: 0.4, r: 0.25, v: 0.14 * v });
      return A2.T(c, d, t, { w: 'triangle', f: 220 * p, f2: 262 * p, gl: 0.3, a: 0.08, h: 0.4, r: 0.25, v: 0.12 * v, lp: 900 });
    },
    [S_SQUEAK](A2, c, d, t, p, v) {
      const q = p * A2.rnd(0.92, 1.08);
      A2.T(c, d, t, { f: 1300 * q, f2: 1800 * q, gl: 0.06, a: 0.003, r: 0.08, v: 0.12 * v });
      return A2.T(c, d, t + 0.11, { f: 1500 * q, f2: 2100 * q, gl: 0.06, a: 0.003, r: 0.08, v: 0.1 * v });
    },
    [S_SHOWER](A2, c, d, t, p, v) {
      let end = A2.N(c, d, t, { f: 2200 * p, q: 0.6, a: 0.15, h: 0.5, r: 0.4, v: 0.3 * v });
      for (let i = 0; i < 4; i++) end = Math.max(end, A2.T(c, d, t + A2.rnd(0.1, 0.8), { f: A2.rnd(700, 1000) * p, f2: A2.rnd(1200, 1500) * p, gl: 0.04, a: 0.003, r: 0.05, v: 0.08 * v }));
      return end;
    },
    [S_BRUSH](A2, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 4; i++) end = A2.N(c, d, t + i * 0.13, { f: A2.rnd(2300, 2800) * p, q: 2, a: 0.01, r: 0.06, v: 0.3 * v });
      return end;
    },
    [S_LID](A2, c, d, t, p, v) {
      A2.N(c, d, t, { ft: 'lowpass', f: 600 * p, a: 0.003, r: 0.08, v: 0.4 * v });
      return A2.T(c, d, t, { w: 'triangle', f: 320 * p, f2: 190 * p, gl: 0.1, a: 0.003, r: 0.12, v: 0.25 * v });
    },
    [S_GULP](A2, c, d, t, p, v) {
      A2.T(c, d, t, { f: 420 * p, f2: 210 * p, gl: 0.09, a: 0.004, r: 0.1, v: 0.25 * v });
      return A2.T(c, d, t + 0.14, { f: 520 * p, f2: 900 * p, gl: 0.08, a: 0.004, r: 0.12, v: 0.15 * v });
    },
    [S_FLAP](A2, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 3; i++) end = A2.N(c, d, t + i * 0.12 + A2.rnd(0, 0.03), { f: 900 * p, q: 0.8, a: 0.02, r: 0.08, v: 0.3 * v });
      return end;
    },
  };

  // Partikel (höchstens 3 Rechtecke). HD: ein Bild p.haushalt:<art>[.<farbe>] mit Pivot auf dem Partikel, auf
  // Halbpixel (p.x, p.y). Funktion statt Frame-Name, weil Socke und Wäsche die Farbe nach p.seed wählen und ohne
  // Bild die Rechtecke bleiben sollen (ein Name allein fiele auf einen weißen Punkt zurück).
  const particles = {
    [X_SOCKE](A2, p, x, y) {
      const i = Math.floor(p.seed * 6);
      if (bild(B_SOCKE[i], p.x, p.y)) return;
      const col = BUNT[i]; A2.R(x - 1, y - 2, 2, 3, col); A2.R(x - 1, y + 1, 3, 1, col);
    },
    [X_TROPFEN](A2, p, x, y) { if (!bild(B_TROPFEN, p.x, p.y)) A2.R(x, y, 1, 2, WASSER); },
    [X_SCHAUM](A2, p, x, y) { if (!bild(B_SCHAUM, p.x, p.y)) { A2.R(x - 1, y - 1, 2, 2, GLANZ); A2.P(x + 1, y - 2, '#e8f6ff'); } },
    [X_WAESCHE](A2, p, x, y) {
      const i = Math.floor(p.seed * 4);
      if (bild(B_WAESCHE[i], p.x, p.y)) return;
      const col = PASTELL[i]; A2.R(x - 1, y - 1, 3, 2, col); A2.P(x, y + 1, col);
    },
  };

  // Symbole 7×7 (Miteinander-Rad). HD: A.icon nimmt icon.haushalt:<name> (14×14) aus dem Blatt, die Karten bleiben
  // Rückfall (plan/04 §5.7).
  const icons = {
    [N('zahnbuerste')]: { rows: ['.....ww', '....www', '...pp..', '..pp...', '.pp....', 'pp.....', 'p......'], pal: { w: '#e8f6ff', p: C.pink } },
    [N('schwamm')]: { rows: ['.......', 'ggggggg', 'ggggggg', 'yyyyyyy', 'yyoyyyy', 'yyyyoyy', 'yyyyyyy'], pal: { g: C.green, y: C.yellow, o: SCHW_D } },
  };

  // ---------------------------------------------------------------------------
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const zahl = (v) => { const n = Number(v); return isFinite(n) ? U.clamp(Math.floor(n), 0, 1e7) : 0; };
    const fl = [];
    if (Array.isArray(d.flecken)) {
      for (const f of d.flecken) {
        if (fl.length >= 40) break;
        if (!f || typeof f !== 'object' || typeof f.loc !== 'string' || !f.loc) continue;
        const x = Number(f.x), l = Number(f.l), bis = Number(f.bis);
        if (!isFinite(x) || !isFinite(l) || !isFinite(bis)) continue;
        fl.push({ loc: f.loc, l: U.clamp(Math.floor(l), 0, 9), x: Math.round(U.clamp(x, 0, 4000)), k: f.k ? 1 : 0, bis });
      }
    }
    return { flecken: fl, waschgaenge: zahl(d.waschgaenge), geputzt: zahl(d.geputzt), zaehne: zahl(d.zaehne), regen: d.regen === true };
  }

  PS.Packs.register({
    id: ID, version: 1,
    coreApi: 2,
    title: 'Blitzeblank (Haushalt)',
    requires: ['grundhaus'], optional: ['ausbau', 'wetter'], canDisable: true,
    types, items, poses, charLayers, actions, sounds, particles, icons, tune,

    // Belegungsplan Zuhause (Vorprüfung): Korb im OG-Treppenhaus, Becher im Bad; Sauger und Schwamm nur über die
    // Kiste. Garten ohne feste Plätze. Maschine und Leine im Keller bzw. Dachboden (ausbau), Treppe und Ankunft frei.
    placements: [
      { id: N('korb'), type: KORB, loc: 'zuhause', level: 1, x: 154, ifFree: true },
      { id: N('becher'), type: BECHER, loc: 'zuhause', level: 1, x: 345, ifFree: true },
      { id: N('maschine'), type: MASCHINE, loc: 'ausbau:keller', level: 0, x: 60, ifFree: true },
      { id: N('kellerkorb'), type: KORB, loc: 'ausbau:keller', level: 0, x: 80, ifFree: true },
      { id: N('leine'), type: LEINE, loc: 'ausbau:dachboden', level: 0, x: 145, ifFree: true },
    ],

    render: [{ id: N('flecken'), z: PS.Z.WALL_OBJ + 2, loc: null, draw: drawFlecken }],

    on: {
      // Nach dem Essen am Tisch: ein Teller in die Spüle, manchmal Krümel. Nach dem Umziehen: Wäsche in den Korb.
      objectUseEnd(e) {
        const S = e.S, o = e.o;
        if (!o || e.interrupted) return;
        if (hatTag(o, 'tisch')) {
          const sp = naechstes(S, o, SPUELE, null, null);
          if (sp) sp.state.teller = U.clamp((sp.state.teller || 0) + 1, 0, 4);
          if (U.chance(tune.kruemelChance)) fleckHinzu(S, ortVon(o), o.level, o.x + U.rand(2, breite(o) - 4), 0);
        } else if (hatTag(o, 'kleiderschrank')) {
          waescheInKorb(S, o, 1);
        }
      },
      objectMoved(e) { ablegen(e.S, e.o); },
      weatherChange(e) {
        const d = daten(e.S);
        d.regen = e.weather === 'regen';
        if (e.weather === 'wind') for (const o of e.S.objects) if (o.type === LEINE) o.state.flatterBis = e.S.time + 4;
      },
      itemUsed(e) {
        if (e.item !== SCHWAMM || !e.c) return;
        if (wischen(e.S, ortVon(e.c), e.c.level, e.c.x, 34, e.c, 3, null)) stolz(e.S, e.c, 1);
        else PS.Sim.puff(e.S, ortVon(e.c), X_SCHAUM, e.c.x + 4, e.c.y - 4, 3, { spread: 4, vy: -12 });
      },
      // Tiere in die Maschine? Nie: Sie landen daneben (03 §6.1)
      petDropped(e) {
        const o = e.onObject;
        if (o && o.type === MASCHINE && e.pet) e.pet.x = o.x - 8 >= 4 ? o.x - 8 : o.x + breite(o) + 8;
      },
      charSpawned(e) { if (e.c) { const f = fig(e.c); if (typeof f.lust !== 'number') f.lust = Math.round(U.rand(0.4, 1.6) * 100) / 100; } },
    },

    tickSlow(S) {
      const d = daten(S), now = jetzt(S);
      for (let i = d.flecken.length - 1; i >= 0; i--) if (!(d.flecken[i].bis > now)) d.flecken.splice(i, 1);   // nach einem Tag weg
      for (const c of S.chars) { const e = c.ext && c.ext[ID]; if (e && e.schaum > 0) e.schaum = Math.max(0, e.schaum - 1); }
      const wetter = PS.Env.weather(S);
      let tonnen = false;
      for (const o of S.objects) {
        if (o.type === LEINE) {
          const s = o.state;
          if (!(s.stuecke > 0) || !(s.nass > 0)) continue;
          const L = PS.Loc.of(o), r = L.objRect(o);
          const draussen = L.isOutdoor(r.x + r.w / 2, r.y);
          if (draussen && (wetter === 'regen' || wetter === 'schnee')) continue;          // trocknet später weiter
          s.nass = Math.max(0, s.nass - (wetter === 'wind' && draussen ? 2 : 1) / tune.trockenSek);
          if (s.nass === 0) { sfx('sparkle', { volume: 0.5, at: o }); PS.Sim.puff(S, ortVon(o), 'sparkle', r.x + r.w / 2, r.y + 8, 4, { spread: 12 }); }
        } else if (o.type === TONNEN) tonnen = true;
      }
      // Abgelegt, ohne dass der Kern objectMoved sendet: Korb auf Maschine/Leine, Ding auf den Tonnen (echte Überlappung)
      for (let i = S.objects.length - 1; i >= 0; i--) {
        const o = S.objects[i];
        if (!o || o.held) continue;
        if (o.type === KORB ? o.state.teile > 0 || o.state.sauber > 0 : tonnen && o.type !== TONNEN && hatTag(o, 'ding')) ablegen(S, o, -3);
      }
      const pets = PS.Pets.list(S);                            // Pfotenspuren (bei Regen öfter)
      for (let i = 0; i < pets.length; i++) {
        const pet = pets[i];
        if (pet.mode === 'walk' && U.chance(tune.pfotenChance * (d.regen ? 3 : 1))) fleckHinzu(S, ortVon(pet), pet.level, pet.x, 1);
      }
    },

    newGame(S) { daten(S); verteileLust(S); },
    added(S) { daten(S); verteileLust(S); },
    loaded(S) {
      daten(S);
      verteileLust(S);
      // Ein Waschgang, der beim Speichern lief, ist inzwischen fertig
      for (const o of S.objects) if (o.type === MASCHINE && o.state.ladung > 0 && !(o.state.lauf > 0)) { o.state.sauber = o.state.ladung; o.state.ladung = 0; }
    },

    ui: { settings: { flecken: { label: 'Krümel und Pfotenspuren zum Wegputzen', type: 'toggle', default: true } } },

    save: { sanitize(d) { return sanitize(d); } },

    api: { flecken, fleckHinzu, wischen, waescheInKorb, laden, aufhaengen, abnehmen, ausraeumen },
  });
})(globalThis.PS = globalThis.PS || {});
