// Pack „Festkalender“ (feste): vier weltliche Jahreszeitenfeste (plan/01 §3 Block 29).
// Tut: Eierfest (versteckte Eier, Körbchen mit Eierleiste ohne Zahl, Eier bemalen/selbst verstecken), Sommerfest
//   (Lampions, Hüpfsäcke, Medaillenbühne: Medaillen für alle), Drachen- und Laternenfest (Drachen, elektrische
//   Laternen, Umzug am Abend), Lichterfest (Lichterbaum, Kugeln, Lichterkette, Keksdose, Plätzchen backen; morgens
//   Geschenke mit Funkelspur). Festkiste: Antippen blättert die Feste, eine Figur daran feiert sofort. Von selbst
//   am 4. Tag jeder Jahreszeit, jedes Fest abschaltbar. Eigene Deko (state.auto) räumt sich danach weg.
//   Läuft gerade eine Geburtstagsfeier (party), wartet das Fest einen Tag. Festkiste nur über die Möbelkiste.
// Bietet: Ereignisse feste:fest, festEnde, eiGefunden, alleEier, geschenke, medaille; api (siehe unten).
// Nutzt: dayStart, objectMoved; PS.Cal, PS.Env, PS.Loc, PS.World, PS.Sim, PS.Wallet, PS.Feelings, PS.Settings;
//   optional wetter (markiere), album (registriere/gefunden), party (istFest), eiswagen (rufen beim Sommerfest).
//   Ohne sie und mit „Geld aus“ läuft alles.
// Deko-Plätze: ganz in einem Zimmer bzw. im Garten (L.placeX), nie vor einer Tür (Hotspots), am Treppenfuß oder
//   am Eingang, nie im Garagenstreifen von fahrzeuge (x ≥ 504), Wandsachen nur gegen Wandsachen mit überlappender
//   Höhe. Zuerst auf freiem Boden; ist keiner frei (volles Haus), steht Kleines (SMALL) vor den Möbeln, Hohes
//   (TALL, BACK) dahinter, nur nicht auf Dingen derselben Ebene und Hohes nicht unter der Treppe.
// Aufräumen (plan/07): Solange ein Fest läuft, sind seine Dinge kein Kram (Kern-Filter 'aufraeumen' → false):
//   versteckte Eier, Eier des Festes und die eigene Deko (state.auto). beenden() räumt sie danach selbst weg
//   (ungefundene Eier ins Körbchen).
// Kern-Wünsche: keine.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C, Sim = PS.Sim;
  const ID = 'feste';
  const N = (n) => ID + ':' + n;

  // Typen
  const BAUM = N('lichterbaum'), KETTE = N('lichterkette'), GESCHENK = N('geschenk'), KEKSDOSE = N('keksdose'),
    KUGELKISTE = N('kugelkiste'), EI = N('ei'), KORB = N('koerbchen'), MALSTAND = N('eiermalen'),
    DRACHEN = N('drachen'), LATERNE = N('laterne'), LAMPIONS = N('lampions'), SACK = N('huepfsack'),
    BUEHNE = N('medaillenbuehne'), KISTE = N('festkiste');
  const IT_KUGEL = N('kugel'), IT_MEDAILLE = N('medaille');
  // Posen
  const P_SCHMUECKEN = N('schmuecken'), P_AUSPACKEN = N('auspacken'), P_BUECKEN = N('buecken'), P_MALEN = N('malen'),
    P_DRACHEN = N('drachen'), P_LATERNE = N('laterne'), P_TANZEN = N('tanzen'), P_SACK = N('sackhuepfen'),
    P_JUBELN = N('jubeln'), P_ZEIGEN = N('zeigen'), P_NASCHEN = N('naschen'), P_BACKEN = N('backen');
  // Aktionen
  const A_SUCHE = N('eiersuche'), A_SCHMUECK = N('schmuecken'), A_BACKEN = N('plaetzchen'),
    A_UMZUG = N('laternenumzug'), A_AUSPACKEN = N('auspacken');
  const S_JINGLE = N('fest_jingle'), S_EGG = N('fest_egg_found'), S_SONG = N('fest_lantern_song'),
    S_GIFT = N('gift_open'), S_TINKLE = N('lights_tinkle'), S_WHOOSH = N('kite_whoosh'), S_BOING = N('sack_boing'),
    S_MEDAL = N('medal_ding'), S_DAB = N('paint_dab');
  // Partikel
  const X_KONFETTI = N('konfetti'), X_EI = N('eihuepf'), X_KRUEMEL = N('kruemel');
  // Symbole 7×7
  const I_BAUM = N('baum'), I_EI = N('ei'), I_DRACHEN = N('drachen'), I_LAMPION = N('lampion'),
    I_MEDAILLE = N('medaille');

  const FESTE = ['eierfest', 'sommerfest', 'drachenfest', 'lichterfest'];
  const SAISON = { fruehling: 'eierfest', sommer: 'sommerfest', herbst: 'drachenfest', winter: 'lichterfest' };
  const BILD = { eierfest: I_EI, sommerfest: I_LAMPION, drachenfest: I_DRACHEN, lichterfest: I_BAUM };
  // Deko, die das Pack zum Fest aufstellt (wenn Platz ist)
  const DEKO = {
    eierfest: [KORB, MALSTAND],
    sommerfest: [LAMPIONS, SACK, SACK, BUEHNE],
    drachenfest: [DRACHEN, LATERNE, LATERNE],
    lichterfest: [BAUM, KETTE, KEKSDOSE, KUGELKISTE],
  };
  const WOHNEN = { [LAMPIONS]: 198, [BUEHNE]: 200, [BAUM]: 276 };  // erst hier suchen (x im Wohnzimmer), sonst i · 111
  const LAUFEN = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const GROSS = ['teen', 'erwachsen', 'senior'];

  const tune = {
    festTag: 3,  // Festtag = 4. Tag jeder Jahreszeit (8 Spieltage)
    festDauer: 600,  // Spielsekunden (≈ 1¼ Spieltage: das Lichterfest reicht bis in den Morgen danach)
    eier: 10,  // versteckte Eier beim Eierfest
    muenzChance: 0.3,  // Ei mit Münze (nur mit Geld)
    geschenkeMax: 4,
    kekse: 6,
  };

  // ---
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const dunkel = (c) => U.mix(c, C.ink, 0.3), hell = (c) => U.mix(c, C.white, 0.35);
  const TANNE = U.mix(C.green, C.ink, 0.22), TANNE_D = U.mix(C.green, C.ink, 0.45), TANNE_L = U.mix(C.green, C.white, 0.15);
  const TOPF = C.red, TOPF_L = hell(C.red);
  const GOLD = '#f2c14e', GOLD_L = '#fff3b0', GOLD_D = U.mix('#f2c14e', C.ink, 0.3);
  const SCHEMA = [  // Lichterfarben des Baums und der Kette (Durchwechseln)
    [C.yellow, C.red, C.blue, C.green], [C.lightWarm, C.lightWarm, '#fff3b0', C.lightWarm],
    [C.red, GOLD, C.red, GOLD], [C.blue, C.white, C.teal, C.white],
  ];
  const SCHEMA_AUS = U.mix(TANNE, C.greyLight, 0.4);
  const KUGEL = [C.red, C.yellow, C.blue, C.pink, C.purple, C.teal, C.orange, C.white];
  const KUGEL_L = KUGEL.map(hell);
  const EIF = [C.pink, C.blue, C.yellow, C.green, C.purple, C.orange];
  const EIF_2 = [C.white, C.yellow, C.red, C.white, C.yellow, C.blue];
  const EIF_D = EIF.map(dunkel);
  const EI_BLASS = C.greyLight;  // noch nicht gefunden
  const GESCH = [[C.red, C.yellow], [C.blue, C.white], [C.green, C.red], [C.purple, GOLD]];
  const GESCH_L = GESCH.map((g) => hell(g[0]));
  const KONF = [C.red, C.yellow, C.blue, C.green, C.pink, C.purple, C.orange];
  const LAMP = [C.orange, C.pink, C.yellow, C.teal, C.red, C.purple];
  const LAMP_L = LAMP.map(hell), LAMP_D = LAMP.map(dunkel);
  const LAMP_AN = LAMP.map((c) => U.mix(c, C.lightWarm, 0.6));
  const JUTE = '#d9b77a', JUTE_D = U.mix('#d9b77a', C.ink, 0.25), JUTE_L = U.mix('#d9b77a', C.white, 0.3);
  const KEKS = '#d8a35c', KEKS_D = U.mix('#d8a35c', C.ink, 0.3);
  const DOSE = C.red, DOSE_L = hell(C.red), DOSE_D = dunkel(C.red);
  const PAPPE = C.slab, PAPPE_D = C.slabDark;
  const KISTE_F = C.purple, KISTE_L = hell(C.purple), KISTE_D = dunkel(C.purple);
  const BUEHNE_F = C.blue, BUEHNE_L = hell(C.blue);
  const DRACHE = [C.red, C.yellow], DRACHE_2 = [C.yellow, C.blue];
  const SCHNUR = C.inkSoft;

  // ---
  // Helfer
  const home = () => PS.Loc.home;
  const ortVon = (e) => (e && e.loc) || home();
  const jetzt = (S) => Sim.gameNow(S);
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const ganz = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? U.clamp(Math.floor(v), a, b) : d);
  const mod = (a, n) => ((a % n) + n) % n;
  const typ = (name) => PS.R.types[name] || null;
  function rect(o) {
    const r = PS.Loc.of(o).objRect(o);
    return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + r.w / 2 };
  }
  const an = (fest) => PS.Settings.get(ID, fest) !== false;
  const sichtbar = (S, loc) => Sim.isVisible(S, loc);
  function sfx(S, name, opts, at) { if (!at || sichtbar(S, ortVon(at))) Sim.sfx(name, opts); }
  function puff(S, loc, kind, x, y, n, opts) { if (sichtbar(S, loc)) Sim.puff(S, loc, kind, x, y, n, opts); }
  function konfetti(S, o, n) { const r = rect(o); puff(S, ortVon(o), X_KONFETTI, r.cx, r.y, n || 10, { spread: 8, vy: -50, g: 120, life: 1.4 }); }
  function funkeln(S, o, n, col) { const r = rect(o); puff(S, ortVon(o), 'sparkle', r.cx, r.y + 2, n || 5, { spread: Math.max(4, r.w / 2), color: col || null }); }
  function gefuehl(S, c, art, st) { if (c) PS.Feelings.cause(S, c, art, { staerke: st, quelle: ID }); }
  function benutzer(S, o) {  // Figur, die o gerade benutzt (für das Bild: Drachenschnur, Sack)
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i];
      if (c.mode === 'use' && c.use && c.use.objId === o.id) return c;
    }
    return null;
  }
  const istKlein = (c) => { const st = PS.Life.stage(c); return st === 'kleinkind' || st === 'kind'; };
  function naechstes(S, von, pred) {
    const loc = ortVon(von);
    let best = null, bestD = 1e9;
    for (const o of S.objects) {
      if (o.held || ortVon(o) !== loc || !pred(o)) continue;
      const d = Math.abs(o.x - von.x) + (o.level === von.level ? 0 : 300);
      if (d < bestD) { best = o; bestD = d; }
    }
    return best;
  }

  // Festdeko lockt im eigenen Fest mehr (appeal für kern:objekt)
  const lockt = (fest, sonst) => (S) => (daten(S).aktiv === fest ? 1.6 : sonst);
  // Aktion „hingehen, kurz etwas tun, dann fertig(S, o, c)“ (run/arrive/done für ein Ziel-Objekt)
  function hinUndTun(id, dur, pose, fertig) {
    return {
      run(S, c, plan) {
        const o = Sim.findObj(S, plan.target);
        return !!o && Sim.walkTo(S, c, o, { action: id, obj: o.id, fromUser: !!plan.fromUser });
      },
      arrive(S, c, goal) { Sim.busy(S, c, { dur, pose, action: id, data: { obj: goal.obj } }); },
      done(S, c, data, interrupted) { const o = data && Sim.findObj(S, data.obj); if (o && !interrupted) fertig(S, o, c); },
    };
  }

  // Pack-Daten (S.ext.feste); sanitize ist auch der Initialisierer
  function daten(S) {
    const ext = S.ext || (S.ext = {});
    return ext[ID] || (ext[ID] = sanitize(undefined));
  }
  function sanitize(d) {
    d = isObj(d) ? d : {};
    const eier = isObj(d.eier) ? d.eier : {};
    const gesamt = ganz(eier.gesamt, 0, 12, 0);
    const out = {
      aktiv: FESTE.indexOf(d.aktiv) >= 0 ? d.aktiv : null, spaeter: FESTE.indexOf(d.spaeter) >= 0 ? d.spaeter : null,
      seit: ganz(d.seit, 0, 1e9, 0), bis: ganz(d.bis, 0, 1e9, 0), tag: ganz(d.tag, -1, 1e7, -1),
      geschenke: d.geschenke ? 1 : 0,
      eier: { gesamt, gefunden: ganz(eier.gefunden, 0, gesamt, 0) },
      korb: [], gefeiert: {}, bemalt: ganz(d.bemalt, 0, 1e6, 0), medaillen: ganz(d.medaillen, 0, 1e6, 0),
    };
    if (Array.isArray(d.korb)) for (const f of d.korb) if (out.korb.length < 12 && Number.isInteger(f) && f >= 0 && f < EIF.length) out.korb.push(f);
    if (isObj(d.gefeiert)) for (const f of FESTE) { const v = ganz(d.gefeiert[f], 0, 1e7, -1); if (v >= 0) out.gefeiert[f] = v; }
    if (!out.aktiv) { out.bis = 0; out.geschenke = 0; out.eier.gesamt = out.eier.gefunden = 0; }
    return out;
  }
  function figDaten(c) { const e = c.ext || (c.ext = {}); return e[ID] || (e[ID] = {}); }

  // Kugel und Medaille haben keine Wirkung, der Kern räumt sie nicht weg (dinge-2). Damit sie nicht ewig in der Hand
  // bleiben (hd-8): Wer eins HAND_S Spielsekunden hält, steht und gerade nicht vom Kind gelenkt wurde, hängt die
  // Kugel an einen Baum hier (schmücken) oder legt sie zurück in die Kugelkiste; die Medaille hängt sie sich um
  // (wie nach der Bühne, bis morgen). Laufzeit c._fHand.
  const HAND_S = 150;
  function kugelZurueck(S, c, kiste) {
    Sim.take(S, c);
    if (kiste) { kiste.state.wiggle = 1; funkeln(S, kiste, 5, KUGEL[0]); sfx(S, S_TINKLE, { pitch: 1.3, volume: 0.7 }, kiste); }
    else puff(S, ortVon(c), 'sparkle', c.x, c.y - 10, 5, { spread: 4 });
  }
  function medailleUm(S, c) {
    Sim.take(S, c);
    figDaten(c).medaille = S.day || 0;
    puff(S, ortVon(c), 'sparkle', c.x, c.y - 16, 6, { spread: 4, color: GOLD });
    gefuehl(S, c, 'stolz', 2);
  }
  function handDinge(S) {
    const t = jetzt(S);
    for (const c of S.chars) {
      if (c.item !== IT_KUGEL && c.item !== IT_MEDAILLE) { if (c._fHand) c._fHand = null; continue; }
      const h = c._fHand;
      if (!h || h.item !== c.item || t < h.t) { c._fHand = { item: c.item, t }; continue; }
      if (c.mode !== 'idle' || t - h.t < HAND_S || !(c.cmdT >= 8)) continue;
      h.t = t;
      if (c.item === IT_MEDAILLE) { medailleUm(S, c); continue; }
      const baum = naechstes(S, c, (o) => o.type === BAUM && (o.state.schmuck | 0) < KUGELN.length);
      if (!(baum && PS.Sim.Autonomy.runAction(S, c, A_SCHMUECK, baum.id))) kugelZurueck(S, c, naechstes(S, c, (o) => o.type === KUGELKISTE));
    }
  }

  // ---
  // Festkalender
  const festFuer = (season) => SAISON[season] || null;
  /** Fest an einem Spieltag (Festtag = tune.festTag in jeder 8-Tage-Jahreszeit) oder null */
  function festAm(S, day) {
    const off = S.seasonOffset || 0;
    if (mod(day + off, 8) !== tune.festTag) return null;
    const f = festFuer(PS.Cal.season({ day, seasonOffset: off, clock: S.clock, weekOffset: S.weekOffset }));
    return f && an(f) ? f : null;
  }
  const festHeute = (S) => festAm(S, S.day || 0);

  // Deko-Plätze (siehe Kopf)
  const GARAGE = 504;  // ab hier Garagenstreifen von fahrzeuge (zuhause)
  function vorTuer(L, level, x, w) {
    for (const h of L.hotspots) if (h.level === level && x < h.x1 && x + w > h.x0) return true;
    for (const st of L.stairs) for (const e of [st.a, st.b]) if (e.level === level && x < e.x + 10 && x + w > e.x - 10) return true;
    return !!L.entry && L.entry.level === level && x < L.entry.x + 6 && x + w > L.entry.x - 6;
  }
  // x ganz in ein Zimmer bzw. in den Garten schieben; null, wenn es dann vor einer Tür stünde
  function platzX(L, level, x, w) {
    const px = Math.min(L.placeX(level, Math.round(x), w), (L.id === home() ? GARAGE : L.width) - w);
    return vorTuer(L, level, px, w) ? null : px;
  }
  // Freie Stelle { level, x } im Zuhause für einen Typ; Suche ab x = start (Ebene 0 zuerst)
  function stelle(S, type, start) {
    const t = typ(type), loc = home(), L = PS.Loc.get(loc);
    if (!t || !L) return null;
    const wand = !!(t.wall || t.ceiling), lay = t.layer == null ? PS.LAYER.SMALL : t.layer;
    const locker = !wand && lay !== PS.LAYER.FURN, klein = lay === PS.LAYER.SMALL;
    for (let pass = 0; pass < (locker ? 2 : 1); pass++) {
      for (let l = 0; l < L.levels.length; l++) {
        const w = L.levels[l].walk || [0, L.width];
        const a = Math.max(0, Math.floor(w[0])), b = Math.min(L.width, GARAGE, Math.ceil(w[1]));
        const n = Math.floor((b - a - t.w) / 3) + 1, k0 = Math.max(0, Math.round(((start | 0) - a) / 3));
        for (let k = 0; k < n; k++) {
          const x = a + ((k + k0) % n) * 3;
          if (L.placeX(l, x, t.w) !== x || vorTuer(L, l, x, t.w)) continue;
          const draussen = L.isOutdoor(x + t.w / 2, L.floorY(l) - 6);
          if ((t.place === 'aussen' && !draussen) || ((t.place === 'innen' || wand) && draussen)) continue;
          if (pass && !klein && unterTreppe(L, l, x, t.w)) continue;
          if (wand ? wandFrei(S, L, l, x, type) : pass ? ebeneFrei(S, L, l, x, t.w, lay) : PS.World.isFree(loc, l, x, t.w, S)) return { level: l, x };
        }
      }
    }
    return null;
  }
  function unterTreppe(L, level, x, w) {
    for (const st of L.stairs) {
      const u = st.a.level < st.b.level ? st.a : st.b, o = u === st.a ? st.b : st.a;
      if (u.level === level && x < Math.max(u.x, o.x) && x + w > Math.min(u.x, o.x)) return true;
    }
    return false;
  }
  // nichts Bodenstehendes derselben Zeichenebene in [x − 2, x + w + 2)
  function ebeneFrei(S, L, level, x, w, lay) {
    for (const o of S.objects) {
      const t = typ(o.type);
      if (!t || t.wall || t.ceiling || o.held || ortVon(o) !== L.id || o.level !== level) continue;
      if ((t.layer == null ? PS.LAYER.SMALL : t.layer) === lay && x - 2 < o.x + t.w && o.x < x + w + 2) return false;
    }
    return true;
  }
  function wandFrei(S, L, level, x, type) {
    const r = L.objRect({ type, level, x });
    for (const o of S.objects) {
      const t = typ(o.type);
      if (!t || !(t.wall || t.ceiling) || o.held || ortVon(o) !== L.id || o.level !== level) continue;
      const q = L.objRect(o);
      if (r.x < q.x + q.w + 2 && q.x < r.x + r.w + 2 && r.y < q.y + q.h + 2 && q.y < r.y + r.h + 2) return false;
    }
    return true;
  }
  function neu(S, type, at, state) {
    const o = PS.World.addObject(S, { type, loc: at.loc || home(), level: at.level, x: Math.round(at.x) });
    if (!o) return null;
    o.state = o.state || {};
    for (const k in state) o.state[k] = state[k];
    return o;
  }
  function aufstellen(S, type, start) {
    const at = stelle(S, type, start);
    if (!at) return null;
    const o = neu(S, type, at, { auto: 1 });
    if (o) funkeln(S, o, 6);
    return o;
  }

  function eierVerstecken(S, d) {
    const loc = home(), L = PS.Loc.get(loc);
    let n = 0;
    for (let i = 0; i < tune.eier * 4 && n < tune.eier; i++) {
      const l = U.randi(0, L.levels.length - 1), w = L.levels[l].walk || [6, L.width - 6];
      const x = platzX(L, l, U.rand(w[0] + 4, w[1] - 12), typ(EI).w);
      if (x == null) continue;
      let nah = false;
      for (const o of S.objects) if (o.type === EI && o.state.fest && o.level === l && Math.abs(o.x - x) < 14) { nah = true; break; }
      if (nah) continue;
      const o = neu(S, EI, { loc, level: l, x }, {
        farbe: U.randi(0, EIF.length - 1), muster: U.randi(0, 3), versteckt: 1, fest: 1, auto: 1,
        muenze: PS.Wallet.enabled(S) && U.chance(tune.muenzChance) ? 1 : 0,
      });
      if (!o) break;
      n++;
    }
    d.eier.gesamt = n;
    d.eier.gefunden = 0;
  }

  /** Fest beginnen: Deko, alle aufgeregt, Jingle, Sticker. @param {{c?: object}} [opts] @returns {boolean} */
  function feiern(S, fest, opts) {
    opts = opts || {};
    if (FESTE.indexOf(fest) < 0 || !an(fest)) return false;
    const d = daten(S);
    if (d.aktiv) beenden(S);
    const loc = home();
    d.aktiv = fest;
    d.seit = Math.floor(jetzt(S));
    d.bis = Math.floor(jetzt(S) + tune.festDauer);
    d.tag = S.day || 0;
    d.geschenke = 0;
    d.gefeiert[fest] = S.day || 0;
    const liste = DEKO[fest];
    for (let i = 0; i < liste.length; i++) {
      const type = liste[i];
      const schon = S.objects.filter((o) => o.type === type && ortVon(o) === loc).length;
      const gewollt = liste.filter((t) => t === type).length;
      if (schon < gewollt) aufstellen(S, type, WOHNEN[type] || i * 111);
    }
    if (fest === 'eierfest') eierVerstecken(S, d);
    if (fest === 'sommerfest') fremd('eiswagen', 'rufen', S, 'eis');
    for (const c of S.chars) {
      if (ortVon(c) !== loc) continue;
      gefuehl(S, c, 'aufgeregt', 2);
      if (U.chance(0.6)) Sim.say(c, 'excited', 2);
    }
    if (sichtbar(S, loc)) Sim.sfx(S_JINGLE, { pitch: 1 });
    sticker(S, N(fest), opts.c);
    PS.emit(N('fest'), { S, fest, loc });
    return true;
  }

  /** Fest beenden: eigene Deko funkelnd weg, ungefundene Eier ins Körbchen. */
  function beenden(S) {
    const d = daten(S), fest = d.aktiv;
    if (!fest) return false;
    const weg = [];
    for (const o of S.objects) {
      if (o.held || !o.state || !o.state.auto) continue;
      if (o.type === EI && o.state.versteckt) { if (d.korb.length < 12) d.korb.push(o.state.farbe | 0); weg.push(o); continue; }
      if (DEKO[fest].indexOf(o.type) < 0 || benutzer(S, o) || (o.occ && o.occ.some(Boolean))) continue;
      weg.push(o);
    }
    for (const o of weg) wegfunkeln(S, o);
    d.aktiv = null;
    d.bis = 0;
    d.geschenke = 0;
    d.eier.gesamt = d.eier.gefunden = 0;
    PS.emit(N('festEnde'), { S, fest });
    return true;
  }

  // Kern-Filter 'aufraeumen': Während ein Fest läuft, sind versteckte Eier, Eier des Festes und die eigene Deko
  // (state.auto) kein Kram; sonst bleibt es beim Wert des Kerns.
  function filterAufraeumen(v, e) {
    const o = e && e.o, S = e && e.S;
    if (!o || !S || typeof o.type !== 'string' || o.type.indexOf(ID + ':') !== 0) return v;
    const s = o.state || {};
    if (o.type === EI && s.versteckt) return false;          // versteckt ist zum Finden da, auch ein selbst verstecktes
    if (!daten(S).aktiv) return v;
    return s.fest || s.auto ? false : v;
  }

  // „wandert in die Kiste“
  function wegfunkeln(S, o) {
    funkeln(S, o, 6);
    PS.World.removeObject(S, o.id);
  }

  function geschenkeLegen(S) {
    const d = daten(S), loc = home(), L = PS.Loc.get(loc);
    d.geschenke = 1;
    const baum = naechstes(S, { loc, level: 0, x: L.entry ? L.entry.x : 0 }, (o) => o.type === BAUM);
    const level = baum ? baum.level : (L.entry ? L.entry.level : 0);
    const x0 = baum ? baum.x - 4 : (L.entry ? L.entry.x - 30 : 100);
    let n = 0;
    const leute = S.chars.filter((c) => ortVon(c) === loc).length || 1;
    for (let i = 0; i < Math.min(tune.geschenkeMax, leute); i++) {
      const x = platzX(L, level, x0 + (i % 2 ? 18 + i * 5 : -i * 6), typ(GESCHENK).w);
      if (x != null && neu(S, GESCHENK, { loc, level, x }, { farbe: i % GESCH.length, offen: 0, auto: 1 })) n++;
    }
    if (n && sichtbar(S, loc) && L.entry) {
      const ex = L.entry.x, ey = L.floorY(L.entry.level) - 10, tx = x0 + 6, ty = L.floorY(level) - 10;
      for (let k = 0; k <= 6; k++) {
        Sim.puff(S, loc, 'sparkle', ex + (tx - ex) * k / 6, ey + (ty - ey) * k / 6, 2, { spread: 4, vy: -6, life: 1.6 + k * 0.15, color: GOLD_L });
      }
      Sim.sfx(S_TINKLE, { volume: 0.8 });
    }
    PS.emit(N('geschenke'), { S, n });
    return n;
  }

  // ---
  // Handlungen an den Dingen
  function finden(S, o, c) {
    const d = daten(S), s = o.state;
    if (!s.versteckt) return false;
    s.versteckt = 0;
    const r = rect(o), loc = ortVon(o);
    sfx(S, S_EGG, { pitch: U.rand(0.95, 1.1) }, o);
    puff(S, loc, 'sparkle', r.cx, r.y, 6, { spread: 5, color: EIF[s.farbe | 0] });
    puff(S, loc, X_EI, r.cx, r.y, 1, { vy: -70, g: 200, life: 0.8 });
    if (s.muenze) {
      s.muenze = 0;
      PS.Wallet.earn(S, 1, { at: o, why: 'ei' });
      if (PS.Wallet.enabled(S)) puff(S, loc, PS.R.particles['geld:muenze'] ? 'geld:muenze' : 'sparkle', r.cx, r.y - 4, 1, { vy: -40, color: GOLD });
    }
    if (c) { gefuehl(S, c, 'aufgeregt', 2); Sim.say(c, 'excited', 2); }
    if (s.fest && d.aktiv === 'eierfest') d.eier.gefunden = Math.min(d.eier.gesamt, d.eier.gefunden + 1);
    if (d.korb.length < 12) d.korb.push(s.farbe | 0);
    PS.emit(N('eiGefunden'), { S, o, c: c || null });
    if (s.fest && d.aktiv === 'eierfest' && d.eier.gesamt > 0 && d.eier.gefunden >= d.eier.gesamt) {
      const korb = naechstes(S, o, (x) => x.type === KORB);
      if (korb) konfetti(S, korb, 12);
      if (sichtbar(S, loc)) Sim.sfx(S_JINGLE, { pitch: 1.12 });
      gefuehl(S, c, 'stolz', 3);
      sticker(S, N('alleeier'), c);
      PS.emit(N('alleEier'), { S, c: c || null });
    }
    PS.World.removeObject(S, o.id);
    return true;
  }

  function oeffnen(S, o, c) {
    const s = o.state;
    if (s.offen) return false;
    s.offen = 1;
    const r = rect(o), loc = ortVon(o);
    sfx(S, S_GIFT, null, o);
    konfetti(S, o, 10);
    const art = U.randi(0, 2);
    if (art === 0) { puff(S, loc, 'star', r.cx, r.y - 4, 3, { spread: 6 }); PS.Wallet.earn(S, 2, { at: o, why: 'geschenk' }); }
    else if (art === 1) puff(S, loc, 'toy', r.cx, r.y, 4, { vy: -60, g: 150, life: 1.4, floor: r.y + r.h, spread: 4 });
    else puff(S, loc, 'heart', r.cx, r.y - 4, 3, { spread: 6 });
    if (c) { gefuehl(S, c, 'gluecklich', 3); Sim.say(c, 'excited', 3); c.needs.fun = Math.min(100, c.needs.fun + 15); }
    return true;
  }

  function schmuecke(S, o, c) {
    const s = o.state;
    s.schmuck = Math.min(8, (s.schmuck | 0) + 1);
    s.on = true;
    s.wiggle = 0.6;
    funkeln(S, o, 6, KUGEL[(s.schmuck - 1) % KUGEL.length]);
    sfx(S, S_TINKLE, { pitch: 1 + s.schmuck * 0.03 }, o);
    gefuehl(S, c, 'stolz', 1);
  }

  function medaille(S, c, o) {
    const f = figDaten(c), d = daten(S);
    const neuM = f.medaille == null;
    f.medaille = S.day || 0;
    d.medaillen++;
    puff(S, ortVon(c), 'sparkle', c.x, c.y - 16, 6, { spread: 4, color: GOLD });
    if (o) konfetti(S, o, 8);
    sfx(S, S_MEDAL, { pitch: U.rand(0.95, 1.05) }, c);
    gefuehl(S, c, 'stolz', 3);
    Sim.say(c, 'excited', 3);
    if (neuM) { sticker(S, N('medaille'), c); PS.emit(N('medaille'), { S, c }); }
  }

  function bemalt(S, o, c) {
    const d = daten(S), s = o.state;
    d.bemalt++;
    const r = rect(o);
    puff(S, ortVon(o), 'paint', r.cx, r.y + 2, 5, { spread: 5 });
    sfx(S, S_DAB, null, o);
    const x = platzX(PS.Loc.of(o), o.level, o.x + (U.chance(0.5) ? -10 : r.w + 2), typ(EI).w);
    const ei = x != null && neu(S, EI, { loc: ortVon(o), level: o.level, x }, { farbe: s.farbe | 0, muster: s.muster | 0, versteckt: 0 });
    if (!ei && d.korb.length < 12) d.korb.push(s.farbe | 0);
    s.farbe = (s.farbe + 1) % EIF.length;
    s.muster = (s.muster + 1) % 4;
    gefuehl(S, c, 'stolz', 2);
  }

  // Funktion eines optionalen Packs aufrufen (fehlt es, undefined)
  function fremd(id, fn, a, b, c, d) {
    const api = PS.Packs.api(id);
    if (!api || typeof api[fn] !== 'function') return undefined;
    try { return api[fn](a, b, c, d); } catch (e) { return undefined; }
  }
  const sticker = (S, id, c) => fremd('album', 'gefunden', S, id, { c: c || null });
  const geburtstag = (S) => !!fremd('party', 'istFest', S);

  // nächsten Festtag auf den Wandkalender (wetter); ein verschobenes Fest zieht seine Marke auf morgen
  function markieren(S) {
    const d = daten(S), day = S.day || 0;
    if (d.spaeter) {
      if (fremd('wetter', 'bildchen', S, day) === BILD[d.spaeter]) fremd('wetter', 'markiere', S, day, null);
      fremd('wetter', 'markiere', S, day + 1, BILD[d.spaeter]);
      return;
    }
    for (let k = 0; k < 8; k++) {
      const f = festAm(S, day + k);
      if (f) { fremd('wetter', 'markiere', S, day + k, BILD[f]); return; }
    }
  }

  // ---
  // Zeichnen (ohne Allokation, Farben vorberechnet)
  const KISTE_BILD = [I_EI, I_LAMPION, I_DRACHEN, I_BAUM];
  const STUFEN = [[8, 3, 4, 3], [6, 6, 8, 3], [4, 9, 12, 3], [6, 11, 8, 3], [4, 14, 12, 3], [2, 17, 16, 3],
    [4, 20, 12, 3], [2, 23, 16, 3], [0, 26, 20, 4]];
  const LICHTER = [[9, 5], [7, 8], [12, 9], [5, 11], [14, 11], [8, 14], [11, 16], [4, 18], [15, 18], [7, 21],
    [12, 22], [3, 25], [16, 25], [9, 27], [5, 28], [14, 28]];
  const KUGELN = [[10, 11], [5, 13], [13, 15], [8, 18], [15, 21], [5, 23], [11, 25], [7, 28]];
  const DURCHHANG = [0, 1, 2, 2, 3, 2, 2, 1, 0];  // Lichterkette, je 5 px
  const LAMP_X = [8, 14, 20, 26, 32], LAMP_DY = [3, 5, 6, 5, 3];  // Lampions an der Schnur

  const GEDAEMPFT = {};
  function gedaempft(col) { return GEDAEMPFT[col] || (GEDAEMPFT[col] = U.mix(col, TANNE, 0.45)); }

  function zeichneBaum(x, y, w, h, s, S) {
    box(x + 6, y + 33, 8, 7, TOPF); R(x + 7, y + 34, 6, 1, TOPF_L);
    R(x + 9, y + 30, 2, 3, C.woodDark);
    for (let i = 0; i < STUFEN.length; i++) { const t = STUFEN[i]; R(x + t[0] - 1, y + t[1] - 1, t[2] + 2, t[3] + 2, C.ink); }
    for (let i = 0; i < STUFEN.length; i++) {
      const t = STUFEN[i];
      R(x + t[0], y + t[1], t[2], t[3], TANNE);
      R(x + t[0], y + t[1], 2, 1, TANNE_L);
      if (i % 3 === 2) R(x + t[0] + 1, y + t[1] + t[3] - 1, t[2] - 1, 1, TANNE_D);
    }
    // Schneeflocke an der Spitze (kein Stern)
    P(x + 10, y, C.white); P(x + 9, y + 1, C.white); P(x + 11, y + 1, C.white); P(x + 10, y + 2, C.white); P(x + 10, y + 1, C.lightWarm);
    const sch = SCHEMA[(s.farbe | 0) % SCHEMA.length], ph = Math.floor(S.time * 2) % 2;
    for (let i = 0; i < LICHTER.length; i++) {
      const l = LICHTER[i];
      P(x + l[0], y + l[1], !s.on ? SCHEMA_AUS : (i + ph) % 2 === 0 ? sch[i % 4] : gedaempft(sch[i % 4]));
    }
    const n = Math.min(KUGELN.length, s.schmuck | 0);
    for (let i = 0; i < n; i++) { const k = KUGELN[i]; R(x + k[0], y + k[1], 2, 2, KUGEL[i]); P(x + k[0], y + k[1], KUGEL_L[i]); }
  }

  function zeichneKette(x, y, w, h, s, S) {
    for (let i = 0; i < 8; i++) R(x + i * 5, y + DURCHHANG[i], 5, 1, C.inkSoft);
    const sch = SCHEMA[(s.farbe | 0) % SCHEMA.length], ph = Math.floor(S.time * 2) % 2;
    for (let i = 0; i < 8; i++) {
      const bx = x + 2 + i * 5, by = y + 1 + DURCHHANG[i];
      P(bx, by, C.inkSoft);
      R(bx - 1 + (i % 2), by + 1, 2, 2, !s.on ? C.greyLight : (i + ph) % 2 === 0 ? sch[i % 4] : gedaempft(sch[i % 4]));
    }
  }

  function zeichneGeschenk(x, y, w, h, s, S) {
    const g = GESCH[(s.farbe | 0) % GESCH.length];
    if (s.offen) {
      box(x, y + 4, 10, 5, g[0]); R(x + 1, y + 5, 8, 1, GESCH_L[(s.farbe | 0) % GESCH.length]);
      R(x + 4, y + 5, 2, 3, g[1]);
      box(x + 9, y + 6, 6, 3, g[0]);  // Deckel liegt daneben
      const k = Math.floor(S.time * 2) % 2;  // Inhalt glitzert (2 Hz)
      P(x + 3, y + 2 + k, C.yellow); P(x + 6, y + 1 + k, C.pink); P(x + 5, y + 3 - k, C.white);
      return;
    }
    box(x, y + 3, 10, 6, g[0]); R(x + 1, y + 4, 8, 1, GESCH_L[(s.farbe | 0) % GESCH.length]);
    box(x - 1, y + 2, 12, 3, g[0]);
    R(x + 4, y + 2, 2, 7, g[1]); R(x, y + 6, 10, 1, g[1]);
    P(x + 3, y + 1, g[1]); P(x + 6, y + 1, g[1]); P(x + 2, y, g[1]); P(x + 7, y, g[1]);
  }

  function zeichneEi(x, y, s, S, o) {
    const f = (s.farbe | 0) % EIF.length;
    R(x + 2, y + 1, 4, 9, C.ink); R(x + 1, y + 2, 6, 7, C.ink); R(x, y + 4, 8, 4, C.ink);
    R(x + 2, y + 2, 4, 7, EIF[f]); R(x + 1, y + 4, 6, 4, EIF[f]);
    const m = (s.muster | 0) % 4, c2 = EIF_2[f];
    if (m === 1) { R(x + 1, y + 5, 6, 1, c2); R(x + 2, y + 7, 4, 1, c2); }
    else if (m === 2) { P(x + 2, y + 4, c2); P(x + 5, y + 5, c2); P(x + 3, y + 7, c2); }
    else if (m === 3) { P(x + 1, y + 5, c2); P(x + 2, y + 4, c2); P(x + 3, y + 5, c2); P(x + 4, y + 4, c2); P(x + 5, y + 5, c2); P(x + 6, y + 4, c2); }
    R(x + 5, y + 7, 1, 2, EIF_D[f]);
    P(x + 2, y + 3, C.white);
  }

  function zeichneEiTyp(x, y, w, h, s, S, o) {
    zeichneEi(x, y, s, S, o);
    if (!s.versteckt) return;
    const L = PS.Loc.of(o);
    if (L.isOutdoor(x + 4, y + 5)) {
      const gr = A.theme('gras', C.grass), grd = A.theme('grasDunkel', C.grassDark);
      R(x - 1, y + 7, 3, 3, gr); R(x + 2, y + 6, 1, 4, grd); R(x + 4, y + 7, 2, 3, gr); R(x + 7, y + 6, 2, 4, grd);
    }
    if (Math.floor(S.time * 2 + (o.x | 0)) % 6 === 0) { P(x + 6, y, C.white); P(x + 7, y + 1, C.lightWarm); }
  }

  function zeichneKorb(x, y, w, h, s, S) {
    R(x + 3, y, 8, 1, C.woodDark); R(x + 2, y + 1, 1, 3, C.woodDark); R(x + 11, y + 1, 1, 3, C.woodDark);
    const d = S.ext && S.ext[ID];
    const korb = d && d.korb;
    const n = korb ? Math.min(4, korb.length) : 0;
    for (let i = 0; i < n; i++) { const f = korb[korb.length - 1 - i]; R(x + 2 + i * 3, y + 2, 3, 3, C.ink); R(x + 3 + i * 3, y + 3, 1, 2, EIF[f]); }
    box(x, y + 4, 14, 6, C.wood);
    R(x + 1, y + 5, 12, 1, C.woodLight);
    R(x + 3, y + 6, 1, 3, C.woodDark); R(x + 7, y + 6, 1, 3, C.woodDark); R(x + 10, y + 6, 1, 3, C.woodDark);
    if (d && d.aktiv === 'eierfest' && d.eier && d.eier.gesamt > 0) {  // Eierleiste: je Ei ein Ei, Reihen zu 6
      const g = d.eier.gesamt, x0 = Math.round(x + 7 - Math.min(g, 6) * 2);
      for (let i = 0; i < g; i++) {
        const ex = x0 + (i % 6) * 4, ey = y - 6 - Math.floor(i / 6) * 5, f = i < d.eier.gefunden ? EIF[i % EIF.length] : EI_BLASS;
        P(ex + 1, ey, f); R(ex, ey + 1, 3, 2, f); P(ex + 1, ey + 3, f);
      }
    }
  }

  function zeichneMalstand(x, y, w, h, s, S) {
    box(x, y + 6, 16, 3, C.wood); R(x + 1, y + 7, 14, 1, C.woodLight);
    R(x + 2, y + 9, 1, 3, C.woodDark); R(x + 13, y + 9, 1, 3, C.woodDark);
    box(x + 1, y + 3, 4, 4, C.white); R(x + 2, y + 3, 2, 1, C.red);
    box(x + 5, y + 3, 4, 4, C.white); R(x + 6, y + 3, 2, 1, C.blue);
    R(x + 7, y, 1, 3, C.woodDark); P(x + 7, y, C.yellow);  // Pinsel im Topf
    const f = (s.farbe | 0) % EIF.length;
    R(x + 11, y + 5, 4, 1, C.ink);
    R(x + 11, y, 4, 5, C.ink); R(x + 12, y + 1, 2, 4, EIF[f]);
    if ((s.muster | 0) % 2) R(x + 12, y + 2, 2, 1, EIF_2[f]); else P(x + 12, y + 3, EIF_2[f]);
  }

  function zeichneDrachen(x, y, w, h, s, S, o) {
    const c = benutzer(S, o);
    const fliegt = c || S.time < (s.flugBis || 0);
    const f = (s.farbe | 0) % DRACHE.length;
    box(x + 8, y + 8, 4, 4, C.wood); P(x + 9, y + 9, C.woodLight);  // Garnrolle
    if (!fliegt) {
      drachenBild(x + 1, y, DRACHE[f], DRACHE_2[f]);
      R(x + 4, y + 9, 1, 2, C.red); R(x + 6, y + 10, 1, 1, C.yellow);
      return;
    }
    const wind = PS.Env.weather(S) === 'wind' ? 2 : 1;
    const hoch = c ? 46 : Math.round(12 + 30 * Math.min(1, ((s.flugBis || 0) - S.time) / 2));
    const kx = x + 10 + Math.round(Math.sin(S.time * 1.3) * 3 * wind), ky = y - hoch + Math.round(Math.sin(S.time * 2.1) * 2);
    const ax = c ? Math.round(c.x) + 3 : x + 10, ay = c ? Math.round(c.y) - 14 : y + 8;
    for (let i = 1; i < 12; i++) P(Math.round(ax + (kx + 3 - ax) * i / 12), Math.round(ay + (ky + 8 - ay) * i / 12), SCHNUR);
    drachenBild(kx, ky, DRACHE[f], DRACHE_2[f]);
    const sw = Math.round(Math.sin(S.time * 3) * 1.5 * wind);
    R(kx + 3 + sw, ky + 10, 1, 2, SCHNUR); R(kx + 2 - sw, ky + 12, 2, 1, C.red);
    R(kx + 4 + sw, ky + 14, 1, 2, SCHNUR); R(kx + 3 + sw, ky + 16, 2, 1, C.yellow);
  }
  // Rauten-Drachen 7×9 mit Umriss und Kreuz
  const RAUTE = [[3, 1], [2, 3], [1, 5], [0, 7], [1, 5], [2, 3], [3, 1]];
  function drachenBild(x, y, c1, c2) {
    R(x + 2, y, 3, 9, C.ink); R(x + 1, y + 1, 5, 7, C.ink); R(x, y + 2, 7, 5, C.ink); R(x - 1, y + 4, 9, 1, C.ink);
    for (let i = 0; i < RAUTE.length; i++) { const r = RAUTE[i]; R(x + r[0], y + 1 + i, r[1], 1, i < 3 ? c1 : c2); }
    R(x + 3, y + 1, 1, 7, C.woodDark); R(x, y + 4, 7, 1, C.woodDark);
  }

  function zeichneLaterne(x, y, w, h, s, S) {
    const f = (s.farbe | 0) % LAMP.length;
    R(x + 3, y, 2, 1, C.ink);
    box(x, y + 1, 8, 8, s.on ? LAMP_AN[f] : LAMP[f]);
    R(x + 1, y + 2, 6, 1, s.on ? C.white : LAMP_L[f]);
    R(x + 2, y + 3, 1, 5, LAMP_D[f]); R(x + 5, y + 3, 1, 5, LAMP_D[f]);
    if (s.on) R(x + 3, y + 4, 2, 3, C.lightWarm);  // elektrisches Lämpchen, keine Flamme
    R(x + 3, y + 9, 2, 4, C.woodDark); R(x + 1, y + 13, 6, 1, C.woodDark);
  }

  function zeichneLampions(x, y, w, h, s, S) {
    R(x + 1, y + 2, 2, 28, C.woodDark); R(x + 37, y + 2, 2, 28, C.woodDark);
    R(x, y + 1, 4, 1, C.woodDark); R(x + 36, y + 1, 4, 1, C.woodDark);
    for (let i = 0; i < 9; i++) R(x + 3 + i * 4, y + 2 + DURCHHANG[i], 4, 1, C.inkSoft);
    for (let i = 0; i < LAMP_X.length; i++) {
      const lx = x + LAMP_X[i], ly = y + 3 + LAMP_DY[i], f = i % LAMP.length;
      P(lx, ly, C.inkSoft);
      R(lx - 2, ly + 1, 5, 6, C.ink);
      R(lx - 1, ly + 2, 3, 4, s.on ? LAMP_AN[f] : LAMP[f]);
      P(lx - 1, ly + 2, s.on ? C.white : LAMP_L[f]);
      if (s.on) P(lx, ly + 4, C.lightWarm);
    }
  }

  function zeichneSack(x, y, w, h, s, S, o) {
    if (benutzer(S, o)) { R(x + 1, y + 9, 8, 1, JUTE_D); return; }  // die Figur steckt im Sack (Pose)
    const hop = S.time < (s.hopBis || 0) ? Math.round(Math.abs(Math.sin(((s.hopBis || 0) - S.time) * 8)) * 4) : 0;
    const yy = y - hop;
    box(x + 1, yy + 3, 8, 7, JUTE); R(x + 2, yy + 4, 6, 1, JUTE_L);
    R(x + 3, yy + 1, 4, 2, JUTE_D); R(x + 2, yy + 3, 6, 1, C.woodDark);
    P(x + 4, yy + 6, JUTE_D); P(x + 6, yy + 7, JUTE_D);
  }

  function zeichneBuehne(x, y, w, h, s, S) {
    box(x, y + 8, 30, 6, BUEHNE_F); R(x + 1, y + 9, 28, 1, BUEHNE_L);
    for (let i = 0; i < 3; i++) { const sx = x + 6 + i * 9; P(sx, y + 10, C.yellow); R(sx - 1, y + 11, 3, 1, C.yellow); P(sx, y + 12, C.yellow); }
    R(x + 2, y, 1, 8, C.woodDark); R(x + 27, y, 1, 8, C.woodDark); R(x + 2, y, 26, 1, C.woodDark);
    const sw = s.wiggle > 0 ? Math.round(Math.sin(S.time * 20) * s.wiggle) : 0;
    for (let i = 0; i < 3; i++) {
      const mx = x + 8 + i * 7 + sw;
      P(mx, y + 1, C.red); P(mx + 1, y + 1, C.blue); P(mx, y + 2, C.red); P(mx + 1, y + 2, C.blue);
      R(mx - 1, y + 3, 4, 3, GOLD_D); R(mx, y + 3, 2, 2, GOLD); P(mx, y + 3, GOLD_L);
    }
  }

  function zeichneKiste(x, y, w, h, s, S) {
    const auf = s.open > 0;
    box(x, y + 4, 16, 8, KISTE_F); R(x + 1, y + 5, 14, 1, KISTE_L);
    P(x + 3, y + 8, C.yellow); P(x + 12, y + 7, C.pink); P(x + 13, y + 10, C.teal); P(x + 2, y + 10, C.white);
    const z = (s.zeig | 0) % 4;
    if (z === 0) { R(x + 7, y + 7, 2, 3, EIF[0]); P(x + 7, y + 7, C.white); }
    else if (z === 1) { R(x + 6, y + 7, 4, 3, LAMP[0]); P(x + 8, y + 6, C.inkSoft); }
    else if (z === 2) { P(x + 8, y + 6, C.red); R(x + 7, y + 7, 3, 1, C.red); R(x + 7, y + 8, 3, 1, C.yellow); P(x + 8, y + 9, C.yellow); }
    else { P(x + 8, y + 6, TANNE); R(x + 7, y + 7, 3, 1, TANNE); R(x + 6, y + 8, 5, 2, TANNE); P(x + 8, y + 8, C.red); }
    if (auf) {
      box(x - 1, y - 1, 18, 3, KISTE_D);
      A.map(x + 4, y - 10, ICONS[KISTE_BILD[z]].rows, ICONS[KISTE_BILD[z]].pal);
    } else {
      box(x - 1, y + 2, 18, 3, KISTE_D); R(x + 7, y + 3, 2, 2, GOLD);
    }
  }

  function zeichneKeksdose(x, y, w, h, s, S) {
    const auf = s.open > 0;
    box(x, y + 3, 10, 6, DOSE); R(x + 1, y + 4, 8, 1, DOSE_L); R(x + 1, y + 6, 8, 1, GOLD);
    const n = Math.min(4, s.kekse | 0);
    if (auf) {
      for (let i = 0; i < n; i++) { R(x + 1 + i * 2, y + 2, 2, 2, KEKS); P(x + 1 + i * 2, y + 2, KEKS_D); }
      box(x + 9, y + 5, 4, 4, DOSE_D);  // Deckel liegt daneben
    } else {
      box(x - 1, y + 1, 12, 3, DOSE_D); R(x + 4, y + 1, 2, 1, GOLD);
    }
  }

  function zeichneKugelkiste(x, y, w, h, s, S) {
    box(x, y + 2, 12, 5, PAPPE); R(x + 1, y + 3, 10, 1, C.white);
    for (let i = 0; i < 4; i++) { R(x + 1 + i * 3, y + 1, 2, 2, KUGEL[i * 2]); P(x + 1 + i * 3, y + 1, KUGEL_L[i * 2]); }
    R(x + 4, y + 4, 1, 3, PAPPE_D); R(x + 7, y + 4, 1, 3, PAPPE_D);
  }

  // Weicher Schein (HD-Fix glow): fünf runde Scheiben außen → Kern (feste:schein.<typ>.*, Pivot Mitte) mit
  // steigendem Alpha um die Mitte der Lichter (dx, dy ab der Ecke des Typs); in der Mitte zusammen ≈ 0,4
  const SCHEIN_ALPHA = [0.06, 0.07, 0.09, 0.11, 0.13];
  const SCHEIN = {};
  for (const [t, dx, dy] of [[BAUM, 10, 20], [KETTE, 20, 4], [LATERNE, 4, 5], [LAMPIONS, 20, 9]]) {
    SCHEIN[t] = { dx, dy, namen: ['aussen', 'weit', 'mitte', 'nah', 'kern'].map((k) => N('schein.' + t.slice(ID.length + 1) + '.' + k)) };
  }
  function schein(g, type, x, y) {
    const f = SCHEIN[type];
    if (!f || !PS.Sprites || !PS.Sprites.drawable(f.namen[0])) return false;
    for (let i = 0; i < f.namen.length; i++) { g.globalAlpha = SCHEIN_ALPHA[i]; A.spr(f.namen[i], x + f.dx, y + f.dy); }
    g.globalAlpha = 1;
    return true;
  }
  // Leuchten bei Nacht (Render-Hook über der Nacht, 03 §1.8)
  function glanz(A2, S, view) {
    if (!view.night) return;
    const g = A.g(), loc = view.loc, L = view.L, x0 = view.camX - 50, x1 = view.camX + view.viewW + 10;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.held || o.x < x0 || o.x > x1 || o.loc !== loc || !o.state || !o.state.on) continue;
      const t = typ(o.type);
      if (!t || !t.leuchtet) continue;
      const y = L.objRect(o).y;
      if (!schein(g, o.type, o.x, y)) {
        g.globalAlpha = 0.09;  // ohne Bild: zwei versetzte Flächen, Ecken abgeschnitten
        R(o.x - 4, y, t.w + 8, t.h, C.lightWarm); R(o.x - 2, y - 3, t.w + 4, t.h + 6, C.lightWarm);
      }
      g.globalAlpha = 1;
      if (!glanzBild(t, o, S)) t.leuchtet(o.x, y, o.state, S);  // mit Bild: glowSprite im Kern-Glanz
    }
  }
  function baumLeuchtet(x, y, s, S) {
    const sch = SCHEMA[(s.farbe | 0) % SCHEMA.length], ph = Math.floor(S.time * 2) % 2;
    for (let i = 0; i < LICHTER.length; i++) { const l = LICHTER[i]; if ((i + ph) % 2 === 0) P(x + l[0], y + l[1], sch[i % 4]); }
    P(x + 10, y + 1, C.lightWarm);
  }
  function ketteLeuchtet(x, y, s, S) {
    const sch = SCHEMA[(s.farbe | 0) % SCHEMA.length], ph = Math.floor(S.time * 2) % 2;
    for (let i = 0; i < 8; i++) if ((i + ph) % 2 === 0) R(x + 1 + i * 5 + (i % 2), y + 2 + DURCHHANG[i], 2, 2, sch[i % 4]);
  }
  function laterneLeuchtet(x, y, s) { R(x + 1, y + 2, 6, 6, LAMP_AN[(s.farbe | 0) % LAMP.length]); R(x + 3, y + 4, 2, 3, C.lightWarm); }
  function lampionsLeuchten(x, y) {
    for (let i = 0; i < LAMP_X.length; i++) R(x + LAMP_X[i] - 1, y + 5 + LAMP_DY[i], 3, 4, LAMP_AN[i % LAMP.length]);
  }

  // ---
  // HD-Bilder (plan/04 §5, H2 Teil 2). Frames aus art/feste.json (Liste im Kopf von art-src/feste.mjs).
  // Jeder Typ hat sprite (Zustand → Frame), Bewegtes zeichnet overlay: Kugeln am Baum, Eier im Körbchen und
  // Eierleiste, Grasbüschel (umgefärbt nach A.theme('gras')) und Funkeln am versteckten Ei, Drachen am Himmel samt
  // Schnur (Code), hüpfender Sack (y-Versatz). Die vier Lichter leuchten nachts über glowSprite (Kern-Glanz), den
  // weichen, runden Schein legt glanz aus fünf Schein-Scheiben (feste:schein.*). Hand-Dinge, Posen-Overlays, die
  // Medaille (charLayer), Partikel und Album-Sticker nehmen ihr Bild, sobald es zeichenbar ist, sonst wie bisher. Die alten draw-Funktionen bleiben
  // bis H3 als Rückfall (Bild noch nicht geladen, PS.Sprites fehlt).
  const reihe = (n, f) => { const out = []; for (let i = 0; i < n; i++) out.push(f(i)); return out; };
  const SP_BAUM_AN = reihe(4, (f) => BAUM + '.an' + f), SP_BAUM_GLANZ = reihe(4, (f) => BAUM + '.leuchten' + f);  // frameTags
  const SP_SCHMUCK = reihe(9, (n) => BAUM + '.schmuck' + n);
  const SP_KETTE_AN = reihe(4, (f) => KETTE + '.an' + f), SP_KETTE_GLANZ = reihe(4, (f) => KETTE + '.leuchten' + f);
  const SP_GESCH = reihe(4, (f) => [GESCHENK + '.v' + f + '.zu', GESCHENK + '.v' + f + '.offen']);  // offen = frameTag
  const SP_DOSE = reihe(5, (n) => KEKSDOSE + '.offen' + n);
  const SP_EI = reihe(6, (f) => reihe(4, (m) => EI + '.v' + f + '.muster' + m));
  const SP_KORB_EI = reihe(6, (f) => KORB + '.ei.v' + f), SP_LEISTE = reihe(6, (f) => KORB + '.leiste.v' + f);
  const SP_MAL = reihe(6, (f) => [MALSTAND + '.v' + f + '.punkt', MALSTAND + '.v' + f + '.streifen']);
  const SP_DRACHE = reihe(2, (f) => [DRACHEN + '.v' + f + '.liegt', DRACHEN + '.v' + f + '.flug']);  // flug = frameTag
  const SP_LATERNE = reihe(6, (f) => [LATERNE + '.v' + f + '.aus', LATERNE + '.v' + f + '.an', LATERNE + '.v' + f + '.leuchten']);
  const SP_KISTE = reihe(4, (z) => [KISTE + '.v' + z + '.zu', KISTE + '.v' + z + '.offen']);
  const SP_MALEN = reihe(6, (n) => 'pose.' + P_MALEN + '.over.' + n);
  const IT_SP = {};  // Hand-Dinge: item.<name>, Pivot = Handpunkt
  for (const n of [EI, KORB, LATERNE, GESCHENK, IT_KUGEL, IT_MEDAILLE]) IT_SP[n] = 'item.' + n;
  const SP_LATERNE_OVER = 'pose.' + P_LATERNE + '.over', SP_NASCHEN_OVER = 'pose.' + P_NASCHEN + '.over';
  const SP_SACK_OVER = { 6: { 3: 'b6l3' }, 7: { 4: 'b7l4' }, 8: { 5: 'b8l5', 6: 'b8l6' } };  // Rumpfbreite → Beinlänge
  for (const b in SP_SACK_OVER) for (const l in SP_SACK_OVER[b]) SP_SACK_OVER[b][l] = 'pose.' + P_SACK + '.over.' + SP_SACK_OVER[b][l];
  const SP_MEDAILLE = {};  // Rumpfklasse bw → bh → fig.koerper.b<bw>x<bh>.feste:medaille
  for (const [bw, bh] of [[6, 3], [6, 4], [7, 5], [8, 7], [8, 8]]) (SP_MEDAILLE[bw] || (SP_MEDAILLE[bw] = {}))[bh] = 'fig.koerper.b' + bw + 'x' + bh + '.' + N('medaille');
  const SP_KONF = reihe(KONF.length, (i) => 'p.' + X_KONFETTI + '.' + i), SP_EIHUEPF = reihe(EIF.length, (f) => 'p.' + X_EI + '.' + f);
  const SP_KRUEMEL = ['p.' + X_KRUEMEL + '.0', 'p.' + X_KRUEMEL + '.1'];
  const SP = {  // feste Namen (nicht je Bild neu zusammensetzen)
    baumAus: BAUM + '.aus', ketteAus: KETTE + '.aus', doseZu: KEKSDOSE + '.zu', eiGras: EI + '.gras', eiFunkeln: EI + '.funkeln',
    leisteBlass: KORB + '.leiste.blass', drachenFliegt: DRACHEN + '.fliegt', lampionsAn: LAMPIONS + '.an',
    lampionsAus: LAMPIONS + '.aus', lampionsGlanz: LAMPIONS + '.leuchten', sackBenutzt: SACK + '.benutzt', buehneWackeln: BUEHNE + '.wackeln',
  };
  const GRAS_RAMPE = ['#2f6a45', '#5aa845', '#7cc95a', '#9fdc7a', '#d2f29a'];  // tools/pixel RAMPS.grass (Mitte = C.grass)

  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);
  // Bild zeichnen, wenn es zeichenbar ist (sonst false: der Aufrufer zeichnet wie bisher); Anker nach Frame
  function bild(name, x, y, flip, anchor) {
    const Sp = PS.Sprites;
    return !!(Sp && Sp.drawable(name)) && A.spr(name, x, y, flip, anchor);
  }
  const fliegt = (S, o) => !!benutzer(S, o) || S.time < (o.state.flugBis || 0);
  const huepft = (S, o) => !benutzer(S, o) && S.time < (o.state.hopBis || 0);
  // Grasbüschel in der Themenfarbe: Umfärbe-Variante (PS.Sprites.recolor, Cache im Kern), neu nur bei neuer Farbe
  const OPT_GRAS = { flip: false, anchor: null, pal: null, alpha: null };
  let grasFarbe = null;
  function grasPal() {
    const Sp = PS.Sprites, gr = A.theme('gras', C.grass);
    if (gr !== grasFarbe) {
      grasFarbe = gr;
      OPT_GRAS.pal = !gr || gr.toLowerCase() === C.grass.toLowerCase() || !Sp.recolor ? null : Sp.recolor(SP.eiGras, Sp.rampMap(GRAS_RAMPE, Sp.ramp(gr)));
    }
    return OPT_GRAS;
  }

  // sprite(o, S, night) → Frame-Name; overlay(x, y, w, h, s, S, o, night) nach dem Bild (x mit Wackeln)
  const HD = {
    [BAUM]: {
      sprite(o, S) { const s = o.state; return s.on ? anim(SP_BAUM_AN[mod(s.farbe | 0, 4)], S.time) : SP.baumAus; },
      overlay(x, y, w, h, s) { const n = Math.min(8, s.schmuck | 0); if (n > 0) A.spr(SP_SCHMUCK[n], x, y + h); },
      glowSprite(o, S) { const s = o.state; return s.on ? anim(SP_BAUM_GLANZ[mod(s.farbe | 0, 4)], S.time) : null; },
    },
    [KETTE]: {
      sprite(o, S) { const s = o.state; return s.on ? anim(SP_KETTE_AN[mod(s.farbe | 0, 4)], S.time) : SP.ketteAus; },
      glowSprite(o, S) { const s = o.state; return s.on ? anim(SP_KETTE_GLANZ[mod(s.farbe | 0, 4)], S.time) : null; },
    },
    [GESCHENK]: {
      sprite(o, S) { const s = o.state, g = SP_GESCH[mod(s.farbe | 0, 4)]; return s.offen ? anim(g[1], S.time) : g[0]; },
    },
    [KEKSDOSE]: {
      sprite(o) { const s = o.state; return s.open > 0 ? SP_DOSE[U.clamp(s.kekse | 0, 0, 4)] : SP.doseZu; },
    },
    [KUGELKISTE]: { sprite: KUGELKISTE },
    [EI]: {
      sprite(o) { const s = o.state; return SP_EI[mod(s.farbe | 0, 6)][mod(s.muster | 0, 4)]; },
      overlay(x, y, w, h, s, S, o) {
        if (!s.versteckt) return;
        if (PS.Loc.of(o).isOutdoor(x + 4, y + 5)) PS.Sprites.draw(A.g(), SP.eiGras, x, y + h, grasPal());
        if (Math.floor(S.time * 2 + (o.x | 0)) % 6 === 0) A.spr(SP.eiFunkeln, x, y + h);
      },
    },
    [KORB]: {
      sprite: KORB,
      overlay(x, y, w, h, s, S) {
        const d = S.ext && S.ext[ID], korb = d && d.korb;
        const n = korb ? Math.min(4, korb.length) : 0;
        for (let i = 0; i < n; i++) A.spr(SP_KORB_EI[mod(korb[korb.length - 1 - i] | 0, 6)], x + 2 + i * 3, y + 2);
        if (d && d.aktiv === 'eierfest' && d.eier && d.eier.gesamt > 0) {  // Eierleiste wie zeichneKorb
          const g = d.eier.gesamt, x0 = Math.round(x + 7 - Math.min(g, 6) * 2);
          for (let i = 0; i < g; i++) {
            A.spr(i < d.eier.gefunden ? SP_LEISTE[i % 6] : SP.leisteBlass, x0 + (i % 6) * 4, y - 6 - Math.floor(i / 6) * 5);
          }
        }
      },
    },
    [MALSTAND]: {
      sprite(o) { const s = o.state; return SP_MAL[mod(s.farbe | 0, 6)][mod(s.muster | 0, 2)]; },
    },
    [DRACHEN]: {
      sprite(o, S) { return fliegt(S, o) ? SP.drachenFliegt : SP_DRACHE[mod(o.state.farbe | 0, 2)][0]; },
      overlay(x, y, w, h, s, S, o) {  // am Himmel: Schnur (Code) und Drachen mit pendelndem Schwanz (Bild)
        if (!fliegt(S, o)) return;
        const c = benutzer(S, o);
        const wind = PS.Env.weather(S) === 'wind' ? 2 : 1;
        const hoch = c ? 46 : Math.round(12 + 30 * Math.min(1, ((s.flugBis || 0) - S.time) / 2));
        const kx = Math.round(x) + 10 + Math.round(Math.sin(S.time * 1.3) * 3 * wind), ky = y - hoch + Math.round(Math.sin(S.time * 2.1) * 2);
        const ax = c ? Math.round(c.x) + 3 : Math.round(x) + 10, ay = c ? Math.round(c.y) - 14 : y + 8;
        for (let i = 1; i < 12; i++) P(Math.round(ax + (kx + 3 - ax) * i / 12), Math.round(ay + (ky + 8 - ay) * i / 12), SCHNUR);
        A.spr(anim(SP_DRACHE[mod(s.farbe | 0, 2)][1], S.time), kx, ky);
      },
    },
    [LATERNE]: {
      sprite(o) { const s = o.state; return SP_LATERNE[mod(s.farbe | 0, 6)][s.on ? 1 : 0]; },
      glowSprite(o) { const s = o.state; return s.on ? SP_LATERNE[mod(s.farbe | 0, 6)][2] : null; },
    },
    [LAMPIONS]: {
      sprite(o) { return o.state.on ? SP.lampionsAn : SP.lampionsAus; },
      glowSprite(o) { return o.state.on ? SP.lampionsGlanz : null; },
    },
    [SACK]: {
      // Hüpfen: am Boden bleibt der Saum (wie ein Schatten), der Sack springt im overlay
      sprite(o, S) { return benutzer(S, o) || huepft(S, o) ? SP.sackBenutzt : SACK; },
      overlay(x, y, w, h, s, S, o) {
        if (!huepft(S, o)) return;
        A.spr(SACK, x, y + h - Math.round(Math.abs(Math.sin(((s.hopBis || 0) - S.time) * 8)) * 4));
      },
    },
    [BUEHNE]: {
      sprite(o, S) { return o.state.wiggle > 0 ? anim(SP.buehneWackeln, S.time) : BUEHNE; },
    },
    [KISTE]: {
      sprite(o) { const s = o.state; return SP_KISTE[mod(s.zeig | 0, 4)][s.open > 0 ? 1 : 0]; },
    },
  };
  // Leuchtbild eines Typs (glowSprite) zeichnet der Kern-Glanz; dann entfällt hier der Code-Schein der Lichter
  function glanzBild(t, o, S) {
    if (typeof t.glowSprite !== 'function' || !PS.Sprites) return false;
    const n = t.glowSprite(o, S);
    return !!n && PS.Sprites.drawable(n);
  }

  // ---
  const ICONS = {
    [I_BAUM]: { rows: ['...w...', '...g...', '..gyg..', '.ggggg.', '..grg..', '.ggggb.', '...t...'],
      pal: { w: C.white, g: TANNE, y: C.yellow, r: C.red, b: C.blue, t: C.woodDark } },
    [I_EI]: { rows: ['..ppp..', '.ppwpp.', '.ppppp.', 'yyyyyyy', 'ppppppp', '.ppppp.', '..ppp..'],
      pal: { p: C.pink, w: C.white, y: C.yellow } },
    [I_DRACHEN]: { rows: ['...r...', '..rrr..', '.rrryy.', 'rrryyyy', '.bbyy..', '..by.k.', '...y..k'],
      pal: { r: C.red, y: C.yellow, b: C.blue, k: SCHNUR } },
    [I_LAMPION]: { rows: ['...k...', '.ooooo.', 'oyooooo', 'ooooooo', 'ooooooo', '.ooooo.', '...k...'],
      pal: { o: C.orange, y: C.lightWarm, k: C.inkSoft } },
    [I_MEDAILLE]: { rows: ['.r...b.', '..r.b..', '...y...', '..yyy..', '.yywyy.', '..yyy..', '...y...'],
      pal: { r: C.red, b: C.blue, y: GOLD, w: GOLD_L } },
  };
  const STICKER = [[N('eierfest'), I_EI], [N('sommerfest'), I_LAMPION], [N('drachenfest'), I_DRACHEN],
    [N('lichterfest'), I_BAUM], [N('alleeier'), I_EI], [N('medaille'), I_MEDAILLE]];
  const GRAU = {};
  function grauPal(pal) {
    const out = {};
    for (const k in pal) out[k] = GRAU[pal[k]] || (GRAU[pal[k]] = U.mix(pal[k], C.greyLight, 0.75));
    return out;
  }

  // ---
  // Typen
  const DOSE_FORMEN = 4;

  // catalog.hidden: Dubletten zu einrichten (Lichterkette), wetter (Drachen) und grosseltern (Keksdose) bleiben
  // aus der Möbelkiste; als Festdeko stellt das Pack sie weiter auf.
  const TYPES = {
    [BAUM]: {
      w: 20, h: 40, movable: true, layer: PS.LAYER.TALL, place: 'beides',
      state: { farbe: 0, schmuck: 0, on: true, auto: 0 }, persist: ['on', 'farbe', 'schmuck', 'auto'],
      tags: ['fest', 'lichterfest', 'deko', 'licht'], catalog: { group: 'feste', order: 10, price: 8 },
      draw: zeichneBaum, leuchtet: baumLeuchtet,
      tap(S, o, r) {
        const s = o.state;
        if (!s.on) s.on = true; else s.farbe = (s.farbe + 1) % SCHEMA.length;
        s.wiggle = 0.6;
        sfx(S, S_TINKLE, { pitch: 1 + s.farbe * 0.06 }, o);
        funkeln(S, o, 4, SCHEMA[s.farbe][0]);
      },
      use: {
        ads: { fun: 10 }, dur: 6, pose: P_SCHMUECKEN, slots: [-4, 24], stages: LAUFEN, sfx: S_TINKLE,
        appeal(S) { return daten(S).aktiv === 'lichterfest' ? 1.6 : PS.Cal.season(S) === 'winter' ? 1 : 0.5; },
        end(S, c, o, interrupted) { if (!interrupted) schmuecke(S, o, c); },
      },
      receive(S, o, c) {
        if (c.item !== IT_KUGEL) return false;
        Sim.take(S, c);
        schmuecke(S, o, c);
        return true;
      },
    },
    [KETTE]: {
      w: 40, h: 6, wall: 46, movable: true, layer: PS.LAYER.WALL, place: 'innen',
      state: { farbe: 0, on: true, auto: 0 }, persist: ['on', 'farbe', 'auto'],
      tags: ['fest', 'lichterfest', 'deko', 'licht'], catalog: { group: 'feste', order: 12, price: 3, hidden: true },
      draw: zeichneKette, leuchtet: ketteLeuchtet,
      tap(S, o) {
        const s = o.state;
        if (!s.on) s.on = true; else if (s.farbe === SCHEMA.length - 1) { s.on = false; s.farbe = 0; } else s.farbe++;
        sfx(S, s.on ? S_TINKLE : 'lamp', { pitch: 1.1 }, o);
        if (s.on) funkeln(S, o, 4, SCHEMA[s.farbe][0]);
      },
    },
    [GESCHENK]: {
      w: 10, h: 9, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { farbe: 0, offen: 0, auto: 0 }, persist: ['farbe', 'offen', 'auto'],
      tags: ['ding', 'geschenk', 'fest', 'lichterfest'], item: GESCHENK,
      catalog: { group: 'feste', order: 14, price: 2 },
      draw: zeichneGeschenk,
      tap(S, o) {
        if (!oeffnen(S, o, null)) { o.state.wiggle = 1; sfx(S, 'pop', null, o); }
      },
      use: {
        ads: { fun: 18 }, dur: 3, pose: P_AUSPACKEN, slots: [5], stages: LAUFEN,
        appeal(S, c, o) { return o.state.offen ? 0 : 1.8; },
        end(S, c, o, interrupted) { if (!interrupted) oeffnen(S, o, c); },
      },
    },
    [KEKSDOSE]: {
      w: 10, h: 9, movable: true, layer: PS.LAYER.SMALL, place: 'innen',
      state: { kekse: 6, form: 0, auto: 0 }, persist: ['kekse', 'form', 'auto'],
      tags: ['fest', 'lichterfest', 'essen'], catalog: { group: 'feste', order: 16, price: 2, hidden: true },
      draw: zeichneKeksdose,
      tap(S, o) {
        const s = o.state, r = rect(o);
        s.open = 1.6;
        if ((s.kekse | 0) <= 0) { s.kekse = tune.kekse; funkeln(S, o, 6, KEKS); sfx(S, 'sparkle', null, o); return; }
        s.form = (s.form + 1) % DOSE_FORMEN;
        puff(S, ortVon(o), X_KRUEMEL, r.cx, r.y + 2, 4, { vy: -30, g: 160, life: 0.8, floor: r.y + r.h, spread: 3 });
        sfx(S, 'pop', { pitch: 1.2 }, o);
      },
      use: {
        ads: { hunger: 14, fun: 4 }, dur: 4, pose: P_NASCHEN, slots: [5], stages: LAUFEN, sfx: 'eat',
        appeal(S, c, o) { return (o.state.kekse | 0) > 0 ? 1.2 : 0.05; },
        start(S, c, o) { o.state.open = 4; },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          o.state.kekse = Math.max(0, (o.state.kekse | 0) - 1);
          const r = rect(o);
          puff(S, ortVon(o), X_KRUEMEL, c.x, c.y - 14, 3, { vy: -10, g: 160, life: 0.7, floor: r.y + r.h });
        },
      },
    },
    [KUGELKISTE]: {
      w: 12, h: 7, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { auto: 0 }, persist: ['auto'],
      tags: ['fest', 'lichterfest', 'deko'], catalog: { group: 'feste', order: 18, price: 2 },
      draw: zeichneKugelkiste,
      tap(S, o) {
        o.state.wiggle = 1;
        sfx(S, S_TINKLE, { pitch: 1.3, volume: 0.7 }, o);
        funkeln(S, o, 5, KUGEL[U.randi(0, KUGEL.length - 1)]);
      },
      use: {
        ads: { fun: 6 }, dur: 1.5, pose: P_BUECKEN, slots: [6], stages: LAUFEN,
        appeal: lockt('lichterfest', 0.3),
        end(S, c, o, interrupted) { if (!interrupted && !c.item) Sim.give(S, c, IT_KUGEL, { from: o }); },
      },
      // Figur mit Kugel auf die Kiste gezogen: die Kugel kommt zurück hinein (hd-8)
      receive(S, o, c) {
        if (c.item !== IT_KUGEL) return false;
        kugelZurueck(S, c, o);
        return true;
      },
    },
    [EI]: {
      w: 8, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { farbe: 0, muster: 0, versteckt: 0, muenze: 0, fest: 0, auto: 0 },
      persist: ['farbe', 'muster', 'versteckt', 'muenze', 'fest', 'auto'],
      tags: ['ding', 'ei', 'fest', 'eierfest'], item: EI, catalog: { group: 'feste', order: 20, price: 1 },
      draw: zeichneEiTyp,
      tap(S, o) {
        if (finden(S, o, null)) return;
        o.state.muster = (o.state.muster + 1) % 4;  // Durchwechseln: anderes Muster
        o.state.wiggle = 1;
        sfx(S, 'pop', { pitch: 1.3 }, o);
        funkeln(S, o, 3, EIF[o.state.farbe | 0]);
      },
      use: {
        ads: { fun: 8 }, dur: 1.5, pose: P_BUECKEN, slots: [4], stages: LAUFEN,
        appeal(S, c, o) { return o.state.versteckt ? 2 : 0.1; },
        end(S, c, o, interrupted) { if (!interrupted) finden(S, o, c); },
      },
    },
    [KORB]: {
      w: 14, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { auto: 0 }, persist: ['auto'],
      tags: ['ding', 'korb', 'fest', 'eierfest'], item: KORB, catalog: { group: 'feste', order: 22, price: 2 },
      draw: zeichneKorb,
      tap(S, o) {
        const d = daten(S), r = rect(o);
        o.state.wiggle = 1;
        sfx(S, S_EGG, { pitch: 0.8 }, o);
        if (d.aktiv !== 'eierfest' && d.korb.length) {
          const x = platzX(PS.Loc.of(o), o.level, o.x + r.w + 2, typ(EI).w);
          const f = d.korb[d.korb.length - 1];
          if (x != null && neu(S, EI, { loc: ortVon(o), level: o.level, x }, { farbe: f, muster: U.randi(0, 3) })) { d.korb.pop(); funkeln(S, o, 4, EIF[f]); return; }
        }
        puff(S, ortVon(o), X_EI, r.cx, r.y + 2, 3, { vy: -55, g: 200, life: 0.9, floor: r.y + r.h, spread: 4 });
      },
      use: {
        ads: { fun: 6 }, dur: 3, pose: P_BUECKEN, slots: [7], stages: LAUFEN,
        appeal(S) { return daten(S).korb.length ? 0.8 : 0.3; },
      },
      receive(S, o, c) {
        if (c.item !== EI) return false;
        const it = Sim.take(S, c), d = daten(S);
        if (d.korb.length < 12) d.korb.push(it && it.data && Number.isInteger(it.data.farbe) ? U.clamp(it.data.farbe, 0, EIF.length - 1) : 0);
        funkeln(S, o, 4);
        sfx(S, S_EGG, null, o);
        return true;
      },
    },
    [MALSTAND]: {
      w: 16, h: 12, movable: true, layer: PS.LAYER.FURN, place: 'beides',
      state: { farbe: 0, muster: 1, auto: 0 }, persist: ['farbe', 'muster', 'auto'],
      tags: ['fest', 'eierfest', 'skill:malen'], skill: 'malen', catalog: { group: 'feste', order: 24, price: 4 },
      draw: zeichneMalstand,
      tap(S, o) {
        const s = o.state, r = rect(o);
        s.farbe = (s.farbe + 1) % EIF.length;
        if (s.farbe === 0) s.muster = (s.muster + 1) % 4;
        puff(S, ortVon(o), 'paint', r.x + 13, r.y + 2, 3, { spread: 2 });
        sfx(S, S_DAB, { pitch: U.rand(0.9, 1.1) }, o);
      },
      use: {
        ads: { fun: 12 }, dur: 6, pose: P_MALEN, slots: [-3, 19], stages: LAUFEN, sfx: S_DAB,
        appeal(S) { return daten(S).aktiv === 'eierfest' ? 1.6 : PS.Cal.season(S) === 'fruehling' ? 1 : 0.6; },
        end(S, c, o, interrupted) { if (!interrupted) bemalt(S, o, c); },
      },
    },
    [DRACHEN]: {
      w: 12, h: 12, movable: true, layer: PS.LAYER.SMALL, place: 'aussen',
      state: { farbe: 0, flugBis: 0, auto: 0 }, persist: ['farbe', 'auto'],
      tags: ['fest', 'drachenfest', 'spielzeug', 'skill:sport'], catalog: { group: 'feste', order: 30, price: 4, hidden: true },
      draw: zeichneDrachen,
      tap(S, o) {
        const s = o.state;
        if (S.time < (s.flugBis || 0)) s.farbe = (s.farbe + 1) % DRACHE.length;
        s.flugBis = S.time + 3;
        sfx(S, S_WHOOSH, { pitch: U.rand(0.9, 1.1) }, o);
        funkeln(S, o, 3);
      },
      use: {
        ads: { fun: 16 }, dur: 9, pose: P_DRACHEN, slots: [16], stages: LAUFEN, sfx: S_WHOOSH,
        appeal(S) {
          const w = PS.Env.weather(S);
          return (PS.Cal.season(S) === 'herbst' ? 1.6 : 1) * (w === 'wind' ? 1.6 : w === 'regen' || w === 'schnee' ? 0.3 : 1);
        },
        end(S, c, o, interrupted) {
          o.state.flugBis = S.time + 2;  // schwebt sanft herunter
          if (!interrupted) gefuehl(S, c, 'verspielt', 2);
        },
      },
    },
    [LATERNE]: {
      w: 8, h: 14, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { farbe: 0, on: true, auto: 0 }, persist: ['farbe', 'on', 'auto'],
      tags: ['ding', 'licht', 'fest', 'drachenfest'], item: LATERNE, catalog: { group: 'feste', order: 32, price: 2 },
      draw: zeichneLaterne, leuchtet: laterneLeuchtet,
      tap(S, o) {
        const s = o.state;
        if (s.on && S.time < (s.tippBis || 0)) s.farbe = (s.farbe + 1) % LAMP.length; else s.on = !s.on;
        s.tippBis = S.time + 1.5;  // schnell nochmal: andere Farbe
        s.wiggle = 0.6;
        sfx(S, 'lamp', { pitch: 1.2 }, o);
        if (s.on) funkeln(S, o, 3, C.lightWarm);
      },
      use: {
        ads: { fun: 10 }, dur: 8, pose: P_LATERNE, slots: [4], stages: LAUFEN,
        appeal(S) { return daten(S).aktiv === 'drachenfest' ? 1.5 : PS.Cal.daylight(S) < 0.5 ? 1 : 0.4; },
        start(S, c, o) { o.state.on = true; if (sichtbar(S, ortVon(o))) Sim.sfx(S_SONG, { volume: 0.8 }); },
      },
    },
    [LAMPIONS]: {
      w: 40, h: 30, movable: true, layer: PS.LAYER.BACK, place: 'beides',
      state: { on: false, auto: 0 }, persist: ['on', 'auto'],
      tags: ['fest', 'sommerfest', 'deko', 'licht'], catalog: { group: 'feste', order: 40, price: 5 },
      draw: zeichneLampions, leuchtet: lampionsLeuchten,
      tap(S, o) {
        const s = o.state, r = rect(o);
        s.on = !s.on;
        sfx(S, s.on ? S_TINKLE : 'lamp', { pitch: 0.85 }, o);
        if (s.on) for (let i = 0; i < LAMP_X.length; i += 2) puff(S, ortVon(o), 'sparkle', r.x + LAMP_X[i], r.y + 8 + LAMP_DY[i], 2, { spread: 2, color: LAMP_AN[i] });
      },
      use: {
        ads: { fun: 9 }, dur: 7, pose: P_TANZEN, slots: [12, 28], stages: LAUFEN,
        appeal(S) { return daten(S).aktiv === 'sommerfest' ? 1.6 : PS.Cal.season(S) === 'sommer' ? 1 : 0.5; },
        start(S, c, o) { o.state.on = true; },
      },
    },
    [SACK]: {
      w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { hopBis: 0, auto: 0 }, persist: ['auto'],
      tags: ['fest', 'sommerfest', 'spielzeug', 'skill:sport'], skill: 'sport', catalog: { group: 'feste', order: 42, price: 2 },
      draw: zeichneSack,
      tap(S, o) { o.state.hopBis = S.time + 1.2; sfx(S, S_BOING, { pitch: U.rand(0.9, 1.15) }, o); },
      use: {
        ads: { fun: 15 }, dur: 6, pose: P_SACK, slots: [5], stages: LAUFEN, sfx: S_BOING,
        appeal: lockt('sommerfest', 0.7),
        end(S, c, o, interrupted) { if (!interrupted) gefuehl(S, c, 'verspielt', 2); },
      },
    },
    [BUEHNE]: {
      w: 30, h: 14, movable: true, layer: PS.LAYER.FURN, place: 'beides',
      state: { auto: 0 }, persist: ['auto'],
      tags: ['fest', 'sommerfest', 'buehne'], catalog: { group: 'feste', order: 44, price: 6 },
      draw: zeichneBuehne,
      tap(S, o) {
        o.state.wiggle = 1.2;
        sfx(S, S_MEDAL, { pitch: U.rand(0.95, 1.1) }, o);
        konfetti(S, o, 6);
      },
      use: {
        ads: { fun: 12 }, dur: 4, pose: P_JUBELN, slots: [6, 15, 24], sitY: 6, stages: LAUFEN, sfx: S_MEDAL,
        appeal: lockt('sommerfest', 0.5),
        end(S, c, o, interrupted) { if (!interrupted) medaille(S, c, o); },  // Medaillen für alle
      },
    },
    [KISTE]: {
      w: 16, h: 12, movable: true, layer: PS.LAYER.FURN, place: 'beides',
      state: { zeig: 0 }, persist: ['zeig'],
      tags: ['fest', 'deko'], catalog: { group: 'feste', order: 1, price: 0 },
      draw: zeichneKiste,
      tap(S, o) {
        const s = o.state;
        let z = (s.zeig | 0) % 4;
        for (let k = 1; k <= 4; k++) { const n = (z + k) % 4; if (an(FESTE[n])) { z = n; break; } }
        s.zeig = z;
        s.open = 1.6;
        sfx(S, S_JINGLE, { pitch: 0.9 + z * 0.06, volume: 0.7 }, o);
        funkeln(S, o, 4);
      },
      use: {
        ads: { fun: 8 }, dur: 2.5, pose: P_ZEIGEN, slots: [8], stages: ['kind', 'teen', 'erwachsen', 'senior'],
        appeal(S) { return daten(S).aktiv ? 0.2 : 0.6; },
        start(S, c, o) { o.state.open = 3; },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          const f = FESTE[(o.state.zeig | 0) % 4];
          if (daten(S).aktiv !== f && feiern(S, f, { c })) konfetti(S, o, 12);
        },
      },
    },

  };
  for (const k in HD) Object.assign(TYPES[k], HD[k]);  // HD-Bilder (oben); draw bleibt als Rückfall

  const POSES = {
    [P_SCHMUECKEN]: { face: 'happy', arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; } },
    [P_AUSPACKEN]: { sitting: true, face: 'wow', arms(t) { const a = Math.floor(t * 4) % 2; return [a, a]; } },
    [P_BUECKEN]: { sitting: true, face: 'happy', arms() { return [0, 0]; }, bob() { return 1; } },
    [P_MALEN]: { face: 'happy', arms(t) { return [0, Math.floor(t * 3) % 2]; },
      overlay(S, c, F) {
        const n = mod(Math.floor(F.t), EIF.length);
        if (bild(SP_MALEN[n], F.handR.x, F.handR.y)) return;  // Pinsel, Spitze in der Eierfarbe
        R(F.handR.x, F.handR.y - 4, 1, 4, C.woodDark); P(F.handR.x, F.handR.y - 5, EIF[n]);
      } },
    [P_DRACHEN]: { face: 'happy', arms() { return [0, 1]; } },
    [P_LATERNE]: { face: 'happy', arms() { return [0, 1]; }, bob(t) { return Math.floor(t * 2) % 2; },
      overlay(S, c, F) {
        if (c.item === LATERNE) return;  // das Hand-Ding zeichnet der Kern
        if (bild(SP_LATERNE_OVER, F.handR.x, F.handR.y)) return;
        R(F.handR.x, F.handR.y - 5, 1, 5, C.woodDark); R(F.handR.x - 2, F.handR.y - 10, 5, 5, C.ink);
        R(F.handR.x - 1, F.handR.y - 9, 3, 3, LAMP_AN[0]); P(F.handR.x, F.handR.y - 8, C.lightWarm);
      } },
    [P_TANZEN]: { face: 'happy', bob(t) { return Math.round(Math.sin(t * 6)); }, arms(t) { const a = Math.floor(t * 2) % 2; return [a, 1 - a]; } },
    [P_SACK]: { face: 'happy', arms() { return [1, 1]; }, bob(t) { return -Math.round(Math.abs(Math.sin(t * 5)) * 3); },
      overlay(S, c, F) {
        const n = SP_SACK_OVER[F.bw] && SP_SACK_OVER[F.bw][F.lh];  // Sack über den Beinen je Rumpfbreite und Beinlänge
        if (n && bild(n, F.bx, F.legTop)) return;
        R(F.bx - 1, F.legTop - 1, F.bw + 2, F.lh + 2, C.ink); R(F.bx, F.legTop, F.bw, F.lh + 1, JUTE); R(F.bx, F.legTop, F.bw, 1, JUTE_D);
      } },
    [P_JUBELN]: { face: 'happy', arms() { return [1, 1]; }, bob(t) { return Math.floor(t * 3) % 2; } },
    [P_ZEIGEN]: { face: 'wow', arms() { return [0, 1]; } },
    [P_NASCHEN]: { face: 'happy', arms(t) { return [0, Math.floor(t * 2.5) % 2]; },
      overlay(S, c, F) { if (!bild(SP_NASCHEN_OVER, F.handR.x, F.handR.y)) R(F.handR.x - 1, F.handR.y - 1, 2, 2, KEKS); } },
    [P_BACKEN]: { face: 'happy', arms(t) { const a = Math.floor(t * 3) % 2; return [a, a]; } },
  
  };

  const SOUNDS = {
    [S_JINGLE](A2, c, d, t, p, v) {
      const f = [523, 659, 784, 1047];
      let e = t;
      for (let i = 0; i < 4; i++) e = Math.max(e, A2.T(c, d, t + i * 0.11, { w: 'triangle', f: f[i] * p, a: 0.004, r: 0.35, v: 0.07 * v }));
      return Math.max(e, A2.T(c, d, t + 0.44, { f: 2093 * p, a: 0.003, r: 0.5, v: 0.025 * v }));
    },
    [S_EGG](A2, c, d, t, p, v) {
      A2.T(c, d, t, { f: 600 * p, f2: 900 * p, gl: 0.06, a: 0.003, r: 0.12, v: 0.12 * v });
      return A2.T(c, d, t + 0.09, { f: 1175 * p, a: 0.003, r: 0.25, v: 0.08 * v });
    },
    [S_SONG](A2, c, d, t, p, v) {
      const f = [784, 659, 784, 880, 784, 659];
      let e = t;
      for (let i = 0; i < f.length; i++) e = A2.T(c, d, t + i * 0.3, { f: f[i] * p, a: 0.02, h: 0.12, r: 0.25, v: 0.06 * v });
      return e;
    },
    [S_GIFT](A2, c, d, t, p, v) {
      A2.N(c, d, t, { ft: 'bandpass', f: 2400 * p, q: 0.7, a: 0.005, h: 0.08, r: 0.15, v: 0.12 * v });
      return A2.T(c, d, t + 0.18, { f: 1568 * p, a: 0.003, r: 0.4, v: 0.06 * v });
    },
    [S_TINKLE](A2, c, d, t, p, v) {
      A2.T(c, d, t, { f: 1319 * p, a: 0.003, r: 0.25, v: 0.05 * v });
      A2.T(c, d, t + 0.07, { f: 1568 * p, a: 0.003, r: 0.25, v: 0.05 * v });
      return A2.T(c, d, t + 0.14, { f: 2093 * p, a: 0.003, r: 0.3, v: 0.04 * v });
    },
    [S_WHOOSH](A2, c, d, t, p, v) {
      return A2.N(c, d, t, { ft: 'bandpass', f: 500 * p, f2: 1100 * p, gl: 0.5, q: 0.8, a: 0.15, h: 0.1, r: 0.4, v: 0.12 * v });
    },
    [S_BOING](A2, c, d, t, p, v) {
      return A2.T(c, d, t, { w: 'triangle', f: 220 * p, f2: 440 * p, gl: 0.12, a: 0.004, r: 0.18, v: 0.15 * v });
    },
    [S_MEDAL](A2, c, d, t, p, v) {
      A2.T(c, d, t, { f: 1760 * p, a: 0.002, r: 0.6, v: 0.07 * v });
      return A2.T(c, d, t + 0.01, { f: 2637 * p, a: 0.002, r: 0.3, v: 0.025 * v });
    },
    [S_DAB](A2, c, d, t, p, v) {
      return A2.N(c, d, t, { ft: 'lowpass', f: 700 * p, a: 0.004, r: 0.12, v: 0.15 * v });
    },
  
  };

  const ACTIONS = {
    [A_SUCHE]: Object.assign({
      band: 'wunsch', stages: LAUFEN, cooldown: 12,
      plan(S, c, ctx) {
        const o = ctx.nearest(c, (x) => x.type === EI && !!x.state.versteckt, { free: false });
        return o ? { score: (istKlein(c) ? 60 : 38) * (daten(S).aktiv === 'eierfest' ? 1 : 0.7), target: o.id } : null;
      },
    }, hinUndTun(A_SUCHE, 1.4, P_BUECKEN, finden)),
    [A_SCHMUECK]: Object.assign({
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 60,
      plan(S, c, ctx) {
        const fest = daten(S).aktiv === 'lichterfest';
        if (!fest && PS.Cal.season(S) !== 'winter') return null;
        const o = ctx.nearest(c, (x) => x.type === BAUM && (x.state.schmuck | 0) < KUGELN.length, { free: false });
        return o ? { score: fest ? 34 : 18, target: o.id } : null;
      },
    }, hinUndTun(A_SCHMUECK, 4, P_SCHMUECKEN, (S, o, c) => { if (c.item === IT_KUGEL) Sim.take(S, c); schmuecke(S, o, c); })),
    // Erwachsene backen Plätzchen am Herd (Kind-Figuren nie am Herd, 03 §6.1)
    [A_BACKEN]: Object.assign({
      band: 'wunsch', stages: GROSS, cooldown: 120,
      plan(S, c, ctx) {
        if (daten(S).aktiv !== 'lichterfest') return null;
        if (ctx.nearest(c, (x) => x.type === KEKSDOSE && (x.state.kekse | 0) >= 2, { free: false })) return null;
        const herd = ctx.nearest(c, (x) => PS.World.hasTag(x, 'herd'), { free: true });
        return herd ? { score: 32, target: herd.id } : null;
      },
    }, hinUndTun(A_BACKEN, 6, P_BACKEN, (S, herd, c) => {
      const dose = naechstes(S, c, (x) => x.type === KEKSDOSE) || aufstellen(S, KEKSDOSE, 0);
      if (dose) { dose.state.kekse = tune.kekse; dose.state.open = 1.6; funkeln(S, dose, 6, KEKS); }
      puff(S, ortVon(herd), 'steam', herd.x + 9, rect(herd).y, 3, { vy: -14, life: 1.4 });
      sfx(S, 'ding', { volume: 0.6 }, c);
      gefuehl(S, c, 'stolz', 2);
    })),
    [A_UMZUG]: {
      band: 'routine', stages: LAUFEN, cooldown: 240,
      plan(S, c, ctx) { return daten(S).aktiv === 'drachenfest' && ctx.phase === 'abend' ? { score: 45, target: null } : null; },
      run(S, c) {
        const L = PS.Loc.of(c), e = L.entry || { level: 0, x: 20 }, w = L.levels[e.level].walk || [0, L.width];
        if (!c.item) Sim.give(S, c, LATERNE);
        const x = U.clamp(e.x + U.rand(-30, 60), w[0] + 4, w[1] - 4);
        return Sim.walkTo(S, c, { loc: ortVon(c), level: e.level, x }, { action: A_UMZUG });
      },
      arrive(S, c) {
        Sim.busy(S, c, { dur: 8, pose: P_LATERNE, action: A_UMZUG, data: {} });
        if (!(S._festeLied > S.time)) { S._festeLied = S.time + 12; sfx(S, S_SONG, null, c); }
        puff(S, ortVon(c), 'note', c.x, c.y - 26, 1, { vy: -14 });
      },
      done(S, c, data, interrupted) {
        if (c.item === LATERNE) Sim.take(S, c);
        if (!interrupted) gefuehl(S, c, 'gluecklich', 2);
      },
    },
    [A_AUSPACKEN]: Object.assign({
      band: 'wunsch', stages: LAUFEN, cooldown: 20,
      plan(S, c, ctx) {
        const o = ctx.nearest(c, (x) => x.type === GESCHENK && !x.state.offen, { free: true });
        return o ? { score: istKlein(c) ? 65 : 40, target: o.id } : null;
      },
    }, hinUndTun(A_AUSPACKEN, 2.5, P_AUSPACKEN, oeffnen)),
  
  };

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Festkalender',
    requires: ['grundhaus'], optional: ['wetter', 'album', 'party', 'eiswagen'], canDisable: true,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (Render-Haken glanz)
    extraFrames: ['feste:schein'],

    types: TYPES,  // kein fester Platz im Zuhause (Belegungsplan): Festkiste über die Möbelkiste

    items: {
      [EI]: { wert: 1, objType: EI, stages: LAUFEN, sprite: IT_SP[EI],
        draw(x, y, dir) { if (bild(IT_SP[EI], x, y, dir < 0)) return; R(x - 2, y - 4, 4, 5, C.ink); R(x - 1, y - 3, 2, 3, C.pink); P(x - 1, y - 3, C.white); } },
      [KORB]: { wert: 1, objType: KORB, stages: LAUFEN, sprite: IT_SP[KORB],
        draw(x, y, dir) { if (bild(IT_SP[KORB], x, y, dir < 0)) return; R(x - 1, y - 4, 3, 1, C.woodDark); R(x - 2, y - 3, 1, 2, C.woodDark); R(x + 2, y - 3, 1, 2, C.woodDark);
          R(x - 3, y - 1, 7, 4, C.ink); R(x - 2, y, 5, 2, C.wood); P(x - 1, y - 1, C.pink); P(x + 1, y - 1, C.blue); } },
      [LATERNE]: { wert: 1, objType: LATERNE, stages: LAUFEN, sprite: IT_SP[LATERNE],
        draw(x, y, dir) { if (bild(IT_SP[LATERNE], x, y, dir < 0)) return; R(x, y - 5, 1, 5, C.woodDark); R(x - 2, y - 10, 5, 5, C.ink); R(x - 1, y - 9, 3, 3, LAMP_AN[0]); P(x, y - 8, C.lightWarm); } },
      [GESCHENK]: { wert: 0, objType: GESCHENK, stages: LAUFEN, sprite: IT_SP[GESCHENK],
        draw(x, y, dir) { if (bild(IT_SP[GESCHENK], x, y, dir < 0)) return; R(x - 3, y - 4, 7, 6, C.ink); R(x - 2, y - 3, 5, 4, C.red); R(x, y - 3, 1, 4, C.yellow); P(x - 1, y - 5, C.yellow); P(x + 1, y - 5, C.yellow); } },
      [IT_KUGEL]: { wert: 1, stages: LAUFEN, sprite: IT_SP[IT_KUGEL],
        draw(x, y, dir) { if (bild(IT_SP[IT_KUGEL], x, y, dir < 0)) return; R(x - 1, y - 1, 3, 3, C.ink); P(x, y, C.red); P(x, y - 2, C.greyDark); } },
      [IT_MEDAILLE]: { wert: 2, stages: LAUFEN, sprite: IT_SP[IT_MEDAILLE],
        draw(x, y, dir) { if (bild(IT_SP[IT_MEDAILLE], x, y, dir < 0)) return; R(x - 1, y - 1, 3, 3, GOLD_D); P(x, y, GOLD); P(x - 1, y - 2, C.red); P(x + 1, y - 2, C.blue); } },
    },

    poses: POSES,

    charLayers: [{
      id: N('medaille'), z: 'koerper',
      when(c) { const x = c.ext && c.ext[ID]; return !!(x && x.medaille != null); },
      draw(S, c, F) {
        const mx = F.bx + Math.floor(F.bw / 2) - 1, my = F.bodyTop + 2;
        const n = SP_MEDAILLE[F.bw] && SP_MEDAILLE[F.bw][F.bh];  // HD: Bild je Rumpfklasse, Pivot = (mx, my)
        if (n && bild(n, mx, my)) return;
        P(mx, my - 1, C.red); P(mx + 1, my - 1, C.blue);
        R(mx, my, 2, 2, GOLD); P(mx, my, GOLD_L);
      },
    }],

    render: [{ id: N('glanz'), z: 75, loc: null, draw: glanz }],

    particles: {
      // HD: Bild p.<art>.<farbe>, wenn zeichenbar (eigene Farbe p.color ohne Bild: Code)
      [X_KONFETTI](A2, p, x, y) {
        const i = p.color ? KONF.indexOf(p.color) : Math.floor(p.seed * KONF.length) % KONF.length;
        if (i < 0 || !bild(SP_KONF[i], x, y)) R(x, y, 2, 1, p.color || KONF[i]);
      },
      [X_EI](A2, p, x, y) {
        const f = Math.floor(p.seed * EIF.length) % EIF.length;
        if (!bild(SP_EIHUEPF[f], x, y)) { R(x - 1, y - 1, 2, 3, EIF[f]); P(x - 1, y - 1, C.white); }
      },
      [X_KRUEMEL](A2, p, x, y) { const k = p.seed > 0.5 ? 0 : 1; if (!bild(SP_KRUEMEL[k], x, y)) P(x, y, k ? KEKS_D : KEKS); },
    },

    icons: ICONS,

    sounds: SOUNDS,

    actions: ACTIONS,

    on: {
      activated() {
        const al = PS.Packs.api('album');
        if (!al || typeof al.registriere !== 'function') return;
        for (const st of STICKER) {
          const ic = ICONS[st[1]], grau = grauPal(ic.pal), bunt = 'icon.' + st[1], blass = bunt + '.grau';  // HD: icon.<name>(.grau)
          try {
            al.registriere({ id: st[0], draw(x, y, g) { if (!bild(g ? blass : bunt, x + 4, y + 4, false, 'oben')) A.map(x + 4, y + 4, ic.rows, g ? grau : ic.pal); } });
          } catch (e) { /* optional */ }
        }
      },
      dayStart(e) {
        const S = e.S, d = daten(S), day = typeof e.day === 'number' ? e.day : (S.day || 0);
        for (const c of S.chars) { const x = c.ext && c.ext[ID]; if (x && x.medaille != null && x.medaille < day) delete x.medaille; }
        if (d.aktiv === 'lichterfest' && !d.geschenke && day > d.tag) geschenkeLegen(S);
        if (d.aktiv && jetzt(S) >= d.bis) beenden(S);
        if (PS.Settings.get(ID, 'automatisch')) {
          const f = festAm(S, day) || (d.spaeter && an(d.spaeter) ? d.spaeter : null);
          d.spaeter = null;
          if (f && d.aktiv !== f && d.gefeiert[f] !== day) {
            if (geburtstag(S)) d.spaeter = f;  // Geburtstagsfeier geht vor: das Fest kommt morgen
            else feiern(S, f, { auto: true });
          }
        } else d.spaeter = null;
        markieren(S);
      },
      // Verschobenes gehört dem Kind; verstecktes Ei aufheben = gefunden, offenes hinlegen = selbst versteckt
      objectMoved(e) {
        const o = e.o, S = e.S;
        if (!o || !o.state || o.type.indexOf(ID + ':') !== 0) return;
        if (o.type === EI) {
          if (o.state.versteckt) finden(S, o, null);
          else { o.state.versteckt = 1; o.state.fest = 0; }
        }
        o.state.auto = 0;
      },
    },

    tickSlow(S) {
      const d = daten(S);
      if (d.aktiv && d.bis && jetzt(S) >= d.bis) beenden(S);
      handDinge(S);
      let weg = null;
      for (const o of S.objects) {
        if (o.type !== GESCHENK || !o.state.offen || o.held) continue;
        o.state.offen++;
        if (o.state.offen >= 5) (weg || (weg = [])).push(o);
      }
      if (weg) for (const o of weg) { konfetti(S, o, 4); wegfunkeln(S, o); }
    },

    loaded(S) { daten(S); markieren(S); },

    ui: {
      settings: {
        automatisch: { label: 'Feste kommen von selbst', type: 'toggle', default: true },
        eierfest: { label: 'Eierfest im Frühling', type: 'toggle', default: true },
        sommerfest: { label: 'Sommerfest', type: 'toggle', default: true },
        drachenfest: { label: 'Drachen- und Laternenfest im Herbst', type: 'toggle', default: true },
        lichterfest: { label: 'Lichterfest im Winter', type: 'toggle', default: true },
      },
      parentMenu: [
        { id: N('jetzt'), label: 'Fest der Jahreszeit jetzt feiern', order: 60,
          run(S) {
            const f = festFuer(PS.Cal.season(S));
            if (!f || !an(f)) return 'Dieses Fest ist ausgeschaltet.';
            return feiern(S, f, {}) ? 'Das Fest beginnt.' : 'Ging gerade nicht.';
          } },
        { id: N('ende'), label: 'Laufendes Fest beenden', order: 61,
          run(S) { return beenden(S) ? 'Das Fest ist vorbei, die Deko ist aufgeräumt.' : 'Gerade ist kein Fest.'; } },
      ],
    },

    save: { sanitize },

    // Kern-Filter 'aufraeumen' (plan/07, 52-kiste.js): Dinge des laufenden Festes bleiben liegen
    filters: { aufraeumen: filterAufraeumen },

    api: {
      FESTE: FESTE.slice(), festFuer, festAm, festHeute, feiern, beenden, filterAufraeumen,
      aktiv: (S) => daten(S).aktiv,
      eierVersteckt: (S) => { let n = 0; for (const o of S.objects) if (o.type === EI && o.state.versteckt) n++; return n; },
      korb: (S) => daten(S).korb.slice(),
      bild: (fest) => BILD[fest] || null,
      geschenkeLegen,
    },

    tune,
  });

})(globalThis.PS = globalThis.PS || {});
