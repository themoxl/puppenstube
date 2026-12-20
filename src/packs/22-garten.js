// Pack „Gemüsebeet“ (garten, 01 §3 Nr. 27, Welle 2): säen, gießen, wachsen sehen, riesige Möhren ernten.
//
// Tut:
//   - Beet (30×10) und Hochbeet (30×14) mit je 3 Mulden. Antippen ohne Figur: Reifes wird geerntet (plopp, die
//     Ernte liegt daneben), leere Mulden bekommen Samen, sonst wackeln die Pflanzen. Mit Figur (use): Die
//     Figur erntet, sät oder gießt, je nachdem was gerade dran ist. Pflanzen verwelken nie.
//   - Samenkiste (10×10): Antippen wechselt die Tüte (Möhre, Tomate, Erdbeere, Salat, Kürbis, Sonnenblume).
//     Gesät wird immer die Tüte der nächsten Samenkiste am Ort, ohne Kiste der Reihe nach.
//   - Gießkanne (14×10, Ding): über ein Beet ziehen oder daneben antippen gießt; die Pflanzen machen sofort
//     einen Ruck. Als Hand-Ding: Figur mit Kanne auf ein Beet ziehen gießt. Regen gießt mit.
//   - Reife Pflanzen noch weiter gießen macht Riesengemüse (Riesenmöhre, Riesenkürbis, sonst doppelte Ernte).
//     Mit Können „gärtnern“ ab 3 Sternen wächst es von selbst riesig. Die Sonnenblume wird größer als die
//     Figuren, der Kürbis wird riesig.
//   - Ernte: Dinge (Tag 'ding') zum Essen, Verschenken und Verkaufen (items.wert). Mehr als tune.maxLose lose
//     Ernte-Dinge je Ort wandern in den Vorrat (api.vorrat). Möhre, Tomate und Erdbeere sind Zutaten für
//     kochen: Tag 'zutat:<z>' am Typ, Feld zutat am Hand-Ding.
//   - Vogelscheuche (16×32): winkt beim Antippen, ein Vögelchen fliegt hoch und kommt wieder.
//   - Schmetterlinge und Marienkäfer über wachsenden Beeten (Render-Hook, tagsüber, nicht bei Regen/Schnee
//     oder im Winter; Elternschalter). Keine Wespen. Ist das Pack krabbeltiere an, übernimmt es die Tiere
//     (Entscheidung 19); die Beete tragen dafür den Tag 'beet'.
//   - Autonome Aktion 'garten:gaertnern': Figuren ernten, säen und gießen von selbst (Band wunsch).
// Bietet: Ereignisse 'garten:gesaet', 'garten:gegossen', 'garten:reif', 'garten:riesig', 'garten:geerntet'
//   ({S, o, c?, sorte, i, riesig?, typ?}); API PS.Packs.api('garten'): SORTEN, istBeet(o), saeen(S, o, sorte, c),
//   giessen(S, o, c), ernten(S, o, c), reife(o), vorrat(S), nimmVorrat(S, name), zutat(itemId) (Zutaten-Name
//   für kochen: moehre, tomate, beeren), sorteVon(o, i).
// Nutzt: PS.Cal.season/daylight, PS.Env.weather, PS.Sim.puff/sfx/isVisible/walkTo/busy/findObj,
//   PS.World.addObject/removeObject, PS.Loc, PS.Wallet (catalog.price, items.wert), PS.Feelings.cause
//   ('stolz' beim Ernten, 'verspielt' beim Gießen), PS.Skills.level (gaertnern ≥ 3 → Riesengemüse),
//   Tag/Typ-Fähigkeit 'gaertnern' (Übung), Ereignisse weatherChange, itemUsed, Filter objectAvailable,
//   o.held/o.heldY der Kanne in type.tick (Tragen über das Beet, Abstellen daneben).
//   Optional (weich): wetter, kochen, geld, charakter, gefuehle, einrichten, krabbeltiere.
// Kern-Wünsche (offen, core-v2): Tipp-Punkt r.tx in tap (K9; mit Feature-Abfrage, ohne ihn nimmt das Beet die
//   erste passende Mulde); use.tick ruft der Kern noch nicht auf (Behelf: use.end tut die Arbeit am Stück).
//   Siehe plan/core-requests/garten-use-tick-und-tippunkt.md.
// Stil: Farben aus PS.C bzw. gemischt, Natur ohne Umriss, Dinge zum Anfassen mit C.ink-Umriss, ≤ 60 Rechtecke.
// HD (plan/04 §5, H2 Teil 2): Bilder im Blatt 22-garten/art/garten.json (Generator art-src/garten.mjs, dort die
//   Liste Frame → Herkunft). Jeder Typ hat sprite (Beet/Hochbeet trocken/nass, Samenkiste je Sorte und offen,
//   Vogelscheuche mit/ohne Vogel und winkend, Gießkanne und gießend, Ernte-Dinge); overlay zeichnet Bewegtes mit
//   A.spr: leere Mulden, Pflanzen je Sorte und Stufe (Wackeln und Nicken auf Halbpixel, Ruck beim Gießen,
//   Reif-Funkeln R2), den Vogel der Scheuche. Bildtafel: garten:beet.vorschau. Hand-Dinge item.<typ> (Slice
//   griff, zeichnet der Figuren-Kern ab hd/figuren), Pose-Overlay, Partikel und Falter über A.spr. Fehlt ein Bild
//   (z. B. ohne eingebettete Bilder), zeichnet die alte Funktion wie bisher (Mischbetrieb, draw bleibt bis H3).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'garten';
  const BEET = ID + ':beet', HOCHBEET = ID + ':hochbeet', KISTE = ID + ':samenkiste';
  const SCHEUCHE = ID + ':vogelscheuche', KANNE = ID + ':giesskanne';
  const POSE = ID + ':gaertnern', SCHNUPPERN = ID + ':schnuppern';
  const ACT = ID + ':gaertnern';
  const SND_SEED = ID + ':garden_seed', SND_POUR = ID + ':garden_pour', SND_GROW = ID + ':garden_grow';
  const SND_PLUCK = ID + ':garden_pluck', SND_RUSTLE = ID + ':garden_rustle';
  const TROPFEN = ID + ':tropfen', SAMEN = ID + ':samen', KRUEMEL = ID + ':erde', KNOLLE = ID + ':knolle';
  const SKILL = 'gaertnern';

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt, nie pro Bild)
  const INK = C.ink;
  const ERDE = C.soil, ERDE_D = C.soilDark, ERDE_H = U.mix(C.soil, C.white, 0.22), ERDE_NASS = U.mix(C.soil, C.ink, 0.28);
  const STEIN = C.stone, STEIN_D = U.mix(C.stone, C.ink, 0.25);
  const HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_H = C.woodLight;
  const BL = C.green, BL_D = C.grassDark, BL_H = C.grassLight;
  const OR = C.orange, OR_D = U.mix(C.orange, C.ink, 0.22), OR_H = U.mix(C.orange, C.white, 0.35);
  const ROT = C.red, ROT_H = U.mix(C.red, C.white, 0.45);
  const BEERE = U.mix(C.red, C.pink, 0.25);
  const GELB = C.yellow, GELB_D = U.mix(C.yellow, C.orange, 0.5);
  const BRAUN = C.brown, BRAUN_D = U.mix(C.brown, C.ink, 0.3);
  const KUERBIS = U.mix(C.orange, C.yellow, 0.12), KUERBIS_D = U.mix(C.orange, C.ink, 0.25), KUERBIS_H = U.mix(C.orange, C.white, 0.4);
  const SALAT = C.grassLight, SALAT_D = C.green, SALAT_H = U.mix(C.grassLight, C.white, 0.35);
  const STROH = U.mix(C.yellow, C.woodLight, 0.45), STROH_D = U.mix(STROH, C.ink, 0.25), STROH_H = U.mix(STROH, C.white, 0.4);
  const SACK = U.mix(C.woodLight, C.white, 0.45);
  const HEMD = C.blue, HEMD_D = U.mix(C.blue, C.ink, 0.25), HEMD_H = U.mix(C.blue, C.white, 0.3), FLICKEN = C.red;
  const KANNE_F = C.teal, KANNE_D = U.mix(C.teal, C.ink, 0.25), KANNE_H = U.mix(C.teal, C.white, 0.4);
  const WASSER = '#7fc8f0';
  const SAAT = U.mix(C.woodLight, C.white, 0.3);
  const PAPIER = C.white;
  const FALTER = [C.yellow, C.pink, C.white, C.purple];
  const FALTER_BILD = ['gelb', 'rosa', 'weiss', 'lila'].map((f) => [ID + ':falter.' + f + '.0', ID + ':falter.' + f + '.1']);

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5): Frame-Namen nach art-src/garten.mjs. bild() zeichnet nur, was da und dekodiert ist,
  // und meldet sonst false (dann zeichnet der Aufrufer den alten Code); fehlende Bilder zählt so niemand doppelt.
  const half = (v) => Math.round(v * 2) / 2;
  const bildDa = (name) => !!PS.Sprites && PS.Sprites.drawable(name);
  function bild(name, x, y, flip) { return bildDa(name) && PS.Art.spr(name, x, y, flip); }
  // Frame eines frameTags zur Zeit t (Sekunden); ohne Laufzeit der erste Frame
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');
  // Oberkante eines Bildes über seinem Anker (logische px), für das Reif-Funkeln; einmal je Frame nachgesehen
  const BILD_OBEN = Object.create(null);
  function obenVon(name) {
    let v = BILD_OBEN[name];
    if (v === undefined) {
      const f = PS.Sprites && PS.Sprites.frame(name);
      v = f ? f.py / 2 : 8;
      if (f) BILD_OBEN[name] = v;
    }
    return v;
  }

  // ---------------------------------------------------------------------------
  // Sorten, Ernte, Beete
  const SORTEN = ['moehre', 'tomate', 'erdbeere', 'salat', 'kuerbis', 'sonnenblume'];
  const TUETE = [OR, ROT, BEERE, BL, KUERBIS, GELB];                    // Farbe der Samentüte je Sorte
  // Ernte je Sorte: [normal, riesig]; ohne Riesen-Typ gibt eine Riesenpflanze zwei Stück
  const ERNTE = {
    moehre: ['moehre', 'riesenmoehre'], tomate: ['tomate', null], erdbeere: ['erdbeere', null],
    salat: ['salat', null], kuerbis: ['kuerbis', 'riesenkuerbis'], sonnenblume: ['sonnenblume', null],
  };
  const ERNTE_NAMEN = ['moehre', 'riesenmoehre', 'tomate', 'erdbeere', 'salat', 'kuerbis', 'riesenkuerbis', 'sonnenblume'];
  const ZUTAT = { moehre: 'moehre', riesenmoehre: 'moehre', tomate: 'tomate', erdbeere: 'beeren' };   // Namen aus kochen (01 §13)
  const ERNTE_TYP = {};                                                   // Typname → kurzer Name
  for (const n of ERNTE_NAMEN) ERNTE_TYP[ID + ':' + n] = n;

  const MX = [5, 15, 25];                                                 // Mulden (x-Versatz)
  const PK = ['p0', 'p1', 'p2'], GK = ['g0', 'g1', 'g2'], RK = ['r0', 'r1', 'r2'], JK = ['j0', 'j1', 'j2'];
  // winterfest: wächst im Winter draußen normal weiter (Hochbeet mit Abdeckung)
  const BEETE = { [BEET]: { gy: 5, winterfest: false }, [HOCHBEET]: { gy: 5, winterfest: true } };
  const BEET_STATE = { p0: 0, p1: 0, p2: 0, g0: 0, g1: 0, g2: 0, r0: 0, r1: 0, r2: 0, j0: -99, j1: -99, j2: -99, nass: -99, k: 0 };
  const BEET_PERSIST = ['p0', 'p1', 'p2', 'g0', 'g1', 'g2', 'r0', 'r1', 'r2'];

  const tune = { wachsen: 0.011, giessen: 0.22, riesig: 1.6, maxLose: 8, regen: 2.5, winter: 0.4 };

  const num = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);
  const istBeet = (o) => !!(o && BEETE[o.type]);
  const ortVon = (o) => (o && o.loc) || PS.Loc.home;
  const sichtbar = (S, loc) => PS.Sim.isVisible(S, loc);
  const sorteVon = (o, i) => { const p = num(o.state[PK[i]]) | 0; return p > 0 && p <= SORTEN.length ? SORTEN[p - 1] : null; };
  const reif = (o, i) => num(o.state[PK[i]]) > 0 && num(o.state[GK[i]]) >= 1;
  function hashId(id) {
    let h = 7;
    const s = id || '';
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 1023;
    return h;
  }

  // Pack-Daten in S.ext.garten (der Kern legt sie über sanitize an; hier zur Sicherheit auch selbst)
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const int = (v, max) => { const n = Number(v); return isFinite(n) ? U.clamp(Math.floor(n), 0, max) : 0; };
    const src = d.vorrat && typeof d.vorrat === 'object' && !Array.isArray(d.vorrat) ? d.vorrat : {};
    const vorrat = {};
    for (const k of ERNTE_NAMEN) { const n = int(src[k], 9999); if (n) vorrat[k] = n; }
    return { geerntet: int(d.geerntet, 1e6), gesaet: int(d.gesaet, 1e6), riesen: int(d.riesen, 1e6),
      naechste: int(d.naechste, SORTEN.length - 1), vorrat };
  }
  function daten(S) {
    const ext = S.ext || (S.ext = {});
    return ext[ID] || (ext[ID] = sanitize(undefined));
  }

  function rect(o) {
    const r = PS.Loc.of(o).objRect(o);
    r.cx = r.x + r.w / 2;
    return r;
  }
  function draussen(o) {
    const L = PS.Loc.of(o), r = L.objRect(o);
    return !!L.isOutdoor(r.x + r.w / 2, r.y);
  }

  // ---------------------------------------------------------------------------
  // Gärtnern: säen, gießen, reifen, ernten
  // Sorte für eine neue Saat: Tüte der nächsten Samenkiste am Ort, sonst der Reihe nach
  function naechsteSorte(S, o) {
    let best = null, bestD = 1e9;
    for (const k of S.objects) {
      if (k.type !== KISTE || k.held || ortVon(k) !== ortVon(o)) continue;
      const d = Math.abs(k.x - o.x) + (k.level === o.level ? 0 : 200);
      if (d < bestD) { bestD = d; best = k; }
    }
    if (best) return SORTEN[U.clamp(num(best.state.sorte) | 0, 0, SORTEN.length - 1)];
    const d = daten(S);
    const s = SORTEN[d.naechste % SORTEN.length];
    d.naechste = (d.naechste + 1) % SORTEN.length;
    return s;
  }

  function pflanzX(o, i) { return o.x + MX[i]; }
  function erdY(o) { const r = PS.Loc.of(o).objRect(o); return r.y + BEETE[o.type].gy; }

  /** Eine leere Mulde besäen. @returns {boolean} */
  function saeenIn(S, o, i, c, sorte) {
    const s = o.state, n = SORTEN.indexOf(sorte);
    if (n < 0 || num(s[PK[i]]) > 0) return false;
    s[PK[i]] = n + 1;
    s[GK[i]] = 0;
    s[RK[i]] = c && PS.Skills.level(S, c, SKILL) >= 3 ? 1 : 0;
    s[JK[i]] = S.time;
    daten(S).gesaet++;
    const loc = ortVon(o);
    if (sichtbar(S, loc)) {
      const y = erdY(o);
      PS.Sim.puff(S, loc, SAMEN, pflanzX(o, i), y - 6, 4, { spread: 2, vy: -20, g: 160, life: 0.7, floor: y });
      PS.Sim.sfx(SND_SEED, { pitch: U.rand(0.92, 1.08) });
    }
    PS.emit(ID + ':gesaet', { S, o, c: c || null, sorte, i });
    return true;
  }

  function reifWerden(S, o, i) {
    const loc = ortVon(o);
    if (sichtbar(S, loc)) {
      PS.Sim.puff(S, loc, 'sparkle', pflanzX(o, i), erdY(o) - 8, 5, { spread: 5 });
      PS.Sim.sfx(SND_GROW, { volume: 0.7, pitch: U.rand(0.95, 1.1) });
    }
    PS.emit(ID + ':reif', { S, o, sorte: sorteVon(o, i), i });
  }

  /**
   * Ein Beet gießen: jede Pflanze macht einen Ruck nach oben. Reife Pflanzen weiter gießen macht sie riesig.
   * @param {boolean} [leise]  ohne Klang (Regen)
   * @returns {number} Anzahl gegossener Pflanzen
   */
  function giessen(S, o, c, leise) {
    if (!istBeet(o)) return 0;
    const s = o.state, loc = ortVon(o), zeigen = sichtbar(S, loc);
    let n = 0;
    for (let i = 0; i < 3; i++) {
      if (num(s[PK[i]]) <= 0) continue;
      n++;
      s[JK[i]] = S.time;
      const g = num(s[GK[i]]);
      if (g < 1) {
        s[GK[i]] = Math.min(1, g + tune.giessen);
        if (s[GK[i]] >= 1) reifWerden(S, o, i);
      } else if (!num(s[RK[i]])) {
        s[GK[i]] = g + tune.giessen * 0.5;
        if (s[GK[i]] >= tune.riesig) {
          s[GK[i]] = 1;
          s[RK[i]] = 1;
          if (zeigen) {
            PS.Sim.puff(S, loc, 'sparkle', pflanzX(o, i), erdY(o) - 12, 10, { spread: 9, color: GELB });
            PS.Sim.sfx(SND_GROW, { pitch: 0.8 });
          }
          PS.emit(ID + ':riesig', { S, o, c: c || null, sorte: sorteVon(o, i), i });
        }
      }
    }
    s.nass = S.time;
    if (zeigen) {
      const r = rect(o);
      PS.Sim.puff(S, loc, TROPFEN, r.cx, r.y - 6, 6, { spread: 12, vy: 10, g: 180, life: 0.7, floor: r.y + BEETE[o.type].gy });
      if (!leise) PS.Sim.sfx(SND_POUR, { volume: 0.8, pitch: U.rand(0.93, 1.07) });
    }
    if (c) PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID });
    PS.emit(ID + ':gegossen', { S, o, c: c || null, n });
    return n;
  }

  // Wohin mit der Ernte: neben das Beet, sonst davor. Zu viele lose Dinge im Ort → Vorrat.
  function loseErnte(S, loc) {
    let n = 0;
    for (const x of S.objects) if (ERNTE_TYP[x.type] && ortVon(x) === loc && !x.state.gegessen) n++;
    return n;
  }
  function ablageX(S, bed, w, i, k) {
    const L = PS.Loc.of(bed), bw = BEETE[bed.type] ? PS.R.types[bed.type].w : 30;
    const max = Math.max(0, L.width - w);
    const rechts = i >= 1;
    const x = rechts ? bed.x + bw + 1 + k * (w + 1) : bed.x - w - 1 - k * (w + 1);
    if (x >= 0 && x <= max) return x;
    return U.clamp(bed.x + MX[i] - Math.floor(w / 2), 0, max);
  }
  function ablegen(S, bed, name, i, k) {
    const typ = ID + ':' + name, t = PS.R.types[typ], loc = ortVon(bed);
    let obj = null;
    if (t && loseErnte(S, loc) < tune.maxLose) {
      obj = PS.World.addObject(S, { type: typ, loc, level: bed.level, x: ablageX(S, bed, t.w, i, k) });
    }
    if (obj) {
      if (sichtbar(S, loc)) { const r = rect(obj); PS.Sim.puff(S, loc, 'sparkle', r.cx, r.y, 4, { spread: 5 }); }
      return obj;
    }
    // kein Platz (zu viel loses Gemüse oder der Ort ist voll): ab in den Vorrat, die Knolle hüpft hoch
    const v = daten(S).vorrat;
    v[name] = Math.min(9999, (v[name] || 0) + 1);
    if (sichtbar(S, loc)) {
      PS.Sim.puff(S, loc, KNOLLE, pflanzX(bed, i), erdY(bed) - 6, 1,
        { vy: -60, vx: 0, life: 1, color: name.indexOf('kuerbis') >= 0 ? KUERBIS : name === 'moehre' || name === 'riesenmoehre' ? OR : ROT });
    }
    return null;
  }

  /** Eine reife Pflanze ernten. @returns {boolean} */
  function erntenAus(S, o, i, c) {
    if (!reif(o, i)) return false;
    const s = o.state, sorte = sorteVon(o, i), riesig = !!num(s[RK[i]]);
    s[PK[i]] = 0; s[GK[i]] = 0; s[RK[i]] = 0; s[JK[i]] = S.time;
    const e = ERNTE[sorte];
    const name = riesig && e[1] ? e[1] : e[0];
    const stueck = riesig && !e[1] ? 2 : 1;
    for (let k = 0; k < stueck; k++) ablegen(S, o, name, i, k);
    const d = daten(S);
    d.geerntet++;
    if (riesig) d.riesen++;
    const loc = ortVon(o);
    if (sichtbar(S, loc)) {
      const y = erdY(o);
      PS.Sim.puff(S, loc, KRUEMEL, pflanzX(o, i), y - 2, 5, { spread: 3, vy: -40, g: 170, life: 0.8, floor: y + 4 });
      PS.Sim.sfx(SND_PLUCK, { pitch: riesig ? 0.75 : U.rand(0.92, 1.1) });
    }
    if (c) PS.Feelings.cause(S, c, 'stolz', { staerke: riesig ? 3 : 2, quelle: ID });
    PS.emit(ID + ':geerntet', { S, o, c: c || null, sorte, i, riesig, typ: ID + ':' + name });
    return true;
  }

  function ersteMulde(o, pred) { for (let i = 0; i < 3; i++) if (pred(o, i)) return i; return -1; }
  // Mulde unter dem Finger, wenn der Kern den Tipp-Punkt r.tx liefert und sie passt; sonst die erste passende
  function mulde(o, r, pred) {
    const i = typeof r.tx === 'number' ? U.clamp(Math.round((r.tx - o.x - 5) / 10), 0, 2) : -1;
    return i >= 0 && pred(o, i) ? i : ersteMulde(o, pred);
  }
  const leer = (o, i) => num(o.state[PK[i]]) <= 0;
  const waechst = (o, i) => num(o.state[PK[i]]) > 0 && num(o.state[GK[i]]) < 1;

  // Was ist an einem Beet dran? 'ernten' | 'saeen' | 'giessen'
  function tutFuer(o) {
    if (ersteMulde(o, reif) >= 0) return 'ernten';
    if (ersteMulde(o, leer) >= 0) return 'saeen';
    return 'giessen';
  }
  // Wie lohnend ist das Beet für die Autonomie (0 = nichts zu tun)
  function arbeitWert(S, o, regen) {
    if (ersteMulde(o, reif) >= 0) return 45;
    if (ersteMulde(o, leer) >= 0) return 26;
    if (!regen && ersteMulde(o, waechst) >= 0) return 18;
    return 0;
  }
  /** Eine Arbeit am Beet tun; alles = alle passenden Mulden. @returns {number} erledigt */
  function arbeiten(S, o, c, tut, alles) {
    let n = 0;
    if (tut === 'ernten') {
      for (let i = 0; i < 3; i++) if (erntenAus(S, o, i, c)) { n++; if (!alles) break; }
    } else if (tut === 'saeen') {
      for (let i = 0; i < 3; i++) if (leer(o, i) && saeenIn(S, o, i, c, naechsteSorte(S, o))) { n++; if (!alles) break; }
    } else if (tut === 'giessen') {
      n = giessen(S, o, c);
    }
    return n;
  }

  // ---------------------------------------------------------------------------
  // Antippen (ohne ausgewählte Figur)
  function tapBeet(S, o, r) {
    let i = mulde(o, r, reif);
    if (i >= 0) { erntenAus(S, o, i, null); return; }
    i = mulde(o, r, leer);
    if (i >= 0) { saeenIn(S, o, i, null, naechsteSorte(S, o)); return; }
    // alles wächst: die Pflanzen wackeln (Hochbeet: die getippte bzw. eine nach der anderen)
    const loc = ortVon(o);
    if (o.type === HOCHBEET) {
      const k = typeof r.tx === 'number' ? mulde(o, r, waechst) : (num(o.state.k) | 0) % 3;
      o.state.k = k + 1;
      o.state[JK[k]] = S.time;
      if (sichtbar(S, loc)) PS.Sim.puff(S, loc, 'leaf', pflanzX(o, k), r.y, 2, { spread: 3, vy: -12, g: 20, life: 1.4 });
    } else {
      o.state.wiggle = 1;
      if (sichtbar(S, loc)) PS.Sim.puff(S, loc, 'leaf', r.cx, r.y, 3, { spread: 10, vy: -12, g: 20, life: 1.4 });
    }
    PS.Sim.sfx(SND_RUSTLE, { pitch: U.rand(0.9, 1.1) });
  }

  function tapKiste(S, o, r) {
    const s = o.state;
    s.sorte = ((num(s.sorte) | 0) + 1) % SORTEN.length;
    s.open = 1.2;
    PS.Sim.sfx(SND_RUSTLE, { pitch: 1.15 });
    const loc = ortVon(o);
    if (sichtbar(S, loc)) PS.Sim.puff(S, loc, SAMEN, r.cx, r.y, 3, { spread: 3, vy: -30, g: 160, life: 0.8, floor: r.y + r.h });
  }

  function tapScheuche(S, o, r) {
    o.state.open = 1.6;
    PS.Sim.sfx(SND_RUSTLE, { pitch: 0.85 });
    if (S.time - num(o.state.vogel) > 6) {
      o.state.vogel = S.time;
      PS.Sim.sfx('bird', { volume: 0.6 });
    }
    const loc = ortVon(o);
    if (sichtbar(S, loc)) PS.Sim.puff(S, loc, 'heart', r.cx, r.y + 2, 1, { vy: -14 });
  }

  // Ein Beet unter oder direkt neben der Kanne (gleicher Ort und Ebene)
  function beetBeiKanne(S, k, rk, hoch) {
    let best = null, bestD = 1e9;
    const sx = rk.x + rk.w;                                              // Tülle rechts
    for (const o of S.objects) {
      if (!BEETE[o.type] || o.held || ortVon(o) !== ortVon(k)) continue;
      if (!hoch && o.level !== k.level) continue;
      const r = PS.Loc.of(o).objRect(o);
      if (sx < r.x - 4 || rk.x > r.x + r.w + 4) continue;
      if (hoch && (rk.y + rk.h > r.y + r.h + 2 || rk.y + rk.h < r.y - 70)) continue;
      const d = Math.abs(sx - (r.x + r.w / 2));
      if (d < bestD) { bestD = d; best = o; }
    }
    return best;
  }

  function tapKanne(S, o, r) {
    o.state.open = 1.2;
    const loc = ortVon(o);
    if (sichtbar(S, loc)) PS.Sim.puff(S, loc, TROPFEN, r.x + r.w, r.y + 5, 4, { spread: 1, vy: 8, g: 180, life: 0.6, floor: r.y + r.h });
    const bed = beetBeiKanne(S, o, r, false);
    if (bed && S.time - num(bed.state.nass) > 0.6) giessen(S, bed, null);
    else PS.Sim.sfx(SND_POUR, { volume: 0.6 });
  }

  // Ernte-Ding: kullert ein Stück
  function tapErnte(S, o, r) {
    const L = PS.Loc.of(o), w = r.w;
    const dir = (hashId(o.id) + (num(o.state.v) | 0)) % 2 ? 1 : -1;
    o.state.v = (num(o.state.v) | 0) + 1;
    o.x = U.clamp(o.x + dir * 3, 0, Math.max(0, L.width - w));
    o.state.wiggle = 1;
    PS.Sim.sfx('pop', { pitch: U.rand(1.15, 1.35), volume: 0.7 });
    const loc = ortVon(o);
    if (sichtbar(S, loc)) PS.Sim.puff(S, loc, 'sparkle', r.cx, r.y, 2, { spread: 3 });
  }

  // ---------------------------------------------------------------------------
  // Zeichnen: Pflanzen in der Mulde (px = Mitte, gy = Erdoberkante, wächst nach oben)
  function stufe(g) { return g < 0.05 ? 0 : g < 0.35 ? 1 : g < 0.7 ? 2 : g < 1 ? 3 : 4; }

  function pflanze(px, gy, n, g, riesig, t, sw, up, i) {
    const A = PS.Art, R = A.R, P = A.P;
    const st = stufe(g);
    if (st === 0) {                                                       // frisch gesät
      R(px - 2, gy - 1, 5, 1, ERDE_H);
      P(px - 1, gy - 2, SAAT); P(px + 1, gy - 2, SAAT);
      return;
    }
    if (st === 1) {                                                       // Keimling
      R(px, gy - 2 - up, 1, 2 + up, BL_D);
      P(px - 1 + sw, gy - 3 - up, BL); P(px + 1 + sw, gy - 3 - up, BL_H);
      return;
    }
    let top = gy - 8;
    switch (SORTEN[n]) {
      case 'moehre':
        if (st === 2) {
          R(px - 1 + sw, gy - 4 - up, 1, 4 + up, BL_D); R(px + 1 + sw, gy - 3 - up, 1, 3 + up, BL); P(px + sw, gy - 5 - up, BL_H);
        } else if (riesig && st === 4) {
          R(px - 3 + sw, gy - 10, 1, 6, BL_D); R(px - 1 + sw, gy - 12, 1, 8, BL); R(px + 1 + sw, gy - 11, 1, 7, BL_D);
          R(px + 3 + sw, gy - 9, 1, 5, BL); P(px - 2 + sw, gy - 11, BL_H); P(px + 2 + sw, gy - 12, BL_H);
          R(px - 4, gy - 4, 9, 4, OR); R(px - 3, gy - 4, 4, 1, OR_H); R(px - 4, gy - 1, 9, 1, OR_D); P(px + 2, gy - 3, OR_D);
          top = gy - 13;
        } else {
          R(px - 2 + sw, gy - 5 - up, 1, 5 + up, BL_D); R(px + sw, gy - 7 - up, 1, 7 + up, BL); R(px + 2 + sw, gy - 5 - up, 1, 5 + up, BL_D);
          P(px - 1 + sw, gy - 6 - up, BL_H); P(px + 1 + sw, gy - 6 - up, BL_H);
          if (st === 3) R(px - 1, gy - 1, 3, 1, OR_D);
          else { R(px - 2, gy - 2, 5, 2, OR); P(px - 2, gy - 2, OR_H); P(px + 1, gy - 1, OR_D); }
        }
        break;
      case 'tomate':
        if (st === 2) {
          R(px, gy - 5 - up, 1, 5 + up, BL_D); R(px - 2 + sw, gy - 4 - up, 2, 1, BL); R(px + 1 + sw, gy - 3 - up, 2, 1, BL);
          P(px + sw, gy - 6 - up, BL_H);
        } else {
          R(px + 2, gy - 11, 1, 11, HOLZ_D);                               // Stab
          R(px, gy - 9 - up, 1, 9 + up, BL_D);
          R(px - 2 + sw, gy - 8 - up, 2, 2, BL); R(px + 1 + sw, gy - 6 - up, 2, 2, BL); R(px - 2 + sw, gy - 3 - up, 2, 1, BL_D);
          if (st === 3) R(px - 2 + sw, gy - 5 - up, 2, 2, BL_H);
          else if (riesig) { R(px - 3, gy - 8, 5, 5, ROT); R(px - 2, gy - 8, 2, 1, ROT_H); P(px - 1, gy - 9, BL_D); }
          else {
            R(px - 3 + sw, gy - 6, 2, 2, ROT); P(px - 3 + sw, gy - 6, ROT_H);
            R(px + 1 + sw, gy - 9, 2, 2, ROT); P(px + 1 + sw, gy - 9, ROT_H);
            R(px - 1 + sw, gy - 4, 2, 2, ROT);
          }
          top = gy - 12;
        }
        break;
      case 'erdbeere':
        if (st === 2) { R(px - 2 + sw, gy - 2 - up, 5, 2, BL_D); P(px + sw, gy - 3 - up, BL); }
        else {
          R(px - 3 + sw, gy - 3 - up, 7, 3, BL_D); R(px - 2 + sw, gy - 4 - up, 5, 1, BL);
          if (st === 3) { P(px + 1 + sw, gy - 5 - up, PAPIER); P(px + 1 + sw, gy - 4 - up, GELB); }
          else if (riesig) { R(px - 2, gy - 5, 4, 4, BEERE); P(px - 1, gy - 4, GELB); P(px + 1, gy - 3, GELB); R(px - 1, gy - 6, 2, 1, BL); }
          else { R(px - 3, gy - 2, 2, 2, BEERE); P(px - 3, gy - 2, GELB); R(px + 2, gy - 2, 2, 2, BEERE); P(px + 3, gy - 1, GELB); }
          top = gy - 6;
        }
        break;
      case 'salat':
        if (st === 2) { R(px - 1 + sw, gy - 2 - up, 3, 2, SALAT_D); P(px + sw, gy - 3 - up, SALAT); }
        else if (st === 3) { R(px - 2 + sw, gy - 3 - up, 5, 3, SALAT_D); R(px - 1 + sw, gy - 4 - up, 3, 2, SALAT); }
        else if (riesig) { R(px - 4, gy - 6, 9, 6, SALAT_D); R(px - 3, gy - 7, 7, 5, SALAT); R(px - 2, gy - 7, 3, 1, SALAT_H); P(px + 3, gy - 3, SALAT_H); top = gy - 8; }
        else { R(px - 3, gy - 4, 7, 4, SALAT_D); R(px - 2, gy - 5, 5, 3, SALAT); R(px - 1, gy - 5, 2, 1, SALAT_H); P(px + 2, gy - 2, SALAT_H); top = gy - 6; }
        break;
      case 'kuerbis':
        if (st === 2) { R(px - 2, gy - 1, 5, 1, BL_D); R(px - 3 + sw, gy - 3 - up, 2, 2, BL); R(px + 2 + sw, gy - 3 - up, 2, 2, BL); }
        else if (st === 3) {
          R(px - 4, gy - 1, 9, 1, BL_D); R(px - 4 + sw, gy - 4 - up, 3, 3, BL); R(px + 2 + sw, gy - 4 - up, 3, 3, BL_D);
          R(px - 1, gy - 3, 3, 2, BL_H);
        } else if (riesig) {                                              // Riesenkürbis, breiter als die Mulde
          R(px - 7, gy - 1, 15, 1, BL_D);
          R(px - 5, gy - 11, 11, 11, KUERBIS); R(px - 7, gy - 9, 15, 7, KUERBIS);
          R(px - 3, gy - 11, 1, 11, KUERBIS_D); R(px + 3, gy - 11, 1, 11, KUERBIS_D);
          R(px - 5, gy - 9, 2, 2, KUERBIS_H); R(px, gy - 13, 2, 2, BL_D); R(px + 2 + sw, gy - 14, 3, 2, BL);
          top = gy - 14;
        } else {                                                          // schon reif ist er groß
          R(px - 5 + sw, gy - 6, 3, 3, BL); R(px - 5, gy - 1, 11, 1, BL_D);
          R(px - 3, gy - 6, 7, 6, KUERBIS); R(px - 4, gy - 5, 9, 4, KUERBIS);
          R(px, gy - 6, 1, 6, KUERBIS_D); R(px - 2, gy - 5, 2, 1, KUERBIS_H); R(px, gy - 8, 1, 2, BL_D);
          top = gy - 9;
        }
        break;
      default: {                                                          // Sonnenblume: größer als die Figuren
        if (st === 2) { R(px, gy - 7 - up, 1, 7 + up, BL_D); R(px - 2 + sw, gy - 5 - up, 2, 1, BL); R(px + 1 + sw, gy - 4 - up, 2, 1, BL); top = gy - 8; break; }
        if (st === 3) {
          R(px, gy - 16 - up, 1, 16 + up, BL_D); R(px - 3 + sw, gy - 8 - up, 3, 2, BL); R(px + 1 + sw, gy - 12 - up, 3, 2, BL);
          R(px - 1 + sw, gy - 18 - up, 3, 2, BL_H);
          top = gy - 19;
          break;
        }
        const H = riesig ? 38 : 30;
        const hx = px + Math.round(Math.sin(t * 0.8 + i) * 0.6) + sw, hy = gy - H - 3 - up;
        R(px, gy - H - up, 1, H + up, BL_D);
        R(px - 3, gy - 10, 3, 2, BL); R(px + 1, gy - 15, 3, 2, BL); R(px - 3, gy - 21, 3, 2, BL_D);
        if (riesig) {
          R(hx - 3, hy - 4, 7, 9, GELB); R(hx - 4, hy - 3, 9, 7, GELB); P(hx - 3, hy - 3, GELB_D); P(hx + 3, hy + 3, GELB_D);
          R(hx - 2, hy - 2, 5, 5, BRAUN); P(hx - 1, hy - 1, BRAUN_D); P(hx + 1, hy + 1, BRAUN_D);
          top = hy - 5;
        } else {
          R(hx - 2, hy - 3, 5, 7, GELB); R(hx - 3, hy - 2, 7, 5, GELB); P(hx - 2, hy - 2, GELB_D); P(hx + 2, hy + 2, GELB_D);
          R(hx - 1, hy - 1, 3, 3, BRAUN); P(hx, hy, BRAUN_D);
          top = hy - 4;
        }
      }
    }
    // reif: ein kleines Funkeln (0,5 Hz, 1 px)
    if (st === 4 && (Math.floor(t * 1.5) + i) % 3 === 0) P(px + 3, top, PAPIER);
  }

  function pflanzen(x, gy, s, t) {
    const wig = num(s.wiggle);
    for (let i = 0; i < 3; i++) {
      const p = num(s[PK[i]]) | 0;
      if (p <= 0 || p > SORTEN.length) continue;
      const sw = wig > 0 ? Math.round(Math.sin(t * 20 + i * 2) * Math.min(1, wig)) : 0;
      const up = t - num(s[JK[i]]) < 0.45 ? 1 : 0;
      pflanze(x + MX[i], gy, p - 1, num(s[GK[i]]), !!num(s[RK[i]]), t, sw, up, i);
    }
  }

  // ---------------------------------------------------------------------------
  // HD: Beete als Bild (trocken/nass), Mulden und Pflanzen als Teile im overlay (Anker = Muldenpunkt bzw. (px, gy))
  // Pflanzen-Frame je Sorte und Stufe: [saat, keim, jung, gross, reif, riesig]
  const PFLANZ_BILD = SORTEN.map((n) => ['garten:pflanze.saat', 'garten:pflanze.keim', 'garten:pflanze.' + n + '.jung',
    'garten:pflanze.' + n + '.gross', 'garten:pflanze.' + n + '.reif', 'garten:pflanze.' + n + '.riesig']);
  const SONNENBLUME = SORTEN.indexOf('sonnenblume');
  const istNass = (s, t) => t - num(s.nass) < 6 && num(s.nass) > -50;
  function beetBild(o, S) { return istNass(o.state, S ? S.time : 0) ? o.type + '.nass' : o.type; }

  // Pflanzen über dem Beet-Bild: Wackeln und Sonnenblumen-Nicken als Halbpixel-Versatz, Ruck beim Gießen 1 px,
  // reif ein Funkeln (R2) an der Oberkante. Fehlt ein Pflanzenbild, zeichnet pflanze() wie bisher.
  function pflanzenBild(x, gy, s, t) {
    const wig = num(s.wiggle);
    for (let i = 0; i < 3; i++) {
      const p = num(s[PK[i]]) | 0;
      if (p <= 0 || p > SORTEN.length) continue;
      const g = num(s[GK[i]]), st = stufe(g), riesig = !!num(s[RK[i]]);
      const name = PFLANZ_BILD[p - 1][st === 4 && riesig ? 5 : st];
      const up = t - num(s[JK[i]]) < 0.45 ? 1 : 0;
      let px = x + MX[i];
      if (wig > 0) px += half(Math.sin(t * 20 + i * 2) * Math.min(1, wig));
      if (st === 4 && p - 1 === SONNENBLUME) px += half(Math.sin(t * 0.8 + i) * 0.6);
      if (!bild(name, px, gy - up)) {
        const sw = wig > 0 ? Math.round(Math.sin(t * 20 + i * 2) * Math.min(1, wig)) : 0;
        pflanze(x + MX[i], gy, p - 1, g, riesig, t, sw, up, i);
        continue;
      }
      if (st === 4 && (Math.floor(t * 1.5) + i) % 3 === 0) PS.Art.R2(px + 3, gy - up - obenVon(name), 1, 1, PAPIER);
    }
  }
  // overlay für Beet (Mulde eine Zeile unter der Erdoberkante) und Hochbeet (Mulde in der Erdzeile)
  function beetOverlay(muldeDy) {
    return function (x, y, w, h, s, S) {
      const t = S ? S.time : 0, gy = y + 5;
      for (let i = 0; i < 3; i++) {
        if ((num(s[PK[i]]) | 0) > 0) continue;
        if (!bild('garten:mulde', x + MX[i], gy + muldeDy)) PS.Art.R(x + MX[i] - 2, gy + muldeDy, 5, 1, ERDE_D);
      }
      pflanzenBild(x, gy, s, t);
    };
  }

  function drawBeet(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    const t = S ? S.time : 0;
    const nass = t - num(s.nass) < 6 && num(s.nass) > -50;
    const gy = y + 5;
    R(x + 1, gy, w - 2, 1, nass ? ERDE : ERDE_H);                         // Licht oben
    R(x, gy + 1, w, h - 7, nass ? ERDE_NASS : ERDE);
    for (let i = 0; i < 3; i++) if ((num(s[PK[i]]) | 0) <= 0) R(x + MX[i] - 2, gy + 1, 5, 1, ERDE_D);   // leere Mulden
    R(x, y + h - 2, w, 2, STEIN);                                         // Steinkante vorne
    for (let k = 4; k < w; k += 5) P(x + k, y + h - 2, STEIN_D);
    R(x + 1, y + h - 1, w - 2, 1, STEIN_D);
    pflanzen(x, gy, s, t);
  }

  function drawHochbeet(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    const t = S ? S.time : 0;
    const nass = t - num(s.nass) < 6 && num(s.nass) > -50;
    R(x + 2, y + h - 2, 2, 2, HOLZ_D); R(x + w - 4, y + h - 2, 2, 2, HOLZ_D);   // Füße
    A.box(x, y + 4, w, h - 6, HOLZ);                                      // Kasten mit Umriss
    R(x + 1, y + 5, w - 2, 2, nass ? ERDE_NASS : ERDE);                    // Erde im Kasten
    for (let i = 0; i < 3; i++) if ((num(s[PK[i]]) | 0) <= 0) R(x + MX[i] - 2, y + 5, 5, 1, ERDE_D);
    R(x + 1, y + 7, w - 2, 1, HOLZ_H);                                    // Lichtkante
    R(x + 1, y + 9, w - 2, 1, HOLZ_D);                                    // Bretterfuge
    P(x + 2, y + 8, HOLZ_D); P(x + w - 3, y + 10, HOLZ_D);                 // Nägel
    pflanzen(x, y + 5, s, t);
  }

  // Bild in der Bildtafel: ein Beet mit Möhre, Sonnenblume (fast) und Tomate
  const VORSCHAU = { p0: 1, p1: 6, p2: 2, g0: 1, g1: 0.8, g2: 1, r0: 0, r1: 0, r2: 0, j0: -99, j1: -99, j2: -99, nass: -99, wiggle: 0 };
  const VORSCHAU_S = { time: 0 };
  // HD: fertiges Bild <typ>.vorschau (Anker = linke Unterkante des Beets), sonst wie bisher gezeichnet
  function vorschau(draw, h, name) {
    return function (x, y, box) {
      const bw = (box && box.w) || 48, bh = (box && box.h) || 44;
      const bx = x + Math.floor((bw - 30) / 2), by = y + bh - h - 3;
      if (name && bild(name, bx, by + h)) return;
      draw(bx, by, 30, h, VORSCHAU, VORSCHAU_S);
    };
  }

  function drawKiste(x, y, w, h, s) {
    const A = PS.Art, R = A.R, P = A.P;
    const n = U.clamp(num(s.sorte) | 0, 0, SORTEN.length - 1);
    const hoch = num(s.open) > 0 ? 2 : 0;
    // zwei Tüten hinten (vorige und nächste Sorte)
    R(x + 1, y + 2, 3, 3, TUETE[(n + SORTEN.length - 1) % SORTEN.length]);
    R(x + 6, y + 2, 3, 3, TUETE[(n + 1) % SORTEN.length]);
    // vorne die aktuelle Tüte mit Bildchen
    const ty = y - hoch;
    A.box(x + 2, ty, 6, 7, PAPIER);
    R(x + 3, ty + 1, 4, 1, TUETE[n]);
    R(x + 4, ty + 3, 2, 2, TUETE[n]);
    P(x + 4, ty + 2, n === 5 ? BRAUN : BL_D);
    // Holzkiste
    A.box(x, y + 5, w, h - 5, HOLZ);
    R(x + 1, y + 6, w - 2, 1, HOLZ_H);
    R(x + 1, y + 8, w - 2, 1, HOLZ_D);
  }

  // HD: Samenkiste je Sorte, offen mit angehobener Tüte
  const KISTE_BILD = SORTEN.map((n) => [KISTE + '.' + n, KISTE + '.' + n + '.offen']);
  function kisteBild(o) {
    const s = o.state;
    return KISTE_BILD[U.clamp(num(s.sorte) | 0, 0, SORTEN.length - 1)][num(s.open) > 0 ? 1 : 0];
  }

  // HD: Vogelscheuche. Ohne Winken: Bild mit Vogel bzw. leer; winkend (Tag …winkt, 2 Hz) ohne Vogel, der sitzende
  // oder auffliegende Vogel kommt dann aus overlay (Anker = (x+1, y+12), Flug um (−k, −2k) versetzt)
  const vogelSitzt = (s, t) => num(s.vogel) === 0 || t - num(s.vogel) > 12;
  function scheucheBild(o, S) {
    const s = o.state, t = S ? S.time : 0;
    if (num(s.open) > 0) return anim(SCHEUCHE + '.winkt', t);
    return vogelSitzt(s, t) ? SCHEUCHE : SCHEUCHE + '.leer';
  }
  function scheucheOverlay(x, y, w, h, s, S) {
    const t = S ? S.time : 0;
    if (vogelSitzt(s, t)) {
      if (num(s.open) > 0 && !bild(ID + ':vogel', x + 1, y + 12)) {
        PS.Art.R(x + 1, y + 10, 3, 2, BRAUN); PS.Art.P(x, y + 10, C.orange); PS.Art.P(x + 1, y + 10, INK);
      }
      return;
    }
    const seit = t - num(s.vogel);
    if (seit >= 1.5) return;
    const k = Math.max(0, Math.floor(seit * 8));
    if (!bild(anim(ID + ':vogel.flug', t), x + 1 - k, y + 12 - k * 2)) {
      const fl = Math.floor(t * 6) % 2;
      PS.Art.R(x + 1 - k, y + 10 - k * 2, 3, 2, BRAUN); PS.Art.P(x + 1 - k + (fl ? 0 : 2), y + 9 - k * 2, BRAUN_D);
    }
  }

  function drawScheuche(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    const t = S ? S.time : 0;
    const winkt = num(s.open) > 0, f = Math.floor(t * 4) % 2;
    R(x + 7, y + 19, 2, h - 19, HOLZ_D);                                  // Pfahl
    R(x + 5, y + h - 1, 6, 1, HOLZ_D);
    // Hemd mit Flicken, Ärmel
    A.box(x + 4, y + 11, 8, 9, HEMD);
    R(x + 5, y + 12, 6, 1, HEMD_H);                                       // Lichtkante
    R(x + 8, y + 15, 2, 2, FLICKEN);
    R(x + 5, y + 18, 6, 1, HEMD_D);
    P(x + 5, y + 20, STROH); P(x + 7, y + 20, STROH); P(x + 10, y + 20, STROH);   // Stroh unten
    R(x, y + 12, 4, 3, HEMD); P(x - 1, y + 13, STROH); P(x, y + 15, STROH);       // linker Arm
    if (winkt) {                                                          // rechter Arm winkt (2 Hz)
      R(x + 12, y + 9 - f, 3, 4, HEMD); P(x + 14, y + 7 - f, STROH); P(x + 15, y + 8 - f, STROH);
    } else {
      R(x + 12, y + 12, 4, 3, HEMD); P(x + 16, y + 13, STROH); P(x + 15, y + 15, STROH);
    }
    // Kopf aus Sack, freundlich
    A.box(x + 4, y + 4, 8, 8, SACK);
    P(x + 6, y + 7, INK); P(x + 9, y + 7, INK);
    P(x + 5, y + 9, C.cheek); P(x + 10, y + 9, C.cheek);
    P(x + 6, y + 9, INK); R(x + 7, y + 10, 2, 1, INK); P(x + 9, y + 9, INK);
    // Strohhut mit Band
    R(x + 5, y, 6, 3, STROH); R(x + 5, y + 2, 6, 1, C.red); R(x + 1, y + 3, 14, 1, STROH_D);
    R(x + 6, y, 2, 1, STROH_H);
    // Vögelchen: sitzt auf dem Arm, fliegt beim Winken hoch und kommt nach 12 s wieder
    const seit = t - num(s.vogel);
    if (seit > 12 || num(s.vogel) === 0) {
      R(x + 1, y + 10, 3, 2, BRAUN); P(x, y + 10, C.orange); P(x + 1, y + 10, INK);
    } else if (seit < 1.5) {
      const k = Math.floor(seit * 8), fl = Math.floor(t * 6) % 2;
      R(x + 1 - k, y + 10 - k * 2, 3, 2, BRAUN); P(x + 1 - k + (fl ? 0 : 2), y + 9 - k * 2, BRAUN_D);
    }
  }

  function drawKanne(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    const t = S ? S.time : 0;
    const giesst = num(s.open) > 0 || t - num(s.gp) < 0.4;
    R(x + 4, y + 1, 5, 1, INK); P(x + 3, y + 2, INK); P(x + 9, y + 2, INK);      // Henkel
    R(x, y + 4, 1, 4, INK); P(x + 1, y + 4, INK); P(x + 1, y + 7, INK);           // hinterer Griff
    A.box(x + 2, y + 3, 9, 7, KANNE_F);
    R(x + 3, y + 4, 7, 1, KANNE_H);
    R(x + 3, y + 8, 7, 1, KANNE_D);
    const d = giesst ? 1 : 0;                                             // Tülle neigt sich beim Gießen
    P(x + 11, y + 6, KANNE_D); P(x + 12, y + 5 + d, KANNE_D); R(x + 13, y + 3 + d * 2, 1, 3, KANNE_D);
    if (giesst) {
      const f = Math.floor(t * 8);
      for (let k = 0; k < 3; k++) P(x + 13 + (k % 2), y + 7 + ((f + k * 2) % 6), WASSER);
    }
  }

  // HD: Gießkanne steht bzw. gießt (Tag …giesst, 8 Bilder/s, Bild ragt rechts und unten über)
  function kanneBild(o, S) {
    const s = o.state, t = S ? S.time : 0;
    return num(s.open) > 0 || t - num(s.gp) < 0.4 ? anim(KANNE + '.giesst', t) : KANNE;
  }

  // Ernte-Dinge (am Boden), mit Umriss
  const DRAW_ERNTE = {
    moehre(x, y) {
      const R = PS.Art.R, P = PS.Art.P;
      R(x, y + 1, 2, 1, BL); R(x + 1, y + 2, 2, 1, BL_H); R(x, y + 3, 2, 1, BL_D);
      R(x + 3, y + 1, 7, 4, INK); R(x + 10, y + 2, 1, 2, INK);
      R(x + 4, y + 2, 6, 2, OR); R(x + 4, y + 2, 3, 1, OR_H); P(x + 7, y + 3, OR_D); P(x + 11, y + 3, OR_D);
    },
    riesenmoehre(x, y) {
      const R = PS.Art.R, P = PS.Art.P;
      R(x, y + 1, 5, 2, BL); R(x + 1, y + 4, 4, 2, BL_D); R(x, y + 6, 3, 2, BL); P(x + 2, y, BL_H);
      R(x + 5, y + 1, 14, 8, INK); R(x + 19, y + 3, 3, 4, INK); R(x + 22, y + 4, 2, 2, INK);
      R(x + 6, y + 2, 13, 6, OR); R(x + 19, y + 4, 3, 2, OR);
      R(x + 7, y + 3, 8, 1, OR_H); R(x + 10, y + 6, 2, 1, OR_D); R(x + 15, y + 4, 2, 1, OR_D); P(x + 21, y + 5, OR_D);
    },
    tomate(x, y) {
      const R = PS.Art.R, P = PS.Art.P;
      R(x + 2, y + 2, 6, 6, INK); R(x + 1, y + 3, 8, 4, INK);
      R(x + 3, y + 3, 4, 4, ROT); R(x + 2, y + 4, 6, 2, ROT); R(x + 3, y + 3, 2, 1, ROT_H);
      R(x + 3, y + 1, 4, 1, BL_D); P(x + 5, y, BL_D);
    },
    erdbeere(x, y) {                                                      // Körbchen mit Erdbeeren
      const R = PS.Art.R, P = PS.Art.P;
      R(x + 1, y + 1, 2, 2, BEERE); R(x + 4, y, 2, 3, BEERE); R(x + 7, y + 1, 2, 2, BEERE);
      P(x + 1, y + 1, GELB); P(x + 5, y + 1, GELB); P(x + 4, y, BL);
      PS.Art.box(x, y + 3, 10, 4, HOLZ_H);
      R(x + 1, y + 4, 8, 1, HOLZ); P(x + 3, y + 5, HOLZ_D); P(x + 6, y + 5, HOLZ_D);
    },
    salat(x, y) {
      const R = PS.Art.R, P = PS.Art.P;
      R(x + 1, y + 2, 8, 6, INK); R(x, y + 4, 10, 3, INK);
      R(x + 2, y + 3, 6, 4, SALAT_D); R(x + 1, y + 5, 8, 1, SALAT_D); R(x + 3, y + 3, 4, 2, SALAT); R(x + 4, y + 3, 2, 1, SALAT_H);
      P(x + 2, y + 1, SALAT); P(x + 7, y + 1, SALAT);
    },
    kuerbis(x, y) {
      const R = PS.Art.R;
      R(x + 2, y + 3, 10, 8, INK); R(x + 1, y + 4, 12, 6, INK);
      R(x + 3, y + 4, 8, 6, KUERBIS); R(x + 2, y + 5, 10, 4, KUERBIS);
      R(x + 7, y + 4, 1, 6, KUERBIS_D); R(x + 4, y + 5, 1, 4, KUERBIS_D); R(x + 10, y + 5, 1, 4, KUERBIS_D);
      R(x + 3, y + 5, 1, 1, KUERBIS_H); R(x + 6, y + 1, 2, 3, BL_D); R(x + 8, y, 3, 2, BL);
    },
    riesenkuerbis(x, y) {
      const R = PS.Art.R;
      R(x + 3, y + 4, 16, 12, INK); R(x + 1, y + 6, 20, 8, INK); R(x + 2, y + 5, 18, 10, INK);
      R(x + 4, y + 5, 14, 10, KUERBIS); R(x + 2, y + 7, 18, 6, KUERBIS); R(x + 3, y + 6, 16, 8, KUERBIS);
      R(x + 11, y + 5, 1, 10, KUERBIS_D); R(x + 7, y + 6, 1, 8, KUERBIS_D); R(x + 15, y + 6, 1, 8, KUERBIS_D);
      R(x + 4, y + 7, 2, 2, KUERBIS_H); R(x + 10, y + 1, 2, 4, BL_D); R(x + 12, y, 4, 2, BL); R(x + 13, y + 2, 3, 1, BL_D);
    },
    sonnenblume(x, y) {                                                   // abgeschnitten, liegt da
      const R = PS.Art.R, P = PS.Art.P;
      R(x, y + 5, 10, 1, BL_D); R(x + 3, y + 3, 2, 2, BL); R(x + 6, y + 6, 2, 1, BL);
      R(x + 10, y, 5, 8, GELB); R(x + 9, y + 1, 7, 6, GELB); P(x + 9, y + 1, GELB_D); P(x + 15, y + 6, GELB_D);
      R(x + 11, y + 2, 3, 4, BRAUN); P(x + 12, y + 3, BRAUN_D);
    },
  };
  const ERNTE_MASS = { moehre: [12, 6], riesenmoehre: [24, 10], tomate: [10, 8], erdbeere: [10, 7], salat: [10, 8],
    kuerbis: [14, 11], riesenkuerbis: [22, 16], sonnenblume: [16, 8] };
  const ERNTE_WERT = { moehre: 2, riesenmoehre: 6, tomate: 2, erdbeere: 2, salat: 2, kuerbis: 4, riesenkuerbis: 8, sonnenblume: 3 };
  const ERNTE_SATT = { moehre: 16, riesenmoehre: 30, tomate: 14, erdbeere: 12, salat: 12, kuerbis: 22, riesenkuerbis: 34 };

  // Hand-Dinge (an F.handR, ≤ 12 Rechtecke)
  const DRAW_HAND = {
    moehre(x, y) { const R = PS.Art.R, P = PS.Art.P; P(x, y - 2, BL); P(x + 1, y - 1, BL_D); R(x, y, 2, 3, OR); P(x, y + 3, OR_D); },
    riesenmoehre(x, y) {
      const R = PS.Art.R, P = PS.Art.P;
      R(x - 1, y - 4, 1, 3, BL); R(x + 1, y - 5, 1, 4, BL_D); R(x - 1, y - 1, 4, 5, OR); R(x, y + 4, 2, 2, OR);
      P(x + 1, y + 6, OR_D); R(x - 1, y - 1, 2, 1, OR_H);
    },
    tomate(x, y) { const R = PS.Art.R, P = PS.Art.P; R(x, y, 3, 3, ROT); P(x, y, ROT_H); P(x + 1, y - 1, BL_D); },
    erdbeere(x, y) { const R = PS.Art.R, P = PS.Art.P; R(x, y, 2, 3, BEERE); P(x, y - 1, BL); P(x + 1, y + 1, GELB); },
    salat(x, y) { const R = PS.Art.R; R(x - 1, y, 4, 3, SALAT_D); R(x, y - 1, 2, 2, SALAT); },
    kuerbis(x, y) { const R = PS.Art.R, P = PS.Art.P; R(x - 1, y - 1, 5, 4, KUERBIS); R(x + 1, y - 1, 1, 4, KUERBIS_D); P(x + 1, y - 2, BL_D); },
    riesenkuerbis(x, y) {
      const R = PS.Art.R;
      R(x - 3, y - 4, 8, 7, KUERBIS); R(x, y - 4, 1, 7, KUERBIS_D); R(x - 2, y - 3, 2, 1, KUERBIS_H); R(x, y - 6, 1, 2, BL_D);
    },
    sonnenblume(x, y) {
      const R = PS.Art.R, P = PS.Art.P;
      R(x, y - 1, 1, 5, BL_D); R(x - 2, y - 5, 5, 3, GELB); R(x - 1, y - 6, 3, 5, GELB); P(x, y - 4, BRAUN);
    },
  };
  function drawKanneHand(x, y, dir) {
    const R = PS.Art.R, P = PS.Art.P;
    const d = dir < 0 ? -1 : 1;
    R(x - 1, y, 4, 3, KANNE_F); R(x - 1, y, 4, 1, KANNE_H); R(x, y - 1, 2, 1, INK);
    P(d > 0 ? x + 3 : x - 2, y + 1, KANNE_D);
  }

  // ---------------------------------------------------------------------------
  // Typen
  const STUFEN = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  function beetHit(o, x, y, r) {
    let extra = 6;
    for (let i = 0; i < 3; i++) {
      const p = num(o.state[PK[i]]) | 0;
      if (p > 0 && num(o.state[GK[i]]) >= 0.35) extra = Math.max(extra, p === 6 ? 40 : p === 5 && num(o.state[RK[i]]) ? 16 : 12);
    }
    return x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - extra && y <= r.y + r.h + 4;
  }
  // Benutzen tut, was dran ist: mit use.tick (02 §4.8) Mulde für Mulde, sonst am Ende alles auf einmal
  const beetUse = {
    ads: { fun: 9 }, dur: 6, pose: POSE, slots: [8, 22], stages: STUFEN,
    appeal(S, c, o) { return arbeitWert(S, o, false) > 0 ? 1.3 : 0.6; },
    start(S, c, o) { c._gartenTut = tutFuer(o); c._gartenT = 0.6; c._gartenN = 0; },
    tick(S, c, o, dt) {
      c._gartenT = num(c._gartenT) + dt;
      if (c._gartenT < 1.3) return;
      c._gartenT = 0;
      const n = arbeiten(S, o, c, c._gartenTut, false);
      c._gartenN = num(c._gartenN) + n;
      if (!n) c._gartenTut = tutFuer(o);
    },
    end(S, c, o, interrupted) {
      if (!interrupted && !num(c._gartenN)) arbeiten(S, o, c, c._gartenTut || tutFuer(o), true);
      c._gartenTut = null; c._gartenT = 0; c._gartenN = 0;
    },
  };
  // Figur mit Gießkanne in der Hand auf ein Beet ziehen: gießt sofort
  function beetReceive(S, o, c) {
    if (c.item !== KANNE) return false;
    giessen(S, o, c);
    c._gartenTut = 'giessen';
    PS.Sim.busy(S, c, { dur: 2.2, pose: POSE, action: ACT, data: { obj: o.id, tut: 'zeigen' } });
    return true;
  }

  const types = {
    [BEET]: {
      w: 30, h: 10, movable: true, layer: PS.LAYER.FURN, place: 'aussen',
      state: Object.assign({}, BEET_STATE), persist: BEET_PERSIST,
      catalog: { group: 'draussen', order: 10, price: 2 }, skill: SKILL, tags: ['beet', 'garten', 'natur'],
      sprite: beetBild, spriteStates: ['nass', 'vorschau'], overlay: beetOverlay(1),
      draw: drawBeet, thumb: vorschau(drawBeet, 10, BEET + '.vorschau'), hit: beetHit, tap: tapBeet, use: beetUse, receive: beetReceive,
    },
    [HOCHBEET]: {
      w: 30, h: 14, movable: true, layer: PS.LAYER.FURN, place: 'beides',
      state: Object.assign({}, BEET_STATE), persist: BEET_PERSIST,
      catalog: { group: 'draussen', order: 11, price: 4 }, skill: SKILL, tags: ['beet', 'hochbeet', 'garten'],
      sprite: beetBild, spriteStates: ['nass', 'vorschau'], overlay: beetOverlay(0),
      draw: drawHochbeet, thumb: vorschau(drawHochbeet, 14, HOCHBEET + '.vorschau'), hit: beetHit, tap: tapBeet, use: beetUse, receive: beetReceive,
    },
    [KISTE]: {
      w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { sorte: 0 }, persist: ['sorte'], resetOnLoad: { open: 0 },
      catalog: { group: 'draussen', order: 12 }, tags: ['samen', 'garten'],
      sprite: kisteBild, spriteStates: SORTEN.concat(SORTEN.map((n) => n + '.offen')),
      draw: drawKiste, tap: tapKiste,
    },
    [SCHEUCHE]: {
      w: 16, h: 32, movable: true, layer: PS.LAYER.TALL, place: 'aussen',
      state: { vogel: 0 }, resetOnLoad: { open: 0 },
      catalog: { group: 'draussen', order: 14, price: 3 }, tags: ['garten', 'deko'],
      sprite: scheucheBild, spriteStates: ['leer', 'winkt.0', 'winkt.1'], overlay: scheucheOverlay,
      draw: drawScheuche, tap: tapScheuche,
    },
    [KANNE]: {
      w: 14, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { gp: -99, pt: -99, h: 0 }, resetOnLoad: { open: 0, h: 0 },
      catalog: { group: 'draussen', order: 13 }, tags: ['ding', 'giesskanne', 'garten'], item: KANNE,
      sprite: kanneBild, spriteStates: ['giesst.0', 'giesst.1', 'giesst.2'],
      draw: drawKanne, tap: tapKanne,
      // getragen über einem Beet: gießt (Echtzeit über S.time, auch in der Pause); neben ein Beet gestellt auch
      tick(S, o) {
        const s = o.state;
        if (!o.held) {
          if (!s.h) return;
          s.h = 0;
          const bed = beetBeiKanne(S, o, PS.Loc.of(o).objRect(o), false);
          if (!bed) return;
          s.open = 1.2;
          if (S.time - num(bed.state.nass) > 0.6) giessen(S, bed, null);
          return;
        }
        s.h = 1;
        if (S.time - num(s.pt) < 0.3) return;
        s.pt = S.time;
        const t = PS.R.types[KANNE];
        // o.heldY = Unterkante der getragenen Kanne (Kern: holdObj)
        const hy = typeof o.heldY === 'number' ? o.heldY : PS.Loc.of(o).floorY(o.level);
        const rk = { x: o.x, y: hy - t.h, w: t.w, h: t.h };
        const bed = beetBeiKanne(S, o, rk, true);
        if (!bed) return;
        s.gp = S.time;
        const loc = ortVon(o);
        if (sichtbar(S, loc)) PS.Sim.puff(S, loc, TROPFEN, o.x + t.w, rk.y + 7, 2, { spread: 1, vy: 20, g: 200, life: 0.8, floor: erdY(bed) });
        if (S.time - num(bed.state.nass) > 0.7) giessen(S, bed, null);
      },
    },
  };
  for (const n of ERNTE_NAMEN) {
    const typ = ID + ':' + n, m = ERNTE_MASS[n], blume = n === 'sonnenblume';
    types[typ] = {
      w: m[0], h: m[1], movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { gegessen: 0 }, persist: ['gegessen'],
      tags: blume ? ['ding', 'blume', 'ernte'] : ['ding', 'essen', 'gemuese', 'ernte'].concat(ZUTAT[n] ? ['zutat:' + ZUTAT[n]] : []),
      item: typ, sprite: typ, draw: DRAW_ERNTE[n], tap: tapErnte,
      use: blume
        ? { ads: { fun: 8 }, dur: 2.5, pose: SCHNUPPERN, slots: [Math.floor(m[0] / 2)], stages: STUFEN }
        : { ads: { hunger: ERNTE_SATT[n] }, dur: 3, pose: 'eat', slots: [Math.floor(m[0] / 2)], stages: STUFEN,
          appeal() { return 0.6; },
          end(S, c, o, interrupted) {                                     // aufgegessen: funkelt weg
            if (interrupted) return;
            o.state.gegessen = 1;
            const loc = ortVon(o);
            if (sichtbar(S, loc)) { const r = rect(o); PS.Sim.puff(S, loc, 'sparkle', r.cx, r.y, 4, { spread: 4 }); }
          } },
    };
  }

  // Hand-Dinge: Ernte (essen, verschenken, verkaufen) und Gießkanne
  const items = {
    [KANNE]: { sprite: 'item.' + KANNE, draw: drawKanneHand, use: { ads: { fun: 6 }, dur: 2.5, pose: POSE }, objType: KANNE, skill: SKILL, stages: STUFEN },
  };
  for (const n of ERNTE_NAMEN) {
    const typ = ID + ':' + n;
    items[typ] = {
      sprite: 'item.' + typ, draw: DRAW_HAND[n], objType: typ, wert: ERNTE_WERT[n], stages: STUFEN,
      use: n === 'sonnenblume' ? { ads: { fun: 10 }, dur: 2.5, pose: SCHNUPPERN }
        : { ads: { hunger: ERNTE_SATT[n] }, dur: 3, pose: 'eat', consume: true },
    };
    if (ZUTAT[n]) items[typ].zutat = ZUTAT[n];                            // Zutat für kochen (zutatVon)
  }

  // ---------------------------------------------------------------------------
  // Posen
  function tutVon(c) { return c._gartenTut || (c.item === KANNE ? 'giessen' : 'saeen'); }
  const poses = {
    [POSE]: {
      face: 'happy',
      arms(t, c) {
        const tut = tutVon(c);
        if (tut === 'giessen') return [0, 1];
        if (tut === 'ernten') { const a = Math.floor(t * 2) % 2; return [a, a]; }
        return [Math.floor(t * 3) % 2, 0];
      },
      bob(t, c) { return tutVon(c) === 'ernten' ? Math.floor(t * 2) % 2 : 0; },
      // HD: Kanne, Wasserstrahl (Tag, 8 Bilder/s) und Samentüte als Bilder an der Hand (Anker = Handpunkt),
      // nach links gespiegelt; fehlt ein Bild, zeichnet der alte Code dieses Teil
      overlay(S, c, F) {
        const R = PS.Art.R, P = PS.Art.P, tut = tutVon(c);
        if (!F || !F.handR || !F.handL) return;
        const flip = c.dir < 0;
        if (tut === 'giessen') {
          const hx = F.handR.x, hy = F.handR.y, d = c.dir < 0 ? -1 : 1;
          if (c.item !== KANNE && !bild('pose.' + POSE + '.over.kanne', hx, hy, flip)) { R(hx - 1, hy, 4, 3, KANNE_F); R(hx - 1, hy, 4, 1, KANNE_H); }
          if (bild(anim('pose.' + POSE + '.over.wasser', F.t), hx, hy, flip)) return;
          const sx = d > 0 ? hx + 4 : hx - 3, f = Math.floor(F.t * 8);
          for (let k = 0; k < 3; k++) P(sx + (k % 2) * d, hy + 2 + ((f + k * 2) % 6), WASSER);
        } else if (tut === 'saeen') {
          if (bild('pose.' + POSE + '.over.tuete', F.handL.x, F.handL.y, flip)) return;
          R(F.handL.x - 1, F.handL.y - 1, 2, 3, PAPIER); P(F.handL.x - 1, F.handL.y - 1, OR);
        }
      },
      fx: { every: 0.9, run(S, c) {
        const loc = c.loc || null;
        if (!sichtbar(S, loc)) return;
        const tut = tutVon(c), d = c.dir < 0 ? -1 : 1;
        if (tut === 'giessen') {
          PS.Sim.puff(S, loc, TROPFEN, c.x + 7 * d, c.y - 10, 3, { spread: 2, vy: 10, g: 180, life: 0.6, floor: c.y });
        } else if (tut === 'ernten') {
          PS.Sim.puff(S, loc, KRUEMEL, c.x + 3 * d, c.y - 3, 3, { spread: 3, vy: -30, g: 160, life: 0.7, floor: c.y });
        } else {
          PS.Sim.puff(S, loc, SAMEN, c.x + 3 * d, c.y - 8, 2, { spread: 2, vy: -6, g: 160, life: 0.6, floor: c.y });
        }
      } },
    },
    [SCHNUPPERN]: {
      face: 'happy',
      arms() { return [0, 1]; },
      bob(t) { return Math.floor(t * 1.5) % 2; },
      fx: { every: 1.2, run(S, c) {
        const loc = c.loc || null;
        if (sichtbar(S, loc)) PS.Sim.puff(S, loc, 'heart', c.x, c.y - 26, 1, { vy: -12 });
      } },
    },
  };

  // ---------------------------------------------------------------------------
  // Schmetterlinge und Marienkäfer (Render-Hook, kein Partikel, kein Zufall)
  function falter(A, S, view) {
    if (PS.Packs.has('krabbeltiere') || !PS.Settings.get(ID, 'tiere') || PS.Cal.daylight(S) < 0.6 || PS.Cal.season(S) === 'winter') return;
    const wetter = PS.Env.weather(S);
    if (wetter === 'regen' || wetter === 'schnee') return;
    const loc = view.loc || PS.Loc.home, L = view.L || PS.Loc.get(loc);
    if (!L) return;
    const R = A.R, P = A.P, t = S.time;
    const x0 = view.camX - 40, x1 = view.camX + view.viewW + 40;
    let nf = 0, nk = 0;
    for (let n = 0; n < S.objects.length && nf < 4; n++) {
      const o = S.objects[n], b = BEETE[o.type];
      if (!b || o.held || (o.loc || PS.Loc.home) !== loc || o.x < x0 || o.x > x1) continue;
      let gross = 0, ripe = 0;
      for (let i = 0; i < 3; i++) {
        if ((num(o.state[PK[i]]) | 0) <= 0) continue;
        const g = num(o.state[GK[i]]);
        if (g >= 0.7) gross++;
        if (g >= 1) ripe++;
      }
      if (!gross) continue;
      const hs = hashId(o.id), ph = hs * 0.37;
      const gy = L.floorY(o.level) - (o.type === HOCHBEET ? 14 : 10) + b.gy;
      const bx = o.x + 15 + Math.round(Math.sin(t * 0.7 + ph) * 13);
      const by = gy - 13 + Math.round(Math.sin(t * 1.9 + ph) * 4);
      const col = FALTER[hs % 4], offen = Math.floor(t * 5 + hs) % 2;
      // HD: Falter-Bild je Farbe, offen/zu (Anker = Körper); Marienkäfer nach rechts, links gespiegelt
      if (!bild(FALTER_BILD[hs % 4][offen ? 0 : 1], bx, by)) {
        if (offen) { R(bx - 2, by - 1, 2, 2, col); R(bx + 1, by - 1, 2, 2, col); }
        else { R(bx - 1, by - 2, 1, 2, col); R(bx + 1, by - 2, 1, 2, col); }
        P(bx, by, INK);
      }
      nf++;
      if (nk < 3 && (ripe || o.type === HOCHBEET)) {                      // Marienkäfer krabbelt am Rand entlang
        const span = 24, pos = Math.floor(t * 3 + hs) % (span * 2), rechts = pos < span;
        const lx = o.x + 2 + (rechts ? pos : span * 2 - pos), ly = gy - 1;
        if (!bild(ID + ':marienkaefer', rechts ? lx : lx + 3, ly + 2, !rechts)) {
          R(lx, ly, 3, 2, C.red); P(rechts ? lx + 2 : lx, ly, INK); P(lx + 1, ly + 1, INK);
        }
        nk++;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Wachsen (1× je Spielsekunde)
  function tickSlow(S) {
    daten(S);
    const tempo = PS.Settings.get(ID, 'tempo') === 'gemuetlich' ? 0.5 : 1;
    const regen = PS.Env.weather(S) === 'regen', winter = PS.Cal.season(S) === 'winter';
    let weg = null;
    for (const o of S.objects) {
      if (ERNTE_TYP[o.type]) { if (o.state.gegessen) (weg || (weg = [])).push(o.id); continue; }
      if (!BEETE[o.type] || o.held) continue;
      const s = o.state;
      let drau = null;
      for (let i = 0; i < 3; i++) {
        if (num(s[PK[i]]) <= 0) continue;
        const g = num(s[GK[i]]);
        if (g >= 1) continue;
        if (drau === null) drau = draussen(o);
        const f = tempo * (drau && regen ? tune.regen : 1) * (drau && winter && !BEETE[o.type].winterfest ? tune.winter : 1);
        s[GK[i]] = Math.min(1, g + tune.wachsen * f);
        if (s[GK[i]] >= 1) reifWerden(S, o, i);
      }
    }
    if (weg) for (const id of weg) PS.World.removeObject(S, id);
  }

  // Zustand meiner Objekte nach dem Laden säubern (Unsinn → leer)
  function aufraeumen(S) {
    daten(S);
    for (const o of S.objects) {
      const s = o.state;
      if (!s) continue;
      if (BEETE[o.type]) {
        for (let i = 0; i < 3; i++) {
          const p = U.clamp(num(s[PK[i]]) | 0, 0, SORTEN.length);
          s[PK[i]] = p;
          s[GK[i]] = p ? U.clamp(num(s[GK[i]]), 0, tune.riesig) : 0;
          s[RK[i]] = p && num(s[RK[i]]) ? 1 : 0;
          s[JK[i]] = -99;
        }
        s.nass = -99;
      } else if (o.type === KISTE) {
        s.sorte = U.clamp(num(s.sorte) | 0, 0, SORTEN.length - 1);
      } else if (ERNTE_TYP[o.type]) {
        s.gegessen = s.gegessen ? 1 : 0;
      }
    }
  }

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Gemüsebeet',
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['garten:falter', 'garten:marienkaefer', 'garten:mulde', 'garten:pflanze', 'garten:vogel'],
    requires: ['grundhaus'], optional: ['wetter', 'kochen', 'geld', 'charakter', 'gefuehle', 'einrichten', 'krabbeltiere'],
    canDisable: true,

    types, items, poses,

    // HD: Partikel-Bilder p.<name> auf dem Halbpixel-Raster (Anker = Partikelpunkt), Knolle je Farbe;
    // ohne Bild wie bisher (je 1 Bild bzw. ≤ 2 Rechtecke)
    particles: {
      [TROPFEN](A, p, x, y) { if (!bild('p.' + TROPFEN, p.x, p.y)) A.R(x, y, 1, 2, WASSER); },
      [SAMEN](A, p, x, y) { if (!bild('p.' + SAMEN, p.x, p.y)) A.P(x, y, SAAT); },
      [KRUEMEL](A, p, x, y) { if (!bild('p.' + KRUEMEL, p.x, p.y)) A.R(x, y, 2, 1, ERDE_D); },
      [KNOLLE](A, p, x, y) {
        const n = p.color === KUERBIS ? 'kuerbis' : !p.color || p.color === OR ? 'moehre' : 'tomate';
        if (!bild('p.' + KNOLLE + '.' + n, p.x, p.y)) { A.R(x - 1, y - 1, 3, 2, p.color || OR); A.P(x, y - 2, BL); }
      },
    },

    icons: {
      [ID + ':moehre']: { rows: ['....g.g', '.....g.', '....oo.', '...oo..', '..oo...', '.oo....', 'o......'],
        pal: { g: BL_D, o: OR } },
      [ID + ':giesskanne']: { rows: ['..kkk..', '.k...k.', 'tttttt.', 'ttttt.t', 'ttttt..', 'ttttt..', '.......'],
        pal: { k: INK, t: KANNE_F } },
    },

    sounds: {
      [SND_SEED](A, c, d, t, p, v) {                                      // Samen rieseln, leises Plumpsen
        A.N(c, d, t, { ft: 'bandpass', f: 2800 * p, q: 2, a: 0.003, r: 0.04, v: 0.35 * v });
        A.N(c, d, t + 0.07, { ft: 'bandpass', f: 3200 * p, q: 2, a: 0.003, r: 0.04, v: 0.3 * v });
        A.N(c, d, t + 0.13, { ft: 'bandpass', f: 2600 * p, q: 2, a: 0.003, r: 0.05, v: 0.3 * v });
        return A.T(c, d, t + 0.18, { f: 200 * p, f2: 150 * p, gl: 0.06, a: 0.004, r: 0.08, v: 0.25 * v });
      },
      [SND_POUR](A, c, d, t, p, v) {                                      // Wasser plätschert aus der Kanne
        return A.N(c, d, t, { ft: 'bandpass', f: 1500 * p, f2: 1100 * p, gl: 0.6, q: 0.9, a: 0.05, h: 0.3, r: 0.3,
          v: 0.32 * v, trem: [13, 0.35] });
      },
      [SND_GROW](A, c, d, t, p, v) {                                      // wachsen / reif: weicher Aufwärts-Ton
        A.T(c, d, t, { f: 392 * p, f2: 784 * p, gl: 0.16, a: 0.006, r: 0.2, v: 0.28 * v });
        return A.T(c, d, t + 0.14, { f: 1046 * p, a: 0.004, r: 0.3, v: 0.12 * v });
      },
      [SND_PLUCK](A, c, d, t, p, v) {                                     // plopp: aus der Erde gezogen
        A.N(c, d, t, { ft: 'lowpass', f: 900 * p, a: 0.003, r: 0.08, v: 0.3 * v });
        return A.T(c, d, t + 0.02, { f: 560 * p, f2: 160 * p, gl: 0.07, a: 0.002, r: 0.1, v: 0.44 * v });
      },
      [SND_RUSTLE](A, c, d, t, p, v) {                                    // Blätter, Samentüte, Stroh
        A.N(c, d, t, { ft: 'bandpass', f: 2400 * p, q: 0.8, a: 0.01, h: 0.05, r: 0.12, v: 0.28 * v });
        return A.N(c, d, t + 0.12, { ft: 'bandpass', f: 2900 * p, q: 0.8, a: 0.01, h: 0.04, r: 0.12, v: 0.22 * v });
      },
    },

    render: [{ id: ID + ':falter', z: PS.Z.ACTORS + 2, loc: null, draw: falter }],

    actions: {
      // Figuren gärtnern von selbst: ernten, säen, gießen (nur tagsüber; bei Regen gießt der Himmel)
      [ACT]: {
        band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 120, skill: SKILL,
        plan(S, c, ctx) {
          if (ctx.dl < 0.6) return null;
          const regen = PS.Env.weather(S) === 'regen';
          const o = ctx.nearest(c, (x) => istBeet(x) && arbeitWert(S, x, regen) > 0, { free: true });
          return o ? { score: arbeitWert(S, o, regen), target: o.id } : null;
        },
        run(S, c, plan) {
          const o = PS.Sim.findObj(S, plan.target);
          return !!o && PS.Sim.walkTo(S, c, o, { action: ACT, obj: o.id });
        },
        arrive(S, c, goal) {
          const o = PS.Sim.findObj(S, goal.obj);
          if (!o) return;
          const tut = tutFuer(o);
          c._gartenTut = tut;
          PS.Sim.busy(S, c, { dur: 4, pose: POSE, action: ACT, data: { obj: o.id, tut } });
        },
        done(S, c, data, interrupted) {
          c._gartenTut = null;
          if (interrupted || !data || data.tut === 'zeigen') return;
          const o = PS.Sim.findObj(S, data.obj);
          if (o && istBeet(o)) arbeiten(S, o, c, data.tut, true);
        },
      },
    },

    on: {
      // Regen gießt alle Beete draußen (sichtbarer Ruck)
      weatherChange(e) {
        if (e.weather !== 'regen' || e.prev === 'regen') return;
        for (const o of e.S.objects) if (istBeet(o) && !o.held && draussen(o)) giessen(e.S, o, null, true);
      },
      // Figur benutzt die Gießkanne aus der Hand: das nächste Beet daneben wird gegossen
      itemUsed(e) {
        if (e.item !== KANNE || !e.c) return;
        const c = e.c;
        let best = null, bestD = 40;
        for (const o of e.S.objects) {
          if (!istBeet(o) || o.held || ortVon(o) !== ortVon(c) || o.level !== c.level) continue;
          const d = Math.abs(o.x + 15 - c.x);
          if (d < bestD) { bestD = d; best = o; }
        }
        if (best) giessen(e.S, best, c);
      },
    },

    filters: {
      // aufgegessene Ernte ist nicht mehr zu haben (verschwindet beim nächsten tickSlow)
      objectAvailable(v, e) { return v && e && e.o && ERNTE_TYP[e.o.type] && e.o.state.gegessen ? false : v; },
    },

    tickSlow,
    newGame(S) { daten(S); },
    loaded(S) { aufraeumen(S); },

    ui: {
      settings: {
        tempo: { label: 'Gemüse wächst', type: 'choice', choices: [['schnell', 'Schnell'], ['gemuetlich', 'Gemütlich']], default: 'schnell' },
        tiere: { label: 'Schmetterlinge und Marienkäfer im Garten (ohne Krabbeltiere-Pack)', type: 'toggle', default: true },
      },
      parentMenu: [{
        id: ID + ':alles-reif', label: 'Alle Beete reif machen', order: 60,
        run(S) {
          let n = 0;
          for (const o of S.objects) {
            if (!istBeet(o)) continue;
            for (let i = 0; i < 3; i++) if (num(o.state[PK[i]]) > 0 && num(o.state[GK[i]]) < 1) { o.state[GK[i]] = 1; n++; }
          }
          return n ? 'Erledigt: ' + n + ' Pflanzen sind reif.' : 'Es wächst gerade nichts.';
        },
      }],
    },

    save: { sanitize(d) { return sanitize(d); } },

    tune,

    api: {
      SORTEN: SORTEN.slice(),
      istBeet,
      sorteVon(o, i) { return istBeet(o) ? sorteVon(o, i) : null; },
      /** reife Pflanzen eines Beets */
      reife(o) { let n = 0; if (istBeet(o)) for (let i = 0; i < 3; i++) if (reif(o, i)) n++; return n; },
      /** in die erste leere Mulde säen (sorte: Name aus SORTEN; sonst die der nächsten Samenkiste) */
      saeen(S, o, sorte, c) {
        if (!istBeet(o)) return false;
        const i = ersteMulde(o, leer);
        return i >= 0 && saeenIn(S, o, i, c || null, SORTEN.indexOf(sorte) >= 0 ? sorte : naechsteSorte(S, o));
      },
      giessen(S, o, c) { return giessen(S, o, c || null); },
      /** alles Reife ernten; @returns {number} */
      ernten(S, o, c) { return istBeet(o) ? arbeiten(S, o, c || null, 'ernten', true) : 0; },
      /** Vorrat (Ernte, die keinen Platz mehr fand): { moehre: n, … } */
      vorrat(S) { return Object.assign({}, daten(S).vorrat); },
      /** ein Stück aus dem Vorrat nehmen (z. B. kochen, haustiere). @returns {boolean} */
      nimmVorrat(S, name) {
        const v = daten(S).vorrat;
        if (!v[name]) return false;
        if (--v[name] <= 0) delete v[name];
        return true;
      },
      /** Zutaten-Name für kochen (01 Nr. 13) zu einem Ernte-Ding, sonst null */
      zutat(itemId) {
        const n = typeof itemId === 'string' && itemId.indexOf(ID + ':') === 0 ? itemId.slice(ID.length + 1) : itemId;
        return ZUTAT[n] || null;
      },
    },
  });
})(globalThis.PS = globalThis.PS || {});
