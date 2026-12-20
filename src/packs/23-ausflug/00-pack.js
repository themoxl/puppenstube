// Pack „Ausflug“ – Hügel & Teich (Welle 4, Größe L, ohne Block in plan/01: Entwurf steht hier).
// Ordner-Pack, Datei 1 von 4.
//
// ENTWURF (nach plan/01 §1 Leitlinien und §2 Bedienmuster; vergleichbar #10 spielplatz, #11 wetter)
// *Ein Ausflug auf die Wiese: ein runder Hügel und ein Teich mit Steg. Was man dort spielt, hängt von der
//  Jahreszeit ab (PS.Cal.season, alle 8 Spieltage). Dieselben Dinge verwandeln sich, nichts muss umgestellt
//  werden, und jedes Ding reagiert in jeder Jahreszeit auf Antippen.*
//
// Ort 'ausflug' (540 px): links der Heimweg-Wegweiser (Portal nach Hause, Ankunft), dann der Hügel (Gipfel x≈110, 62 px hoch) mit dem
// Hang nach rechts, Laterne, Spielwiese, Picknickdecke, Drachenkiste, Baumstamm-Bank, Steg und ganz rechts
// der Teich (Seerosen mit Frosch, Enten mit drei Küken, Fische). Der Weg endet am Ufer (x 430): niemand geht
// ins Wasser. Steg-Ende und Eisfläche erreichen die Posen über anchor.
//
// Jahreszeiten
//   Winter:   Hang = Rodelbahn: Figur draufziehen → stapft mit dem Schlitten hinauf, saust hinunter, jubelt.
//             Spielwiese = Schneemann: antippen oder bauen (Kugel, Bauch, Kopf, dann Möhre, Hut und Schal),
//             fertig → umarmen. Teich zugefroren: vorsichtig schlittern, Enten watscheln übers Eis.
//             Picknick = Kakao-Decke mit Thermoskanne. Schneeball werfen (Miteinander-Rad, selten von selbst).
//   Herbst:   Drachen steigen lassen (Drachenkiste; bei Herbst oder Wind hoch und wild), Spielwiese =
//             Laubhaufen (hineinspringen, Blätter wirbeln; antippen recht ihn wieder zusammen), Hang =
//             hinunterkullern durchs Laub, fallende Blätter.
//   Frühling/Sommer: Hang = hinunterkullern, Spielwiese = Blumenwiese (pflücken → Blumenstrauß als Hand-Ding
//             zum Verschenken; antippen wechselt die Blumenfarbe, Schmetterlinge kommen), Picknick
//             (Durchwechseln: Apfel, Brot, Beeren, Kuchen), Glühwürmchen in Sommernächten.
//   Ganzjährig (außer zugefroren): Angeln vom Steg = fangen und freilassen. Der Fisch wird fröhlich gezeigt
//             und platscht zurück; die Schnur endet an einem Schwimmer, am Fisch ist nie ein Haken.
//             Enten füttern (die Küken schwimmen hinterher), Frosch hüpft von Seerose zu Seerose.
//
// | Ding                  | Maße   | Tippen                                     | Mit Figur                        | Bed. |
// | hang (fest)           | 116×64 | Schneeball / Ball / Blätter rollen hinab   | rodeln / kullern                 | S    |
// | spielwiese (fest)     | 28×26  | Schneemann wächst / Laub wirbelt / Blumen  | bauen / springen / pflücken      | S    |
// | picknick              | 42×12  | Durchwechseln: Snack, im Winter Kakao      | picknicken, zu zweit             | H, S |
// | drachenkiste          | 14×16  | Drachen hüpft heraus, nächste Farbe        | Drachen steigen → Hand-Ding      | S    |
// | drachen_ding (Kiste)  | 16×10  | flattert                                   | Ding: wird Hand-Ding Drachen     | –    |
// | bank                  | 28×11  | Eichhörnchen schaut heraus                 | sitzen, zu zweit                 | E    |
// | laterne               | 10×30  | an/aus (nachts von selbst an)              | –                                | –    |
// | steg (fest)           | 52×12  | Fisch springt / Eis klingt                 | angeln (fangen + freilassen)     | S, E |
// | teich (fest)          | 106×14 | Wellen, Fisch, Ente quakt / Ente rutscht   | Enten füttern / schlittern       | S    |
// | seerosen (fest)       | 40×10  | Frosch hüpft hinüber / Eis klingt          | –                                | –    |
// Hand-Dinge: drachen (steigen lassen, überall, wert 2), strauss (Blumenstrauß: riechen, verschenken, wert 1).
// | heimweg (fest)        | 16×30  | wackelt; mit ausgewählter Figur: nach Hause | Portal nach 'zuhause'           | –    |
// Verhalten: Figuren gehen tagsüber von zu Hause von selbst hin, im Winter lieber (Rodeln), bei Regen nie. Schalter
//   „allein Ausflüge“, „kein Kind allein zu Hause“ und Ausflugs-Takt prüft der Kern (PS.Loc.excursionOk). Kinder nur,
//   wenn eine Große aus ihrem Zuhause schon dort ist. Abends bringt kern:heimweg die Familie gemeinsam heim.
//   Laterne nachts an.
// Töne: sled_whoosh, snow_pat, snow_crunch, ice_slide, ice_ting, kite_flap, leaves_jump, fish_reel,
//   fish_happy, fish_splash, pond_plop, duck_quack, frog_ribbit, cheer, squirrel_chirp, flower_chime,
//   ball_roll; Umgebung 'ausflug:wiese' (Vögel, Frosch, Grillen).
// Systeme: gef (verspielt, aufgeregt, stolz, gluecklich, zufrieden), skill sport (Hang, Drachen),
//   geld (Picknick, Kiste, Laterne im Katalog; vor Ort ist alles gratis), ring (Schneeball),
//   album (Sticker: vier Fische, Schneemann), charakter (Wunsch „Rodeln“ im Winter), kochen (mitgebrachtes
//   Gericht oder Obst auf der Picknickdecke essen), wetter (Schneedecke, Wind, Regen).
// Risiko: kein tiefes Wasser, niemand bricht ein (Eis nur im Winter und immer fest), Fische werden nie
//   verletzt, kein Sturz (Rodeln endet mit Jubel), keine Rennen, nichts Unheimliches in der Nacht.
//
// Dateien: 00-pack.js (Ort, Kulisse, Jahreszeit, Render-Hooks, Partikel, Symbole, Aktionen, Ereignisse,
//   Spielstand, API), 10-dinge.js (Hang, Spielwiese, Picknick, Drachen, Bank, Laterne, Hand-Dinge, Posen,
//   Figuren-Schicht Schneidersitz auf der Decke),
//   20-teich.js (Teich, Steg, Seerosen, Posen am Wasser), 30-toene.js (Klänge, Umgebung).
// Bietet: Ereignisse 'ausflug:angekommen' {S, c}, 'ausflug:gerodelt' {S, c, o}, 'ausflug:schneemann' {S, o, c},
//   'ausflug:fang' {S, c, o, fisch}, 'ausflug:schneeball' {S, c, b};
//   API (PS.Packs.api('ausflug')): ORT, T, daten(S), sanitize, saison(S), jz(S), winter(S), gefroren(S),
//   windig(S), saisonPruefen(S), hangPunkt(o, p), fische(S) → [4 × bool].
// Nutzt: PS.Loc (of, get, home, excursionOk), PS.Sim (puff, sfx, say, walkTo, busy, give, useItem, isVisible),
//   PS.Cal (season, phase, daylight), PS.Env (weather), PS.Life (stage, bump, homeOf, groupOf, atHome),
//   PS.Feelings, PS.Render.invalidate (Kulisse je Jahreszeit), PS.Skills und PS.Wallet nur über type.skill und
//   catalog.price, type.hit (Wasser unter der Uferlinie); Ereignisse activated, dayStart, nightStart,
//   seasonChange, locationEnter. Weich über PS.Packs.api: wetter (schneedecke), kochen (istGericht, istZutat),
//   album (registriere, gefunden), charakter (wunsch).
// Kern-Wünsche (offen): Pose-Funktionen arms/legs/bob bekommen S (oder use.pose darf eine Funktion
//   (S, c, o) sein). Bis dahin merkt sich das Pack Modus und Phase im Laufzeitfeld c._ausflug.
// Stil: Farben aus PS.C oder daraus gemischt (einmal beim Laden), Umriss C.ink über box(), kein Text,
//   kein Zufall beim Zeichnen, Lichter blinken höchstens mit 2 Hz.
// HD (plan/04 §5, H2 Teil 2): alle 11 Typen haben sprite (+ overlay für Teile), der Ort backdropSprite je
//   Jahreszeit (Funktion), Hand-Dinge sprite, Posen-Overlays, Partikel, Render-Hooks und Sticker nehmen Frames
//   aus art/ausflug.* bzw. art/ort-ausflug.*. Die alten draw-/backdrop-Funktionen bleiben als Rückfall (H3 löscht
//   sie). Laternenschein aus fünf runden Schein-Scheiben (schein.laterne.*, globalAlpha im Code). Code bleibt:
//   Drachen- und Angelschnur, Schnee-Glitzern (Halbpixel).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'ausflug', ORT = 'ausflug';
  const N = (k) => ID + ':' + k;
  const BREITE = 540, BODEN = 190;
  const UFER = 430;                        // hier endet der Weg; rechts davon ist Wasser
  const HANG_X = 104, HANG_W = 116, HANG_H = 64;
  const SAISONS = ['fruehling', 'sommer', 'herbst', 'winter'];

  // Typnamen (Zeichnen und Logik in 10-dinge.js und 20-teich.js)
  const T = {
    hang: N('hang'), wiese: N('spielwiese'), picknick: N('picknick'), kiste: N('drachenkiste'),
    drachenDing: N('drachen_ding'), bank: N('bank'), laterne: N('laterne'), steg: N('steg'), teich: N('teich'),
    seerosen: N('seerosen'), heimweg: N('heimweg'),
  };
  const ITEM = { drachen: N('drachen'), strauss: N('strauss') };

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt)
  const SCHNEE = U.mix(C.white, C.glass, 0.25), SCHNEE_D = U.mix(C.white, C.blue, 0.32);
  const FERNE = U.mix(C.skyDayBot, C.grassLight, 0.42), FERNE2 = U.mix(C.skyDayBot, C.grass, 0.55);
  const FERNE_W = U.mix(C.skyDayBot, C.grey, 0.32), FERNE2_W = U.mix(C.skyDayBot, C.grey, 0.45);
  const BAUM_W = U.mix(C.white, C.glass, 0.4);
  const BAUM_F = U.mix(C.skyDayBot, C.grassDark, 0.5), STAMM_F = U.mix(C.skyDayBot, C.wood, 0.55);
  const GRAS_FR = U.mix(C.grass, C.grassLight, 0.5), GRAS_HE = U.mix(C.grass, C.orange, 0.42);
  const ERDE = C.soil, ERDE_D = C.soilDark;
  const WASSER = U.mix(C.glass, C.blue, 0.35), WASSER_L = U.mix(WASSER, C.white, 0.5), WASSER_D = U.mix(WASSER, C.blue, 0.4);
  const EIS = U.mix(C.glass, C.white, 0.5), EIS_D = U.mix(EIS, C.blue, 0.22);
  const LICHT = '#fff3b0';
  const LAUB = [C.red, C.orange, C.yellow];
  const BLUMEN = [C.pink, C.yellow, C.purple, C.red];
  const DRACHEN = [C.red, C.blue, C.yellow, C.purple];
  const FISCHE = [C.orange, C.teal, U.mix(C.yellow, C.green, 0.45), C.pink];   // Goldfisch, Blau, Grün, Rosa
  const FALTER = [C.yellow, C.pink, U.mix(C.blue, C.white, 0.3)];
  const FARBEN = { SCHNEE, SCHNEE_D, WASSER, WASSER_L, WASSER_D, EIS, EIS_D, LICHT, LAUB, BLUMEN, DRACHEN, FISCHE,
    GRAS_FR, GRAS_HE, ERDE, ERDE_D };

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5): Blätter art/ausflug.* (Dinge, Teile, Symbole, Partikel, Sticker) und
  // art/ort-ausflug.* (Kulisse je Jahreszeit). Namen einmal gebaut (keine Zeichenketten im Bild).
  // bild(): zeichnet einen Frame, wenn er da und dekodiert ist; sonst false (dann zeichnet der alte Code).
  function bild(name, x, y, flip, anchor) {
    const Sp = PS.Sprites;
    return !!Sp && Sp.drawable(name) && PS.Art.spr(name, x, y, flip, anchor);
  }
  const ORT_BILD = { sommer: 'ort.' + ORT, fruehling: 'ort.' + ORT + '.fruehling', herbst: 'ort.' + ORT + '.herbst', winter: 'ort.' + ORT + '.winter' };
  const FALTER_BILD = ['gelb', 'rosa', 'blau'].map((f) => [0, 1].map((n) => N('spielwiese.falter.' + f + '.' + n)));
  const P_BLATT = [0, 1, 2].map((v) => 'p.' + N('blatt.' + v));
  const P_BLUETE = [0, 1, 2, 3].map((v) => 'p.' + N('bluete.' + v));
  const P_SCHNEE = 'p.' + N('schnee'), P_TROPFEN = 'p.' + N('tropfen'), P_KRUME = 'p.' + N('krume'), P_GLUEH = 'p.' + N('gluehwurm');
  // Laternenschein (HD-Fix glow): fünf runde Scheiben außen → Kern (Pivot Mitte) mit steigendem Alpha, zusammen in
  // der Mitte ≈ 0,4; das Glas kommt hell aus dem an-Bild (Ausschnitt in Sprite-px, Ziel logisch halb so groß).
  const SCHEIN_LATERNE = ['aussen', 'weit', 'mitte', 'nah', 'kern'].map((k) => N('schein.laterne.' + k));
  const SCHEIN_ALPHA = [0.06, 0.07, 0.09, 0.11, 0.13];
  const LATERNE_AN = N('laterne.an');
  function schein(g, namen, cx, cy, k) {
    if (!PS.Sprites || !PS.Sprites.drawable(namen[0])) return false;
    for (let i = 0; i < namen.length; i++) { g.globalAlpha = SCHEIN_ALPHA[i] * k; PS.Art.spr(namen[i], cx, cy); }
    g.globalAlpha = 1;
    return true;
  }

  // ---------------------------------------------------------------------------
  // Geometrie des Hügels. Der Hang (Typ, fest bei HANG_X) und die Kulisse benutzen dieselbe Kurve.
  const glatt = (t) => t * t * (3 - 2 * t);
  // Höhe über der Rechteck-Oberkante des Hangs je dx (0 … HANG_W): Gipfel oben links, Fuß unten rechts
  const HANG_DY = [];
  for (let dx = 0; dx <= HANG_W; dx++) {
    const t = U.clamp((dx - 6) / (HANG_W - 10), 0, 1);
    HANG_DY.push(Math.round(2 + (HANG_H - 2) * glatt(t)));
  }
  // Oberkante des ganzen Hügels je x (Rücken links, Hang rechts), sonst Boden
  const HUEGEL_Y = [];
  for (let x = 0; x < 240; x++) {
    let y = BODEN;
    if (x >= HANG_X && x <= HANG_X + HANG_W) y = BODEN - HANG_H + HANG_DY[x - HANG_X];
    else if (x >= 26 && x < HANG_X) y = Math.round(BODEN - HANG_H + 2 + (HANG_H - 2) * glatt((HANG_X - x) / (HANG_X - 26)));
    HUEGEL_Y.push(y);
  }
  // Waagerechte Bänder (3 px) für die Fläche des Hügels: [x0, y, w]
  const HUEGEL = [];
  for (let y = BODEN - HANG_H + 2; y < BODEN; y += 3) {
    let x0 = -1, x1 = -1;
    for (let x = 0; x < HUEGEL_Y.length; x++) {
      if (HUEGEL_Y[x] <= y) { if (x0 < 0) x0 = x; x1 = x; }
    }
    if (x0 >= 0) HUEGEL.push([x0, y, x1 - x0 + 1]);
  }

  // Punkt auf dem Hang: p = 0 Gipfel, 1 Fuß. Liefert ein wiederverwendetes Objekt (keine Allokation).
  const PKT = { x: 0, y: 0 };
  function hangPunkt(o, p) {
    const L = PS.Loc.of(o);
    const fy = L && L.floorY ? L.floorY(o.level || 0) : BODEN;
    const dx = Math.round(6 + U.clamp(p, 0, 1) * (HANG_W - 10));
    PKT.x = Math.round(o.x) + dx;
    PKT.y = fy - HANG_H + HANG_DY[dx];
    return PKT;
  }
  // dasselbe relativ zu einem gezeichneten Rechteck (x, y = Oberkante)
  function hangRel(x, y, p) {
    const dx = Math.round(6 + U.clamp(p, 0, 1) * (HANG_W - 10));
    PKT.x = x + dx;
    PKT.y = y + HANG_DY[dx];
    return PKT;
  }

  // ---------------------------------------------------------------------------
  // Jahreszeit und Wetter (ohne wetter-Pack: Kalender des Kerns, Wetter immer 'klar')
  function saison(S) {
    const s = PS.Cal.season(S);
    return SAISONS.indexOf(s) >= 0 ? s : 'fruehling';
  }
  const winter = (S) => saison(S) === 'winter';
  // 'winter' | 'herbst' | 'sommer' | 'fruehling': Schnee liegt im Winter (oder wenn das Wetter-Pack eine
  // dicke Schneedecke meldet)
  function jz(S) {
    const s = saison(S);
    if (s === 'winter') return s;
    const w = PS.Packs.api('wetter');
    if (w && typeof w.schneedecke === 'function' && w.schneedecke(S) > 0.6) return 'winter';
    return s;
  }
  const gefroren = (S) => winter(S);
  const regen = (S) => PS.Env.weather(S) === 'regen';
  const windig = (S) => PS.Env.weather(S) === 'wind' || saison(S) === 'herbst';
  const ortVon = (e) => (e && e.loc) || PS.Loc.home;

  // ---------------------------------------------------------------------------
  // Spielstand S.ext.ausflug (auch Initialisierer)
  const zahl = (v, lo, hi, def) => {
    const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
    return isFinite(n) ? U.clamp(Math.floor(n), lo, hi) : def;
  };
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    return {
      saison: SAISONS.indexOf(d.saison) >= 0 ? d.saison : '',   // zuletzt angewendete Jahreszeit
      besuche: zahl(d.besuche, 0, 1e6, 0),
      rodeln: zahl(d.rodeln, 0, 1e6, 0),          // Fahrten den Hang hinunter
      fische: zahl(d.fische, 0, 1e6, 0),          // gefangen und wieder freigelassen
      arten: zahl(d.arten, 0, 15, 0),             // Bitmaske: welche der 4 Fischarten schon einmal da waren
      schneemaenner: zahl(d.schneemaenner, 0, 1e6, 0),
      straeusse: zahl(d.straeusse, 0, 1e6, 0),
      drachen: zahl(d.drachen, 0, 1e6, 0),
    };
  }
  // Daten des Packs (der Kern legt sie über save.sanitize an; zur Sicherheit auch hier)
  function daten(S) {
    const ext = S.ext || (S.ext = {});
    let d = ext[ID];
    if (!d || typeof d !== 'object') d = ext[ID] = sanitize(undefined);
    return d;
  }

  // Laufzeit je Figur (nie gespeichert): Modus und Phase der laufenden Benutzung für die Posen
  function laufzeit(c) {
    return c._ausflug || (c._ausflug = { m: '', p: 0, t: 0, f: 0, k: 0 });
  }

  const tune = { ausflug: 12, schneeball: 12, laubSek: 25 };

  // Gefühls-Anlass (ohne gefuehle: nichts)
  const gefuehl = (S, c, art, staerke) => PS.Feelings.cause(S, c, art, { staerke: staerke || 2, quelle: ID });
  const sichtbar = (S, o) => PS.Sim.isVisible(S, ortVon(o));
  function album(S, id, c) {
    const al = PS.Packs.api('album');
    if (al && typeof al.gefunden === 'function') al.gefunden(S, id, { c: c || null });
  }
  // Figur zu einer id (ohne Closure, für Ticks)
  function figur(S, id) {
    if (!id) return null;
    const list = S.chars || [];
    for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  // ---------------------------------------------------------------------------
  // Jahreszeit anwenden: die verwandelbaren Dinge bekommen ihren Startzustand
  function saisonAnwenden(S, neu) {
    for (const o of S.objects || []) {
      const s = o.state;
      if (!s) continue;
      if (o.type === T.wiese) {
        s.stufe = 0;                       // frischer Schnee bzw. kein Schneemann mehr (er ist geschmolzen)
        s.laub = neu === 'herbst' ? 3 : 0;
        s.wirbel = 0;
      } else if (o.type === T.hang) {
        s.ball = 0;
      } else if (o.type === T.seerosen) {
        s.sprung = 0;
      }
    }
  }
  // Die Kulisse (ferne Hügel und Bäume) hängt an der Jahreszeit: Zwischenspeicher des Kerns verwerfen
  function neuZeichnen() {
    if (PS.Render && typeof PS.Render.invalidate === 'function') PS.Render.invalidate('backdrop:' + ORT);
  }
  function saisonPruefen(S) {
    const d = daten(S), s = saison(S);
    if (d.saison === s) return false;
    saisonAnwenden(S, s, d.saison);
    d.saison = s;
    neuZeichnen();
    return true;
  }

  // Öffentliche Funktionen; 10-dinge.js und 20-teich.js hängen ihre an dasselbe Objekt
  const api = {
    ORT, T, ITEM, daten, sanitize, saison, jz, winter, gefroren, windig, regen, saisonPruefen, hangPunkt,
    fische(S) {
      const bits = daten(S).arten, out = [];
      for (let i = 0; i < 4; i++) out.push(!!(bits & (1 << i)));
      return out;
    },
    // gemeinsame Helfer der Ordner-Dateien
    _farben: FARBEN, _tune: tune, _hangRel: hangRel, _laufzeit: laufzeit, _gefuehl: gefuehl,
    _sichtbar: sichtbar, _album: album, _figur: figur, _ortVon: ortVon, _bild: bild,
    HANG_W, HANG_H, UFER, ORT_BILD,
  };

  // ---------------------------------------------------------------------------
  // Kulisse: ruhig und hell (wird je Ort zwischengespeichert). Jahreszeitliches steht in backdropDyn.
  function backdrop(A, S, view) {
    const R = A.R, P = A.P;
    const w = winter(S);
    const f1 = w ? FERNE_W : FERNE, f2 = w ? FERNE2_W : FERNE2;
    // ferne Hügel ohne Umriss
    for (let i = 0; i < 9; i++) R(150 + i * 8, 150 - i * 2, 220 - i * 16, 40, f1);
    for (let i = 0; i < 6; i++) R(330 + i * 10, 160 - i * 3, 210 - i * 20, 30, f2);
    for (let i = 0; i < 5; i++) R(-20 + i * 8, 162 - i * 3, 120 - i * 16, 30, f2);
    // ferne Bäume
    for (let i = 0; i < 5; i++) {
      const bx = 250 + i * 46 + (i % 2) * 9, by = 152 + (i % 3) * 4;
      R(bx + 3, by + 8, 2, 10, STAMM_F);
      R(bx, by, 8, 9, w ? BAUM_W : BAUM_F);
      R(bx + 1, by - 2, 6, 2, w ? BAUM_W : BAUM_F);
    }
    // Ufer: Erde fällt zum Teich ab
    R(UFER - 2, BODEN + 1, BREITE - UFER + 2, 25, ERDE_D);
  }

  // HD: Ortsbild je Jahreszeit (jz: 'sommer' → ort.ausflug, sonst ort.ausflug.<jz>); Hügel, Boden, Büschel,
  // Blumen und Laub stehen im Bild. Der Kern zeichnet es statt backdrop, sobald es dekodiert ist.
  function backdropSprite(S) { return ORT_BILD[jz(S)] || ORT_BILD.sommer; }
  // Steht das Ortsbild schon (statt backdrop)? Dann zeichnet backdropDyn nur noch, was sich bewegt.
  function ortsbildDa(S) {
    const Sp = PS.Sprites;
    return !!Sp && Sp.drawable(backdropSprite(S));
  }

  // Bewegte bzw. jahreszeitliche Kulisse: Hügel, Boden, Schnee, Blumen, Laub (keine Allokation).
  // Mit Ortsbild (HD) bleibt nur das Schnee-Glitzern (Halbpixel, < 1 Hz); ohne Bild alles wie bisher.
  function backdropDyn(A, S, view) {
    const R = A.R, P = A.P, t = S.time;
    const z = jz(S);
    if (ortsbildDa(S)) {
      if (z !== 'winter') return;
      for (let i = 0; i < 6; i++) {
        const x = 40 + i * 31, y = HUEGEL_Y[x] + 4 + (i % 3) * 5;
        if ((Math.floor(t * 0.8) + i) % 3 === 0) { A.P2(x, y, C.white); A.P2(x + 0.5, y + 0.5, C.white); }
      }
      return;
    }
    const gras = z === 'winter' ? SCHNEE : A.theme('gras', z === 'herbst' ? GRAS_HE : z === 'fruehling' ? GRAS_FR : C.grass);
    const grasD = z === 'winter' ? SCHNEE_D : A.theme('grasDunkel', C.grassDark);
    const grasL = z === 'winter' ? C.white : A.theme('grasHell', C.grassLight);
    // Boden: oben Gras (oder Schnee), darunter Erde
    R(0, BODEN, UFER, 3, gras);
    R(0, BODEN + 3, UFER, 23, ERDE);
    R(0, BODEN + 3, UFER, 1, grasD);
    // Hügel aus Bändern, Lichtkante oben links
    for (let i = 0; i < HUEGEL.length; i++) {
      const b = HUEGEL[i];
      R(b[0], b[1], b[2], 3, gras);
      R(b[0], b[1], Math.min(6, b[2]), 1, grasL);
    }
    R(HANG_X - 6, BODEN - HANG_H + 2, 18, 1, grasL);
    // Büschel im dunklen Ton (Natur: dunkel, mittel, hell gestapelt)
    for (let i = 0; i < 7; i++) {
      const x = 44 + i * 23, y = HUEGEL_Y[x] + 6 + (i % 3) * 4;
      if (y < BODEN - 2) { R(x, y, 3, 1, grasD); P(x + 1, y - 1, grasD); }
    }
    if (z === 'winter') {
      // Schnee glitzert langsam (< 1 Hz)
      for (let i = 0; i < 6; i++) {
        const x = 40 + i * 31, y = HUEGEL_Y[x] + 4 + (i % 3) * 5;
        if ((Math.floor(t * 0.8) + i) % 3 === 0) P(x, y, C.white);
      }
    } else if (z === 'herbst') {
      for (let i = 0; i < 9; i++) {
        const x = 30 + i * 21, y = HUEGEL_Y[x] + 3 + (i % 2) * 4;
        R(x, y, 2, 1, LAUB[i % 3]);
      }
    } else {
      // Blumen am Hügel (im Sommer mehr)
      const n = z === 'sommer' ? 10 : 7;
      for (let i = 0; i < n; i++) {
        const x = 34 + i * 18 + (i % 2) * 5, y = HUEGEL_Y[x] + 3 + (i % 3) * 3;
        P(x, y, BLUMEN[i % 4]); P(x, y + 1, grasD);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Render-Hooks: Schmetterlinge und fallendes Laub (vor den Figuren), Leuchten in der Nacht
  function natur(A, S, view) {
    const R = A.R, P = A.P, t = S.time, z = jz(S);
    if (PS.Cal.daylight(S) < 0.5) return;
    if (z === 'sommer' || z === 'fruehling') {
      for (let i = 0; i < 3; i++) {
        const bx = Math.round(252 + i * 44 + Math.sin(t * 0.6 + i * 2.1) * 34);
        const by = Math.round(150 + Math.sin(t * 1.3 + i) * 12);
        const col = FALTER[i], fl = Math.floor(t * 4 + i) % 2;
        if (bild(FALTER_BILD[i][fl], bx, by - 1)) continue;     // HD: Frame .0 Flügel offen, .1 zu; Pivot = Körper
        if (fl === 0) { R(bx - 2, by - 1, 2, 2, col); R(bx + 1, by - 1, 2, 2, col); }
        else { R(bx - 1, by - 2, 1, 2, col); R(bx + 1, by - 2, 1, 2, col); }
        P(bx, by - 1, C.inkSoft);
      }
    } else if (z === 'herbst') {
      for (let i = 0; i < 7; i++) {
        const lx = Math.round(((i * 83 + t * 7) % 520) + Math.sin(t * 1.1 + i) * 6);
        const ly = Math.round(70 + ((t * 13 + i * 37) % 118));
        if (!bild(P_BLATT[i % 3], lx, ly)) R(lx, ly, 2, 1, LAUB[i % 3]);
      }
    }
  }

  function leuchten(A, S, view) {
    const dl = view && typeof view.dl === 'number' ? view.dl : PS.Cal.daylight(S);
    if (dl >= 0.5) return;
    const g = A.g(), objs = S.objects, t = S.time;
    const L = (view && view.L) || PS.Loc.get(ORT);
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if (o.type !== T.laterne || !o.state.on || o.held || ortVon(o) !== ORT) continue;
      const fy = L && L.floorY ? L.floorY(o.level || 0) : BODEN;
      const x = Math.round(o.x), y = fy - 30;
      // HD: runder, weicher Schein um das Glas und das Glas hell aus dem an-Bild; ohne Bild das alte Kreuz aus zwei
      // Rechtecken (in der Mitte heller) und eine helle Fläche
      if (!schein(g, SCHEIN_LATERNE, x + 5, y + 6.5, 1)) {
        g.globalAlpha = 0.14;
        A.R(x - 3, y - 3, 16, 20, C.lightWarm);
        A.R(x - 7, y + 1, 24, 12, C.lightWarm);
        g.globalAlpha = 1;
      }
      if (!(PS.Sprites && PS.Sprites.drawable(LATERNE_AN) && PS.Sprites.part(g, LATERNE_AN, 4, 8, 12, 10, x + 2, y + 4, 6, 5))) {
        A.R(x + 3, y + 4, 4, 5, LICHT);
      }
    }
    g.globalAlpha = 1;
    // Glühwürmchen in Sommer- und Frühlingsnächten (blinken langsam, < 1 Hz)
    const z = jz(S);
    if (z !== 'sommer' && z !== 'fruehling') return;
    for (let i = 0; i < 6; i++) {
      if ((Math.floor(t * 1.4 + i * 0.7) + i) % 2) continue;
      const fx = Math.round(240 + i * 30 + Math.sin(t * 0.5 + i) * 10);
      const fy2 = Math.round(166 + Math.sin(t * 0.8 + i * 1.7) * 9);
      if (!bild(P_GLUEH, fx + 0.5, fy2 + 0.5)) A.P(fx, fy2, LICHT);   // HD: Pivot = Mitte des Pünktchens
    }
  }

  // ---------------------------------------------------------------------------
  // Symbole (7×7, ohne Umriss, höchstens drei Farben)
  const ICONS = {
    [N('huegel')]: { rows: ['.....y.', '....yyy', '..g..y.', '.ggg...', 'ggggg..', 'gggggb.', 'ggggbbb'],
      pal: { g: C.green, y: C.yellow, b: C.blue } },
    [N('schneeball')]: { rows: ['..www..', '.wwwww.', 'wwwwwbw', 'wwwwwww', 'wbwwwww', '.wwwbw.', '..www..'],
      pal: { w: C.white, b: SCHNEE_D } },
    [N('schlitten')]: { rows: ['.......', '.rrrrr.', '.rwwwr.', '.rrrrr.', '.k...k.', 'kkkkkkk', '......k'],
      pal: { r: C.red, w: U.mix(C.red, C.white, 0.5), k: C.woodDark } },
    [N('drachen')]: { rows: ['...r...', '..rry..', '.rryyy.', '..ryy..', '...y...', '....p..', '.....p.'],
      pal: { r: C.red, y: C.yellow, p: C.pink } },
    [N('fisch')]: { rows: ['.......', '..ooo.o', '.owoooo', 'oooooo.', '.ooooo.', '..ooo.o', '.......'],
      pal: { o: C.orange, w: C.white } },
  };

  // ---------------------------------------------------------------------------
  // Partikel (höchstens 3 Rechtecke). HD: Frame p.ausflug:<name> mit Pivot oben links an (x, y), ein
  // drawImage; ohne Bild die alten Rechtecke. Blatt nach seed (rot, orange, gelb), Blüte nach p.color.
  const blueteNr = (col) => { const i = BLUMEN.indexOf(col); return i < 0 ? 0 : i; };
  const particles = {
    [N('schnee')](A, p, x, y) { if (!bild(P_SCHNEE, x, y)) { A.R(x, y, 2, 2, SCHNEE); A.P(x, y, C.white); } },
    [N('blatt')](A, p, x, y) {
      const v = Math.floor(p.seed * 3) % 3;
      if (!bild(P_BLATT[v], x, y)) A.R(x, y, 2, 1, LAUB[v]);
    },
    [N('tropfen')](A, p, x, y) { if (!bild(P_TROPFEN, x, y)) A.R(x, y, 1, 2, WASSER_L); },
    [N('krume')](A, p, x, y) { if (!bild(P_KRUME, x, y)) A.P(x, y, C.woodLight); },
    [N('bluete')](A, p, x, y) {
      if (!bild(P_BLUETE[blueteNr(p.color || C.pink)], x, y)) { A.P(x, y, p.color || C.pink); A.P(x + 1, y, C.white); }
    },
  };

  // ---------------------------------------------------------------------------
  // Ausflug: Figuren gehen tagsüber von selbst auf den Hügel. Elternschalter „allein Ausflüge“, „kein Kind allein
  // zu Hause“ (03 §6.1) und den Ausflugs-Takt setzt der Kern durch (Entscheidung 15). plan fragt ihn vorab
  // (PS.Loc.excursionOk), sonst lehnt die Reise ab und die Figur winkt umsonst. Heim bringt kern:heimweg die
  // Familie gemeinsam (die Kleinen gehen mit).
  const stufe = (c) => PS.Life.stage(c);
  const GROSS = ['teen', 'erwachsen', 'senior'];
  const KLEIN = ['baby', 'kleinkind', 'kind'];

  // Ein Kind geht nur hin, wenn schon eine Große aus seinem Zuhause dort ist; mit ihr kommt es abends heim.
  // Das prüft der Kern nicht (er schaut nur, wer zu Hause bleibt).
  function grosseDort(S, c) {
    const hg = PS.Life.groupOf(PS.Life.homeOf(c));
    for (const x of S.chars) {
      if (x === c || ortVon(x) !== ORT || x.mode === 'travel' || GROSS.indexOf(stufe(x)) < 0) continue;
      if (PS.Life.homeOf(x) != null && PS.Life.groupOf(PS.Life.homeOf(x)) === hg) return true;
    }
    return false;
  }

  const FAKTOR = { winter: 1.6, sommer: 1.3, herbst: 1.2, fruehling: 1 };

  const actions = {
    [N('hingehen')]: {
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 900,
      plan(S, c, ctx) {
        const ph = ctx && ctx.phase ? ctx.phase : PS.Cal.phase(S);
        // los geht es nur von zu Hause (Gäste nie): Die Kernregel schützt die Kleinen dort, nicht an anderen Orten
        if (!PS.Life.atHome(S, c) || (ph !== 'tag' && ph !== 'morgen')) return null;
        if (regen(S)) return null;
        for (const n in c.needs) if (c.needs[n] < 40) return null;
        if (KLEIN.indexOf(stufe(c)) >= 0 && !grosseDort(S, c)) return null;
        if (!PS.Loc.excursionOk(S, [c], ORT)) return null;
        return { score: tune.ausflug * (FAKTOR[saison(S)] || 1), target: null };
      },
      run(S, c) {
        return PS.Sim.walkTo(S, c, { loc: ORT, level: 0, x: U.randi(150, 400) }, { action: N('hingehen') });
      },
      arrive(S, c) {
        c.emote = { kind: 'happy', t: 0, dur: 1.0 };
        if (PS.Sim.isVisible(S, ortVon(c))) PS.Sim.say(c, 'excited', 2);
      },
    },

    // Schneeball werfen: Rad-Eintrag (miteinander) und selten von selbst, nur im Winter auf dem Hügel
    [N('schneeball')]: {
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 120,
      ring: { icon: N('schneeball'), on: 'char', minHerzen: 0,
        when(S, a, b) { return winter(S) && ortVon(a) === ORT && ortVon(b) === ORT; } },
      plan(S, c, ctx) {
        if (!winter(S) || ortVon(c) !== ORT) return null;
        let best = null, bd = 160;
        for (const b of S.chars) {
          if (b === c || ortVon(b) !== ORT || b.mode !== 'idle' || stufe(b) === 'baby') continue;
          const d = Math.abs(b.x - c.x);
          if (d < bd) { bd = d; best = b; }
        }
        return best ? { score: tune.schneeball, target: best.id } : null;
      },
      run(S, c, plan) {
        const b = figur(S, plan && plan.target);
        if (!b) return false;
        const x = U.clamp(b.x + (b.x > c.x ? -26 : 26), 6, UFER);
        const ok = PS.Sim.walkTo(S, c, { loc: ortVon(b), level: b.level || 0, x }, { action: N('schneeball'), ziel: b.id });
        if (!ok) return PS.Sim.busy(S, c, { dur: 1.6, pose: N('werfen'), action: N('schneeball'), data: { ziel: b.id } });
        return ok;
      },
      arrive(S, c, goal) {
        const b = figur(S, goal && goal.ziel);
        if (b) c.dir = b.x >= c.x ? 1 : -1;
        PS.Sim.busy(S, c, { dur: 1.6, pose: N('werfen'), action: N('schneeball'), data: { ziel: goal && goal.ziel } });
      },
      done(S, c, data, interrupted) {
        const b = figur(S, data && data.ziel);
        if (interrupted || !b) return;
        if (sichtbar(S, b)) {
          PS.Sim.puff(S, ortVon(b), N('schnee'), b.x, b.y - 18, 8, { spread: 5, vy: -30, g: 120, life: 0.9, floor: b.y });
          PS.Sim.sfx(N('snow_crunch'), { at: b });
          PS.Sim.say(b, 'excited', 2);
        }
        b.emote = { kind: 'happy', t: 0, dur: 1.2 };
        c.needs.fun = Math.min(100, c.needs.fun + 6);
        b.needs.fun = Math.min(100, b.needs.fun + 6);
        PS.Life.bump(S, c, b, 1);
        gefuehl(S, c, 'verspielt', 2);
        gefuehl(S, b, 'verspielt', 2);
        PS.emit(N('schneeball'), { S, c, b });
      },
    },
  };

  const ARM_HOCH_R = [0, 1], ARM_HOCH_L = [1, 0];
  const poses = {
    [N('werfen')]: {
      face: 'happy',
      arms(t) { return Math.floor(t * 3) % 2 ? ARM_HOCH_R : ARM_HOCH_L; },
      fx: { every: 0.8, run(S, c) {
        if (PS.Sim.isVisible(S, ortVon(c))) PS.Sim.puff(S, ortVon(c), N('schnee'), c.x + (c.dir < 0 ? -4 : 4), c.y - 22, 2, { vy: -20, g: 100, life: 0.7 });
      } },
    },
  };

  // ---------------------------------------------------------------------------
  // Album-Sticker (weich): vier Fische und der Schneemann. HD: sticker.ausflug:<id>[.grau] (16×16 logisch,
  // linke obere Ecke an x, y); ohne Bild die alten Rechtecke.
  const STICKER_BILD = (id) => ['sticker.' + id, 'sticker.' + id + '.grau'];
  function fischSticker(i) {
    const namen = STICKER_BILD(N('fisch' + i));
    return function (x, y, grau) {
      if (bild(namen[grau ? 1 : 0], x, y, false, 'oben')) return;
      const A = PS.Art, col = grau ? C.greyLight : FISCHE[i], ink = grau ? C.grey : C.ink;
      A.R(x + 2, y + 5, 10, 6, ink); A.R(x + 3, y + 6, 8, 4, col);
      A.R(x + 12, y + 4, 3, 8, col); A.P(x + 5, y + 7, ink); A.R(x + 4, y + 9, 2, 1, grau ? C.grey : C.white);
    };
  }
  const SCHNEEMANN_BILD = STICKER_BILD(N('schneemann'));
  function schneemannSticker(x, y, grau) {
    if (bild(SCHNEEMANN_BILD[grau ? 1 : 0], x, y, false, 'oben')) return;
    const A = PS.Art, w = grau ? C.greyLight : C.white;
    A.R(x + 3, y + 8, 10, 7, w); A.R(x + 5, y + 3, 6, 6, w);
    A.R(x + 5, y + 1, 6, 2, grau ? C.grey : C.ink); A.P(x + 9, y + 5, grau ? C.grey : C.orange);
  }
  const STICKER = [
    { id: N('fisch0'), draw: fischSticker(0) }, { id: N('fisch1'), draw: fischSticker(1) },
    { id: N('fisch2'), draw: fischSticker(2) }, { id: N('fisch3'), draw: fischSticker(3) },
    { id: N('schneemann'), draw: schneemannSticker },
  ];

  // Laternen am Ort an- oder ausschalten
  function laternen(S, an) {
    for (const o of S.objects) if (o.type === T.laterne && ortVon(o) === ORT) o.state.on = an;
  }

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['ausflug:drache', 'ausflug:ente', 'ausflug:fisch', 'ausflug:frosch', 'ausflug:kueken', 'ausflug:schein', 'ausflug:schwimmer', 'sticker.ausflug:*'],
    title: 'Ausflug – Hügel & Teich',
    requires: ['grundhaus'],
    optional: ['wetter', 'kochen', 'album', 'charakter', 'gefuehle', 'miteinander', 'geld'],
    canDisable: true,

    locations: [{
      id: ORT, order: 65, icon: ICONS[N('huegel')], group: null,
      width: BREITE, fitW: 352,
      levels: [{ floorY: BODEN, ceilY: null, walk: [6, UFER] }],
      stairs: [], rooms: [],
      // Das Wasser unter der Uferlinie treffen Teich, Steg und Seerosen über ihr type.hit (20-teich.js)
      entry: { level: 0, x: 16 },
      outdoor: true, sky: true,
      isOutdoor() { return true; },
      ground() { return BODEN; },
      landing(x) { return { level: 0, x: U.clamp(x, 6, UFER) }; },          // nie ins Wasser
      tapTarget(x, y) { return y >= BODEN - 80 ? { level: 0, x: U.clamp(x, 6, UFER) } : null; },
      dropRange(level, w) { return [0, UFER - w]; },                      // Möbel nur an Land
      backdrop, backdropDyn, backdropSprite,
      ambient: N('wiese'),
    }],

    placements: [
      { id: N('heimweg'), type: T.heimweg, loc: ORT, level: 0, x: 3 },
      { id: N('hang'), type: T.hang, loc: ORT, level: 0, x: HANG_X },
      { id: N('laterne'), type: T.laterne, loc: ORT, level: 0, x: 224 },
      { id: N('spielwiese'), type: T.wiese, loc: ORT, level: 0, x: 240 },
      { id: N('picknick'), type: T.picknick, loc: ORT, level: 0, x: 276 },
      { id: N('drachenkiste'), type: T.kiste, loc: ORT, level: 0, x: 326 },
      { id: N('bank'), type: T.bank, loc: ORT, level: 0, x: 350 },
      { id: N('steg'), type: T.steg, loc: ORT, level: 0, x: 396 },
      { id: N('teich'), type: T.teich, loc: ORT, level: 0, x: 432 },
      { id: N('seerosen'), type: T.seerosen, loc: ORT, level: 0, x: 484 },
    ],

    icons: ICONS,
    render: [
      { id: N('natur'), z: 55, loc: ORT, draw: natur },          // zwischen ACTORS (50) und WEATHER (60)
      { id: N('leuchten'), z: 75, loc: ORT, draw: leuchten },    // Glanz-Durchgang zwischen NIGHT und HELD
    ],
    particles, actions, poses,

    on: {
      activated() {               // Sticker beim Album anmelden (weich)
        const al = PS.Packs.api('album');
        if (!al || typeof al.registriere !== 'function') return;
        for (let i = 0; i < STICKER.length; i++) al.registriere(STICKER[i]);
      },
      locationEnter(e) {
        const c = e.e, S = e.S;
        if (e.to !== ORT || !c || !c.needs || !S.chars || S.chars.indexOf(c) < 0) return;
        daten(S).besuche++;
        gefuehl(S, c, 'aufgeregt', 2);
        PS.emit(N('angekommen'), { S, c });
      },
      dayStart(e) {
        const S = e.S;
        laternen(S, false);
        saisonPruefen(S);
        // Wunsch „Rodeln“ im Winter (weich über charakter)
        const ch = PS.Packs.api('charakter');
        if (!ch || typeof ch.wunsch !== 'function' || !winter(S) || !U.chance(0.3)) return;
        const wer = [];
        for (const c of S.chars) if (ortVon(c) !== ORT && KLEIN.indexOf(stufe(c)) >= 0 && stufe(c) !== 'baby') wer.push(c);
        if (wer.length) ch.wunsch(S, U.pick(wer), { icon: N('schlitten'), doneOn: N('gerodelt') });
      },
      nightStart(e) { laternen(e.S, true); },
      seasonChange(e) { saisonPruefen(e.S); },
    },

    tickSlow(S) {
      saisonPruefen(S);
      if (!winter(S) && saison(S) === 'herbst') {
        // Wind weht die Blätter langsam wieder zusammen
        for (const o of S.objects) {
          if (o.type !== T.wiese || o.state.laub >= 3) continue;
          o.state.laubT = (o.state.laubT || 0) + 1;
          if (o.state.laubT >= tune.laubSek) { o.state.laubT = 0; o.state.laub++; }
        }
      }
    },
    // Start bei Nacht: Laternen gleich an (sonst schaltet nightStart sie)
    newGame(S) { daten(S); saisonPruefen(S); laternen(S, PS.Cal.daylight(S) < 0.5); },
    added(S) { daten(S); saisonPruefen(S); laternen(S, PS.Cal.daylight(S) < 0.5); },
    loaded(S) { daten(S); neuZeichnen(); },

    save: { sanitize },
    api, tune,
  });
})(globalThis.PS = globalThis.PS || {});
