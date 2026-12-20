// Pack „Spielzeug: Eisenbahn, Murmelbahn, Teeparty“ (spielzeug, Welle 4, ohne eigenen Block in plan/01).
//
// Entwurf (nach plan/01 §1/§2, vergleichbar mit Block 22 kleinkind und 31 basteln):
//   Ein Pack voller Spielsachen für die Kind-Figuren. Kein neuer Ort und kein fester Platz im Zuhause: Alles
//   kommt über die Möbelkiste (catalog, Reiter 'spielen'; Belegungsplan Teil 2). Jedes Ding hat ein tap ohne Figur,
//   ein use mit Figur (ads: Spaß) und reagiert beim erneuten Antippen anders (Durchwechseln).
//
//   | Ding               | Aussehen                         | Tippen (ohne Figur)                  | Mit Figur                    |
//   |--------------------|----------------------------------|--------------------------------------|------------------------------|
//   | eisenbahn 40×14    | Holzschienen-Oval, Tunnelhügel,  | Zug fährt eine Runde, „tut-tut“,     | auf dem Boden Zug schieben   |
//   |                    | Lok + 2 Wagen                    | fährt er schon: Ladung wechselt      | (Dampfwölkchen, Tschu-tschu) |
//   | murmelbahn 20×30   | Holzturm mit 4 bunten Rampen,    | eine Murmel rollt im Zickzack hinab, | Murmeln einwerfen (lernen)   |
//   |                    | Trichter, Glöckchen              | klackert, „ding“ am Glöckchen        |                              |
//   | teetisch 32×12     | Tischchen mit Decke, Kanne,      | reihum: Kanne gießt / Teddy winkt /  | hinter dem Tisch sitzen,     |
//   |                    | Tassen, Teddy und Hase           | Hase hüpft                           | Tee „trinken“                |
//   | puppenwagen 16×16  | Wagen mit Verdeck, Kuscheltier   | schaukelt, Kuscheltier wechselt      | Wagen wiegen (Herzen)        |
//   | kreisel 10×10      | bunter Brummkreisel              | dreht sich 6 s, eiert, kippt um;     | Kreisel andrehen             |
//   |                    |                                  | dreht er schon: neue Farben          |                              |
//   | bagger 24×12       | gelber Spielzeugbagger + Haufen  | gräbt, hebt, kippt; Haufen wächst,   | Bagger steuern               |
//   |                    |                                  | beim 4. Mal wird er glattgestrichen  |                              |
//   | rakete 20×32       | Pappkarton-Rakete in 5 Stufen    | ein Bauschritt mehr; fertig: Abflug  | bauen (basteln), fertig:     |
//   |                    | (Pappe, Karton, Spitze, Flossen, | zum Schein (wackelt, Wölkchen,       | Countdown-Spiel mit Abflug   |
//   |                    | Bullauge)                        | Sterne), Muster wechselt             |                              |
//   | kuscheltier 10×10  | Teddy mit Schleife (Ding)        | hüpft, quietscht, Schleife wechselt  | knuddeln; auf eine Figur     |
//   |                    |                                  |                                      | ziehen = Hand-Ding 'teddy'   |
//
//   Eigene Aktionen (Handlungen ohne passendes Benutzen, 02 §4.7):
//   - spielzeug:spazieren: Ein Kind holt den Puppenwagen, schiebt ihn ein Stück durchs Zimmer oder den Garten
//     (der Wagen fährt vor der Figur her, type.tick) und wiegt ihn am Ziel.
//   - spielzeug:teeparty: Ein Kind lädt eine andere Figur an den Teetisch ein; wer zuerst sitzt, wartet auf den
//     Gast; sitzen beide, „trinken“ sie Tee: Herzen, Freundschaft +2, Ereignis. Auch im Miteinander-Rad (ring,
//     Symbol Tasse, nur wenn ein Teetisch im Ort steht).
//   Die Möbel selbst wählen die Figuren über kern:objekt (ads + appeal: Kinder bevorzugt).
//   Bagger im Sandkasten: Benutzt eine Figur den Sandkasten (Tag 'sandkasten'), baggert ein Bagger darin mit.
//   Kindgerecht: kein Feuer (die Rakete fliegt nur zum Schein: Wölkchen und Sterne, keine Flammen), kein Text,
//   keine Ziffern, nichts geht kaputt oder verloren, keine scharfen Werkzeuge (Klebeband statt Schere).
//   Abgrenzung zu basteln: dessen Pappkarton verwandelt sich auf Tippen; hier wird die Rakete Schritt für
//   Schritt gebaut und dann zum Schein gestartet.
//
// Bietet: Ereignisse 'spielzeug:abflug' {S, o, c}, 'spielzeug:raketeFertig' {S, o, c}, 'spielzeug:murmelDing'
//   {S, o}, 'spielzeug:teeparty' {S, a: Gastgeber, b: Gast}; api: zugFahren(S, o, sek), zugPos(S, o), murmel(S, o),
//   raketeBauen(S, o, c), abflug(S, o, c), kreiseln(S, o), baggern(S, o), teeGiessen(S, o), wagenWiegen(S, o),
//   istSpielzeug(o), TYPEN.
// Nutzt: objectUseStart (Sandkasten), PS.Sim.walkTo/busy/puff/sfx/say/isVisible/findObj/findChar, PS.Loc.of/locId,
//   PS.World.hasTag, PS.World.moveObject (K7: der Puppenwagen fährt nur darüber, objectMoved mit reason
//   'spielzeug:schieben'),
//   PS.Life.stage/bump, PS.Feelings.cause (gefuehle, optional), PS.Skills.level (charakter, optional: ab 3
//   Sternen „basteln“ baut die Figur doppelt so schnell), Tag skill:lernen/basteln über type.skill, ring
//   (miteinander, optional), catalog.price (geld/einrichten, optional; mit Geld „aus“ gratis).
// Daten: o.state mit persist (Zug: p0, fracht; Murmelbahn: farbe; Teetisch: wahl; Wagen: kuschel, hl;
//   Kreisel: farbe; Bagger: haufen; Rakete: stufe, arbeit, muster; Kuscheltier: schleife).
//   Laufende Animationen (Startzeiten in S.time) werden nicht gespeichert. S.ext.spielzeug = { murmeln,
//   starts, partys, spaziergaenge } (Zähler, nur für Ereignisse und Eltern).
// Kern-Wünsche: keine offenen. Die beiden busy der Aktionen nennen ihr Objekt (data.obj); Kuscheln mit dem
//   Hand-Teddy (busy ohne Objekt) bekommt seine Herzen über fx.noObj (Kern-Rest, K17 Nr. 1).
// Stil: Farben aus PS.C bzw. einmal beim Laden gemischt, Umriss über C.ink, höchstens ≈ 60 Rechtecke je Ding.
// Stand HD (plan/04 H2 Teil 2): Grafik in 26-spielzeug/art/spielzeug.* (Generator art-src/spielzeug.mjs, dort die
//   Liste Frame → Zustand). Jeder Typ hat sprite(o, S, night) → Frame-Name; Bewegtes zeichnet overlay mit A.spr:
//   Eisenbahn (Schienen-Bild, Lok/Wagen an zugStelle, Tunnelhügel darüber; in Ruhe bei p = 0 ohne Fracht das
//   Gesamtbild), Murmelbahn (rollende Murmeln p.spielzeug:murmel.<farbe>), Bagger (Haufen ist das Grundbild, der
//   Bagger liegt darüber). Puppenwagen mit Griff links (s.hl) und Rakete im Abflug geben Spiegeln bzw. Versatz
//   über type.spriteOpts an (flip bzw. dx/dy, hd-int); sprite liefert immer einen Frame-Namen. Posen-Overlays,
//   Hand-Teddy und Partikel nehmen ihre Frames über A.spr; fehlt ein Bild (Bau ohne Grafik), zeichnet der alte
//   Code. Alle alten draw-Funktionen bleiben bis H3 als Rückfall.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const Art = PS.Art, R = Art.R, P = Art.P;
  const ID = 'spielzeug';
  const N = (k) => ID + ':' + k;

  // ---------------------------------------------------------------------------
  // Namen
  const T_ZUG = N('eisenbahn'), T_MURMEL = N('murmelbahn'), T_TEE = N('teetisch'), T_WAGEN = N('puppenwagen');
  const T_KREISEL = N('kreisel'), T_BAGGER = N('bagger'), T_RAKETE = N('rakete'), T_KUSCHEL = N('kuscheltier');
  const TYPEN = [T_ZUG, T_MURMEL, T_TEE, T_WAGEN, T_KREISEL, T_BAGGER, T_RAKETE, T_KUSCHEL];
  const I_TEDDY = N('teddy');
  const P_ZUG = N('zugspielen'), P_MURMEL = N('murmeln'), P_TEE = N('tee'), P_WIEGEN = N('wiegen');
  const P_KREISEL = N('kreiseln'), P_BAGGER = N('baggern'), P_RAKETE = N('raketenspiel'), P_KUSCHELN = N('kuscheln');
  const A_SPAZ = N('spazieren'), A_TEE = N('teeparty');
  const SCHIEBEN = N('schieben');   // reason von objectMoved, wenn der Puppenwagen vor seiner Figur herfährt
  const PT_MURMEL = N('murmel'), PT_PAPPE = N('pappe'), PT_WOLKE = N('woelkchen');
  const IC_TASSE = N('tasse');
  // Töne (englisch, thema_ding, 03 §4.3)
  const S_TOOT = N('train_toot'), S_CHUG = N('train_chug'), S_CLACK = N('marble_clack'), S_DING = N('marble_ding');
  const S_POUR = N('tea_pour'), S_CLINK = N('tea_clink'), S_SQUEAK = N('pram_squeak'), S_LULLABY = N('pram_lullaby');
  const S_SPIN = N('top_spin'), S_DIGGER = N('digger_scoop'), S_TAPE = N('box_tape'), S_WHOOSH = N('rocket_whoosh');
  const S_TEDDY = N('teddy_squeak');

  const tune = {
    spazScore: 22, teeScore: 20, spazFun: 18, teeFun: 15, wegMin: 46, wegMax: 96,
    zugRunde: 8, kreiselDauer: 6,
  };

  // Lebensphasen
  const stage = (c) => PS.Life.stage(c);
  const KINDER = ['kleinkind', 'kind', 'teen'];
  const istKind = (c) => { const s = stage(c); return s === 'kleinkind' || s === 'kind'; };
  // Kinder lieben Spielzeug, Teens etwas, Erwachsene spielen selten allein
  function kinderReiz(S, c) {
    const s = stage(c);
    return s === 'kleinkind' || s === 'kind' ? 1.5 : s === 'teen' ? 0.9 : 0.45;
  }

  // ---------------------------------------------------------------------------
  // Farben (einmal berechnet, nicht pro Bild)
  const INK = C.ink;
  const HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_L = C.woodLight, HOLZ_H = U.mix(C.woodLight, C.white, 0.45);
  const HUEGEL = C.green, HUEGEL_L = U.mix(C.green, C.white, 0.35), HUEGEL_D = U.mix(C.green, INK, 0.25);
  const TUNNEL = U.mix(INK, C.inkSoft, 0.4), STEIN = C.stone;
  const LOK = C.red, LOK_L = U.mix(C.red, C.white, 0.4), WAGEN_F = [C.blue, C.yellow];
  const GLAS = C.glass, GLAS_N = C.glassNight;
  const MURMEL = [C.red, C.blue, C.yellow, C.green, C.purple, C.pink, C.orange];
  const RAMPE = [C.red, C.yellow, C.blue, C.green];
  const RAMPE_L = RAMPE.map((c) => U.mix(c, C.white, 0.45));
  const GLOCKE = C.yellow, GLOCKE_D = U.mix(C.yellow, C.orange, 0.6);
  const TUCH = U.mix(C.pink, C.white, 0.6), TUCH_L = U.mix(C.pink, C.white, 0.85), TUPF = C.pink;
  const KANNE = C.teal, KANNE_L = U.mix(C.teal, C.white, 0.45), TEE = U.mix(C.orange, C.brown, 0.5);
  const TASSE = C.white;
  const BAER = C.brown, BAER_L = U.mix(C.brown, C.white, 0.4);
  const HASE = U.mix(C.greyLight, C.white, 0.55), HASE_R = C.pink;
  const ELEFANT = C.grey, ELEFANT_L = U.mix(C.grey, C.white, 0.4);
  const WAGEN = C.teal, WAGEN_L = U.mix(C.teal, C.white, 0.35), WAGEN_D = U.mix(C.teal, INK, 0.25);
  const VERDECK = C.purple, VERDECK_D = U.mix(C.purple, INK, 0.25), VERDECK_L = U.mix(C.purple, C.white, 0.4);
  const RAD = C.greyLight;
  const KREISEL_P = [[C.red, C.yellow, C.blue], [C.green, C.pink, C.orange], [C.purple, C.teal, C.yellow], [C.blue, C.white, C.red]];
  const GELB = C.yellow, GELB_L = U.mix(C.yellow, C.white, 0.45), GELB_D = U.mix(C.yellow, C.orange, 0.55);
  const ARM = C.orange, ARM_D = U.mix(C.orange, INK, 0.25), KETTE = C.greyDark;
  const SAND = '#e8c77f', SAND_L = U.mix(SAND, C.white, 0.35), SAND_D = U.mix(SAND, INK, 0.2);
  const KARTON = U.mix(C.wood, C.white, 0.3), KARTON_L = U.mix(KARTON, C.white, 0.35), KARTON_D = U.mix(KARTON, INK, 0.25);
  const KLEBE = U.mix(C.greyLight, C.white, 0.3);
  const KEGEL = C.red, KEGEL_L = U.mix(C.red, C.white, 0.35), FLOSSE = C.blue, FLOSSE_L = U.mix(C.blue, C.white, 0.4);
  const SCHLEIFE = [C.red, C.blue, C.yellow, C.pink];
  const WOLKE = U.mix(C.greyLight, C.white, 0.6);

  // Arm-Stellungen ohne Allokation in heißen Pfaden: [links, rechts], 0 unten, 1 hoch
  const A00 = [0, 0], A11 = [1, 1], A10 = [1, 0], A01 = [0, 1];
  const beat = (t, f) => Math.floor(t * f) % 2;

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §2.3, §5): Frame-Namen einmal beim Laden gebaut, im Bildpfad keine Zeichenketten
  const n6 = (b) => [0, 1, 2, 3, 4, 5].map((i) => b + '.' + i);
  const F_ZUG_RUHE = T_ZUG, F_SCHIENEN = T_ZUG + '.schienen', F_HUEGEL = T_ZUG + '.huegel', F_LOK = T_ZUG + '.lok';
  const F_WAGEN_BLAU = T_ZUG + '.wagen.blau';
  const F_WAGEN_GELB = ['leer', 'holz', 'teddy', 'ball'].map((f) => T_ZUG + '.wagen.gelb.' + f);   // s.fracht 0..3
  const F_KLINGT = [T_MURMEL + '.klingt.0', T_MURMEL + '.klingt.2'];                             // Glöckchen +1 / −1
  const F_GIESSEN = [T_TEE + '.giessen.0', T_TEE + '.giessen.1'];                                // Strahl kurz / lang
  const F_WINKEN = [T_TEE + '.winken.0', T_TEE + '.winken.1'];                                   // Arm oben / unten
  const F_HUEPFEN = [T_TEE + '.huepfen.0', T_TEE + '.huepfen.1', T_TEE + '.huepfen.2'];          // Hase 1..3 px hoch
  const F_WAGEN = ['teddy', 'hase', 'elefant'].map((k) => {                                      // s.kuschel 0..2
    const b = T_WAGEN + '.' + k;
    return { ruhe: b, sch: [b + '.schaukeln.0', b + '.schaukeln.2'], hopp: [b + '.hopp.0', b + '.hopp.1', b + '.hopp.2'] };
  });
  const F_KREISEL = [0, 1, 2, 3].map((f) => {                                                     // s.farbe 0..3
    const b = T_KREISEL + '.farbe' + f;
    return { liegt: b + '.liegt', dreht: n6(b + '.dreht'), eiert: n6(b + '.eiert') };
  });
  const F_BAGGER = ['', '.nacht'].map((n) => ({
    ruhe: T_BAGGER + n, graben: T_BAGGER + '.graben' + n, tragen: T_BAGGER + '.tragen' + n,
    kippen: [T_BAGGER + '.kippen' + n + '.0', T_BAGGER + '.kippen' + n + '.1'],
  }));
  const F_HAUFEN = ['klein', 'mittel', 'gross'].map((k) => T_BAGGER + '.haufen.' + k);           // Haufen 1..3
  const F_RAKETE_RUHE = T_RAKETE;                                                                // fertig, Muster 0
  const F_RAKETE_STUFE = ['pappe', 'karton', 'spitze', 'flossen'].map((k) => T_RAKETE + '.' + k); // Stufe 0..3
  const F_RAKETE_FERTIG = ['', '.nacht']                                                         // muster 0..2
    .map((n) => ['sterne', 'streifen', 'punkte'].map((m) => T_RAKETE + '.fertig.' + m + n));
  const F_KUSCHEL = ['rot', 'blau', 'gelb', 'rosa'].map((k) => {                                 // s.schleife 0..3
    const b = T_KUSCHEL + '.' + k;
    return { ruhe: b, hopp: [b + '.huepft.0', b + '.huepft.1', b + '.huepft.2'] };
  });
  // Hand-Ding, Posen-Overlays, Partikel: Anker-Slice (Pivot) = Handpunkt bzw. bisherige Ecke oben links
  const F_ITEM_TEDDY = 'item.' + I_TEDDY;
  const F_POSE_MURMEL = 'pose.' + P_MURMEL + '.over', F_POSE_TEE = 'pose.' + P_TEE + '.over';
  const F_POSE_RAKETE = 'pose.' + P_RAKETE + '.over';
  const F_P_MURMEL = [0, 1, 2, 3, 4, 5, 6].map((i) => 'p.' + PT_MURMEL + '.' + i);                // Farbe MURMEL[i]
  const F_P_PAPPE = ['p.' + PT_PAPPE + '.0', 'p.' + PT_PAPPE + '.1'], F_P_WOLKE = 'p.' + PT_WOLKE;
  // Bild zeichnen, falls seine Seite da ist (sonst false: der alte Code zeichnet). bildU: Anker unten links im
  // eigenen Rechteck (Spiegeln bleibt darin), bildP: Anker-Slice des Frames.
  const bildDa = (n) => !!PS.Sprites && PS.Sprites.drawable(n);
  const bildU = (n, x, y, flip) => bildDa(n) && Art.spr(n, x, y, flip, 'unten');
  const bildP = (n, x, y) => bildDa(n) && Art.spr(n, x, y, false);

  // ---------------------------------------------------------------------------
  // Hilfen
  // Ort eines Dings oder einer Figur
  const loc = (e) => PS.Loc.locId(e);
  function zaehle(S, k) { const d = S.ext[ID]; d[k] = Math.min(1e6, (d[k] || 0) + 1); return d[k]; }

  function rect(o) {
    const L = PS.Loc.of(o), r = L.objRect(o);
    return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + r.w / 2, floor: L.floorY(o.level) };
  }
  const sfx = (name, o, opts) => PS.Sim.sfx(name, Object.assign({ at: o }, opts || {}));
  const puff = (S, o, kind, x, y, n, opts) => PS.Sim.puff(S, loc(o), kind, x, y, n, opts);
  const cause = (S, c, art, staerke) => { if (c) PS.Feelings.cause(S, c, art, { staerke, quelle: ID }); };
  function freude(S, c, dur) {
    if (!c) return;
    c.emote = { kind: 'happy', t: 0, dur: dur || 1 };
  }
  const findObj = (S, id) => PS.Sim.findObj(S, id), findChar = (S, id) => PS.Sim.findChar(S, id);
  const istSpielzeug = (o) => !!o && TYPEN.indexOf(o.type) >= 0;

  // ---------------------------------------------------------------------------
  // Eisenbahn: Position aus Zustand und S.time (rein, ohne Tick), p ∈ [0, 1) eine Runde
  //   A vorne nach rechts · B Kurve im Tunnel (unsichtbar) · C hinten nach links · D Kurve links
  const ZUG_V = 0.125, PA = 0.40, PB = 0.55, PC = 0.90, ABSTAND = 0.11;
  const ZP = { x: 0, y: 0, d: 1, sicht: true };
  function zugPosS(t, s) {   // s ohne Startwerte (Kontaktbogen): steht bei 0
    const run = Math.max(0, Math.min(t, s.bis || 0) - (s.t0 || 0));
    const p = (s.p0 || 0) + run * ZUG_V;
    return p - Math.floor(p);
  }
  const zugPos = (S, o) => zugPosS(S.time, o.state);
  function zugStelle(p) {
    p -= Math.floor(p);
    if (p < PA) { ZP.x = 3 + (p / PA) * 25; ZP.y = 13; ZP.d = 1; ZP.sicht = true; }
    else if (p < PB) { ZP.x = 28; ZP.y = 13; ZP.d = 1; ZP.sicht = false; }
    else if (p < PC) { ZP.x = 27 - ((p - PB) / (PC - PB)) * 25; ZP.y = 7; ZP.d = -1; ZP.sicht = true; }
    else { const f = (p - PC) / (1 - PC); ZP.x = 2; ZP.y = 7 + Math.round(f * 6); ZP.d = f < 0.5 ? -1 : 1; ZP.sicht = true; }
    return ZP;
  }
  // Zug fahren lassen (sek Sekunden ab jetzt; fährt er schon, verlängert sich die Fahrt)
  function zugFahren(S, o, sek) {
    const s = o.state;
    s.p0 = zugPos(S, o);
    s.t0 = S.time;
    s.bis = Math.max(s.bis > S.time ? s.bis : 0, S.time + (sek || tune.zugRunde));
    return true;
  }
  function zugTut(S, o) {
    const s = o.state;
    sfx(S_TOOT, o, { pitch: U.rand(0.95, 1.05) });
    const z = zugStelle(zugPos(S, o)), r = rect(o);
    if (z.sicht) puff(S, o, 'steam', r.x + Math.round(z.x) + (z.d > 0 ? 5 : 1), r.y + z.y - 9, 2, { vy: -14, life: 1.2, spread: 1 });
    s.wiggle = Math.max(s.wiggle || 0, 0.2);
  }
  function zugTap(S, o) {
    const s = o.state;
    if (S.time < s.bis) {                      // fährt schon: Ladung wechseln (Durchwechseln)
      s.fracht = ((s.fracht || 0) + 1) % 4;
      const r = rect(o);
      puff(S, o, 'sparkle', r.cx, r.y + 4, 3, { spread: 8 });
    }
    zugFahren(S, o, tune.zugRunde);
    zugTut(S, o);
    return true;
  }
  // Toot beim Herauskommen aus dem Tunnel (je Objekt und Tick, ohne Allokation); S.time ist echte Zeit → rdt
  function zugTick(S, o, gdt, dt) {
    const s = o.state;
    if (!(S.time < s.bis + dt)) return;
    const p1 = zugPosS(S.time - dt, s), p2 = zugPosS(S.time, s);
    const raus = p1 <= p2 ? p1 < PB && p2 >= PB : p1 < PB || p2 >= PB;
    if (raus && p1 !== p2 && PS.Sim.isVisible(S, loc(o))) PS.Sim.sfx(S_TOOT, { at: o, volume: 0.6 });
  }

  function lok(xl, yb, d) {
    // 7 breit; Führerhaus hinten, Schornstein vorne (d = Fahrtrichtung)
    R(xl, yb - 5, 7, 4, INK);
    R(xl + 1, yb - 4, 5, 2, LOK);
    R(xl + 1, yb - 4, 5, 1, LOK_L);
    const kab = d > 0 ? xl : xl + 3, sch = d > 0 ? xl + 5 : xl + 1;
    R(kab, yb - 8, 4, 4, INK);
    R(kab + 1, yb - 7, 2, 2, LOK);
    P(kab + (d > 0 ? 2 : 1), yb - 7, GLAS);
    R(sch, yb - 7, 1, 2, INK);
    R(xl + 1, yb - 1, 2, 1, INK);
    R(xl + 4, yb - 1, 2, 1, INK);
  }
  function wagen(xl, yb, col, fracht) {
    R(xl, yb - 4, 5, 3, INK);
    R(xl + 1, yb - 3, 3, 1, col);
    P(xl + 1, yb - 1, INK);
    P(xl + 3, yb - 1, INK);
    if (fracht === 1) R(xl + 1, yb - 5, 3, 1, HOLZ_D);                                  // Holzstämme
    else if (fracht === 2) { R(xl + 1, yb - 6, 3, 2, BAER); P(xl + 2, yb - 5, BAER_L); }   // Teddy fährt mit
    else if (fracht === 3) { R(xl + 1, yb - 6, 2, 2, C.red); P(xl + 1, yb - 6, C.white); } // Ball
  }

  function zugDraw(x, y, w, h, s, S) {
    // Schienen hinten und vorne, Kurve links
    R(x + 4, y + 6, 26, 2, HOLZ);
    R(x + 4, y + 6, 26, 1, HOLZ_H);
    R(x + 4, y + 12, 26, 2, HOLZ);
    R(x + 4, y + 12, 26, 1, HOLZ_H);
    R(x + 1, y + 7, 3, 6, HOLZ);
    R(x + 2, y + 6, 2, 1, HOLZ);
    R(x + 2, y + 13, 2, 1, HOLZ);
    R(x + 1, y + 8, 1, 4, HOLZ_H);
    // Zug: Lok und zwei Wagen, hintereinander auf der Strecke
    const p = zugPosS(S.time, s), fr = s.fracht || 0;
    for (let i = 2; i >= 0; i--) {
      const z = zugStelle(p - i * ABSTAND);
      if (!z.sicht) continue;
      const xl = x + Math.round(z.x), yb = y + z.y;
      if (i === 0) lok(xl, yb, z.d);
      else wagen(xl + (z.d > 0 ? 1 : 0), yb, WAGEN_F[i - 1], i === 2 ? fr : 0);
    }
    // Tunnelhügel (verdeckt, was hineinfährt)
    R(x + 27, y, 10, 2, INK);
    R(x + 25, y + 2, 14, 2, INK);
    R(x + 24, y + 4, 16, 10, INK);
    R(x + 28, y + 1, 8, 1, HUEGEL);
    R(x + 26, y + 2, 12, 2, HUEGEL);
    R(x + 25, y + 4, 14, 10, HUEGEL);
    R(x + 28, y + 1, 3, 1, HUEGEL_L);
    R(x + 26, y + 3, 3, 1, HUEGEL_L);
    R(x + 36, y + 4, 3, 10, HUEGEL_D);
    // Tunnelöffnung vorne mit Steinkante
    R(x + 26, y + 9, 5, 5, TUNNEL);
    R(x + 27, y + 8, 3, 1, TUNNEL);
    P(x + 26, y + 8, STEIN);
    P(x + 30, y + 8, STEIN);
    R(x + 25, y + 9, 1, 5, STEIN);
    R(x + 31, y + 9, 1, 5, STEIN);
    // Blümchen auf dem Hügel
    P(x + 33, y + 2, C.pink);
    P(x + 34, y + 6, C.yellow);
  }
  // HD: in Ruhe bei p = 0 ohne Fracht das Gesamtbild (Katalog), sonst Schienen als Grundbild und zugOverlay
  const zugGanz = (s, S) => !s.fracht && zugPosS(S.time, s) === 0;
  function zugBild(o, S) { return zugGanz(o.state, S) ? F_ZUG_RUHE : F_SCHIENEN; }
  // Lok und Wagen an zugStelle (Halbpixel, die Lok gespiegelt bei Fahrt nach links), der Hügel verdeckt den Tunnel
  function zugOverlay(x, y, w, h, s, S) {
    if (zugGanz(s, S)) return;
    const p = zugPosS(S.time, s), fr = (s.fracht || 0) % F_WAGEN_GELB.length;
    for (let i = 2; i >= 0; i--) {
      const z = zugStelle(p - i * ABSTAND);
      if (!z.sicht) continue;
      const xl = x + z.x, yb = y + z.y;
      if (i === 0) Art.spr(F_LOK, xl, yb, z.d < 0, 'unten');
      else Art.spr(i === 2 ? F_WAGEN_GELB[fr] : F_WAGEN_BLAU, xl + (z.d > 0 ? 1 : 0), yb, false, 'unten');
    }
    Art.spr(F_HUEGEL, x, y + h, false, 'unten');
  }

  // ---------------------------------------------------------------------------
  // Murmelbahn: Murmeln rollen im Zickzack; Bahn aus Schlüsselbildern [t, dx, dy] (Murmel oben links)
  const MK = [
    0, 4, 1, 0.2, 4, 3, 0.75, 14, 4, 0.9, 14, 8, 1.45, 4, 9, 1.6, 4, 13, 2.15, 14, 14, 2.3, 14, 18,
    2.85, 4, 19, 3.0, 4, 24, 3.4, 13, 24,
  ];
  const MK_N = MK.length / 3, MURMEL_D = MK[MK.length - 3];
  const MP = { x: 0, y: 0 };
  function murmelStelle(a) {
    if (a <= 0) { MP.x = MK[1]; MP.y = MK[2]; return MP; }
    for (let i = 1; i < MK_N; i++) {
      const t1 = MK[i * 3];
      if (a <= t1) {
        const t0 = MK[i * 3 - 3], f = (a - t0) / (t1 - t0);
        MP.x = MK[i * 3 - 2] + (MK[i * 3 + 1] - MK[i * 3 - 2]) * f;
        MP.y = MK[i * 3 - 1] + (MK[i * 3 + 2] - MK[i * 3 - 1]) * f;
        return MP;
      }
    }
    MP.x = MK[MK.length - 2]; MP.y = MK[MK.length - 1];
    return MP;
  }
  const rollt = (S, k) => k >= 0 && S.time - k < MURMEL_D;
  // Murmel einwerfen; false = alle drei Plätze rollen gerade
  function murmel(S, o) {
    const s = o.state, r = rect(o);
    let slot = -1;
    if (!rollt(S, s.k0)) slot = 0; else if (!rollt(S, s.k1)) slot = 1; else if (!rollt(S, s.k2)) slot = 2;
    if (slot < 0) { s.wiggle = 0.6; sfx('tap', o); return false; }
    s.farbe = ((s.farbe || 0) + 1) % MURMEL.length;
    if (slot === 0) { s.k0 = S.time; s.c0 = s.farbe; } else if (slot === 1) { s.k1 = S.time; s.c1 = s.farbe; } else { s.k2 = S.time; s.c2 = s.farbe; }
    sfx(S_CLACK, o, { pitch: U.rand(1.05, 1.2) });
    puff(S, o, 'sparkle', r.x + 5, r.y + 1, 2, { spread: 2, color: MURMEL[s.farbe] });
    return true;
  }
  function murmelAngekommen(S, o, slot) {
    const r = rect(o);
    if (PS.Sim.isVisible(S, loc(o))) {
      PS.Sim.sfx(S_DING, { at: o, pitch: U.rand(0.95, 1.08) });
      puff(S, o, 'sparkle', r.x + 16, r.y + 23, 4, { spread: 3, color: GLOCKE });
    }
    o.state.wiggle = Math.max(o.state.wiggle || 0, 0.3);
    const n = zaehle(S, 'murmeln');
    if (n % 10 === 0) puff(S, o, 'star', r.cx, r.y, 2, { vy: -18 });
    PS.emit(ID + ':murmelDing', { S, o, slot });
  }
  function murmelSlotTick(S, o, k, slot, dt) {
    if (!(k >= 0)) return -1;
    const a = S.time - k, a0 = a - dt;
    if (a >= MURMEL_D) { murmelAngekommen(S, o, slot); return -1; }
    // Klackern bei jedem Aufkommen auf einer Rampe
    if (PS.Sim.isVisible(S, loc(o))) {
      for (let i = 1; i < MK_N - 1; i += 2) {
        const tk = MK[i * 3];
        if (a0 < tk && a >= tk) { PS.Sim.sfx(S_CLACK, { at: o, volume: 0.5, pitch: 0.9 + i * 0.05 }); break; }
      }
    }
    return k;
  }
  function murmelTick(S, o, gdt, dt) {
    const s = o.state;
    s.k0 = murmelSlotTick(S, o, s.k0, 0, dt);
    s.k1 = murmelSlotTick(S, o, s.k1, 1, dt);
    s.k2 = murmelSlotTick(S, o, s.k2, 2, dt);
  }
  function murmelMalen(x, y, S, k, farbe) {
    if (!rollt(S, k)) return;
    const m = murmelStelle(S.time - k);
    const mx = x + Math.round(m.x), my = y + Math.round(m.y);
    R(mx, my, 2, 2, MURMEL[farbe % MURMEL.length]);
    P(mx, my, C.white);
  }
  function murmelDraw(x, y, w, h, s, S) {
    // Bodenbrett und Pfosten
    R(x, y + 28, 20, 2, INK);
    R(x + 1, y + 28, 18, 1, HOLZ_L);
    R(x + 1, y + 3, 2, 25, HOLZ_D);
    R(x + 17, y + 3, 2, 25, HOLZ_D);
    R(x + 1, y + 3, 1, 25, HOLZ);
    // Trichter oben links
    R(x + 2, y, 7, 3, INK);
    R(x + 3, y + 1, 5, 1, C.red);
    // Vier Rampen im Zickzack (gerade: fällt nach rechts, ungerade: nach links)
    for (let i = 0; i < 4; i++) {
      const yr = y + 5 + i * 5, hi = i % 2 === 0 ? 0 : 1, lo = 1 - hi;
      R(x + 3, yr + hi, 7, 2, RAMPE[i]);
      R(x + 10, yr + lo, 7, 2, RAMPE[i]);
      R(x + 3, yr + hi, 7, 1, RAMPE_L[i]);
      R(x + 10, yr + lo, 7, 1, RAMPE_L[i]);
      R(x + 3, yr + hi + 2, 7, 1, INK);
      R(x + 10, yr + lo + 2, 7, 1, INK);
    }
    // Auffangrinne und Glöckchen
    R(x + 3, y + 26, 12, 2, INK);
    R(x + 4, y + 26, 10, 1, HOLZ_H);
    R(x + 16, y + 20, 1, 2, INK);
    const kl = s.wiggle > 0 ? Math.round(Math.sin(S.time * 24) * s.wiggle) : 0;
    R(x + 14 + kl, y + 22, 5, 4, INK);
    R(x + 15 + kl, y + 23, 3, 2, GLOCKE);
    P(x + 15 + kl, y + 23, C.white);
    R(x + 15 + kl, y + 25, 3, 1, GLOCKE_D);
    // Murmeln
    murmelMalen(x, y, S, s.k0, s.c0);
    murmelMalen(x, y, S, s.k1, s.c1);
    murmelMalen(x, y, S, s.k2, s.c2);
  }
  // HD: Turm mit Glöckchen (wackelt wie bisher um kl = ±1), rollende Murmeln als Overlay (Halbpixel)
  function murmelBild(o, S) {
    const s = o.state;
    const kl = s.wiggle > 0 ? Math.round(Math.sin(S.time * 24) * s.wiggle) : 0;
    return kl > 0 ? F_KLINGT[0] : kl < 0 ? F_KLINGT[1] : T_MURMEL;
  }
  function murmelSpr(x, y, S, k, farbe) {
    if (!rollt(S, k)) return;
    const m = murmelStelle(S.time - k);
    Art.spr(F_P_MURMEL[(farbe || 0) % MURMEL.length], x + m.x, y + m.y, false);
  }
  function murmelOverlay(x, y, w, h, s, S) {
    murmelSpr(x, y, S, s.k0, s.c0);
    murmelSpr(x, y, S, s.k1, s.c1);
    murmelSpr(x, y, S, s.k2, s.c2);
  }

  // ---------------------------------------------------------------------------
  // Teetisch mit Teddy und Hase
  const ANIM = 1.4;
  const aktiv = (S, t0) => S.time - t0 >= 0 && S.time - t0 < ANIM;
  function teeGiessen(S, o, c) {
    const s = o.state, r = rect(o);
    s.pour = S.time;
    sfx(S_POUR, o, { pitch: U.rand(0.95, 1.05) });
    puff(S, o, 'steam', r.x + 21, r.y + 2, 2, { vy: -10, life: 1, spread: 1 });
    if (c) puff(S, o, 'heart', c.x, c.y - 22, 1, { vy: -12 });
    return true;
  }
  function teeTap(S, o) {
    const s = o.state, r = rect(o);
    s.wahl = ((s.wahl || 0) + 1) % 3;
    if (s.wahl === 1) return teeGiessen(S, o);
    if (s.wahl === 2) {
      s.teddy = S.time;
      sfx(S_TEDDY, o, { pitch: 0.9 });
      puff(S, o, 'heart', r.x + 4, r.y, 1, { vy: -14 });
    } else {
      s.hase = S.time;
      sfx('pop', o, { pitch: 1.3, volume: 0.7 });
      puff(S, o, 'heart', r.x + 27, r.y - 2, 1, { vy: -14 });
    }
    sfx(S_CLINK, o);
    return true;
  }
  function teddyKlein(x, y, winkt) {
    R(x + 1, y + 1, 2, 2, INK);
    R(x + 5, y + 1, 2, 2, INK);
    R(x + 1, y + 2, 6, 5, INK);
    R(x + 2, y + 3, 4, 3, BAER);
    P(x + 3, y + 4, INK);
    P(x + 5, y + 4, INK);
    P(x + 4, y + 5, BAER_L);
    R(x, y + 6, 8, 6, INK);
    R(x + 1, y + 7, 6, 4, BAER);
    R(x + 3, y + 8, 2, 2, BAER_L);
    if (winkt) R(x + 7, y + 4, 2, 3, BAER); else R(x + 7, y + 8, 1, 2, BAER);
  }
  function teeDraw(x, y, w, h, s, S) {
    // Teddy links (winkt), Hase rechts (hüpft)
    teddyKlein(x, y, aktiv(S, s.teddy) && beat(S.time, 3) === 1);
    const hy = aktiv(S, s.hase) ? -Math.round(Math.abs(Math.sin((S.time - s.hase) * 7)) * 3) : 0;
    R(x + 25, y - 3 + hy, 2, 6, INK);
    R(x + 28, y - 3 + hy, 2, 6, INK);
    P(x + 25, y - 2 + hy, HASE_R);
    P(x + 28, y - 2 + hy, HASE_R);
    R(x + 24, y + 2 + hy, 7, 5, INK);
    R(x + 25, y + 3 + hy, 5, 3, HASE);
    P(x + 26, y + 4 + hy, INK);
    P(x + 28, y + 4 + hy, INK);
    P(x + 27, y + 5 + hy, HASE_R);
    R(x + 24, y + 6 + hy, 7, 6, INK);
    R(x + 25, y + 7 + hy, 5, 4, HASE);
    P(x + 27, y + 8 + hy, C.white);
    // Tischchen mit Decke
    R(x + 10, y + 9, 1, 3, HOLZ_D);
    R(x + 21, y + 9, 1, 3, HOLZ_D);
    R(x + 8, y + 5, 16, 5, INK);
    R(x + 9, y + 6, 14, 3, TUCH);
    R(x + 9, y + 6, 14, 1, TUCH_L);
    P(x + 11, y + 8, TUPF);
    P(x + 15, y + 7, TUPF);
    P(x + 19, y + 8, TUPF);
    // Tassen mit Henkel
    R(x + 9, y + 2, 4, 3, INK);
    R(x + 10, y + 2, 2, 2, TASSE);
    P(x + 8, y + 3, INK);
    R(x + 20, y + 2, 4, 3, INK);
    R(x + 21, y + 2, 2, 2, TASSE);
    P(x + 24, y + 3, INK);
    // Kanne (gießt: hebt sich, Strahl in die Tasse)
    const g = aktiv(S, s.pour) ? 1 : 0;
    R(x + 13, y + 1 - g, 6, 4, INK);
    R(x + 14, y + 2 - g, 4, 2, KANNE);
    P(x + 14, y + 2 - g, KANNE_L);
    R(x + 15, y - g, 2, 1, INK);
    R(x + 12, y + 2 - g, 1, 2, INK);
    R(x + 19, y + 2, 2, 1, INK);
    if (g) R(x + 21, y + 2, 1, 1 + beat(S.time, 4), TEE);
  }
  // HD: ein Bild je Auftritt; laufen mehrere (Gießen beim Benutzen, dazu Tippen), zeigt der jüngste
  function teeBild(o, S) {
    const s = o.state;
    let t0 = -Infinity, name = T_TEE;
    if (aktiv(S, s.pour)) { t0 = s.pour; name = F_GIESSEN[beat(S.time, 4)]; }
    if (aktiv(S, s.teddy) && s.teddy >= t0) { t0 = s.teddy; name = F_WINKEN[beat(S.time, 3) === 1 ? 0 : 1]; }
    if (aktiv(S, s.hase) && s.hase >= t0) {
      const hy = Math.min(3, Math.round(Math.abs(Math.sin((S.time - s.hase) * 7)) * 3));
      name = hy > 0 ? F_HUEPFEN[hy - 1] : T_TEE;
    }
    return name;
  }

  // ---------------------------------------------------------------------------
  // Puppenwagen: gespiegelt, wenn der Griff links ist (s.hl), weil der Wagen vor der Figur herfährt
  let mxX = 0, mxW = 0, mxF = false;
  const mx = (dx, wd) => (mxF ? mxX + mxW - dx - wd : mxX + dx);
  const KUSCHEL_N = 3;
  function wagenWiegen(S, o, c) {
    const s = o.state, r = rect(o);
    s.wiggle = Math.max(s.wiggle || 0, 1.2);
    s.hop = S.time;
    sfx(S_LULLABY, o, { pitch: U.rand(0.97, 1.03), volume: 0.8 });
    puff(S, o, 'heart', r.cx, r.y - 2, 1, { vy: -12 });
    if (c && U.chance(0.5)) PS.Sim.say(c, 'happy', 2);
    return true;
  }
  function wagenTap(S, o) {
    const s = o.state, r = rect(o);
    s.kuschel = ((s.kuschel || 0) + 1) % KUSCHEL_N;   // Durchwechseln: Teddy, Hase, Elefant
    s.wiggle = Math.max(s.wiggle || 0, 1);
    s.hop = S.time;
    sfx(S_SQUEAK, o, { pitch: U.rand(0.95, 1.1) });
    puff(S, o, 'heart', r.cx, r.y - 2, 1, { vy: -12 });
    return true;
  }
  // Wagen fährt vor seiner Figur her (Aktion spielzeug:spazieren); je Objekt und Tick, ohne Allokation.
  // dt = echte Zeit (wie S.time). Bewegt wird nur über PS.World.moveObject (K7), und nur, wenn sich x ändert.
  function wagenTick(S, o, gdt, dt) {
    const s = o.state;
    if (!s.wer) return;
    const c = findChar(S, s.wer);
    if (!c || o.held || c._szWagen !== o.id || c.mode !== 'walk' || loc(c) !== loc(o) || c.level !== o.level) {
      s.wer = '';
      return;
    }
    const L = PS.Loc.of(o), d = c.dir < 0 ? -1 : 1;
    s.hl = d > 0 ? 1 : 0;
    const x = U.clamp(Math.round(c.x + d * 11 - 8), 0, L.width - 16);
    // nicht über eine Wand schieben: dort bleibt der Wagen stehen (das Laden würde ihn sonst ins Zimmer versetzen)
    if (typeof L.placeX === 'function' && L.placeX(o.level, x, 16) !== x) { s.wer = ''; return; }
    if (x !== o.x) PS.World.moveObject(S, o, { x, reason: SCHIEBEN });
    if (Math.floor(S.time / 1.6) !== Math.floor((S.time - dt) / 1.6) && PS.Sim.isVisible(S, loc(o))) {
      PS.Sim.sfx(S_SQUEAK, { at: o, volume: 0.35 });
    }
  }
  function kuschelKopf(x, y, art) {
    if (art === 1) {                     // Hase: lange Ohren
      R(mx(9, 1), y - 3, 1, 3, INK); R(mx(11, 1), y - 3, 1, 3, INK);
      R(mx(8, 5), y, 5, 4, INK); R(mx(9, 3), y + 1, 3, 2, HASE); P(mx(10, 1), y + 2, HASE_R);
    } else if (art === 2) {              // Elefant: Rüssel
      R(mx(8, 5), y, 5, 4, INK); R(mx(9, 3), y + 1, 3, 2, ELEFANT); P(mx(9, 1), y + 1, ELEFANT_L);
      R(mx(12, 1), y + 2, 1, 3, ELEFANT);
    } else {                             // Teddy: runde Ohren
      P(mx(8, 1), y - 1, INK); P(mx(12, 1), y - 1, INK);
      R(mx(8, 5), y, 5, 4, INK); R(mx(9, 3), y + 1, 3, 2, BAER); P(mx(10, 1), y + 2, BAER_L);
    }
  }
  // HD: Kuscheltier, Schaukeln (dy −1/0/+1 wie bisher) und Hüpfen des Kopfes sind im Bild
  function wagenName(s, S) {
    const f = F_WAGEN[(s.kuschel || 0) % KUSCHEL_N];
    const dy = s.wiggle > 0 ? Math.round(Math.sin(S.time * 10) * Math.min(1, s.wiggle)) : 0;
    const d = dy < 0 ? -1 : dy > 0 ? 1 : 0;
    if (S.time - s.hop >= 0 && S.time - s.hop < 0.6) return f.hopp[d + 1];
    return d ? f.sch[d < 0 ? 0 : 1] : f.ruhe;
  }
  // Griff links (s.hl): der Kern spiegelt das Bild im eigenen Rechteck (spriteOpts.flip, Anker unten links).
  // Festes Objekt, damit der Bildpfad nichts anlegt.
  const WAGEN_LINKS = Object.freeze({ flip: true });
  function wagenBild(o, S) { return wagenName(o.state, S); }
  function wagenLage(o) { return o.state.hl ? WAGEN_LINKS : null; }
  // Rückfall ohne Bild (Bau ohne Grafik, Seite lädt): der alte Code, gespiegelt über mx
  function wagenDraw(x, y, w, h, s, S) {
    mxX = x; mxW = w; mxF = !!s.hl;
    const dy = s.wiggle > 0 ? Math.round(Math.sin(S.time * 10) * Math.min(1, s.wiggle)) : 0;
    const hop = S.time - s.hop >= 0 && S.time - s.hop < 0.6 ? -2 : 0;
    // Räder
    R(mx(2, 4), y + 12, 4, 4, INK); R(mx(3, 2), y + 13, 2, 2, RAD);
    R(mx(10, 4), y + 12, 4, 4, INK); R(mx(11, 2), y + 13, 2, 2, RAD);
    // Kuscheltier schaut heraus (hinter der Wanne)
    kuschelKopf(x, y + 4 + dy + hop, s.kuschel || 0);
    // Wanne
    R(mx(1, 13), y + 6 + dy, 13, 7, INK);
    R(mx(2, 11), y + 7 + dy, 11, 5, WAGEN);
    R(mx(2, 11), y + 7 + dy, 11, 1, WAGEN_L);
    R(mx(2, 11), y + 11 + dy, 11, 1, WAGEN_D);
    P(mx(4, 1), y + 9 + dy, C.white);
    // Verdeck
    R(mx(1, 7), y + 1 + dy, 7, 6, INK);
    R(mx(2, 5), y + 2 + dy, 5, 4, VERDECK);
    R(mx(4, 1), y + 2 + dy, 1, 4, VERDECK_D);
    R(mx(2, 5), y + 2 + dy, 5, 1, VERDECK_L);
    // Griff
    R(mx(13, 1), y + 2 + dy, 1, 5, HOLZ_D);
    R(mx(13, 3), y + 1 + dy, 3, 2, INK);
  }

  // ---------------------------------------------------------------------------
  // Kreisel
  function kreiseln(S, o) {
    const s = o.state, r = rect(o);
    if (S.time < s.bis) s.farbe = ((s.farbe || 0) + 1) % KREISEL_P.length;   // dreht schon: neue Farben
    s.bis = S.time + tune.kreiselDauer;
    sfx(S_SPIN, o, { pitch: U.rand(0.95, 1.08) });
    puff(S, o, 'sparkle', r.cx, r.y, 3, { spread: 6 });
    return true;
  }
  function kreiselDraw(x, y, w, h, s, S) {
    const pal = KREISEL_P[(s.farbe || 0) % KREISEL_P.length];
    const rest = s.bis - S.time;
    if (rest > 0) {
      const wx = rest < 1.5 ? (beat(S.time, 4) ? 1 : -1) : 0;
      const k = Math.floor(S.time * 2) % 3;     // Streifen wandern, Farbwechsel höchstens alle 0,5 s (03 §3.4)
      const xx = x + wx;
      R(xx + 4, y, 2, 3, HOLZ_D);
      R(xx + 2, y + 3, 6, 1, INK);
      R(xx + 1, y + 4, 8, 3, INK);
      R(xx + 2, y + 4, 2, 2, pal[k]);
      R(xx + 4, y + 4, 2, 2, pal[(k + 1) % 3]);
      R(xx + 6, y + 4, 2, 2, pal[(k + 2) % 3]);
      R(xx + 2, y + 7, 6, 1, INK);
      R(xx + 3, y + 7, 4, 1, pal[(k + 1) % 3]);
      R(xx + 3, y + 8, 4, 1, INK);
      R(xx + 4, y + 9, 2, 1, INK);
      if (rest > 1.5) { P(x - 1, y + 5 - beat(S.time, 4), C.white); P(x + 10, y + 4 + beat(S.time, 4), C.white); }
    } else {
      // umgekippt: liegt auf der Seite
      R(x, y + 6, 2, 2, HOLZ_D);
      R(x + 2, y + 4, 5, 6, INK);
      R(x + 3, y + 5, 3, 1, pal[0]);
      R(x + 3, y + 6, 3, 2, pal[1]);
      R(x + 3, y + 8, 3, 1, pal[2]);
      R(x + 7, y + 5, 2, 4, INK);
      R(x + 9, y + 6, 1, 2, INK);
    }
  }
  // HD: dreht (Streifen wandern, Funkeln) bzw. eiert in den letzten 1,5 s, je n = floor(4t) % 6; sonst liegt er
  function kreiselBild(o, S) {
    const s = o.state, f = F_KREISEL[(s.farbe || 0) % KREISEL_P.length];
    const rest = s.bis - S.time;
    if (!(rest > 0)) return f.liegt;
    const n = ((Math.floor(S.time * 4) % 6) + 6) % 6;
    return rest > 1.5 ? f.dreht[n] : f.eiert[n];
  }

  // ---------------------------------------------------------------------------
  // Bagger: graben, heben, auskippen; Haufen wächst bis 3, dann wird er glattgestrichen
  const BAGGER_ZYKLUS = 2, HAUFEN_MAX = 3;
  // [boomX, boomY, boomW, stielX, stielY, stielH, schaufelX, schaufelY] je Stellung: 0 kippen, 1 tragen, 2 graben
  const ARMS = [[10, 0, 9, 17, 1, 4, 17, 4], [10, 2, 7, 15, 3, 4, 14, 6], [10, 4, 5, 13, 5, 4, 12, 8]];
  function baggerStellung(a) {
    if (a < 0 || a >= BAGGER_ZYKLUS) return 1;
    return a < 0.5 ? 2 : a < 1.0 ? 1 : a < 1.6 ? 0 : 1;
  }
  function baggern(S, o) {
    const s = o.state, r = rect(o);
    s.grab = S.time;
    const voll = (s.haufen || 0) >= HAUFEN_MAX;
    s.haufen = voll ? 0 : (s.haufen || 0) + 1;
    sfx(S_DIGGER, o, { pitch: U.rand(0.95, 1.05) });
    sfx('dig', o, { volume: 0.6 });
    if (voll) puff(S, o, 'sand', r.x + 21, r.y + 9, 8, { vy: -30, g: 130, life: 1, floor: r.floor - 1, spread: 4 });
    else puff(S, o, 'sand', r.x + 14, r.y + 10, 5, { vy: -30, g: 130, life: 0.9, floor: r.floor - 1, spread: 3 });
    return true;
  }
  function baggerDraw(x, y, w, h, s, S, o, night) {
    const a = S.time - s.grab, st = baggerStellung(a);
    // Haufen (vor dem Auskippen noch eine Stufe kleiner)
    let hh = s.haufen || 0;
    if (a >= 0 && a < 1.2 && hh > 0) hh--;
    for (let j = 0; j < hh; j++) R(x + 18 + j, y + 11 - j, 6 - 2 * j, 1, j === hh - 1 ? SAND_L : SAND);
    if (hh > 0) R(x + 18, y + 11, 6, 1, SAND_D);
    // Ketten
    R(x, y + 8, 12, 4, INK);
    R(x + 1, y + 9, 10, 2, KETTE);
    P(x + 2, y + 10, INK); P(x + 5, y + 10, INK); P(x + 8, y + 10, INK);
    // Führerhaus
    R(x + 1, y + 3, 10, 6, INK);
    R(x + 2, y + 4, 8, 4, GELB);
    R(x + 2, y + 4, 8, 1, GELB_L);
    R(x + 2, y + 7, 8, 1, GELB_D);
    R(x + 6, y + 4, 3, 2, night ? GLAS_N : GLAS);
    R(x + 2, y + 2, 1, 1, INK);
    // Arm in der Stellung st
    const A = ARMS[st];
    R(x + A[0], y + A[1], A[2], 3, INK);
    R(x + A[0] + 1, y + A[1] + 1, A[2] - 2, 1, ARM);
    R(x + A[3], y + A[4], 3, A[5], INK);
    R(x + A[3] + 1, y + A[4] + 1, 1, A[5] - 2, ARM);
    R(x + A[6], y + A[7], 5, 3, INK);
    const voll = st === 1 && a >= 0 && a < BAGGER_ZYKLUS;
    R(x + A[6] + 1, y + A[7] + 1, 3, 1, voll ? SAND : ARM_D);
    if (st === 0 && a >= 0 && a < BAGGER_ZYKLUS) P(x + A[6] + 2, y + A[7] + 3 + beat(S.time, 6), SAND);
  }
  // HD: Haufen (vor dem Auskippen eine Stufe kleiner) liegt UNTER dem Bagger: mit Haufen ist er das Grundbild und
  // der Bagger kommt im Overlay darüber, ohne Haufen ist der Bagger das Grundbild
  function haufenJetzt(s, S) {
    const a = S.time - s.grab;
    let hh = Math.min(HAUFEN_MAX, s.haufen || 0);
    if (a >= 0 && a < 1.2 && hh > 0) hh--;
    return hh;
  }
  function baggerName(s, S, night) {
    const a = S.time - s.grab, st = baggerStellung(a), f = F_BAGGER[night ? 1 : 0];
    const zyklus = a >= 0 && a < BAGGER_ZYKLUS;
    if (st === 2) return f.graben;
    if (st === 0) return f.kippen[beat(S.time, 6)];      // Stellung 0 gibt es nur im Zyklus: Sand rieselt
    return zyklus ? f.tragen : f.ruhe;                    // im Zyklus Schaufel voll
  }
  function baggerBild(o, S, night) {
    const hh = haufenJetzt(o.state, S);
    return hh > 0 ? F_HAUFEN[hh - 1] : baggerName(o.state, S, night);
  }
  function baggerOverlay(x, y, w, h, s, S, o, night) {
    if (haufenJetzt(s, S) > 0) Art.spr(baggerName(s, S, night), x, y + h, false, 'unten');
  }

  // ---------------------------------------------------------------------------
  // Pappkarton-Rakete: Stufen 0 Pappe, 1 Karton, 2 Spitze, 3 Flossen, 4 Bullauge (fertig)
  const FERTIG = 4, FLUG = 2.5;
  function bauSchritt(S, o, c) {
    const s = o.state, r = rect(o);
    if (s.stufe >= FERTIG) return false;
    s.stufe++;
    s.wiggle = 0.6;
    sfx(S_TAPE, o, { pitch: U.rand(0.95, 1.1) });
    puff(S, o, PT_PAPPE, r.cx, r.y + 10, 4, { vy: -30, g: 140, life: 1.1, floor: r.floor - 1, spread: 6 });
    if (s.stufe === FERTIG) {
      sfx('toys', o, { volume: 0.7 });
      puff(S, o, 'sparkle', r.cx, r.y + 6, 8, { spread: 10, color: C.yellow });
      cause(S, c, 'stolz', 3);
      if (c) freude(S, c, 1.2);
      PS.emit(ID + ':raketeFertig', { S, o, c: c || null });
    }
    return true;
  }
  function abflug(S, o, c) {
    const s = o.state, r = rect(o);
    if (s.stufe < FERTIG) return false;
    s.start = S.time;
    s.muster = ((s.muster || 0) + 1) % 3;
    sfx(S_WHOOSH, o, { pitch: U.rand(0.95, 1.05) });
    puff(S, o, PT_WOLKE, r.cx, r.floor - 2, 8, { spread: 9, vy: -6, life: 1.6 });
    puff(S, o, 'star', r.cx, r.y, 3, { spread: 6, vy: -24, life: 1.6 });
    zaehle(S, 'starts');
    cause(S, c, 'aufgeregt', 2);
    if (c) { freude(S, c, 1.2); PS.Sim.say(c, 'excited', 3); }
    PS.emit(ID + ':abflug', { S, o, c: c || null });
    return true;
  }
  // Bildtafel: die fertige Rakete zeigen (Stufe 0 ist nur flache Pappe und für Kinder nicht zu erkennen)
  const FERTIG_S = { stufe: FERTIG, muster: 0, start: -1e3 }, S0 = { time: 0 };
  function raketeThumb(x, y, b) {
    if (bildU(F_RAKETE_RUHE, x + ((b.w - 20) >> 1), y + b.h - 4, false)) return;
    raketeDraw(x + ((b.w - 20) >> 1), y + b.h - 36, 20, 32, FERTIG_S, S0, null, false);
  }
  // HD: Stufe 0..3 bzw. fertig mit Muster (Bullauge nachts). Im Abflug hebt der Kern das Bild um den Hub (bis 3 px)
  // und lässt es zittern (spriteOpts dx/dy)
  function raketeName(s, night) {
    const st = s.stufe || 0;
    if (st < FERTIG) return F_RAKETE_STUFE[Math.max(0, st)];
    return F_RAKETE_FERTIG[night ? 1 : 0][(s.muster || 0) % 3];
  }
  const imFlug = (s, S) => (s.stufe || 0) >= FERTIG && S.time - s.start >= 0 && S.time - s.start < FLUG;
  // Hub im Abflug: 0 → −3 px → 0 über FLUG Sekunden; Zittern 1 px im Takt 6/s
  const raketeHub = (s, S) => -Math.min(3, Math.round((S.time - s.start) * 4), Math.round((FLUG - (S.time - s.start)) * 4));
  const raketeZittern = (S) => (beat(S.time, 6) ? 1 : 0);
  const RAKETE_LAGE = { dx: 0, dy: 0 };               // einmal angelegt, im Bildpfad nur beschrieben
  function raketeBild(o, S, night) { return raketeName(o.state, night); }
  function raketeLage(o, S) {
    if (!imFlug(o.state, S)) return null;
    RAKETE_LAGE.dx = raketeZittern(S);
    RAKETE_LAGE.dy = raketeHub(o.state, S);
    return RAKETE_LAGE;
  }
  function raketeTap(S, o) {
    if (o.state.stufe < FERTIG) return bauSchritt(S, o, null);
    return abflug(S, o, null);
  }
  // Rückfall ohne Bild (Bau ohne Grafik, Seite lädt): der alte Code mit demselben Hub und Zittern
  function raketeDraw(x, y, w, h, s, S, o, night) {
    const st = s.stufe || 0;
    if (st === 0) {
      // Pappe liegt flach, daneben eine Rolle Klebeband
      R(x + 1, y + 28, 18, 4, INK);
      R(x + 2, y + 29, 16, 1, KARTON_L);
      R(x + 2, y + 30, 16, 1, KARTON);
      R(x + 3, y + 26, 13, 2, INK);
      R(x + 4, y + 27, 11, 1, KARTON);
      R(x + 15, y + 23, 4, 3, INK);
      R(x + 16, y + 24, 2, 1, KLEBE);
      return;
    }
    const fliegt = imFlug(s, S);
    const xx = x + (fliegt ? raketeZittern(S) : 0), yy = y + (fliegt ? raketeHub(s, S) : 0);
    // Karton
    R(xx + 4, yy + 12, 12, 20, INK);
    R(xx + 5, yy + 13, 10, 18, KARTON);
    R(xx + 5, yy + 13, 1, 18, KARTON_L);
    R(xx + 14, yy + 13, 1, 18, KARTON_D);
    R(xx + 5, yy + 21, 10, 1, KLEBE);
    if (st >= 2) {
      // Spitze aus rotem Papier
      R(xx + 9, yy + 1, 2, 1, INK);
      R(xx + 8, yy + 2, 4, 2, INK);
      R(xx + 7, yy + 4, 6, 2, INK);
      R(xx + 6, yy + 6, 8, 2, INK);
      R(xx + 5, yy + 8, 10, 2, INK);
      R(xx + 4, yy + 10, 12, 2, INK);
      R(xx + 9, yy + 2, 2, 2, KEGEL);
      R(xx + 8, yy + 4, 4, 2, KEGEL);
      R(xx + 7, yy + 6, 6, 2, KEGEL);
      R(xx + 6, yy + 8, 8, 2, KEGEL);
      R(xx + 5, yy + 10, 10, 2, KEGEL);
      R(xx + 8, yy + 4, 1, 4, KEGEL_L);
    }
    if (st >= 3) {
      // Flossen
      R(xx + 1, yy + 24, 4, 8, INK);
      R(xx + 2, yy + 22, 3, 2, INK);
      R(xx + 2, yy + 24, 2, 7, FLOSSE);
      P(xx + 3, yy + 23, FLOSSE_L);
      R(xx + 15, yy + 24, 4, 8, INK);
      R(xx + 15, yy + 22, 3, 2, INK);
      R(xx + 16, yy + 24, 2, 7, FLOSSE);
      P(xx + 16, yy + 23, FLOSSE_L);
    }
    if (st >= 4) {
      // Bullauge und aufgemaltes Muster
      R(xx + 7, yy + 14, 6, 6, INK);
      R(xx + 8, yy + 15, 4, 4, night ? GLAS_N : GLAS);
      P(xx + 8, yy + 15, C.white);
      const m = s.muster || 0;
      if (m === 0) { P(xx + 6, yy + 24, C.yellow); P(xx + 12, yy + 26, C.yellow); P(xx + 9, yy + 28, C.yellow); }
      else if (m === 1) { R(xx + 5, yy + 24, 10, 1, C.purple); R(xx + 5, yy + 27, 10, 1, C.purple); }
      else { P(xx + 7, yy + 25, C.green); P(xx + 11, yy + 24, C.pink); P(xx + 9, yy + 27, C.blue); P(xx + 12, yy + 28, C.orange); }
    }
  }

  // ---------------------------------------------------------------------------
  // Kuscheltier (Ding): hüpft beim Antippen, Schleife wechselt die Farbe
  function kuschelTap(S, o) {
    const s = o.state, r = rect(o);
    s.schleife = ((s.schleife || 0) + 1) % SCHLEIFE.length;
    s.hop = S.time;
    sfx(S_TEDDY, o, { pitch: U.rand(0.95, 1.1) });
    puff(S, o, 'heart', r.cx, r.y - 1, 1, { vy: -14 });
    return true;
  }
  function kuschelDraw(x, y, w, h, s, S) {
    const hy = S.time - s.hop >= 0 && S.time - s.hop < 0.5 ? -Math.round(Math.sin((S.time - s.hop) * 6.3) * 3) : 0;
    const yy = y + hy;
    R(x + 1, yy, 3, 3, INK); R(x + 6, yy, 3, 3, INK);
    P(x + 2, yy + 1, BAER_L); P(x + 7, yy + 1, BAER_L);
    R(x + 2, yy + 1, 6, 5, INK);
    R(x + 3, yy + 2, 4, 3, BAER);
    P(x + 4, yy + 3, INK); P(x + 6, yy + 3, INK);
    R(x + 4, yy + 4, 2, 1, BAER_L);
    R(x + 1, yy + 5, 8, 5 - hy, INK);
    R(x + 2, yy + 6, 6, 3 - hy, BAER);
    R(x + 4, yy + 7, 2, 2, BAER_L);
    R(x + 3, yy + 5, 4, 1, SCHLEIFE[(s.schleife || 0) % SCHLEIFE.length]);
    P(x + 2, y + 9, BAER_L); P(x + 7, y + 9, BAER_L);
  }
  // HD: Schleifenfarbe, Hüpfen 1..3 px (Kopf hoch, Füße bleiben) wie bisher
  function kuschelBild(o, S) {
    const s = o.state, f = F_KUSCHEL[(s.schleife || 0) % SCHLEIFE.length];
    const t = S.time - s.hop;
    const hy = t >= 0 && t < 0.5 ? Math.min(3, Math.round(Math.sin(t * 6.3) * 3)) : 0;
    return hy > 0 ? f.hopp[hy - 1] : f.ruhe;
  }
  // Hand-Ding: kleiner Teddy an der Hand (≤ 12 Rechtecke); HD: item.spielzeug:teddy, Pivot = Handpunkt
  function teddyInHand(x, y, dir) {
    if (bildP(F_ITEM_TEDDY, x, y)) return;
    R(x - 1, y - 4, 4, 4, INK);
    R(x, y - 3, 2, 2, BAER);
    P(x - 1, y - 5, INK); P(x + 2, y - 5, INK);
    R(x - 1, y, 4, 3, INK);
    R(x, y, 2, 2, BAER);
  }

  // ---------------------------------------------------------------------------
  // Posen-Effekte (fx): alle every Sekunden beim Benutzen; o kann bei busy fehlen
  function zugFx(S, c, o) {
    if (!o || o.type !== T_ZUG) return;
    zugFahren(S, o, 3);
    sfx(S_CHUG, o, { pitch: U.rand(0.9, 1.1), volume: 0.6 });
    const z = zugStelle(zugPos(S, o)), r = rect(o);
    if (z.sicht) puff(S, o, 'steam', r.x + Math.round(z.x) + (z.d > 0 ? 5 : 1), r.y + z.y - 9, 1, { vy: -12, life: 1.1, spread: 1 });
    if (U.chance(0.25)) zugTut(S, o);
  }
  function murmelFx(S, c, o) {
    if (!o || o.type !== T_MURMEL) return;
    if (murmel(S, o) && U.chance(0.3)) PS.Sim.say(c, 'happy', 2);
  }
  // busy der Teeparty und des Spaziergangs: o ist data.obj (Tisch bzw. Wagen)
  function teeFx(S, c, o) {
    if (o && o.type === T_TEE && U.chance(0.5)) teeGiessen(S, o, c);
    else {
      PS.Sim.sfx(S_CLINK, { at: c, pitch: U.rand(0.95, 1.1) });
      PS.Sim.puff(S, loc(c), 'heart', c.x, c.y - 20, 1, { vy: -12 });
    }
    if (U.chance(0.3)) PS.Sim.say(c, U.chance(0.5) ? 'happy' : 'neutral', 2);
  }
  function wiegenFx(S, c, o) {
    if (o && o.type === T_WAGEN) wagenWiegen(S, o, c);
  }
  function kreiselFx(S, c, o) {
    if (!o || o.type !== T_KREISEL) return;
    if (!(o.state.bis - S.time > 1.5)) { kreiseln(S, o); if (U.chance(0.4)) PS.Sim.say(c, 'excited', 2); }
  }
  function baggerFx(S, c, o) {
    if (!o || o.type !== T_BAGGER) return;
    baggern(S, o);
  }
  function raketeFx(S, c, o) {
    if (!o || o.type !== T_RAKETE) return;
    const s = o.state;
    if (s.stufe < FERTIG) {
      c._szFertig = false;
      s.arbeit = (s.arbeit || 0) + 1;
      const noetig = PS.Skills.level(S, c, 'basteln') >= 3 ? 1 : 2;
      if (s.arbeit >= noetig) { s.arbeit = 0; bauSchritt(S, o, c); }
      else {
        sfx(S_TAPE, o, { volume: 0.5, pitch: U.rand(1, 1.2) });
        const r = rect(o);
        puff(S, o, PT_PAPPE, r.cx, r.y + 14, 2, { vy: -24, g: 140, life: 0.9, floor: r.floor - 1, spread: 6 });
      }
    } else {
      c._szFertig = true;
      s.arbeit = ((s.arbeit || 0) + 1) % 3;
      if (s.arbeit === 0 || !(S.time - s.start < FLUG + 1)) abflug(S, o, c);
      else { const r = rect(o); puff(S, o, PT_WOLKE, r.cx, r.floor - 2, 2, { spread: 6, vy: -5, life: 1.2 }); }
    }
  }
  function kuschelnFx(S, c) {
    PS.Sim.puff(S, loc(c), 'heart', c.x, c.y - 20, 1, { vy: -12 });
    if (U.chance(0.3)) PS.Sim.sfx(S_TEDDY, { at: c, volume: 0.5 });
  }

  // Benutzen-Ende: Spielspaß als Gefühls-Anlass
  function spielEnde(S, c, o, interrupted) {
    c._szFertig = false;
    if (interrupted) return;
    cause(S, c, 'verspielt', 2);
    if (istKind(c) && U.chance(0.4)) PS.Sim.say(c, 'excited', 2);
  }

  // ---------------------------------------------------------------------------
  // Aktionen
  const istFreierWagen = (x) => x.type === T_WAGEN && !x.held && !x.state.wer;
  const istTeetisch = (x) => x.type === T_TEE && !x.held;
  function teetischBei(S, c) {
    let best = null, bd = 1e9;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (!istTeetisch(o) || loc(o) !== loc(c)) continue;
      const d = Math.abs(o.x - c.x) + (o.level !== c.level ? 300 : 0);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  const punkt = (o, dx) => ({ loc: loc(o), level: o.level, x: PS.Loc.of(o).clampX(o.level, o.x + dx) });

  const actions = {
    // Ein Kind holt den Puppenwagen, schiebt ihn ein Stück und wiegt ihn am Ziel
    [A_SPAZ]: {
      band: 'wunsch', stages: KINDER, cooldown: 150,
      plan(S, c, ctx) {
        if (ctx.dl < 0.5) return null;
        const o = ctx.nearest(c, istFreierWagen, { free: false });
        if (!o) return null;
        return { score: tune.spazScore + ctx.urgency(c, 'fun') * 0.25, target: o.id };
      },
      run(S, c, plan) {
        const o = findObj(S, plan.target);
        if (!o || !istFreierWagen(o)) return false;
        return PS.Sim.walkTo(S, c, punkt(o, o.state.hl ? -3 : 19), { action: A_SPAZ, obj: o.id, schritt: 1 });
      },
      arrive(S, c, goal) {
        const o = findObj(S, goal.obj);
        if (!o) return;
        if (goal.schritt === 1) {
          if (o.held || o.state.wer) return;
          const L = PS.Loc.of(c), walk = L.levels[c.level].walk;
          const d = walk[1] - c.x > c.x - walk[0] ? 1 : -1;
          const tx = U.clamp(c.x + d * U.randi(tune.wegMin, tune.wegMax), walk[0] + 6, walk[1] - 6);
          if (Math.abs(tx - c.x) < 16) return;
          o.state.wer = c.id;
          c._szWagen = o.id;
          c.dir = d;
          o.state.hl = d > 0 ? 1 : 0;
          sfx(S_SQUEAK, o);
          if (U.chance(0.5)) PS.Sim.say(c, 'happy', 2);
          PS.Sim.walkTo(S, c, { loc: loc(c), level: c.level, x: tx }, { action: A_SPAZ, obj: o.id, schritt: 2 });
        } else {
          if (o.state.wer === c.id) o.state.wer = '';
          c._szWagen = null;
          PS.Sim.busy(S, c, { dur: 4, pose: P_WIEGEN, action: A_SPAZ, data: { obj: o.id } });
        }
      },
      done(S, c, d, interrupted) {
        const o = d && findObj(S, d.obj);
        if (o && o.state.wer === c.id) o.state.wer = '';
        c._szWagen = null;
        if (interrupted) return;
        c.needs.fun = Math.min(100, c.needs.fun + tune.spazFun);
        zaehle(S, 'spaziergaenge');
        cause(S, c, 'zufrieden', 2);
        freude(S, c, 1);
      },
    },
    // Teeparty zu zweit: ein Kind lädt eine Figur ein (auch über das Miteinander-Rad)
    [A_TEE]: {
      band: 'wunsch', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 180,
      ring: { icon: IC_TASSE, on: 'char', minHerzen: 0, when(S, a, b) { return !!teetischBei(S, a) && stage(b) !== 'baby'; } },
      plan(S, c, ctx) {
        if (ctx.dl < 0.5 || !istKind(c)) return null;
        const o = ctx.nearest(c, istTeetisch, { free: true });
        if (!o) return null;
        const chars = ctx.chars;
        let gast = null, bd = 1e9;
        for (let i = 0; i < chars.length; i++) {
          const b = chars[i];
          if (b === c || b.mode !== 'idle' || loc(b) !== loc(c) || stage(b) === 'baby') continue;
          const d = Math.abs(b.x - c.x) + (b.level !== c.level ? 200 : 0);
          if (d < bd) { bd = d; gast = b; }
        }
        if (!gast) return null;
        return { score: tune.teeScore + ctx.urgency(c, 'fun') * 0.2, target: gast.id };
      },
      run(S, a, plan) {
        const b = findChar(S, plan.target), o = teetischBei(S, a);
        if (!b || !o || b === a) return false;
        const ok = PS.Sim.walkTo(S, a, punkt(o, 12), { action: A_TEE, obj: o.id, mit: b.id, wirt: 1 });
        if (!ok) return false;
        PS.Sim.walkTo(S, b, punkt(o, 21), { action: A_TEE, obj: o.id, mit: a.id });
        PS.Sim.say(a, 'excited', 2);
        sfx(S_CLINK, o);
        return true;
      },
      // Wer zuerst ankommt, wartet so lange, wie der Gast noch braucht (höchstens 20 s); sitzen beide, ist Party
      arrive(S, c, goal) {
        const b = findChar(S, goal.mit);
        const da = !!b && b.mode === 'busy' && b.busy.action === A_TEE;
        let dur = 8;
        if (b && !da && b.goal && b.goal.action === A_TEE) {
          dur += Math.min(20, (Math.abs(b.x - c.x) + (b.level !== c.level ? 80 : 0)) / Math.max(8, PS.Sim.walkSpeed(S, b)));
        }
        PS.Sim.busy(S, c, { dur, pose: P_TEE, action: A_TEE, data: { obj: goal.obj, mit: goal.mit } });
        if (!da) return;
        PS.Life.bump(S, c, b, 2);
        zaehle(S, 'partys');
        PS.emit(ID + ':teeparty', { S, a: goal.wirt ? c : b, b: goal.wirt ? b : c });
      },
      done(S, c, d, interrupted) {
        if (interrupted) return;
        c.needs.fun = Math.min(100, c.needs.fun + tune.teeFun);
        cause(S, c, 'zufrieden', 2);
        freude(S, c, 1);
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Spielstand
  const ZAEHLER = ['murmeln', 'starts', 'partys', 'spaziergaenge'];
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const out = {};
    for (const k of ZAEHLER) {
      const n = Number(d[k]);
      out[k] = isFinite(n) ? U.clamp(Math.floor(n), 0, 1e6) : 0;
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  const icons = {
    [IC_TASSE]: { rows: ['.s..s..', '..s..s.', 'ccccc..', 'cwccchc', 'ccccc.c', '.ccchh.', 'ppppppp'],
      pal: { s: C.grey, c: C.teal, w: KANNE_L, h: C.teal, p: C.pink } },
  };

  const LEBEN = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const types = {
    [T_ZUG]: {
      w: 40, h: 14, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { p0: 0, t0: 0, bis: 0, fracht: 0 }, persist: ['p0', 'fracht'],
      tags: ['spielzeug', 'eisenbahn'], catalog: { group: 'spielen', order: 10, price: 6 },
      sprite: zugBild, overlay: zugOverlay, draw: zugDraw, tap: (S, o) => zugTap(S, o), tick: zugTick,
      use: {
        ads: { fun: 12 }, dur: 8, pose: P_ZUG, slots: [6, 34], sitY: 0, stages: LEBEN, prefer: ['kind', 'kleinkind'],
        sfx: S_TOOT, appeal: kinderReiz,
        start(S, c, o) { zugFahren(S, o, 3); },
        end: spielEnde,
      },
    },
    [T_MURMEL]: {
      w: 20, h: 30, movable: true, layer: PS.LAYER.FURN, place: 'innen',
      state: { k0: -1, k1: -1, k2: -1, c0: 0, c1: 0, c2: 0, farbe: 0 }, persist: ['farbe'],
      tags: ['spielzeug', 'murmelbahn', 'skill:lernen'], skill: 'lernen',
      catalog: { group: 'spielen', order: 11, price: 5 },
      sprite: murmelBild, overlay: murmelOverlay, draw: murmelDraw, tap: (S, o) => murmel(S, o), tick: murmelTick,
      use: {
        ads: { fun: 11 }, dur: 7, pose: P_MURMEL, slots: [-3, 23], stages: LEBEN, prefer: ['kind', 'kleinkind'],
        sfx: S_CLACK, appeal: kinderReiz, end: spielEnde,
      },
    },
    [T_TEE]: {
      w: 32, h: 12, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { wahl: 0, pour: -1e3, teddy: -1e3, hase: -1e3 }, persist: ['wahl'],
      tags: ['spielzeug', 'teetisch', 'kuscheltier'], catalog: { group: 'spielen', order: 12, price: 4 },
      sprite: teeBild, draw: teeDraw, tap: (S, o) => teeTap(S, o),
      use: {
        ads: { fun: 10 }, dur: 8, pose: P_TEE, slots: [12, 21], sitY: 1, stages: LEBEN, prefer: ['kind', 'kleinkind'],
        sfx: S_CLINK, appeal: kinderReiz,
        start(S, c, o) { teeGiessen(S, o, c); },
        end: spielEnde,
      },
    },
    [T_WAGEN]: {
      w: 16, h: 16, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { kuschel: 0, hl: 0, hop: -1e3, wer: '' }, persist: ['kuschel', 'hl'],
      tags: ['spielzeug', 'puppenwagen', 'kuscheltier'], catalog: { group: 'spielen', order: 13, price: 5 },
      sprite: wagenBild, spriteOpts: wagenLage, draw: wagenDraw, tap: (S, o) => wagenTap(S, o), tick: wagenTick,
      use: {
        ads: { fun: 9 }, dur: 7, pose: P_WIEGEN, slots: [20], stages: LEBEN, prefer: ['kind', 'kleinkind'],
        sfx: S_LULLABY, appeal: kinderReiz, end: spielEnde,
      },
    },
    [T_KREISEL]: {
      w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { bis: 0, farbe: 0 }, persist: ['farbe'],
      tags: ['spielzeug', 'kreisel'], catalog: { group: 'spielen', order: 14, price: 2 },
      sprite: kreiselBild, draw: kreiselDraw, tap: (S, o) => kreiseln(S, o),
      use: {
        ads: { fun: 9 }, dur: 6, pose: P_KREISEL, slots: [-5], stages: LEBEN, prefer: ['kind', 'kleinkind'],
        sfx: S_SPIN, appeal: kinderReiz,
        start(S, c, o) { kreiseln(S, o); },
        end: spielEnde,
      },
    },
    [T_BAGGER]: {
      w: 24, h: 12, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { grab: -1e3, haufen: 0 }, persist: ['haufen'],
      tags: ['spielzeug', 'bagger', 'sand'], catalog: { group: 'spielen', order: 15, price: 4 },
      sprite: baggerBild, overlay: baggerOverlay, draw: baggerDraw, tap: (S, o) => baggern(S, o),
      use: {
        ads: { fun: 11 }, dur: 7, pose: P_BAGGER, slots: [-4], stages: LEBEN, prefer: ['kind', 'kleinkind'],
        sfx: S_DIGGER,
        appeal(S, c, o) { return kinderReiz(S, c) * (imSandkasten(S, o) ? 1.4 : 1); },
        end: spielEnde,
      },
    },
    [T_RAKETE]: {
      w: 20, h: 32, movable: true, layer: PS.LAYER.FURN, place: 'beides',
      state: { stufe: 0, arbeit: 0, muster: 0, start: -1e3 }, persist: ['stufe', 'arbeit', 'muster'],
      tags: ['spielzeug', 'rakete', 'karton', 'skill:basteln'], skill: 'basteln',
      catalog: { group: 'spielen', order: 16, price: 3 },
      sprite: raketeBild, spriteOpts: raketeLage, draw: raketeDraw, thumb: raketeThumb, tap: (S, o) => raketeTap(S, o),
      use: {
        ads: { fun: 12 }, dur: 8, pose: P_RAKETE, slots: [-3, 23], stages: LEBEN, prefer: ['kind', 'kleinkind'],
        sfx: S_TAPE, appeal: kinderReiz,
        start(S, c, o) { c._szFertig = o.state.stufe >= FERTIG; },
        end: spielEnde,
      },
    },
    [T_KUSCHEL]: {
      w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      state: { schleife: 0, hop: -1e3 }, persist: ['schleife'],
      tags: ['spielzeug', 'kuscheltier', 'ding'], item: I_TEDDY, catalog: { group: 'spielen', order: 17, price: 2 },
      sprite: kuschelBild, draw: kuschelDraw, tap: (S, o) => kuschelTap(S, o),
      use: {
        ads: { fun: 7 }, dur: 5, pose: P_KUSCHELN, slots: [-3], stages: ['kleinkind', 'kind'], appeal: kinderReiz,
        sfx: S_TEDDY, end: spielEnde,
      },
    },
  };

  function imSandkasten(S, o) {
    for (let i = 0; i < S.objects.length; i++) {
      const x = S.objects[i];
      if (x === o || loc(x) !== loc(o) || x.level !== o.level || !PS.World.hasTag(x, 'sandkasten')) continue;
      const t = PS.R.types[x.type];
      if (o.x + 24 > x.x - 4 && o.x < x.x + t.w + 4) return x;
    }
    return null;
  }

  const poses = {
    [P_ZUG]: { sitting: true, face: 'happy', arms: (t) => (beat(t, 2) ? A01 : A00), fx: { every: 1.6, run: zugFx } },
    [P_MURMEL]: {
      face: 'happy', arms: (t) => (beat(t, 1.4) ? A01 : A00),
      overlay(S, c, F) {
        if (!F.armR || bildP(F_POSE_MURMEL, F.handR.x, F.handR.y)) return;
        R(F.handR.x, F.handR.y - 2, 2, 2, C.blue); P(F.handR.x, F.handR.y - 2, C.white);
      },
      fx: { every: 1.3, run: murmelFx },
    },
    [P_TEE]: {
      sitting: true, behind: true, face: 'happy', arms: (t) => (beat(t, 0.8) ? A01 : A00),
      overlay(S, c, F) {
        if (!F.armR || bildP(F_POSE_TEE, F.handR.x, F.handR.y)) return;
        R(F.handR.x - 1, F.handR.y - 2, 3, 2, INK); P(F.handR.x, F.handR.y - 2, TASSE);
      },
      fx: { every: 2.2, run: teeFx },
    },
    [P_WIEGEN]: { face: 'happy', bob: (t) => beat(t, 2), arms: () => A00, fx: { every: 1.4, run: wiegenFx } },
    [P_KREISEL]: { sitting: true, face: 'happy', arms: (t) => (beat(t, 2) ? A10 : A00), fx: { every: 2, run: kreiselFx } },
    [P_BAGGER]: { sitting: true, face: 'happy', arms: (t) => (beat(t, 2) ? A10 : A01), fx: { every: 2.1, run: baggerFx } },
    [P_RAKETE]: {
      face: 'happy',
      arms: (t, c) => (c._szFertig ? A11 : beat(t, 3) ? A10 : A01),
      bob: (t, c) => (c._szFertig ? -Math.round(Math.abs(Math.sin(t * 4)) * 2) : 0),
      overlay(S, c, F) {
        if (c._szFertig || !F.armL || bildP(F_POSE_RAKETE, F.handL.x, F.handL.y)) return;
        R(F.handL.x, F.handL.y - 2, 2, 2, KLEBE);
      },
      fx: { every: 1.4, run: raketeFx },
    },
    // noObj: auch beim Kuscheln mit dem Hand-Teddy (busy kern:handding ohne Objekt, o = null)
    [P_KUSCHELN]: {
      sitting: true, face: 'happy', arms: (t) => (beat(t, 1) ? A11 : A00), fx: { every: 1.2, noObj: true, run: kuschelnFx },
    },
  };

  // Partikel: HD-Bild über A.spr am Partikelort (Halbpixel), ohne Bild wie bisher (≤ 3 Zeichenaufrufe)
  const particles = {
    [PT_MURMEL](A, p, x, y) {
      const i = Math.floor(p.seed * MURMEL.length) % MURMEL.length;
      if (!bildP(F_P_MURMEL[i], p.x, p.y)) { A.R(x, y, 2, 2, MURMEL[i]); A.P(x, y, C.white); }
    },
    [PT_PAPPE](A, p, x, y) {
      if (bildP(F_P_PAPPE[p.seed > 0.5 ? 0 : 1], p.x, p.y)) return;
      A.R(x, y, 2, 1, p.seed > 0.5 ? KARTON : KARTON_L); A.P(x + (p.seed > 0.5 ? 1 : 0), y + 1, KARTON_D);
    },
    [PT_WOLKE](A, p, x, y) { if (!bildP(F_P_WOLKE, p.x, p.y)) { A.R(x - 1, y, 3, 2, WOLKE); A.P(x, y - 1, C.white); } },
  };

  // Töne: weich, kurz, Spitze nach 03 §4.2 (Aktion ≤ 0,30, Höhepunkt ≤ 0,20, Hintergrund ≤ 0,15)
  const mxEnd = (a, b) => (a > b ? a : b);
  const sounds = {
    [S_TOOT](A, c, d, t, p, v) {      // „tut-tut“: zwei weiche Pfeiftöne mit etwas Hauch
      A.N(c, d, t, { f: 1800 * p, q: 3, a: 0.01, h: 0.08, r: 0.06, v: 0.05 * v });
      const e1 = A.T(c, d, t, { w: 'triangle', f: 784 * p, a: 0.01, h: 0.09, r: 0.06, v: 0.22 * v, vib: [6, 5] });
      A.N(c, d, t + 0.22, { f: 1600 * p, q: 3, a: 0.01, h: 0.1, r: 0.08, v: 0.05 * v });
      return mxEnd(e1, A.T(c, d, t + 0.22, { w: 'triangle', f: 659 * p, a: 0.01, h: 0.12, r: 0.1, v: 0.22 * v, vib: [6, 5] }));
    },
    [S_CHUG](A, c, d, t, p, v) {      // Tschu: kurzer weicher Dampfstoß
      return A.N(c, d, t, { ft: 'lowpass', f: 700 * p, f2: 400 * p, gl: 0.12, a: 0.01, r: 0.14, v: 0.35 * v });
    },
    [S_CLACK](A, c, d, t, p, v) {     // Holzklacken der Murmel
      A.N(c, d, t, { f: 2600 * p, q: 2, a: 0.002, r: 0.03, v: 0.18 * v });
      return A.T(c, d, t, { f: 1400 * p, f2: 900 * p, gl: 0.03, a: 0.002, r: 0.05, v: 0.16 * v });
    },
    [S_DING](A, c, d, t, p, v) {      // Glöckchen am Ende der Bahn
      A.T(c, d, t, { f: 3136 * p, a: 0.002, r: 0.25, v: 0.05 * v });
      return A.T(c, d, t, { f: 1568 * p, a: 0.003, r: 0.8, v: 0.26 * v });
    },
    [S_POUR](A, c, d, t, p, v) {      // Tee gießen: leises Plätschern
      return A.N(c, d, t, { f: 1100 * p, f2: 1500 * p, gl: 0.5, q: 2, a: 0.05, h: 0.35, r: 0.25, v: 0.3 * v, trem: [11, 0.5] });
    },
    [S_CLINK](A, c, d, t, p, v) {     // Tassen klirren zart
      A.T(c, d, t, { f: 2093 * p, a: 0.002, r: 0.16, v: 0.11 * v });
      return A.T(c, d, t + 0.07, { f: 2637 * p, a: 0.002, r: 0.14, v: 0.09 * v });
    },
    [S_SQUEAK](A, c, d, t, p, v) {    // Räderquietschen, sehr leise
      A.T(c, d, t, { f: 1200 * p, f2: 1500 * p, gl: 0.08, a: 0.01, r: 0.08, v: 0.1 * v });
      return A.T(c, d, t + 0.12, { f: 1500 * p, f2: 1200 * p, gl: 0.08, a: 0.01, r: 0.08, v: 0.1 * v });
    },
    [S_LULLABY](A, c, d, t, p, v) {   // drei weiche Töne (G, E, C) – eigenes Motiv
      A.T(c, d, t, { f: 784 * p, a: 0.02, r: 0.3, v: 0.13 * v });
      A.T(c, d, t + 0.28, { f: 659 * p, a: 0.02, r: 0.3, v: 0.13 * v });
      return A.T(c, d, t + 0.56, { f: 523 * p, a: 0.02, r: 0.5, v: 0.13 * v });
    },
    [S_SPIN](A, c, d, t, p, v) {      // Brummkreisel: summender Ton, wird langsamer
      return A.T(c, d, t, { w: 'triangle', f: 560 * p, f2: 380 * p, gl: 1.3, a: 0.1, h: 0.6, r: 0.5, v: 0.16 * v, vib: [9, 14] });
    },
    [S_DIGGER](A, c, d, t, p, v) {    // Spielzeugmotor: kurzes „brrm“
      return A.T(c, d, t, { w: 'sawtooth', f: 190 * p, f2: 240 * p, gl: 0.3, a: 0.03, h: 0.25, r: 0.15, v: 0.18 * v, lp: 700, trem: [18, 0.6] });
    },
    [S_TAPE](A, c, d, t, p, v) {      // Klebeband und Pappe
      A.N(c, d, t, { f: 3000 * p, f2: 1500 * p, gl: 0.25, q: 1, a: 0.02, h: 0.1, r: 0.1, v: 0.3 * v });
      return A.T(c, d, t + 0.25, { f: 260 * p, f2: 160 * p, gl: 0.06, a: 0.003, r: 0.08, v: 0.2 * v });
    },
    [S_WHOOSH](A, c, d, t, p, v) {    // Abflug zum Schein: aufsteigendes Rauschen und „wiii“
      A.N(c, d, t, { fc: [[0, 400 * p], [1.0, 2200 * p]], q: 1.2, a: 0.2, h: 0.4, r: 0.5, v: 0.32 * v });
      return A.T(c, d, t + 0.1, { f: 330 * p, f2: 990 * p, gl: 1.0, a: 0.1, h: 0.5, r: 0.4, v: 0.1 * v });
    },
    [S_TEDDY](A, c, d, t, p, v) {     // Quietsch-Teddy
      return A.T(c, d, t, { f: 900 * p, f2: 1300 * p, gl: 0.1, a: 0.01, h: 0.04, r: 0.1, v: 0.18 * v, vib: [20, 30] });
    },
  };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Spielzeug: Eisenbahn, Murmelbahn, Teeparty',
    requires: ['grundhaus'], optional: ['gefuehle', 'charakter', 'miteinander', 'geld', 'einrichten'],
    canDisable: true,
    types, poses, actions, particles, sounds, icons,
    items: {
      [I_TEDDY]: {
        sprite: F_ITEM_TEDDY, draw: teddyInHand, wert: 2, objType: T_KUSCHEL,
        stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
        use: { ads: { fun: 8 }, dur: 3, pose: P_KUSCHELN },
      },
    },
    // Keine Platzierungen: alles kommt über die Möbelkiste (Belegungsplan Teil 2; x 252 im Kinderzimmer
    // gehört sternenhimmel:projektor_kinder).
    on: {
      // Wer im Sandkasten spielt, bringt den Bagger darin zum Graben
      objectUseStart(e) {
        const S = e.S, o = e.o;
        if (!S || !o || !PS.World.hasTag(o, 'sandkasten')) return;
        for (let i = 0; i < S.objects.length; i++) {
          const b = S.objects[i];
          if (b.type === T_BAGGER && !b.held && imSandkasten(S, b) === o && !(S.time - b.state.grab < BAGGER_ZYKLUS)) baggern(S, b);
        }
      },
    },
    save: { sanitize },
    api: {
      TYPEN, zugFahren, zugPos, murmel, raketeBauen: bauSchritt, abflug, kreiseln, baggern,
      teeGiessen, wagenWiegen, istSpielzeug,
    },
    tune,
  });
})(globalThis.PS = globalThis.PS || {});
