// Pack „Planschen & Schaumbad“ (wasserspass) – plan/01 §3 Block 36, Welle 3. Nur flaches Wasser.
//
// Tut:
//   - Planschbecken (aufblasbar, Fischmuster, nach der Vorlage 02 §10): Antippen plätschert, ein leeres Becken
//     füllt sich beim Antippen. Kinder planschen (Spaß, etwas sauberer), das Wasser wird dabei weniger.
//     Erwachsene füllen leere Becken von selbst auf, Regen füllt sie, im Winter sind sie leer (Elternschalter).
//     Jedes zehnte Planschen: Regenbogen-Funkeln und Ereignis 'wasserspass:regenbogen'.
//   - Rasensprenger (gelber Kreisel): Antippen lässt Wasserbögen kreisen (8 s), noch einmal tippen stellt ab.
//     Figuren rennen kreischend hindurch. Erwachsene drehen ihn an warmen Tagen auf, wenn Kinder da sind.
//   - Wasserrutsche (Plane mit Polster): Antippen lässt Glitzer entlanglaufen, Figuren rutschen hinunter.
//   - Liegestuhl (gestreift, klappt beim Antippen) und Sonnenschirm (dreht sich beim Antippen): dösen; unter
//     dem Schirm erholt man sich schneller.
//   - Badewanne: ersetzt 'badewanne' des Grundhauses (nur dieses Pack, 01 §4). Antippen lässt Wasser ein und den
//     Schaumberg wachsen (Durchwechseln: 1 → 2 → 3 → Blubb → 1). Baden mit Schaumfrisur, jedes Bad eine andere
//     (Turm, Hörnchen, Krone, Wolke). Danach Bademantel und Handtuchturban für eine Weile.
//   - Dinge Quietscheente, Badebombe, Schaumbad: antippen quietscht/blubbert; auf eine Figur ziehen = in die Hand
//     (Benutzen: quietschen, sprudeln, Schaumfrisur); auf die Wanne ziehen oder mit dem Ding in der Hand baden =
//     hinein (Ente schwimmt mit, Bombe färbt das Wasser und sprudelt, Schaumbad macht den Schaumberg voll).
//     Kinder mit einem Badeding gehen von selbst in die Wanne.
//   - Nassspritzen: Eintrag im Miteinander-Rad (Tropfen-Symbol), wenn Wasserspielzeug draußen in der Nähe ist;
//     im Sommer spritzen sich Kinder am Becken auch von selbst nass (Herzen, verspielt). Ohne miteinander nur so.
// Bietet: Ereignisse 'wasserspass:regenbogen' {S, o, c} und 'wasserspass:gebadet' {S, o, c, frisur};
//         api: auffuellen(S, o), einschalten(S, o, sek), inWanne(S, wanne, dingId, c), frisur(c),
//         bademantel(S, c, sek), kopfAb(c) (Turban und Schaumfrisur ab, der Bademantel bleibt; andere Hüte).
// Kopfbedeckungen schließen sich aus (QA): der neueste Hut gewinnt. Wer kocht (kochen:muetze), legt Turban und
//   Schaumfrisur ab (kochen ruft kopfAb); nach Bad oder Schaumbad-Flasche nimmt die Figur die Kochmütze ab
//   (weich über PS.Packs.api('kochen').muetzeAb). Wer das Zuhause verlässt (travelStart in eine andere Ortsgruppe),
//   zieht sich vorher an: Bademantel, Turban und Schaumfrisur sind weg.
// Nutzt: dayStart, weatherChange, itemUsed, objectMoved, travelStart; PS.Cal.season/daylight, PS.Env.weather,
//        PS.Loc (of, groupOf, objRect, isOutdoor, floorY, clampX, width), PS.Sim (locOf, puff, sfx, say, walkTo,
//        busy, take, findObj, findChar, poseDef/poseName, isVisible, Cmd.use), PS.World (removeObject, moveObject
//        falls da), PS.Life.stage/bump, PS.Art (R, P, box, drawHead), ring an Aktionen (KW9, für miteinander),
//        PS.Settings, Dienste PS.Feelings ('verspielt', 'zufrieden'). Optional: wetter, kochen (api muetzeAb).
//        Ohne wetter bleibt es klar, ohne gefuehle/geld/charakter läuft alles (Preise sind dann gratis).
// Kein fester Platz im Garten (01 §4): Becken, Sprenger, Rutsche, Liege und Schirm gibt es nur über die Kiste.
// Kern-Wunsch (K9, offen): PS.Sim.use(S, c, o) benutzt ein Objekt ohne Kind-Befehl; bis dahin Cmd.use (setzt cmdT).
// Stil: Farben aus PS.C oder gemischt, Umriss über box()/ink, je Objekt ≤ 60 Rechtecke, kein Text, kein Zufall
//        beim Zeichnen. Töne erzeugt, weich, Spitze ≤ 0,3.
// HD (plan/04 §5, H2 Teil 2): Bilder aus wasserspass/art/wasserspass.json (Frame-Liste im Kopf von
//   art-src/wasserspass.mjs). Jeder Typ hat sprite (Zustand → Frame, Animationen über frameTags und
//   PS.Sprites.anim); Bewegtes zeichnet overlay mit A.spr (Spritzer am Becken, Glitzer-Lauf der Rutsche, Strahl,
//   Schaumberg, Bläschen, Sprudel und schwimmende Ente der Wanne). Die alten draw-Funktionen bleiben als Rückfall
//   (fehlt das Bild, zeichnen sie; Löschen in H3). Hand-Dinge, Partikel, Vorschaubilder, Badepose-Schaumfrisur und
//   die Figuren-Schichten zeichnen ihr Bild über bild()/A.spr, sonst wie bisher. Für 41-figuren (hd/figuren)
//   vorbereitet: items.sprite, poses[baden].sprite/head (Schultern pose.wasserspass:baden.<k>, Haut umgefärbt),
//   charLayers[mantel].sprite (fig.rumpf.<b>.wasserspass:mantel[.sitz], Kragen umgefärbt) und
//   charLayers[kopfschmuck].sprite (fig.kopf.<k>.wasserspass:turban bzw. .schaum.<v>, Pivot Kopfmitte oben, der Kern
//   setzt und spiegelt sie). Die Ärmel (zwei Frames je Schicht) bleiben draw mit A.spr.
//   Das Symbol icon.wasserspass:tropfen nimmt A.icon von selbst; icons bleibt als Rückfall.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'wasserspass';
  const N = (n) => ID + ':' + n;

  // Typen (die drei Dinge heißen als Typ und als Hand-Ding gleich)
  const BECKEN = N('becken'), SPRENGER = N('rasensprenger'), RUTSCHE = N('wasserrutsche'), LIEGE = N('liegestuhl'),
    SCHIRM = N('sonnenschirm'), WANNE = N('wanne'), ENTE = N('quietscheente'), BOMBE = N('badebombe'),
    SCHAUMBAD = N('schaumbad');
  const DINGE = [ENTE, BOMBE, SCHAUMBAD];
  // Posen, Aktionen, Töne, Partikel
  const P_PLANSCHEN = N('planschen'), P_BADEN = N('baden'), P_RUTSCHEN = N('rutschen'), P_RENNEN = N('sprengerlauf'),
    P_DOESEN = N('doesen'), P_SPIELEN = N('badespiel'), P_FUELLEN = N('auffuellen'), P_SPRITZEN = N('spritzen');
  const A_FUELLEN = N('auffuellen'), A_SPRENGEN = N('sprenger_an'), A_BADESPASS = N('badespass'),
    A_SPRITZEN = N('nassspritzen');
  const I_TROPFEN = N('tropfen');
  const S_SPLASH = N('pool_splash'), S_FILL = N('pool_fill'), S_SPRINKLER = N('water_sprinkler'),
    S_SLIDE = N('water_slide'), S_DUCK = N('bath_duck'), S_FIZZ = N('bath_fizz'), S_FOAM = N('bath_foam'),
    S_FOLD = N('chair_fold'), S_SPIN = N('umbrella_spin');
  const X_TROPFEN = N('tropfen'), X_SCHAUM = N('schaum'), X_SPRUDEL = N('sprudel');

  // Zahlen, die der Integrator abstimmen darf
  const tune = {
    sprengerSek: 8,        // so lange laufen die Wasserbögen nach einem Antippen
    wanneAusSek: 4,        // Wasser bleibt nach dem Bad noch so lange in der Wanne
    mantelSek: 45,         // Bademantel und Turban nach dem Bad (Spielsekunden)
    schaumSek: 30,         // Schaumfrisur aus der Schaumbad-Flasche (Spielsekunden)
    wasserJePlansch: 0.15, // so viel Wasser schwappt je Planschen hinaus
    regenbogenAlle: 10,    // jedes n-te Planschen: Regenbogen
  };
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KINDER = ['kleinkind', 'kind', 'teen'];
  const GROSSE = ['teen', 'erwachsen', 'senior'];

  // Farben: einmal gemischt, nie pro Bild
  const WASSER = U.mix(C.glass, C.blue, 0.35), WASSER_L = U.mix(C.glass, C.white, 0.45), TROPF = '#88bdf0';
  const STRAHL = '#7fc8f0';
  const TUBE = C.blue, TUBE_L = U.mix(C.blue, C.white, 0.4), TUBE_D = U.mix(C.blue, C.ink, 0.3);
  const WAND = U.mix(C.blue, C.white, 0.62), LEER = U.mix(C.blue, C.white, 0.78), STREIF_S = U.mix(C.white, C.blue, 0.15);
  const GELB_L = U.mix(C.yellow, C.white, 0.45), GELB_D = U.mix(C.yellow, C.ink, 0.25);
  const PLANE = U.mix(C.yellow, C.white, 0.3), PLANE_S = C.blue, ROT_L = U.mix(C.red, C.white, 0.4);
  const STOFF = C.red, STOFF_L = C.white, STOFF_D = U.mix(C.red, C.ink, 0.3);
  const SCH = C.yellow, SCH_L = U.mix(C.yellow, C.white, 0.55), SCH_D = U.mix(C.yellow, C.ink, 0.22);
  const PORZ = '#ffffff', PORZ_S = U.mix(C.tile, C.blue, 0.12);
  const SCHAUM = '#ffffff', SCHAUM_S = '#d8f3ff';
  const ROSA = U.mix(C.pink, C.white, 0.15), ROSA_L = U.mix(C.pink, C.white, 0.55);
  const LILA = U.mix(C.purple, C.white, 0.2), MINT = U.mix(C.teal, C.white, 0.3);
  // Wasserfarben der Wanne: klar, dann je Badebombe rosa, lila, mint (Durchwechseln)
  const WANNE_W = [U.mix(C.glass, C.blue, 0.2), U.mix(C.pink, C.white, 0.45), U.mix(C.purple, C.white, 0.5),
    U.mix(C.teal, C.white, 0.45)];
  const BOMBE_F = [ROSA, LILA, MINT];
  const MANTEL = U.mix(C.white, C.blue, 0.18), MANTEL_D = U.mix(C.blue, C.white, 0.35);
  const TUCH = U.mix(C.pink, C.white, 0.4), TUCH_D = U.mix(C.pink, C.ink, 0.12);

  const A = PS.Art, R = A.R, P = A.P, box = A.box;

  // HD-Bilder (plan/04 §2.3): Frame-Namen einmal gebaut, beim Zeichnen nur nachschlagen (keine Allokation)
  const F_BECKEN_LEER = N('becken.leer'), F_BECKEN_HALB = N('becken.halb'), F_BECKEN_VOLL = N('becken.voll'),
    F_BECKEN_VORSCHAU = N('becken.voll.0'),
    F_SPRENGER_AUS = N('rasensprenger.aus'), F_SPRENGER_AN = N('rasensprenger.an'),
    F_RUTSCHE = N('wasserrutsche'), F_LIEGE_OFFEN = N('liegestuhl.offen'), F_LIEGE_ZU = N('liegestuhl.zu'),
    F_SCHIRM = N('sonnenschirm'), F_SCHIRM_DREH = N('sonnenschirm.dreh'),
    F_WANNE_LEER = N('wanne.leer'), F_WANNE_STRAHL = N('wanne.strahl'), F_WANNE_ENTE = N('wanne.ente'),
    F_ENTE = N('quietscheente'), F_ENTE_WACKEL = N('quietscheente.wackel'),
    F_BOMBE = N('badebombe'), F_BOMBE_WACKEL = N('badebombe.wackel'),
    F_FLASCHE = N('schaumbad'), F_FLASCHE_WACKEL = N('schaumbad.wackel'),
    F_TROPFEN = 'p.' + N('tropfen'), F_SCHAUMFLOCKE = 'p.' + N('schaum'), F_BLASE = 'p.' + N('blase'),
    F_GLITZER = 'p.' + N('glitzer');
  // Wasserfarbe 0..3 (klar, rosa, lila, mint), Schaumberg 1..3 (frei: Mitte frei für den Kopf), Sprudel je Bombenfarbe
  const F_WANNE_VOLL = ['klar', 'rosa', 'lila', 'mint'].map((f) => N('wanne.voll.' + f));
  const F_WANNE_SCHAUM = [1, 2, 3].map((n) => N('wanne.schaum' + n));
  const F_WANNE_SCHAUM_FREI = [1, 2, 3].map((n) => N('wanne.schaum' + n + '.frei'));
  const F_SPRUDEL = [0, 1, 2].map((i) => 'p.' + N('sprudel.' + i));
  const F_ITEM = { quietscheente: 'item.' + N('quietscheente'), badebombe: 'item.' + N('badebombe'), schaumbad: 'item.' + N('schaumbad') };
  // Figurenteile je Rumpfklasse (Schlüssel bw·100 + bh) und Kopfklasse (Schlüssel hw), plan/04 §6.1
  const RUMPF = {}, KOPF = {};
  for (const [bw, bh] of [[6, 3], [6, 4], [7, 5], [8, 7], [8, 8]]) {
    const b = 'b' + bw + 'x' + bh, arm = (n) => 'fig.arm.' + b + '.' + N('aermel.' + n);
    RUMPF[bw * 100 + bh] = { mantel: 'fig.rumpf.' + b + '.' + N('mantel'), sitz: 'fig.rumpf.' + b + '.' + N('mantel.sitz'),
      aermel: [[arm('0.l'), arm('0.r')], [arm('1.l'), arm('1.r')]] };
  }
  for (const hw of [8, 9, 10]) {
    const k = 'k' + hw;
    KOPF[hw] = { turban: 'fig.kopf.' + k + '.' + N('turban'), pose: 'pose.' + N('baden.' + k),
      schaum: [0, 1, 2, 3].map((v) => 'fig.kopf.' + k + '.' + N('schaum.' + v)) };
  }
  // Frame eines frameTags zur Zeit t (Dauern aus der Datei); ohne PS.Sprites mit hz Bildern je Sekunde
  function anim(tag, t, hz, n) {
    const Sp = PS.Sprites;
    if (Sp && typeof Sp.anim === 'function') return Sp.anim(tag, t);
    return tag + '.' + (Math.floor(t * hz) % n);
  }
  // Bild zeichnen, falls es da und dekodiert ist; sonst false (dann zeichnet der alte Code). x, y = Anker (logisch)
  function bild(name, x, y, flip) {
    const Sp = PS.Sprites;
    return !!name && !!Sp && Sp.drawable(name) && A.spr(name, x, y, flip);
  }
  // Partikel auf Halbpixel (p.x, p.y), Rückfall die gerundeten Werte des Kerns
  const px = (p, x) => (typeof p.x === 'number' && isFinite(p.x) ? p.x : x);
  const py = (p, y) => (typeof p.y === 'number' && isFinite(p.y) ? p.y : y);

  // Feste Rückgabewerte für Posen (heiße Pfade ohne Allokation)
  const ARME_00 = [0, 0], ARME_11 = [1, 1], ARME_10 = [1, 0], ARME_01 = [0, 1];
  const ANKER = { x: 0, y: 0 };
  const BOX = { x0: 0, x1: 0, y0: 0, y1: 0 };

  // ---------------------------------------------------------------------------
  // Helfer
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const ortVon = (e) => PS.Sim.locOf(e);
  const typ = (name) => PS.R.types[name] || null;
  const breite = (o) => { const t = typ(o.type); return t ? t.w : 10; };
  const zahl = (v, max) => { const n = Number(v); return isFinite(n) ? U.clamp(Math.floor(n), 0, max || 1e6) : 0; };
  const istDing = (id) => id === ENTE || id === BOMBE || id === SCHAUMBAD;
  const istWanne = (o) => !!o && o.type === WANNE && !o.held;
  function einstellung(key, fallback) {
    try { const v = PS.Settings.get(ID, key); return v === undefined ? fallback : v; } catch (e) { return fallback; }
  }
  function rect(o) {
    const r = PS.Loc.of(o).objRect(o);
    r.cx = r.x + r.w / 2;
    return r;
  }
  const bodenY = (o) => PS.Loc.of(o).floorY(o.level);
  // Benutzt gerade jemand das Objekt? (ohne Allokation)
  function besetzt(o) {
    const occ = o && o.occ;
    if (!occ) return false;
    for (let i = 0; i < occ.length; i++) if (occ[i]) return true;
    return false;
  }
  function draussen(o) {
    const L = PS.Loc.of(o);
    if (!L || !L.isOutdoor) return true;
    const r = L.objRect(o);
    return !!L.isOutdoor(r.x + r.w / 2, r.y);
  }
  function winterLeer(S) { return PS.Cal.season(S) === 'winter' && einstellung('winterLeer', true) !== false; }
  // Lust auf Wasser draußen: Sommer lockt, Regen, Schnee, Winter und Nacht nicht (ohne wetter immer klar)
  function wasserLust(S, c, o) {
    if (!draussen(o)) return 1;
    let f = PS.Cal.season(S) === 'sommer' ? 1.6 : PS.Cal.season(S) === 'winter' ? 0.4 : 1;
    const w = PS.Env.weather(S);
    if (w === 'regen' || w === 'schnee') f *= 0.3;
    if (PS.Cal.daylight(S) < 0.5) f *= 0.3;
    return f;
  }
  function jetzt(S) { return typeof S.time === 'number' && isFinite(S.time) ? S.time : 0; }

  // Pack-Daten S.ext.wasserspass (sanitize ist der Initialisierer, das hier nur der Rückfall)
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    return { platscher: zahl(d.platscher), baeder: zahl(d.baeder), rutscher: zahl(d.rutscher), sprenger: zahl(d.sprenger) };
  }
  function daten(S) {
    const ext = S.ext || (S.ext = {});
    return ext[ID] || (ext[ID] = sanitize(undefined));
  }
  // Figuren-Daten c.ext.wasserspass: mantel / schaum (Spielsekunden übrig), frisur (0..3, nächstes Bad),
  // turbanAb (1: Turban abgelegt, der Bademantel läuft weiter; fehlt sonst)
  function fig(c) {
    const ext = c.ext || (c.ext = {});
    return ext[ID] || (ext[ID] = { mantel: 0, schaum: 0, frisur: 0 });
  }
  function figSaeubern(c) {
    const e = c.ext && c.ext[ID];
    if (!e) return;
    if (typeof e !== 'object' || Array.isArray(e)) { c.ext[ID] = { mantel: 0, schaum: 0, frisur: 0 }; return; }
    e.mantel = zahl(e.mantel, 600);
    e.schaum = zahl(e.schaum, 600);
    e.frisur = zahl(e.frisur, 3);
    if (e.turbanAb) e.turbanAb = 1; else delete e.turbanAb;
  }
  // nur lesen (beim Zeichnen nichts anlegen)
  function figLesen(c) { const e = c.ext && c.ext[ID]; return e && typeof e === 'object' ? e : null; }

  function puff(S, o, kind, x, y, n, opts) {
    const loc = ortVon(o);
    if (PS.Sim.isVisible(S, loc)) PS.Sim.puff(S, loc, kind, x, y, n, opts);
  }
  function freude(S, c, art, st) { if (c) PS.Feelings.cause(S, c, art, { staerke: st, quelle: ID }); }
  function bedarf(c, n, d) {
    if (c && c.needs && typeof c.needs[n] === 'number') c.needs[n] = U.clamp(c.needs[n] + d, 5, 100);
  }

  // ---------------------------------------------------------------------------
  // Verhalten der Dinge
  function auffuellen(S, o) {
    o.state.wasser = 1;
    sfx(S_FILL, { at: o });
    const r = rect(o);
    puff(S, o, X_TROPFEN, r.cx, r.y, 8, { spread: 10, vy: -40, g: 160, life: 0.9, floor: r.y + r.h });
    return true;
  }
  // Rasensprenger an (sek Sekunden echte Zeit) oder mit sek = 0 aus
  function einschalten(S, o, sek) {
    const s = o.state;
    if (!(sek > 0)) { s.on = false; s.bis = 0; sfx('tap', { at: o }); return false; }
    s.on = true;
    s.bis = jetzt(S) + sek;
    sfx(S_SPRINKLER, { at: o });
    const r = rect(o);
    puff(S, o, X_TROPFEN, r.cx, r.y - 4, 8, { spread: 6, vy: -55, g: 160, life: 1, floor: r.y + r.h });
    return true;
  }
  // Badeding in die Wanne: Ente schwimmt, Bombe färbt und sprudelt, Schaumbad füllt den Schaumberg
  function inWanne(S, o, ding, c) {
    if (!istWanne(o) || !istDing(ding)) return false;
    const s = o.state, r = rect(o), t = jetzt(S);
    s.on = true;
    s.bis = Math.max(s.bis || 0, t + tune.wanneAusSek + 6);
    if (ding === ENTE) {
      if ((s.ente | 0) < ENTEN_MAX) s.ente = (s.ente | 0) + 1;   // dinge-4: Zähler, jede Ente hüpft später heraus
      else nebenDieWanne(S, o, ENTE, 0);
      sfx(S_DUCK, { at: o });
      puff(S, o, 'heart', r.x + 8, r.y - 4, 1, { vy: -14 });
    } else if (ding === BOMBE) {
      s.farbe = ((s.farbe | 0) % 3) + 1;
      s.sprudel = t + 5;
      sfx(S_FIZZ, { at: o });
      puff(S, o, X_SPRUDEL, r.cx, r.y + 1, 10, { spread: 12, vy: -20, life: 1.4, color: BOMBE_F[s.farbe - 1] });
    } else {
      s.schaum = 3;
      sfx(S_FOAM, { at: o });
      puff(S, o, X_SCHAUM, r.cx, r.y - 2, 10, { spread: 14, vy: -12, life: 1.6 });
    }
    if (c) freude(S, c, 'verspielt', 1);
    return true;
  }
  // Badedinge gehen nicht verloren (dinge-4): Enten schwimmen mit (state.ente zählt sie) und hüpfen, sobald das Wasser
  // abgelaufen ist, funkelnd neben die Wanne; die Schaumbad-Flasche steht nach dem Einfüllen daneben (wie beim
  // Hinziehen). Nur die Badebombe löst sich auf (consume).
  const ENTEN_MAX = 9;
  // Ding des Typs type neben die Wanne stellen (rechts, sonst links; i = wievieltes nebeneinander). → Objekt|null
  function nebenDieWanne(S, w, type, i) {
    const t = typ(type);
    if (!t) return null;
    const W = PS.Loc.of(w).width, d = (i | 0) * (t.w + 1);
    let x = w.x + breite(w) + 2 + d;
    if (x + t.w > W) x = w.x - t.w - 2 - d;
    const o = PS.World.addObject(S, { type, loc: ortVon(w), level: w.level, x: U.clamp(x, 0, Math.max(0, W - t.w)) });
    if (o) { const r = rect(o); puff(S, o, 'sparkle', r.cx, r.y, 4, { spread: 4, vy: -16, life: 0.9 }); }
    return o || null;
  }
  // Badeding aus der Hand in die Wanne (Figur darauf gezogen oder von selbst hingegangen)
  function ausDerHand(S, w, c) {
    const it = PS.Sim.take(S, c);
    if (!it) return false;
    inWanne(S, w, it.id, c);
    if (it.id === SCHAUMBAD) nebenDieWanne(S, w, SCHAUMBAD, 0);
    return true;
  }
  // Wasser abgelaufen, niemand badet: die Enten hüpfen heraus (tickSlow; Platz voll: sie warten in der Wanne)
  function entenRaus(S, w) {
    const s = w.state;
    if (s.on || !(s.ente > 0) || besetzt(w) || w.held) return 0;
    let n = 0;
    while (s.ente > 0 && nebenDieWanne(S, w, ENTE, n)) { s.ente--; n++; }
    if (n) sfx(S_DUCK, { at: w, volume: 0.6 });
    return n;
  }
  // Badeding aus der Hand benutzt (nicht in der Wanne)
  function dingBenutzt(S, c, ding) {
    const x = c.x, y = c.y;
    if (ding === ENTE) {
      sfx(S_DUCK, { at: c });
      puff(S, c, 'heart', x, y - 26, 1, { vy: -14 });
      freude(S, c, 'verspielt', 1);
    } else if (ding === BOMBE) {
      sfx(S_FIZZ, { at: c });
      puff(S, c, X_SPRUDEL, x, y - 4, 10, { spread: 8, vy: -16, life: 1.2, color: BOMBE_F[Math.floor(jetzt(S)) % 3] });
      freude(S, c, 'verspielt', 1);
    } else if (ding === SCHAUMBAD) {
      const e = fig(c);
      e.schaum = tune.schaumSek;
      e.frisur = (e.frisur + 1) % 4;
      andereHuteAb(c);
      sfx(S_FOAM, { at: c });
      puff(S, c, X_SCHAUM, x, y - 24, 8, { spread: 6, vy: -10, life: 1.4 });
      freude(S, c, 'verspielt', 2);
    }
  }
  // Benutzt die Figur gerade eine Wanne?
  function wanneVon(S, c) {
    if (!c || c.mode !== 'use' || !c.use) return null;
    const o = PS.Sim.findObj(S, c.use.objId);
    return istWanne(o) ? o : null;
  }
  // Liegt ein abgestelltes Ding auf einer Wanne (großzügig 4 px)?
  function ueberWanne(S, o) {
    const loc = ortVon(o), w = breite(o);
    for (const t of S.objects) {
      if (t === o || !istWanne(t) || ortVon(t) !== loc || t.level !== o.level) continue;
      if (o.x + w >= t.x - 4 && o.x <= t.x + breite(t) + 4) return t;
    }
    return null;
  }
  function bademantel(S, c, sek) {
    const e = fig(c);
    e.mantel = zahl(sek == null ? tune.mantelSek : sek, 600);
    e.schaum = 0;
    delete e.turbanAb;
    if (e.mantel > 0) andereHuteAb(c);
    return true;
  }
  // Kopfbedeckungen schließen sich aus: Turban bzw. Schaumfrisur kommt, die Kochmütze geht (weich, ohne kochen nichts)
  function andereHuteAb(c) {
    const k = PS.Packs.api('kochen');
    if (k && typeof k.muetzeAb === 'function') k.muetzeAb(c);
  }
  // Eine andere Kopfbedeckung kommt: Turban ab (Bademantel bleibt), Schaumfrisur ab
  function kopfAb(c) {
    const e = figLesen(c);
    if (!e) return false;
    if (e.mantel > 0) e.turbanAb = 1;
    e.schaum = 0;
    return true;
  }
  // Raus aus dem Zuhause (andere Ortsgruppe): erst anziehen
  function anziehen(c) {
    const e = figLesen(c);
    if (!e || !(e.mantel > 0 || e.schaum > 0)) return false;
    e.mantel = 0;
    e.schaum = 0;
    delete e.turbanAb;
    return true;
  }
  function gruppe(loc) {
    if (loc == null) return null;
    return typeof PS.Loc.groupOf === 'function' ? PS.Loc.groupOf(loc) || loc : loc;
  }

  // ---------------------------------------------------------------------------
  // Zeichnen (draw(x, y, w, h, s, S, o, night); keine Closures, kein Zufall, ganze Pixel)
  function fisch(fx, fy, col) {
    P(fx, fy, col); P(fx, fy + 2, col); P(fx + 1, fy + 1, col);   // Schwanz
    R(fx + 2, fy, 2, 3, col); P(fx + 4, fy + 1, col);            // Körper, Nase
    P(fx + 3, fy + 1, C.ink);                                     // Auge
  }
  function drawBecken(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const wasser = s.wasser > 0 ? s.wasser : 0;
    R(x + 3, y, w - 6, 1, TUBE_D);                                // hinterer Rand
    if (wasser > 0.05) {
      const wy = wasser > 0.5 ? y + 1 : y + 2;
      R(x + 2, wy, w - 4, y + 3 - wy, WASSER);
      const k = Math.floor(S.time * 2) % 4;                       // kleine Wellen, 2 Hz
      P(x + 5 + k * 5, wy, WASSER_L); P(x + 25 - k * 3, wy, WASSER_L);
      if (s.wiggle > 0) {
        const sp = Math.round(Math.sin(S.time * 20) * 3);
        P(x + 10 + sp, wy - 2, TROPF); P(x + 23 - sp, wy - 3, TROPF);
      }
    } else R(x + 2, y + 2, w - 4, 1, LEER);
    // vorderer Luftring mit Streifen, darunter die Wand mit Fischen
    R(x + 1, y + 3, w - 2, 7, C.ink); R(x, y + 4, w, 5, C.ink);
    R(x + 1, y + 4, w - 2, 1, TUBE_L); R(x + 1, y + 5, w - 2, 1, TUBE);
    for (let i = x + 4; i < x + w - 4; i += 8) { R(i, y + 4, 4, 1, C.white); R(i, y + 5, 4, 1, STREIF_S); }
    R(x + 1, y + 6, w - 2, 3, WAND);
    fisch(x + 4, y + 6, C.orange); fisch(x + 14, y + 6, C.yellow); fisch(x + 24, y + 6, C.pink);
  }
  function thumbBecken(x, y) {
    if (!bild(F_BECKEN_VORSCHAU, x, y + 10)) drawBecken(x, y, 34, 10, { wasser: 1, wiggle: 0 }, { time: 0 });
  }
  // HD: leer (≤ 0,05), halb (≤ 0,5) oder voll, Wellen als Animation (2 Hz); Spritzer beim Wackeln als Overlay
  function spriteBecken(o, S) {
    const w = o.state.wasser > 0 ? o.state.wasser : 0;
    if (!(w > 0.05)) return F_BECKEN_LEER;
    return anim(w > 0.5 ? F_BECKEN_VOLL : F_BECKEN_HALB, jetzt(S), 2, 4);
  }
  function overlayBecken(x, y, w, h, s, S) {
    if (!(s.wiggle > 0) || !(s.wasser > 0.05)) return;
    const wy = s.wasser > 0.5 ? y + 1 : y + 2, sp = Math.round(Math.sin(S.time * 20) * 3);
    A.spr(F_TROPFEN, x + 10 + sp, wy - 2);
    A.spr(F_TROPFEN, x + 23 - sp, wy - 3);
  }

  function drawSprenger(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const cx = x + 5;
    R(x + 1, y + 8, 8, 2, C.ink); R(x + 2, y + 8, 6, 1, GELB_D);   // Fuß
    R(x + 4, y + 5, 2, 3, C.greyDark);                             // Stiel
    R(x + 1, y + 2, 8, 4, C.ink); R(x + 3, y + 1, 4, 1, C.ink);    // Kreisel mit Umriss
    R(x + 2, y + 3, 6, 2, C.yellow); R(x + 3, y + 3, 3, 1, GELB_L); R(x + 4, y, 2, 1, C.red);
    const k = s.on ? Math.floor(S.time * 4) % 2 : 0;                // Düsen drehen sich (2 Hz)
    P(x, y + 2 + k * 2, C.blue); P(x + 9, y + 4 - k * 2, C.blue);
    if (!s.on) return;
    // Wasserbögen: Tropfen auf zwei Parabeln, die langsam auf und zu schwingen
    const sw = 0.65 + 0.35 * Math.sin(S.time * 1.3);
    for (let i = 0; i < 6; i++) {
      const u = (S.time * 1.1 + i / 6) % 1;
      const dx = Math.round(u * 24 * sw), dy = Math.round(Math.sin(u * Math.PI) * 15);
      R(cx + 4 + dx, y + 1 - dy, 1, 2, STRAHL); R(cx - 5 - dx, y + 1 - dy, 1, 2, STRAHL);
    }
    P(cx, y - 2 - Math.floor(S.time * 6) % 3, TROPF);                // Sprühpunkt oben
  }
  // HD: aus, an = Wasserbögen als Animation (Bild ragt über das Rechteck, Anker-Slice)
  function spriteSprenger(o, S) { return o.state.on ? anim(F_SPRENGER_AN, jetzt(S), 25, 4) : F_SPRENGER_AUS; }

  function drawRutsche(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y) + h - 4;                  // flache Plane unten im Rechteck (h 8: gut zu treffen)
    R(x + 2, y, w - 10, 1, WASSER_L);                               // nasser Glanz
    R(x, y + 1, w, 3, C.ink);
    R(x + 1, y + 1, w - 2, 2, PLANE);
    for (let i = x + 3; i < x + w - 10; i += 6) R(i, y + 2, 3, 1, PLANE_S);
    R(x + w - 9, y, 3, 1, WASSER);                                  // Pfütze vor dem Polster
    box(x + w - 6, y - 2, 6, 6, C.red); R(x + w - 5, y - 1, 4, 1, ROT_L);   // Prallkissen
    const dt = S.time - (s.glanz == null ? -9 : s.glanz);
    if (dt >= 0 && dt < 1.2) {                                      // Glitzer läuft entlang
      const gx = x + 2 + Math.round((dt / 1.2) * (w - 10));
      P(gx, y - 1, C.lightWarm); P(gx - 1, y, C.lightWarm); P(gx + 1, y, C.lightWarm); P(gx, y, '#ffffff');
      P(gx - 6, y, C.lightWarm);
    }
  }
  // HD: Plane als festes Bild, der Glitzer läuft als Overlay entlang (1,2 s nach dem Antippen bzw. Rutschen)
  function overlayRutsche(x, y, w, h, s, S) {
    const dt = S.time - (s.glanz == null ? -9 : s.glanz);
    if (!(dt >= 0 && dt < 1.2)) return;
    const y0 = y + h - 4, gx = x + 2 + Math.round((dt / 1.2) * (w - 10));
    A.spr(F_GLITZER, gx + 0.5, y0 + 0.5);
    A.R2(gx - 6, y0, 1, 1, C.lightWarm);
  }
  function thumbRutsche(x, y) {
    if (bild(F_RUTSCHE, x, y + 24)) return;
    x = Math.round(x); y = Math.round(y) + 20;
    R(x, y + 1, 44, 3, C.ink); R(x + 1, y + 1, 42, 2, PLANE);
    for (let i = x + 3; i < x + 34; i += 6) R(i, y + 2, 3, 1, PLANE_S);
    box(x + 38, y - 2, 6, 6, C.red);
  }

  function drawLiege(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    if (s.zu) {                                                     // zusammengeklappt
      R(x, y + 8, 1, 4, C.woodDark); R(x + w - 1, y + 8, 1, 4, C.woodDark);
      box(x + 1, y + 8, w - 2, 4, STOFF);
      for (let i = x + 4; i < x + w - 3; i += 4) R(i, y + 9, 2, 2, STOFF_L);
      return;
    }
    R(x + 2, y + 6, 1, 6, C.woodDark); R(x + 19, y + 8, 1, 4, C.woodDark); R(x + 11, y + 9, 1, 3, C.woodDark);
    R(x + 2, y + 9, 18, 1, C.wood);                                 // Querholz
    box(x + 1, y, 5, 5, STOFF); box(x + 3, y + 3, 6, 5, STOFF);      // Lehne, schräg
    box(x + 7, y + 5, 14, 4, STOFF);                                 // Sitz
    P(x + 2, y + 1, STOFF_L); P(x + 4, y + 2, STOFF_L); P(x + 4, y + 4, STOFF_L); P(x + 6, y + 5, STOFF_L);
    for (let i = x + 9; i < x + 20; i += 4) R(i, y + 6, 2, 2, STOFF_L);
    R(x + 8, y + 7, 12, 1, STOFF_D);
  }

  function drawSchirm(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    R(x + 9, y + 6, 2, 20, C.greyLight); R(x + 10, y + 6, 1, 20, C.grey);   // Stange
    box(x + 5, y + 25, 10, 3, C.greyDark);                                  // Ständer
    R(x + 8, y, 4, 1, C.ink); R(x + 5, y + 1, 10, 1, C.ink); R(x + 2, y + 2, 16, 1, C.ink); R(x, y + 3, 20, 3, C.ink);
    R(x + 6, y + 1, 8, 1, SCH_L); R(x + 3, y + 2, 14, 1, SCH); R(x + 1, y + 3, 18, 2, SCH);
    // Bahnen: drehen sich nach dem Antippen (6 Bilder/s, kleine Flächen)
    const k = S.time < (s.dreh || 0) ? Math.floor(S.time * 6) % 5 : 0;
    for (let i = 0; i < 4; i++) R(x + 1 + ((i * 5 + k) % 18), y + 3, 2, 2, SCH_L);
    for (let i = 0; i < 4; i++) R(x + 1 + i * 5, y + 5, 3, 1, SCH_D);       // Bogenkante
    P(x + 9, y - 1, C.red);
  }
  // HD: Liegestuhl offen/zu; Schirm still oder drehend (6 Bilder/s, solange S.time < s.dreh)
  function spriteLiege(o) { return o.state.zu ? F_LIEGE_ZU : F_LIEGE_OFFEN; }
  function spriteSchirm(o, S) {
    const t = jetzt(S);
    return t < (o.state.dreh || 0) ? anim(F_SCHIRM_DREH, t, 6, 5) : F_SCHIRM;
  }

  function schaumBlob(bx, by) {
    R(bx, by + 1, 5, 2, SCHAUM); R(bx + 1, by, 3, 1, SCHAUM); R(bx + 1, by + 2, 3, 1, SCHAUM_S);
  }
  // Schaumberg: Reihen je Stufe; bei Benutzung bleibt die Mitte frei (dort schaut der Kopf heraus)
  const BERG = [
    [[1, -1], [7, -1], [13, -1], [19, -1], [25, -1]],
    [[3, -3], [10, -3], [17, -3], [24, -3]],
    [[8, -6], [19, -6], [13, -9]],
  ];
  const BERG_FREI = [
    [[1, -1], [7, -1], [13, -1], [19, -1], [25, -1]],
    [[1, -3], [25, -3], [28, -3]],
    [[0, -6], [26, -6], [27, -9]],
  ];
  function drawWanne(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const used = besetzt(o), voll = !!s.on || used;
    R(x + w - 3, y - 6, 2, 8, C.greyDark); R(x + w - 6, y - 6, 4, 2, C.greyDark);   // Wasserhahn
    if (s.on && !used) R(x + w - 6, y - 4, 1, 5, STRAHL);                           // Wasser läuft
    R(x, y + 2, w, h - 4, C.ink); R(x + 1, y + 3, w - 2, h - 6, PORZ);
    R(x + 1, y + 3, w - 2, 1, C.tileDark); R(x + 1, y + h - 4, w - 2, 1, PORZ_S);
    P(x + 8, y + 6, TUBE_L); P(x + 24, y + 7, TUBE_L);                              // Bläschen-Muster
    R(x + 3, y + h - 2, 3, 2, C.yellow); R(x + w - 6, y + h - 2, 3, 2, C.yellow);   // goldene Füße
    if (voll) {
      const f = (s.farbe | 0) % 4;
      R(x + 2, y + 1, w - 4, 2, WANNE_W[f]);
      const stufe = U.clamp(s.schaum | 0, 0, 3);
      const berg = used ? BERG_FREI : BERG;
      for (let j = 0; j < stufe; j++) {
        const row = berg[j];
        for (let i = 0; i < row.length; i++) schaumBlob(x + row[i][0], y + row[i][1]);
      }
      if (stufe > 0) {                                              // aufsteigende Bläschen
        for (let i = 0; i < 3; i++) {
          const by = y - 4 - Math.floor((S.time * 6 + i * 4) % 12);
          R(x + 6 + i * 10, by, 2, 2, SCHAUM);
        }
      }
      if (S.time < (s.sprudel || 0)) {                              // Badebombe sprudelt (bunt)
        const col = BOMBE_F[(f + 2) % 3];
        for (let i = 0; i < 3; i++) P(x + 9 + i * 7, y - 1 - Math.floor((S.time * 9 + i * 3) % 7), col);
      }
    }
    if (s.ente) {                                                   // Quietscheente schwimmt mit
      const b = Math.round(Math.sin(S.time * 2));
      R(x + 5, y - 1 + b, 4, 2, C.yellow); R(x + 7, y - 3 + b, 2, 2, C.yellow);
      P(x + 9, y - 2 + b, C.orange); P(x + 8, y - 3 + b, C.ink);
    }
  }
  // HD: Wanne leer oder voll in der Wasserfarbe (Hahn im Bild). Overlay in der Reihenfolge Strahl, Schaumberg,
  // Bläschen, Sprudel, Ente; alle Wannen-Bilder gleich groß mit Anker unten links (x, y + h). ≤ 10 drawImage.
  function spriteWanne(o) {
    const s = o.state;
    return s.on || besetzt(o) ? F_WANNE_VOLL[(s.farbe | 0) % 4] : F_WANNE_LEER;
  }
  function overlayWanne(x, y, w, h, s, S, o) {
    const used = besetzt(o), unten = y + h;
    if (s.on && !used) A.spr(anim(F_WANNE_STRAHL, S.time, 8, 2), x, unten);
    if (s.on || used) {
      const stufe = U.clamp(s.schaum | 0, 0, 3);
      if (stufe > 0) {
        A.spr((used ? F_WANNE_SCHAUM_FREI : F_WANNE_SCHAUM)[stufe - 1], x, unten);
        for (let i = 0; i < 3; i++) A.spr(F_BLASE, x + 6 + i * 10, y - 4 - Math.floor((S.time * 6 + i * 4) % 12));
      }
      if (S.time < (s.sprudel || 0)) {                              // Badebombe sprudelt (bunt)
        const fr = F_SPRUDEL[(((s.farbe | 0) % 4) + 2) % 3];
        for (let i = 0; i < 3; i++) A.spr(fr, x + 9 + i * 7, y - 1 - Math.floor((S.time * 9 + i * 3) % 7));
      }
    }
    if (s.ente) A.spr(F_WANNE_ENTE, x, unten + Math.round(Math.sin(S.time * 2)));
  }

  function drawEnte(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    box(x, y + 4, 9, 6, C.yellow);                                  // Körper
    box(x + 4, y, 5, 5, C.yellow);                                  // Kopf
    R(x + 5, y + 4, 3, 1, C.yellow);
    R(x + 9, y + 2, 1, 2, C.orange);                                // Schnabel
    P(x + 6, y + 2, C.ink); P(x + 5, y + 1, GELB_L);
    R(x + 2, y + 6, 3, 1, GELB_D);                                  // Flügel
    P(x, y + 3, C.yellow);                                          // Schwänzchen
    if (s.wiggle > 0) { P(x + 1, y - 1, TROPF); P(x + 8, y - 2, TROPF); }
  }
  function drawBomben(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    R(x + 1, y + 3, 3, 3, ROSA); P(x + 1, y + 3, ROSA_L);           // drei Badebomben in einer Schale
    R(x + 4, y + 1, 3, 3, LILA); P(x + 4, y + 1, ROSA_L);
    R(x + 6, y + 3, 3, 3, MINT); P(x + 6, y + 3, ROSA_L);
    R(x, y + 5, 10, 5, C.ink); R(x + 1, y + 5, 8, 4, C.wood); R(x + 1, y + 5, 8, 1, C.woodLight);
    if (s.wiggle > 0) {
      const b = Math.floor(S.time * 8) % 3;
      P(x + 3, y - b, ROSA_L); P(x + 7, y - 1 - b, MINT);
    }
  }
  function drawFlasche(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    box(x + 3, y, 4, 3, C.teal);                                    // Deckel
    box(x + 2, y + 2, 6, 10, ROSA);                                 // Flasche
    R(x + 3, y + 3, 1, 3, ROSA_L);
    R(x + 3, y + 6, 4, 3, C.white);                                 // Etikett: Bläschen statt Schrift
    P(x + 4, y + 7, C.blue); P(x + 5, y + 6, TUBE_L); P(x + 6, y + 8, C.blue);
    if (s.wiggle > 0) {
      const b = Math.floor(S.time * 8) % 3;
      R(x + 4, y - 2 - b, 2, 2, SCHAUM); P(x + 7, y - 3 - b, SCHAUM_S);
    }
  }
  // HD: die drei Badedinge still oder wackelnd (Tropfen, Bläschen bzw. Schaum im Bild, 8 Bilder/s)
  function spriteEnte(o) { return o.state.wiggle > 0 ? F_ENTE_WACKEL : F_ENTE; }
  function spriteBomben(o, S) { return o.state.wiggle > 0 ? anim(F_BOMBE_WACKEL, jetzt(S), 8, 3) : F_BOMBE; }
  function spriteFlasche(o, S) { return o.state.wiggle > 0 ? anim(F_FLASCHE_WACKEL, jetzt(S), 8, 3) : F_FLASCHE; }

  // Hand-Dinge (an F.handR, höchstens 12 Rechtecke). HD: item.<name>, Anker = Handpunkt, gespiegelt bei dir < 0
  function handEnte(x, y, dir) {
    if (bild(F_ITEM.quietscheente, x, y, dir < 0)) return;
    x = Math.round(x); y = Math.round(y);
    const d = dir < 0 ? -1 : 1;
    R(x - 1, y - 3, 4, 3, C.yellow); R(x + (d > 0 ? 1 : 0), y - 5, 2, 2, C.yellow);
    P(x + (d > 0 ? 3 : -1), y - 4, C.orange); P(x + (d > 0 ? 2 : 0), y - 5, C.ink);
  }
  function handBombe(x, y, dir) {
    if (bild(F_ITEM.badebombe, x, y, dir < 0)) return;
    x = Math.round(x); y = Math.round(y);
    R(x - 1, y - 3, 3, 3, ROSA); P(x - 1, y - 3, ROSA_L); P(x + 1, y - 1, LILA);
  }
  function handFlasche(x, y, dir) {
    if (bild(F_ITEM.schaumbad, x, y, dir < 0)) return;
    x = Math.round(x); y = Math.round(y);
    R(x - 1, y - 5, 3, 5, ROSA); R(x - 1, y - 6, 3, 1, C.teal); P(x, y - 3, C.white);
  }

  // Schaumfrisuren über dem Kopf (hx, hy = linke obere Ecke, hw = Kopfbreite): Turm, Hörnchen, Krone, Wolke
  function schaumFrisur(hx, hy, hw, v) {
    if (v === 1) {
      R(hx - 3, hy - 4, 4, 4, SCHAUM); R(hx + hw - 1, hy - 4, 4, 4, SCHAUM);
      R(hx + 1, hy - 2, hw - 2, 2, SCHAUM); P(hx - 2, hy - 1, SCHAUM_S); P(hx + hw + 1, hy - 1, SCHAUM_S);
    } else if (v === 2) {
      R(hx, hy - 2, hw, 2, SCHAUM); R(hx, hy - 5, 2, 3, SCHAUM);
      R(hx + Math.floor(hw / 2) - 1, hy - 6, 2, 4, SCHAUM); R(hx + hw - 2, hy - 5, 2, 3, SCHAUM);
      R(hx + 1, hy - 1, hw - 2, 1, SCHAUM_S);
    } else if (v === 3) {
      R(hx - 1, hy - 4, hw + 2, 4, SCHAUM); R(hx + 1, hy - 6, hw - 2, 2, SCHAUM);
      R(hx + 3, hy - 7, hw - 6, 1, SCHAUM); R(hx, hy - 1, hw, 1, SCHAUM_S);
    } else {
      R(hx + 1, hy - 3, hw - 2, 3, SCHAUM); R(hx + 2, hy - 6, hw - 4, 3, SCHAUM);
      R(hx + 3, hy - 9, hw - 6, 3, SCHAUM); R(hx + 4, hy - 11, 2, 2, SCHAUM);
      R(hx + 2, hy - 1, hw - 4, 1, SCHAUM_S);
    }
  }
  // Badepose: nur Kopf und Schultern über dem Wannenrand (03 §6.1), mit Schaumfrisur (Kopfmaße aus dem Rahmen F).
  // Kopf (linke obere Ecke) wippt 0 oder 1 px nach unten, so passt er auch auf die festen Schultern des HD-Bilds.
  const KOPF_AN = { x: 0, y: 0 };
  function badKopf(c, F) {
    const t = typeof F.t === 'number' && isFinite(F.t) ? F.t : 0;
    KOPF_AN.x = F.x - Math.floor(F.hw / 2);
    KOPF_AN.y = F.y - F.hh - 14 + Math.max(0, Math.round(Math.sin(t * 2 + F.x * 0.1)));
    return KOPF_AN;
  }
  function drawBaden(S, c, F) {
    const k = badKopf(c, F), look = F.look || c.look || {};
    R(F.x - 4, k.y + F.hh, 8, 3, look.skin || C.cheek);
    A.drawHead(c, k.x, k.y, F.hw, F.hh, 'happy', look);
  }
  // HD (41-figuren aus hd/figuren): Schultern pose.wasserspass:baden.<k> am Fußpunkt, Kopf aus den Kern-Frames
  function badenBild(c, S, F) { const kb = KOPF[F.hw]; return kb ? kb.pose : null; }
  // Schaumfrisur nach dem Kopf (beide Wege): fig.kopf.<k>.wasserspass:schaum.<v> (Pivot Kopfmitte oben), sonst Rechtecke
  function overlayBaden(S, c, F) {
    const e = figLesen(c), v = e ? (e.frisur | 0) % 4 : 0, k = badKopf(c, F), kb = KOPF[F.hw];
    if (!bild(kb ? kb.schaum[v] : null, k.x + F.hw / 2, k.y)) schaumFrisur(k.x, k.y, F.hw, v);
  }
  function boxBaden(c) {
    BOX.x0 = c.x - 8; BOX.x1 = c.x + 8; BOX.y0 = c.y - 28; BOX.y1 = c.y - 6;
    return BOX;
  }

  // Bademantel, Ärmel und Turban nach dem Bad; Schaumfrisur aus der Flasche
  function eigeneZeichnung(c) {
    const d = PS.Sim.poseDef(PS.Sim.poseName(c));
    return !!(d.draw || d.hidden);
  }
  function mantelAn(c) { const e = figLesen(c); return !!e && e.mantel > 0 && !eigeneZeichnung(c); }
  const turbanAn = (e) => e.mantel > 0 && !e.turbanAb;
  function kopfSchmuck(c) { const e = figLesen(c); return !!e && (turbanAn(e) || e.schaum > 0) && !eigeneZeichnung(c); }
  // HD-Frames der Rumpfklasse bzw. Kopfklasse (null: Klasse ohne Bild, dann Rechtecke)
  const rumpfVon = (F) => RUMPF[F.bw * 100 + F.bh] || null;
  function mantelBild(c, S, F) {
    const r = F && rumpfVon(F);
    return r ? (F.sitting ? r.sitz : r.mantel) : null;
  }
  function drawMantel(S, c, F) {
    if (!F || F.bx == null) return;
    if (bild(mantelBild(c, S, F), F.bx, F.bodyTop)) return;          // Anker (F.bx, F.bodyTop)
    const bx = F.bx, bt = F.bodyTop, bw = F.bw, bh = F.bh;
    const lang = F.sitting ? 0 : Math.max(0, Math.min(3, (F.lh | 0) - 1));
    R(bx - 1, bt - 1, bw + 2, bh + 2 + lang, C.ink);
    R(bx, bt, bw, bh + lang, MANTEL);
    R(bx, bt + Math.floor(bh / 2), bw, 1, MANTEL_D);                 // Gürtel
    const cx = bx + Math.floor(bw / 2);
    P(cx - 1, bt, (c.look && c.look.skin) || C.cheek); P(cx, bt, (c.look && c.look.skin) || C.cheek);   // Kragen
  }
  function drawAermel(S, c, F) {
    if (!F || F.bx == null) return;
    const bt = F.bodyTop, bh = F.bh, r = rumpfVon(F);
    for (let side = -1; side <= 1; side += 2) {
      const ax = side < 0 ? F.bx - 2 : F.bx + F.bw;
      const up = side < 0 ? F.armL : F.armR;
      // HD: fig.arm.<b>.wasserspass:aermel.<0 unten|1 oben>.<l|r>, Anker (F.bx, F.bodyTop)
      if (r && bild(r.aermel[up ? 1 : 0][side < 0 ? 0 : 1], F.bx, bt)) continue;
      if (up) { R(ax, bt, 2, 2, MANTEL); R(ax + side * 2, bt - 4, 2, 5, MANTEL); }
      else R(ax, bt + 1, 2, Math.max(1, bh - 2), MANTEL);
    }
  }
  // HD: fig.kopf.<k>.wasserspass:turban bzw. .schaum.<v>, Pivot Kopfmitte oben (hx + hw/2, headTop) wie die Kopfteile
  // des Kerns (plan/04 §6.2): charLayers.sprite liefert den Namen, der Kern setzt ihn und spiegelt bei dir < 0
  function kopfschmuckBild(c, S, F) {
    const e = figLesen(c), kb = F && KOPF[F.hw || 10];
    if (!e || !kb) return null;
    if (turbanAn(e)) return kb.turban;                                // Turban nur, solange er nicht abgelegt ist (kochen)
    return e.schaum > 0 ? kb.schaum[(e.frisur | 0) % 4] : null;
  }
  function drawKopfschmuck(S, c, F) {
    if (!F || F.headTop == null) return;
    const e = figLesen(c);
    if (!e) return;
    const hw = F.hw || 10, hx = Math.round(F.x) - Math.floor(hw / 2), ht = F.headTop;
    const turban = turbanAn(e);
    if (!turban && !(e.schaum > 0)) return;
    // ohne Figuren-Bilder (F.kit) dasselbe Bild an dieselbe Stelle wie der Kern, sonst die Rechtecke
    if (bild(kopfschmuckBild(c, S, F), hx + hw / 2, ht, (F.dir != null ? F.dir : c.dir) < 0)) return;
    if (turban) {                                                    // Handtuchturban
      R(hx - 1, ht - 3, hw + 2, 5, C.ink); R(hx, ht - 2, hw, 3, TUCH);
      R(hx + 2, ht - 5, hw - 4, 3, C.ink); R(hx + 3, ht - 4, hw - 6, 2, TUCH);
      R(hx, ht, hw, 1, TUCH_D);
    } else schaumFrisur(hx, ht, hw, (e.frisur | 0) % 4);
  }

  // ---------------------------------------------------------------------------
  // Antippen (Tipp-Funktionen bekommen r = Rechteck plus cx)
  function tapBecken(S, o, r) {
    if (!(o.state.wasser >= 0.3)) return auffuellen(S, o);
    o.state.wiggle = 1;
    sfx(S_SPLASH, { at: o });
    puff(S, o, X_TROPFEN, r.cx, r.y + 1, 6, { spread: 10, vy: -40, g: 160, life: 0.9, floor: r.y + r.h });
    return true;
  }
  function tapSprenger(S, o) { return einschalten(S, o, o.state.on ? 0 : tune.sprengerSek); }
  function tapRutsche(S, o, r) {
    o.state.glanz = jetzt(S);
    sfx('sparkle', { at: o });
    sfx(S_SLIDE, { at: o, volume: 0.5 });
    puff(S, o, 'sparkle', r.x + r.w - 4, r.y - 2, 5, { spread: 5 });
    return true;
  }
  function tapLiege(S, o) {
    o.state.zu = !o.state.zu;
    o.state.wiggle = 0.6;
    sfx(S_FOLD, { at: o });
    return true;
  }
  function tapSchirm(S, o, r) {
    o.state.dreh = jetzt(S) + 2.5;
    sfx(S_SPIN, { at: o });
    puff(S, o, 'sparkle', r.cx, r.y + 2, 3, { spread: 9, vy: -6 });
    return true;
  }
  // Wanne: Wasser an und Schaum wachsen lassen; voller Schaumberg macht Blubb und fängt klein wieder an
  function tapWanne(S, o, r) {
    const s = o.state, t = jetzt(S);
    s.bis = t + tune.wanneAusSek + 8;
    if (!s.on) {
      s.on = true;
      s.schaum = Math.max(1, s.schaum | 0);
      sfx('splash', { at: o });
      puff(S, o, 'bubble', r.cx, r.y + 2, 5, { spread: 12, vy: -12 });
    } else if ((s.schaum | 0) >= 3) {
      s.schaum = 1;
      sfx(S_FOAM, { at: o });
      sfx('giggle', { at: o, volume: 0.5 });
      puff(S, o, X_SCHAUM, r.cx, r.y - 6, 12, { spread: 14, vy: -22, life: 1.6 });
    } else {
      s.schaum = (s.schaum | 0) + 1;
      sfx('bubbles', { at: o });
      puff(S, o, X_SCHAUM, r.cx, r.y - 2, 4, { spread: 10, vy: -12, life: 1.2 });
    }
    if (s.ente && s.schaum === 1) sfx(S_DUCK, { at: o, volume: 0.6 });
    return true;
  }
  function tapEnte(S, o, r) {
    o.state.wiggle = 1;
    sfx(S_DUCK, { at: o });
    puff(S, o, 'heart', r.cx, r.y - 2, 1, { vy: -14 });
    return true;
  }
  function tapBomben(S, o, r) {
    o.state.wiggle = 1;
    sfx(S_FIZZ, { at: o });
    puff(S, o, X_SPRUDEL, r.cx, r.y + 2, 6, { spread: 4, vy: -18, life: 1.1, color: BOMBE_F[Math.floor(jetzt(S) * 3) % 3] });
    return true;
  }
  function tapFlasche(S, o, r) {
    o.state.wiggle = 1;
    sfx(S_FOAM, { at: o });
    puff(S, o, X_SCHAUM, r.cx, r.y - 1, 5, { spread: 4, vy: -14, life: 1.3 });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Typen
  const types = {
    [BECKEN]: {
      w: 34, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'aussen',
      state: { wasser: 1 }, persist: ['on', 'v', 'wasser'], tags: ['wasser', 'planschbecken', 'garten', 'spielzeug'],
      skill: 'sport', catalog: { group: 'draussen', order: 40, price: 6 },
      sprite: spriteBecken, overlay: overlayBecken, draw: drawBecken, thumb: thumbBecken, tap: tapBecken,
      use: {
        need: 'fun', rate: 13, dur: 7, pose: P_PLANSCHEN, slots: [9, 25], sitY: 2, stages: KINDER, sfx: S_SPLASH,
        appeal: wasserLust,
        rateMod(S, c, o) { return o.state.wasser > 0.2 ? 1 : 0.3; },
        end(S, c, o, interrupted) {
          o.state.wasser = Math.max(0, (o.state.wasser || 0) - tune.wasserJePlansch);
          if (interrupted) return;
          const d = daten(S);
          d.platscher++;
          bedarf(c, 'hygiene', 4);
          freude(S, c, 'verspielt', 2);
          if (d.platscher % tune.regenbogenAlle === 0) {
            puff(S, o, 'sparkle', c.x, c.y - 20, 12, { spread: 14, color: C.yellow });
            puff(S, o, 'sparkle', c.x, c.y - 24, 6, { spread: 10, color: C.pink });
            sfx('sparkle', { at: o });
            PS.emit(ID + ':regenbogen', { S, o, c });
          }
        },
      },
    },
    [SPRENGER]: {
      w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'aussen',
      state: { bis: 0 }, resetOnLoad: { on: false }, tags: ['wasser', 'rasensprenger', 'garten', 'spielzeug'],
      skill: 'sport', catalog: { group: 'draussen', order: 41, price: 4 },
      sprite: spriteSprenger, draw: drawSprenger, tap: tapSprenger,
      tick(S, o) {   // läuft aus, wenn niemand hindurchrennt
        const s = o.state;
        if (s.on && !(S.time < s.bis) && !besetzt(o)) s.on = false;
      },
      use: {
        need: 'fun', rate: 14, dur: 6, pose: P_RENNEN, slots: [5], stages: ['kleinkind', 'kind', 'teen', 'erwachsen'],
        sfx: S_SPRINKLER, turnOn: true, appeal: wasserLust,
        start(S, c, o) { o.state.bis = Math.max(o.state.bis || 0, jetzt(S) + tune.sprengerSek); },
        end(S, c, o, interrupted) {
          o.state.bis = jetzt(S) + 3;
          if (interrupted) return;
          daten(S).sprenger++;
          bedarf(c, 'hygiene', 3);
          freude(S, c, 'verspielt', 2);
        },
      },
    },
    [RUTSCHE]: {
      w: 44, h: 8, movable: true, layer: PS.LAYER.BACK, place: 'aussen',
      state: { glanz: -9 }, tags: ['wasser', 'wasserrutsche', 'garten', 'spielzeug'],
      skill: 'sport', catalog: { group: 'draussen', order: 42, price: 8 },
      sprite: F_RUTSCHE, overlay: overlayRutsche, draw: drawRutsche, thumb: thumbRutsche, tap: tapRutsche,
      use: {
        need: 'fun', rate: 15, dur: 6, pose: P_RUTSCHEN, slots: [6], stages: KINDER, sfx: S_SLIDE, appeal: wasserLust,
        end(S, c, o, interrupted) {
          o.state.glanz = jetzt(S);
          if (interrupted) return;
          daten(S).rutscher++;
          freude(S, c, 'verspielt', 2);
        },
      },
    },
    [LIEGE]: {
      w: 22, h: 12, movable: true, layer: PS.LAYER.FURN, place: 'beides',
      state: { zu: false }, persist: ['on', 'v', 'zu'], tags: ['liegestuhl', 'sitzen', 'garten'],
      catalog: { group: 'draussen', order: 43, price: 5 },
      sprite: spriteLiege, draw: drawLiege, tap: tapLiege,
      use: {
        need: 'energy', rate: 4, dur: 10, pose: P_DOESEN, slots: [13], sitY: 6, stages: GROSSE,
        appeal(S, c, o) { return PS.Cal.daylight(S) < 0.5 ? 0.2 : wasserLust(S, c, o) > 1 ? 1.3 : 1; },
        rateMod(S, c, o) {   // unter dem Sonnenschirm gemütlicher (ohne Allokation)
          const objs = S.objects;
          for (let i = 0; i < objs.length; i++) {
            const x = objs[i];
            if (x.type === SCHIRM && !x.held && x.level === o.level && x.loc === o.loc && Math.abs(x.x - o.x) < 30) return 1.4;
          }
          return 1;
        },
        start(S, c, o) { o.state.zu = false; },
        end(S, c, o, interrupted) { if (!interrupted) freude(S, c, 'zufrieden', 1); },
      },
    },
    [SCHIRM]: {
      w: 20, h: 28, movable: true, layer: PS.LAYER.TALL, place: 'aussen',
      state: { dreh: 0 }, tags: ['sonnenschirm', 'garten', 'deko'],
      catalog: { group: 'draussen', order: 44, price: 4 },
      sprite: spriteSchirm, draw: drawSchirm, tap: tapSchirm,
    },
    [WANNE]: {
      w: 34, h: 14, movable: true, layer: PS.LAYER.FURN, place: 'innen',
      state: { schaum: 0, farbe: 0, ente: 0, bis: 0, sprudel: 0 }, persist: ['v', 'farbe', 'ente'],
      resetOnLoad: { on: false, schaum: 0 }, tags: ['wanne', 'bad', 'waschen', 'wasser'],
      catalog: { group: 'bad', order: 11 },                       // Grundbedarf: gratis
      sprite: spriteWanne, overlay: overlayWanne, draw: drawWanne, tap: tapWanne,
      tick(S, o) {   // Wasser läuft ab, wenn niemand badet
        const s = o.state;
        if (s.on && !(S.time < s.bis) && !besetzt(o)) { s.on = false; s.schaum = 0; }
      },
      // Figur mit Badeding auf die Wanne gezogen: Ding hinein, danach baden (false → Kern startet use)
      receive(S, o, c) {
        if (c && istDing(c.item)) ausDerHand(S, o, c);
        return false;
      },
      use: {
        need: 'hygiene', rate: 15, dur: 7, pose: P_BADEN, slots: [17], sitY: 3, sfx: 'splash', turnOn: true,
        start(S, c, o) {
          const s = o.state;
          s.schaum = Math.max(2, s.schaum | 0);
          s.bis = jetzt(S) + 60;
          const e = fig(c);
          e.frisur = (e.frisur + 1) % 4;   // Durchwechseln: jedes Bad eine andere Schaumfrisur
          e.schaum = 0;
          e.mantel = 0;
          delete e.turbanAb;
          andereHuteAb(c);   // in der Wanne keine Kochmütze
        },
        end(S, c, o, interrupted) {
          o.state.bis = jetzt(S) + tune.wanneAusSek;
          if (interrupted) return;
          const d = daten(S);
          d.baeder++;
          bedarf(c, 'fun', 6);
          bademantel(S, c);
          freude(S, c, 'zufrieden', 2);
          puff(S, o, 'sparkle', c.x, c.y - 22, 6, { spread: 6 });
          PS.emit(ID + ':gebadet', { S, o, c, frisur: fig(c).frisur });
        },
      },
    },
    [ENTE]: {
      w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      tags: ['ding', 'bad', 'spielzeug', 'ente'], catalog: { group: 'bad', order: 20, price: 1 },
      sprite: spriteEnte, draw: drawEnte, tap: tapEnte,
    },
    [BOMBE]: {
      w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      tags: ['ding', 'bad', 'badezusatz'], catalog: { group: 'bad', order: 21, price: 2 },
      sprite: spriteBomben, draw: drawBomben, tap: tapBomben,
    },
    [SCHAUMBAD]: {
      w: 10, h: 12, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      tags: ['ding', 'bad', 'badezusatz'], catalog: { group: 'bad', order: 22, price: 2 },
      sprite: spriteFlasche, draw: drawFlasche, tap: tapFlasche,
    },
  };

  // Hand-Dinge (KW1): Benutzen aus der Hand; die Wirkung kommt über itemUsed
  const items = {
    [ENTE]: { sprite: F_ITEM.quietscheente, draw: handEnte, use: { ads: { fun: 8 }, dur: 2.5, pose: P_SPIELEN }, wert: 1, objType: ENTE, stages: ALLE },
    [BOMBE]: { sprite: F_ITEM.badebombe, draw: handBombe, use: { ads: { fun: 6, hygiene: 6 }, dur: 2.5, pose: P_SPIELEN, consume: true }, wert: 2, objType: BOMBE, stages: ALLE },
    [SCHAUMBAD]: { sprite: F_ITEM.schaumbad, draw: handFlasche, use: { ads: { hygiene: 8, fun: 4 }, dur: 2.5, pose: P_SPIELEN }, wert: 2, objType: SCHAUMBAD, stages: ALLE },
  };

  // ---------------------------------------------------------------------------
  // Posen
  function wechsel(t, hz) { return Math.floor(t * hz) % 2 ? ARME_10 : ARME_01; }
  const poses = {
    [P_PLANSCHEN]: {
      sitting: true, behind: true, face: 'happy',
      arms(t) { return wechsel(t, 4); },
      fx: { every: 1.1, run(S, c, o) {
        puff(S, o, X_TROPFEN, c.x, c.y - 8, 3, { vy: -30, g: 160, life: 0.8, floor: c.y });
        if (U.chance(0.4)) sfx(S_SPLASH, { at: o, volume: 0.6, pitch: U.rand(0.9, 1.1) });
      } },
    },
    [P_BADEN]: {
      behind: true, face: 'happy', draw: drawBaden, overlay: overlayBaden, box: boxBaden,
      sprite: badenBild, head: badKopf,                                  // HD: 41-figuren aus hd/figuren
      fx: { every: 1.6, run(S, c, o) {
        puff(S, o, 'bubble', o.x + 17, c.y - 8, 3, { spread: 12, vy: -12 });
        if (o.state.sprudel > jetzt(S)) puff(S, o, X_SPRUDEL, o.x + 17, c.y - 6, 2, { spread: 10, vy: -16, color: BOMBE_F[(o.state.farbe | 0) % 3] });
        if (U.chance(0.5)) sfx('bubbles', { at: o, volume: 0.6 });
        if (o.state.ente && U.chance(0.25)) sfx(S_DUCK, { at: o, volume: 0.5 });
      } },
    },
    [P_RUTSCHEN]: {
      sitting: true, face: 'happy',
      arms() { return ARME_11; },
      // rutscht vom Anfang der Plane bis vor das Polster, immer wieder
      anchor(S, c, o) {
        if (!o) return null;                                      // ohne Objekt (Kontaktbogen): Standardplatz
        const t = typ(o.type), w = t ? t.w : 44;
        const u = ((c.use && c.use.t > 0 ? c.use.t : S.time) * 0.5) % 1;
        ANKER.x = o.x + 4 + Math.round(u * (w - 14));
        ANKER.y = bodenY(o) - 2;
        return ANKER;
      },
      fx: { every: 1, run(S, c, o) {
        puff(S, o, X_TROPFEN, c.x - 4, c.y - 2, 3, { vy: -20, vx: -12, g: 160, life: 0.7, floor: c.y + 1 });
        if (U.chance(0.35)) sfx(S_SLIDE, { at: o, volume: 0.5, pitch: U.rand(0.9, 1.1) });
      } },
    },
    [P_RENNEN]: {
      face: 'happy',
      arms(t) { return wechsel(t, 4); },
      bob(t) { return -Math.round(Math.abs(Math.sin(t * 6)) * 2); },
      // rennt durch die Wasserbögen hin und her
      anchor(S, c, o) {
        if (!o) return null;
        const t = c.use && c.use.t > 0 ? c.use.t : S.time;
        ANKER.x = PS.Loc.of(o).clampX(o.level, o.x + 5 + Math.round(Math.sin(t * 1.6) * 16));
        ANKER.y = bodenY(o);
        return ANKER;
      },
      fx: { every: 1.3, run(S, c, o) {
        puff(S, o, X_TROPFEN, c.x, c.y - 26, 4, { spread: 6, vy: -10, g: 160, life: 0.9, floor: c.y });
        if (U.chance(0.4)) PS.Sim.say(c, 'excited', 2);
      } },
    },
    [P_DOESEN]: {
      sitting: true, face: 'sleep',
      arms() { return ARME_00; },
      fx: { every: 4, run(S, c) { if (U.chance(0.5)) puff(S, c, 'zzz', c.x + 4, c.y - 12, 1, { vx: 5, vy: -8, life: 2 }); } },
    },
    [P_SPIELEN]: {
      face: 'happy',
      arms(t) { return Math.floor(t * 3) % 2 ? ARME_11 : ARME_01; },
    },
    [P_SPRITZEN]: {
      face: 'happy',
      arms(t) { return Math.floor(t * 4) % 2 ? ARME_11 : ARME_00; },
      fx: { every: 0.7, run(S, c) {
        puff(S, c, X_TROPFEN, c.x + (c.dir || 1) * 6, c.y - 16, 3, { vx: (c.dir || 1) * 30, vy: -30, g: 160, life: 0.8, floor: c.y });
      } },
    },
    [P_FUELLEN]: {
      face: 'happy',
      arms(t) { return Math.floor(t * 3) % 2 ? ARME_11 : ARME_00; },
      fx: { every: 0.8, run(S, c) { puff(S, c, X_TROPFEN, c.x + 6, c.y - 10, 2, { vy: -10, g: 160, life: 0.6, floor: c.y }); } },
    },
  };

  const charLayers = [
    { id: N('mantel'), z: 'koerper', when: mantelAn, sprite: mantelBild, draw: drawMantel },
    { id: N('aermel'), z: 'arme', when: mantelAn, draw: drawAermel },
    { id: N('kopfschmuck'), z: 'ueber', when: kopfSchmuck, sprite: kopfschmuckBild, draw: drawKopfschmuck },
  ];

  const icons = {
    [I_TROPFEN]: { rows: ['...b...', '..bbb..', '..bbb..', '.bbwbb.', '.bbbbb.', '.bbbbb.', '..bbb..'],
      pal: { b: C.blue, w: '#d4f1ff' } },
  };

  // Partikel: HD-Bild p.wasserspass:<name> auf Halbpixel (Anker im Bild), sonst Rechtecke; Sprudel je Bombenfarbe
  const sprudelBild = (col) => { const i = BOMBE_F.indexOf(col); return F_SPRUDEL[i < 0 ? 0 : i]; };
  const particles = {
    [X_TROPFEN](A, p, x, y) { if (!bild(F_TROPFEN, px(p, x), py(p, y))) A.R(x, y, 1, 2, TROPF); },
    [X_SCHAUM](A, p, x, y) {
      if (!bild(F_SCHAUMFLOCKE, px(p, x), py(p, y))) { A.R(x - 1, y, 3, 2, SCHAUM); A.P(x, y + 1, SCHAUM_S); }
    },
    [X_SPRUDEL](A, p, x, y) {
      if (!bild(sprudelBild(p.color), px(p, x), py(p, y))) { A.R(x, y, 2, 2, p.color || ROSA); A.P(x, y, '#ffffff'); }
    },
  };

  // ---------------------------------------------------------------------------
  // Töne (03 §4: erzeugt, weich, kurz; Zufall nur über A.rnd)
  const sounds = {
    [S_SPLASH](A, c, d, t, p, v) {
      let end = A.N(c, d, t, { f: 1500 * p, f2: 480 * p, gl: 0.3, q: 0.8, a: 0.006, h: 0.02, r: 0.3, v: 0.7 * v });
      for (let i = 0; i < 3; i++) {
        end = Math.max(end, A.T(c, d, t + A.rnd(0.04, 0.25), { f: A.rnd(700, 1000) * p, f2: A.rnd(1300, 1700) * p, gl: 0.05, a: 0.003, r: 0.06, v: 0.1 * v }));
      }
      return end;
    },
    [S_FILL](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'lowpass', f: 900 * p, a: 0.15, h: 0.5, r: 0.4, v: 0.45 * v });
    },
    [S_SPRINKLER](A, c, d, t, p, v) {
      let end = A.N(c, d, t, { f: 2200 * p, q: 0.6, a: 0.05, h: 0.25, r: 0.3, v: 0.16 * v });
      for (let i = 0; i < 4; i++) end = Math.max(end, A.N(c, d, t + i * 0.13, { f: 2800 * p, q: 1.2, a: 0.004, r: 0.06, v: 0.3 * v }));
      return end;
    },
    [S_SLIDE](A, c, d, t, p, v) {
      A.N(c, d, t, { f: 600 * p, f2: 1600 * p, gl: 0.4, q: 0.9, a: 0.05, h: 0.1, r: 0.3, v: 0.4 * v });
      return A.T(c, d, t + 0.05, { w: 'triangle', f: 420 * p, f2: 820 * p, gl: 0.3, a: 0.01, r: 0.15, v: 0.14 * v });
    },
    [S_DUCK](A, c, d, t, p, v) {
      A.T(c, d, t, { w: 'triangle', f: 950 * p, f2: 1350 * p, gl: 0.06, a: 0.005, h: 0.05, r: 0.08, v: 0.24 * v, vib: [30, 50 * p] });
      return A.T(c, d, t + 0.17, { w: 'triangle', f: 1100 * p, f2: 800 * p, gl: 0.06, a: 0.005, h: 0.03, r: 0.08, v: 0.18 * v, vib: [30, 50 * p] });
    },
    [S_FIZZ](A, c, d, t, p, v) {
      let end = A.N(c, d, t, { f: 2500 * p, q: 0.7, a: 0.05, h: 0.4, r: 0.35, v: 0.12 * v });
      for (let i = 0; i < 9; i++) {
        const f = A.rnd(900, 1500) * p;
        end = Math.max(end, A.T(c, d, t + i * 0.07 + A.rnd(0, 0.03), { f, f2: f * 1.6, gl: 0.04, a: 0.003, r: 0.05, v: 0.12 * v }));
      }
      return end;
    },
    [S_FOAM](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 4; i++) {
        const f = A.rnd(280, 480) * p;
        end = Math.max(end, A.T(c, d, t + i * 0.11 + A.rnd(0, 0.04), { f, f2: f * 1.8, gl: 0.07, a: 0.005, r: 0.09, v: 0.3 * v }));
      }
      return end;
    },
    [S_FOLD](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'lowpass', f: 700 * p, a: 0.003, r: 0.06, v: 0.5 * v });
      A.T(c, d, t, { f: 220 * p, f2: 160 * p, gl: 0.05, a: 0.003, r: 0.08, v: 0.25 * v });
      return A.T(c, d, t + 0.11, { f: 260 * p, f2: 190 * p, gl: 0.05, a: 0.003, r: 0.08, v: 0.2 * v });
    },
    [S_SPIN](A, c, d, t, p, v) {
      return A.N(c, d, t, { f: 1200 * p, f2: 1800 * p, gl: 0.5, q: 2, a: 0.05, h: 0.3, r: 0.3, v: 0.3 * v, trem: [12, 0.5] });
    },
  };

  // ---------------------------------------------------------------------------
  // Aktionen (was Möbel nur über Bedürfnisse tun, regelt kern:objekt über use)
  const istLeeresBecken = (x) => x.type === BECKEN && !x.held && !(x.state.wasser >= 0.3);
  const istAusSprenger = (x) => x.type === SPRENGER && !x.held && !x.state.on;
  function kinderDa(ctx, c) {
    const list = ctx.chars || [];
    for (let i = 0; i < list.length; i++) {
      const st = PS.Life.stage(list[i]);
      if (list[i] !== c && (st === 'kind' || st === 'kleinkind')) return true;
    }
    return false;
  }
  // Wasserspielzeug draußen in der Nähe (Becken, Sprenger, Rutsche): dort darf gespritzt werden
  function wasserNah(S, c) {
    const objs = S.objects, loc = ortVon(c);
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if ((o.type === BECKEN || o.type === SPRENGER || o.type === RUTSCHE) && !o.held && ortVon(o) === loc &&
        o.level === c.level && Math.abs(o.x + breite(o) / 2 - c.x) < 80 && draussen(o)) return o;
    }
    return null;
  }
  function hingehen(S, c, plan, action) {
    const o = PS.Sim.findObj(S, plan.target);
    return !!o && !!PS.Sim.walkTo(S, c, o, { action, obj: o.id });
  }
  const actions = {
    // Miteinander-Rad (KW9) und selten von selbst im Sommer: zwei Figuren spritzen sich am Wasser nass
    [A_SPRITZEN]: {
      band: 'wunsch', stages: ALLE, cooldown: 180,
      ring: { icon: I_TROPFEN, on: 'char', minHerzen: 0, when(S, a, b) { return a !== b && !!wasserNah(S, a); } },
      plan(S, c, ctx) {
        const st = PS.Life.stage(c);
        if (ctx.dl < 0.5 || PS.Cal.season(S) !== 'sommer' || (st !== 'kind' && st !== 'teen') || !wasserNah(S, c)) return null;
        const list = ctx.chars || [];
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          if (b !== c && b.mode === 'idle' && b.level === c.level && Math.abs(b.x - c.x) < 40) return { score: 12, target: b.id };
        }
        return null;
      },
      run(S, a, plan) {
        const b = PS.Sim.findChar(S, plan.target), w = wasserNah(S, a);
        if (!b || b === a) return false;
        const obj = w ? w.id : null;   // fx der Pose läuft nur an einem Objekt (data.obj)
        if (!PS.Sim.busy(S, a, { dur: 3, pose: P_SPRITZEN, action: A_SPRITZEN, data: { mit: b.id, obj } })) return false;
        PS.Sim.busy(S, b, { dur: 3, pose: P_SPRITZEN, action: A_SPRITZEN, data: { mit: a.id, obj, zweiter: true } });
        a.dir = b.x >= a.x ? 1 : -1;
        b.dir = -a.dir;
        sfx(S_SPLASH, { at: a });
        sfx('giggle', { at: a, volume: 0.6 });
        puff(S, a, X_TROPFEN, (a.x + b.x) / 2, a.y - 16, 8, { spread: 8, vy: -40, g: 160, life: 0.9, floor: a.y });
        return true;
      },
      done(S, c, data, interrupted) {
        if (interrupted || !data || data.zweiter) return;
        const b = PS.Sim.findChar(S, data.mit);
        if (!b) return;
        PS.Life.bump(S, c, b, 1);
        freude(S, c, 'verspielt', 2);
        freude(S, b, 'verspielt', 2);
        puff(S, c, 'heart', (c.x + b.x) / 2, c.y - 28, 2, { vy: -14 });
      },
    },
    // Erwachsene füllen ein leeres Planschbecken auf
    [A_FUELLEN]: {
      band: 'routine', stages: GROSSE, cooldown: 60,
      plan(S, c, ctx) {
        if (ctx.dl < 0.5 || winterLeer(S)) return null;
        const o = ctx.nearest(c, istLeeresBecken, { free: false });
        return o ? { score: 35, target: o.id } : null;
      },
      run(S, c, plan) { return hingehen(S, c, plan, A_FUELLEN); },
      arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 2.5, pose: P_FUELLEN, action: A_FUELLEN, data: { obj: goal.obj } }); },
      done(S, c, data, interrupted) {
        const o = data && PS.Sim.findObj(S, data.obj);
        if (o && !interrupted) auffuellen(S, o);
      },
    },
    // An warmen Tagen drehen Erwachsene den Rasensprenger auf, wenn Kinder da sind
    [A_SPRENGEN]: {
      band: 'wunsch', stages: GROSSE, cooldown: 240,
      plan(S, c, ctx) {
        const w = PS.Env.weather(S), season = PS.Cal.season(S);
        if (ctx.dl < 0.5 || season === 'winter' || w === 'regen' || w === 'schnee' || !kinderDa(ctx, c)) return null;
        const o = ctx.nearest(c, istAusSprenger, { free: false });
        return o ? { score: season === 'sommer' ? 30 : 14, target: o.id } : null;
      },
      run(S, c, plan) { return hingehen(S, c, plan, A_SPRENGEN); },
      arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 1.5, pose: P_FUELLEN, action: A_SPRENGEN, data: { obj: goal.obj } }); },
      done(S, c, data, interrupted) {
        const o = data && PS.Sim.findObj(S, data.obj);
        if (o && !interrupted) einschalten(S, o, tune.sprengerSek * 3);
      },
    },
    // Wer ein Badeding in der Hand hat, will damit in die Wanne
    [A_BADESPASS]: {
      band: 'wunsch', stages: KINDER, cooldown: 90,
      plan(S, c, ctx) {
        if (!istDing(c.item)) return null;
        const o = ctx.nearest(c, istWanne, { free: true });
        return o ? { score: 45, target: o.id } : null;
      },
      run(S, c, plan) { return hingehen(S, c, plan, A_BADESPASS); },
      arrive(S, c, goal) {
        const o = PS.Sim.findObj(S, goal.obj);
        if (!istWanne(o)) return;
        if (istDing(c.item)) ausDerHand(S, o, c);
        (PS.Sim.use || PS.Sim.Cmd.use)(S, c, o);   // K9: ohne Kind-Befehl, sobald der Kern es kann
      },
    },
  };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2,
    title: 'Planschen & Schaumbad',
    requires: ['grundhaus'], optional: ['wetter'], canDisable: true,
    types, items, poses, charLayers, particles, icons, sounds, actions, tune,

    // Nur dieses Pack ersetzt die Badewanne (01 §4). Im Garten gibt es keinen festen Platz (Belegungsplan).
    placements: [{ replace: 'badewanne', type: WANNE }],

    on: {
      // Wer das Zuhause (die Ortsgruppe) verlässt, zieht sich an: kein Bademantel und kein Turban unterwegs
      travelStart(e) {
        if (!e.e || !e.to || gruppe(e.from) === gruppe(e.to)) return;
        anziehen(e.e);
      },
      // Im Winter sind Becken draußen leer (Elternschalter)
      dayStart(e) {
        if (!winterLeer(e.S)) return;
        for (const o of e.S.objects) if (o.type === BECKEN && draussen(o)) o.state.wasser = 0;
      },
      // Regen füllt Becken draußen, der Rasensprenger hat Pause
      weatherChange(e) {
        const S = e.S;
        if (e.weather !== 'regen') return;
        for (const o of S.objects) {
          if (o.held || !draussen(o)) continue;
          if (o.type === BECKEN && !winterLeer(S)) o.state.wasser = 1;
          else if (o.type === SPRENGER && o.state.on && !besetzt(o)) o.state.on = false;
        }
      },
      // Badeding aus der Hand benutzt: in der Wanne hinein, sonst quietschen, sprudeln, Schaumfrisur
      itemUsed(e) {
        const S = e.S, c = e.c;
        if (!c || !istDing(e.item)) return;
        const w = wanneVon(S, c);
        if (w) {
          if (!e.consumed && c.item === e.item) ausDerHand(S, w, c);
          else inWanne(S, w, e.item, c);
        } else dingBenutzt(S, c, e.item);
      },
      // Ding auf die Wanne gezogen: hinein (die Flasche bleibt daneben stehen)
      objectMoved(e) {
        const S = e.S, o = e.o;
        if (!o || o.held || !istDing(o.type)) return;
        const w = ueberWanne(S, o);
        if (!w || !inWanne(S, w, o.type, null)) return;
        if (o.type === SCHAUMBAD) {
          const W = PS.Loc.of(o).width;
          let x = w.x + breite(w) + 2;
          if (x + breite(o) > W) x = w.x - breite(o) - 2;
          x = U.clamp(x, 0, W - breite(o));
          if (PS.World.moveObject) PS.World.moveObject(S, o.id, { loc: o.loc, level: o.level, x });   // K7, sobald da
          else o.x = x;
        } else PS.World.removeObject(S, o.id);
      },
    },

    // 1× je Spielsekunde: Bademantel und Schaumfrisur laufen ab
    tickSlow(S) {
      for (const c of S.chars) {
        const e = c.ext && c.ext[ID];
        if (!e) continue;
        if (e.mantel > 0) e.mantel--;
        if (e.schaum > 0) e.schaum--;
        if (e.turbanAb && !(e.mantel > 0)) delete e.turbanAb;
      }
      let raus = null;                                 // dinge-4: Enten nach dem Bad heraus (erst sammeln, dann
      for (let i = 0; i < S.objects.length; i++) {     // aufstellen: addObject verändert S.objects)
        const o = S.objects[i];
        if (o.type === WANNE && o.state && o.state.ente > 0 && !o.state.on) (raus || (raus = [])).push(o);
      }
      if (raus) for (const o of raus) entenRaus(S, o);
    },
    newGame(S) { daten(S); },
    added(S) { daten(S); },
    loaded(S) {
      daten(S);
      for (const c of S.chars) figSaeubern(c);
    },

    ui: { settings: { winterLeer: { label: 'Planschbecken im Winter leer', type: 'toggle', default: true } } },

    save: { sanitize(d) { return sanitize(d); } },

    api: {
      auffuellen, einschalten, inWanne, bademantel,
      /** Turban und Schaumfrisur ab (eine andere Kopfbedeckung kommt), der Bademantel bleibt. @returns {boolean} */
      kopfAb,
      /** Schaumfrisur der Figur (0 Turm, 1 Hörnchen, 2 Krone, 3 Wolke) */
      frisur(c) { const e = figLesen(c); return e ? (e.frisur | 0) % 4 : 0; },
    },
  });
})(globalThis.PS = globalThis.PS || {});
