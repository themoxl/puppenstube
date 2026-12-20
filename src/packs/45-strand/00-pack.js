// Pack „Strand“ – Ferien am Meer (01 §3 Block 33, Welle 3, Größe L). Ordner-Pack, Datei 1 von 3.
//
// Tut: neuer Ort 'strand' (560 px): Ferienhäuschen mit Zimmer (Bett, Muschellampe, Muschelbrett), Düne mit
//      Strandhafer, Strandbude, Strandkörbe, Sandburg, Krebs, Muscheln, Flaschenpost mit Schatzkarte und
//      Schatztruhe, Badestelle mit Schwimmring, Schwanen-Tretboot am Steg, Leuchtturm. Fernes Meer mit
//      springenden Delfinen und Möwen, flaches Wasser vorne (die Figuren waten, nie tiefer als bis zur Brust).
//      Figuren fahren tagsüber von selbst an den Strand (Kern-Schalter „Figuren machen allein Ausflüge“, kein Kind
//      allein). Abends oder nach tune.bleiben Sekunden fährt eine Erwachsene die Kleinen im Auto heim
//      (strand:heimfahren, nur mit Auto am Strand); sonst bringt kern:heimweg die Familie heim.
// Dateien: 00-pack.js (Ort, Kulisse, Wasser und Leuchten, Töne, Partikel, Spielstand, Ausflug, Ereignisse),
//          10-dinge.js (Strandkorb, Sandburg, Tretboot, Leuchtturm, Strandbude, Laterne, Ferienzimmer, Hand-Dinge),
//          20-meer.js (Badestelle/Welle, Flaschenpost, Schatztruhe, Muscheln, Krebs, tickSlow).
// Bietet: Ereignisse 'strand:angekommen' {S, c}, 'strand:welle' {S, o}, 'strand:schatzkarte' {S, o, truhe, c},
//         'strand:schatz' {S, o, c}, 'strand:muschel' {S, o, c, art};
//         API (PS.Packs.api('strand')): ORT, daten(S), welle(S, o?), flaschenpost(S), flascheLesen(S, o, c?),
//         ausgraben(S, o), oeffnen(S, o, c?), muschelSammeln(S, o, c?), muscheln(S) → [6 × bool], kaufen(S, o, c).
// Nutzt: PS.Loc (Ort, of, get, groupOf), PS.Sim (puff, sfx, say, loop, walkTo, findChar, gameNow, metricsOf, give, useItem,
//        isVisible), PS.Life.homeOf, PS.Cal (daylight,
//        phase, season), PS.Env (weather, temp), PS.World.addObject (Schatztruhe, falls sie fehlt), PS.Wallet (Eis
//        1 Münze, sonst geschenkt; Schatz bringt Münzen), PS.Feelings (verspielt, stolz, aufgeregt, zufrieden,
//        gluecklich), PS.Settings ('kern', 'ausfluege'); Ereignisse activated, viewChanged, locationEnter/-Leave,
//        dayStart, nightStart; c.ext.strand = { an } (Ankunft, Spielzeit);
//        Filter objectAvailable. Weich über PS.Packs.api: album (registriere/gefunden: 6 Muschel-Sticker und
//        Schatz-Sticker), charakter (wunsch: Wunsch „Strand“ im Sommer), fahrzeuge (fahren(S, [ids], ORT): Ausflug
//        im Auto; liefert es false, gehen die Figuren zu Fuß; autos(S): Heimfahrt nur, wenn am Strand ein Auto steht).
// Kern-Wünsche (offen): Typ-Feld glow statt des eigenen Leucht-Hooks (Entscheidung 9, Umstellung in der Politur).
//        Erledigt: plan/core-requests/strand-heimweg.md (kern:heimweg nimmt PS.Life.homeOf, Familie geht mit).
// Stil: Farben aus PS.C oder daraus gemischt (einmal beim Laden), Umriss C.ink über box(), keine Zufallsaufrufe
//       beim Zeichnen, Lichter blinken höchstens mit 2 Hz.
// HD (plan/04 §5, H2 Teil 2): Ortsbild 'ort.strand' (backdropSprite, art/ort-strand.*), Delfine und Möwen in
//       backdropDyn sowie das Wasser vorn (Render-Haken) als Bilder über A.spr; Glitzern, Schaum, Tönung (über
//       einfarbige Wasser-Masken) und Lichtkegel bleiben Code. Uferlinie schräg (uferX), Nacht des Orts in ortNacht()
//       (Raumdunkel genau über dem Ferienzimmer). Partikel p.strand:*, Symbol icon.strand:muschel (Wunsch, A.icon),
//       Typen in 10-dinge.js/20-meer.js mit sprite. Die alten Zeichenfunktionen bleiben Rückfall (bis H3).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'strand', ORT = 'strand';
  const BREITE = 560;
  const BODEN = 190;
  const UFER = 446;                       // ab hier flaches Wasser vorne (alte Kulisse, Rückfall)
  // Uferlinie im HD-Ortsbild (logisch, gleiche Formel in art-src/ort-strand.mjs): schräg und sanft gewellt statt
  // senkrechter Kante; bei y 190 liegt sie bei x ≈ 429. Wasser vorn beginnt links davon bei WASSER_X.
  const uferX = (ly) => 418 + (ly - 176) * 0.8 + 2.5 * Math.sin((ly - 176) * 0.45);
  const WASSER_X = 420;
  // Ferienzimmer (Raum des Orts): das Nachtdunkel deckt genau Tapete und Holzboden, nicht Balken und Wand
  const ZIMMER = { id: 'strand:ferienzimmer', x0: 8, x1: 96, y0: 126 };
  const NACHT = '#141838';                 // Nachtschleier wie 43-himmel.js drawNight

  // Typnamen (Zeichnen und Logik stehen in 10-dinge.js und 20-meer.js)
  const T = {
    korb: 'strand:strandkorb', burg: 'strand:sandburg', boot: 'strand:tretboot', turm: 'strand:leuchtturm',
    bude: 'strand:strandbude', laterne: 'strand:laterne', bett: 'strand:ferienbett', lampe: 'strand:deckenlampe',
    brett: 'strand:muschelbrett', welle: 'strand:welle', flasche: 'strand:flaschenpost', truhe: 'strand:schatztruhe',
    muschel: 'strand:muschel', krebs: 'strand:krebs',
  };
  const WELLEN_LOOP = 'strand:beach_wave';

  // ---------------------------------------------------------------------------
  // Farben (Kulisse sehr hell, nur einmal gemischt)
  const SAND = '#f5dc9b';
  const SAND_L = U.mix(SAND, C.white, 0.45);
  const SAND_D = U.mix(SAND, C.ink, 0.16);
  const SAND_N = U.mix(SAND, C.brown, 0.3);         // nasser Sand am Ufer
  const MEER_F = U.mix(C.glass, C.blue, 0.22);      // fernes Meer
  const MEER_F2 = U.mix(C.glass, C.blue, 0.38);
  const MEER_H = U.mix(C.blue, C.glass, 0.3);       // Horizont
  const MEER_GLANZ = U.mix(C.glass, C.white, 0.6);
  const WASSER = U.mix(C.glass, C.teal, 0.4);       // flaches Wasser vorne
  const WASSER_L = U.mix(WASSER, C.white, 0.5);
  const WASSER_G = U.mix(WASSER, SAND, 0.55);       // Grund, durchs Wasser zu sehen (flach!)
  const HUETTE = U.mix(C.white, C.blue, 0.18);
  const HUETTE_D = U.mix(HUETTE, C.ink, 0.2);
  const DACH = U.mix(C.blue, C.white, 0.2);
  const DACH_L = U.mix(DACH, C.white, 0.35);
  const DACH_D = U.mix(DACH, C.ink, 0.25);
  const TAPETE = '#d6eef7', TAPETE2 = '#bfe0ee';
  const DELFIN = U.mix(C.blue, C.grey, 0.45);
  const MEER_N = U.mix(C.blue, C.ink, 0.55);         // Abendtönung des Wassers (das helle Meer bliebe sonst hell)
  const LICHT = '#fff3b0';

  // Delfine in der Ferne (ohne Umriss, hell), zwei Bilder: steigend und fallend
  const DELFIN_AUF = ['.......dd.', '.....dddd.', '..dddddw..', '.dddddd...', 'd..d......'];
  const DELFIN_AB = ['.d........', '..dddd....', '...ddddwd.', '.....ddddd', '.......d..'];
  const DELFIN_PAL = { d: DELFIN, w: C.white };

  // HD-Bilder (art/ort-strand.json): Delfine (Pivot oben links wie A.map), Möwen-Tag (Pivot = (mx, my)), Wasser vorn
  const B_DELFIN_AUF = 'ort.strand.delfin.auf', B_DELFIN_AB = 'ort.strand.delfin.ab';
  const B_MOEWE = 'ort.strand.moewe', B_WASSER = 'ort.strand.wasser';
  // einfarbige Masken für die Abendtönung: genau das sichtbare Wasser (ohne Häuschen, Düne, Steg, Sand)
  const B_MASKE_MEER = 'ort.strand.maske.meer', B_MASKE_WASSER = 'ort.strand.maske.wasser', MASKE_Y = 84;
  // Bild zeichnen, wenn es da ist (sonst false: der alte Code zeichnet). x, y logisch, Halbpixel erlaubt.
  function bild(A, name, x, y, anchor) {
    const Sp = PS.Sprites;
    if (!Sp || !name || !Sp.drawable(name)) return false;
    A.spr(name, x, y, false, anchor);
    return true;
  }
  // Frame eines frameTags zur Zeit t (ohne PS.Sprites: der Tag-Name, zeichnet dann nichts)
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);

  // Ortssymbol und Wunsch-Bild: Jakobsmuschel (7×7, ohne Umriss, 3 Farben)
  const MUSCHEL_ICON = {
    rows: ['..ooo..', '.ololo.', 'olololo', 'olololo', '.ololo.', '..ooo..', '.ddddd.'],
    pal: { o: C.orange, l: '#ffd6a8', d: U.mix(C.orange, C.ink, 0.3) },
  };

  const P_MUSCHEL = ['p.strand:muschel.0', 'p.strand:muschel.1', 'p.strand:muschel.2', 'p.strand:muschel.3',
    'p.strand:muschel.4', 'p.strand:muschel.5'];

  // Strandhafer auf der Düne: [x, y]
  const HAFER = [[108, 172], [126, 164], [140, 160], [156, 157], [170, 160], [186, 165], [200, 171]];
  // Düne: [x0, x1, y] von unten nach oben
  const DUENE = [[100, 214, 172], [110, 204, 168], [120, 194, 164], [132, 182, 160], [144, 170, 157]];

  // ---------------------------------------------------------------------------
  // Spielstand S.ext.strand (auch Initialisierer)
  const zahl = (v, lo, hi, def) => {
    const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
    return isFinite(n) ? U.clamp(Math.floor(n), lo, hi) : def;
  };
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    return {
      gefunden: zahl(d.gefunden, 0, 63, 0),       // Bitmaske: welche der 6 Muschelarten gefunden sind
      karten: zahl(d.karten, 0, 1e6, 0),          // gelesene Schatzkarten
      schaetze: zahl(d.schaetze, 0, 1e6, 0),      // geöffnete Truhen
      besuche: zahl(d.besuche, 0, 1e6, 0),        // Ankünfte am Strand
      flascheT: zahl(d.flascheT, 0, 3600, 60),    // Spielsekunden bis zur nächsten Flaschenpost
    };
  }
  // Daten des Packs (der Kern legt sie über save.sanitize an)
  const daten = (S) => S.ext[ID];
  const ortVon = (e) => e.loc || PS.Loc.home;

  const tune = { flascheSek: 150, muschelSek: 40, muenzen: 3, ausflug: 12, bleiben: 100, reichweite: 220 };

  // Öffentliche Funktionen; 10-dinge.js und 20-meer.js hängen ihre an dasselbe Objekt (PS.Packs.def(ID).api)
  const api = {
    ORT, T, daten, sanitize,
    muscheln(S) {
      const bits = daten(S).gefunden, out = [];
      for (let i = 0; i < 6; i++) out.push(!!(bits & (1 << i)));
      return out;
    },
    // gemeinsame Helfer der Ordner-Dateien
    _farben: { SAND, SAND_L, SAND_D, SAND_N, WASSER, WASSER_L, WASSER_G, LICHT, HUETTE, HUETTE_D },
    _bild: bild, _anim: anim,
    _tune: tune,
    // Effekte nur im angezeigten Ort (02 §4.12): Antippen ist immer sichtbar, Autonomes nicht unbedingt
    _sichtbar: (S, o) => PS.Sim.isVisible(S, ortVon(o)),
    // Sammelsache an das Album melden (weich)
    _album(S, id) {
      const al = PS.Packs.api('album');
      if (al && typeof al.gefunden === 'function') al.gefunden(S, id);
    },
  };

  // ---------------------------------------------------------------------------
  // Kulisse
  function backdrop(A, S, view) {
    const R = A.R, P = A.P;
    // fernes Meer bis zum Horizont
    R(0, 107, BREITE, 71, MEER_F);
    R(0, 107, BREITE, 1, MEER_H);
    R(0, 108, BREITE, 2, MEER_F2);
    for (let i = 0; i < 16; i++) R((i * 61 + 13) % BREITE, 141 + ((i * 7) % 30), 4 + (i % 3), 1, MEER_F2);
    // Sand mit Körnchen
    R(0, 176, UFER, 40, SAND);
    R(0, 176, UFER, 1, SAND_L);
    for (let i = 0; i < 34; i++) P(((i * 37 + 5) % 420) + 4, 180 + ((i * 13) % 34), SAND_D);
    for (let k = 0; k < 10; k++) R(398 + ((k * 5) % 11) - k, 177 + k * 4, UFER - 398 - ((k * 5) % 11) + k, 4, SAND_N);   // nasser Sand, Kante ausgefranst
    // flaches Wasser vorne rechts, der Grund schimmert durch
    R(UFER, 176, BREITE - UFER, 40, WASSER);
    R(UFER, 176, BREITE - UFER, 1, WASSER_L);
    R(UFER, 208, BREITE - UFER, 8, WASSER_G);
    // Düne mit Strandhafer (Themenfarben: im Herbst/Winter färbt das Wetter-Pack mit)
    for (let i = 0; i < DUENE.length; i++) {
      const d = DUENE[i];
      R(d[0], d[2], d[1] - d[0], 4, SAND);
      R(d[0], d[2], d[1] - d[0], 1, SAND_L);
    }
    const gras = A.theme('gras', C.grass), grasD = A.theme('grasDunkel', C.grassDark);
    for (let i = 0; i < HAFER.length; i++) {
      const gx = HAFER[i][0], gy = HAFER[i][1];
      R(gx, gy - 5, 1, 5, gras); R(gx + 2, gy - 4, 1, 4, grasD); P(gx - 1, gy - 3, gras); P(gx + 3, gy - 6, gras);
    }
    huette(A);
    // Steg ins Wasser
    R(478, 181, 62, 3, C.wood);
    R(478, 181, 62, 1, C.woodLight);
    for (let k = 0; k < 6; k++) R(480 + k * 11, 184, 2, 28, C.woodDark);
    // Wegweiser mit Muschel am Eingang
    R(127, 170, 2, 20, C.woodDark);
    A.box(121, 162, 14, 9, C.woodLight);
    P(126, 165, C.orange); R(127, 165, 2, 1, C.orange); P(129, 165, C.orange); R(126, 166, 4, 2, C.orange); P(127, 168, C.orange);
  }

  // Ferienhäuschen im Schnitt wie das Puppenhaus: Dach, Decke, Tapete mit Muscheln, Bullauge, Holzboden
  function huette(A) {
    const R = A.R, P = A.P;
    const dach = A.theme('dach', DACH);
    for (let i = 0; i < 11; i++) {
      const w = 24 + i * 8;
      R(52 - w / 2, 98 + i * 2, w, 2, i === 0 ? DACH_L : dach);
    }
    R(0, 120, 104, 1, DACH_D);
    R(4, 121, 96, 5, C.slab);
    R(4, 125, 96, 1, C.slabDark);
    // Außenwände aus Brettern, rechts mit Türöffnung
    R(2, 121, 6, 69, HUETTE);
    R(96, 121, 6, 37, HUETTE);
    for (let k = 0; k < 11; k++) R(2, 126 + k * 6, 6, 1, HUETTE_D);
    for (let k = 0; k < 6; k++) R(96, 126 + k * 6, 6, 1, HUETTE_D);
    R(96, 157, 6, 1, C.inkSoft);
    // Tapete mit kleinen Muscheln
    R(8, 126, 88, 61, TAPETE);
    for (let r = 0; r < 5; r++) {
      for (let k = 0; k < 7; k++) {
        const sx = 12 + k * 12 + (r % 2) * 6, sy = 133 + r * 11;
        R(sx, sy, 3, 1, TAPETE2); P(sx + 1, sy - 1, TAPETE2);
      }
    }
    // Bullauge
    R(72, 136, 12, 12, C.woodDark);
    R(73, 137, 10, 10, C.glass);
    P(72, 136, TAPETE); P(83, 136, TAPETE); P(72, 147, TAPETE); P(83, 147, TAPETE);
    R(75, 139, 3, 2, C.white);
    // Holzboden und Balken
    R(8, 187, 88, 3, C.wood);
    R(8, 187, 88, 1, C.woodLight);
    R(2, 190, 100, 2, C.woodDark);
    R(100, 188, 8, 2, C.woodLight);
  }

  // Wasser abends abdunkeln (der Kern-Nachtschleier allein lässt das helle Meer zu hell). Mit HD-Ortsbild über die
  // Maske (nur Wasser, das Häuschen und die Düne bleiben frei), sonst als Rechteck (x, y, w, h).
  function toenen(A, dl, maske, mx, my, x, y, w, h) {
    if (dl >= 0.9) return;
    const g = A.g();
    g.globalAlpha = (1 - dl) * 0.35;
    if (!bild(A, maske, mx, my)) A.R(x, y, w, h, MEER_N);
    g.globalAlpha = 1;
  }
  const hdOrt = () => !!PS.Sprites && PS.Sprites.drawable('ort.strand');

  // Bewegte Kulisse: Glitzern, Delfine in der Ferne, Möwen, Schaum am Ufer (keine Allokation)
  function backdropDyn(A, S, view) {
    const R = A.R, P = A.P, t = S.time;
    toenen(A, view.dl, B_MASKE_MEER, 0, MASKE_Y, 104, 107, BREITE - 104, 69);
    for (let i = 0; i < 7; i++) {                  // Glitzern nur auf dem Meer: nicht über Häuschen und Düne
      const gx = Math.round((t * 5 + i * 83) % BREITE), gy = 123 + i * 7;
      if (gx < 106 || (gx < 222 && gy >= 153)) continue;
      R(gx, gy, 3, 1, MEER_GLANZ);
    }
    for (let i = 0; i < 2; i++) {
      const ph = (t + i * 5.5) % 11;
      if (ph >= 1.6) continue;
      const k = ph / 1.6;
      const dx = Math.round(230 + i * 150 + k * 26), dy = Math.round(150 - Math.sin(k * Math.PI) * 12);
      if (!bild(A, k < 0.5 ? B_DELFIN_AUF : B_DELFIN_AB, dx, dy)) A.map(dx, dy, k < 0.5 ? DELFIN_AUF : DELFIN_AB, DELFIN_PAL);
      if (k < 0.2 || k > 0.8) { P(dx + (k < 0.5 ? 1 : 8), 154, C.white); P(dx + (k < 0.5 ? 0 : 9), 153, MEER_GLANZ); }
    }
    for (let i = 0; i < 2; i++) {
      const mx = Math.round(((t * (11 + i * 3) + i * 300) % (BREITE + 60)) - 30);
      const my = Math.round(50 + i * 22 + Math.sin(t * 1.4 + i) * 3);
      if (bild(A, anim(B_MOEWE, t + i / 3), mx, my)) continue;   // .0 Flügel hoch, .1 flach (3 Hz, Versatz je Möwe)
      const auf = Math.floor(t * 3 + i) % 2 === 0;
      P(mx + 2, my, C.white);
      if (auf) { P(mx, my - 2, C.greyDark); P(mx + 1, my - 1, C.white); P(mx + 3, my - 1, C.white); P(mx + 4, my - 2, C.greyDark); }
      else { R(mx, my, 2, 1, C.white); R(mx + 3, my, 2, 1, C.white); P(mx - 1, my + 1, C.greyDark); P(mx + 5, my + 1, C.greyDark); }
    }
    if (hdOrt()) {                                 // Spülsaum: läuft am schrägen Ufer sanft auf und zurück
      for (let ly = 177; ly < 216; ly += 1.5) {
        const d = 2 + 2 * Math.sin(t * 0.8 - (ly - 176) * 0.06);
        R(uferX(ly) - d - 1, ly, 2, 0.5, (ly * 2) % 3 ? C.white : WASSER_L);
      }
      return;
    }
    const sx = Math.round(422 + Math.sin(t * 0.8) * 10);
    R(sx, 186, UFER - sx + 2, 1, C.white);
    R(sx + 4, 187, UFER - sx - 2, 1, WASSER_L);
  }

  // ---------------------------------------------------------------------------
  // Render-Hooks: Wasser vor den Figuren (sie waten) und Lichter in der Nacht
  function wasserVorn(A, S, view) {
    const t = S.time, wob = Math.round(Math.sin(t * 1.3));
    const top = 186 + wob, f = Math.floor(t * 6);
    if (bild(A, B_WASSER, WASSER_X, top)) {   // Bild 140×30 logisch, Pivot oben links, linke Kante = Uferlinie
      const x0 = Math.ceil(uferX(top)) + 2, w = BREITE - x0;
      for (let i = 0; i < 6; i++) A.P(x0 + ((i * 19 + f) % w), top + 1 + (i % 2), C.white);
      toenen(A, view.dl, B_MASKE_WASSER, WASSER_X, top);
      return;
    }
    const w = BREITE - UFER;
    A.R(UFER, top, w, 216 - top, WASSER);
    A.R(UFER, top, w, 1, WASSER_L);
    A.R(UFER, 209, w, 7, WASSER_G);
    for (let i = 0; i < 6; i++) A.P(UFER + ((i * 19 + f) % w), top + 1 + (i % 2), C.white);
    toenen(A, view.dl, null, 0, 0, UFER, top, w, 216 - top);
  }

  // Nacht am Strand (ersetzt 43-himmel.js drawNight für diesen Ort): draußen derselbe Schleier, das Ferienzimmer
  // ohne Licht dunkler bzw. mit Licht warm, aber genau über Tapete und Boden (Kern-Rechteck reicht 3 px tiefer)
  function ortNacht(A, S, view, dark) {
    const g = A.g(), ex = view.extra || 0;
    g.globalAlpha = dark * 0.45;
    A.R(view.camX || 0, -ex, view.viewW || BREITE, PS.H + ex, NACHT);
    const an = PS.Sim.roomLit(S, ZIMMER.id);
    g.globalAlpha = dark * (an ? 0.16 : 0.38);
    A.R(ZIMMER.x0, ZIMMER.y0, ZIMMER.x1 - ZIMMER.x0, BODEN - ZIMMER.y0, an ? C.lightWarm : NACHT);
    g.globalAlpha = 1;
  }

  function leuchten(A, S, view) {
    const L = view && view.L;
    if (!L || !view.loc) return;
    const nacht = view.dl < 0.5;
    const g = A.g(), objs = S.objects;
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if (o.held || ortVon(o) !== view.loc) continue;
      const fy = L.floorY(o.level), x = Math.round(o.x);
      if (o.type === T.turm) {
        if (!nacht && !(o.state.licht > 0)) continue;
        const cx = x + 12, cy = fy - 80 + 10, my = cy + 0.5;
        // Das Licht kreist (eine Runde in 3 s): ein Lichtkegel, der nach außen breiter und blasser wird; zur Seite
        // lang, nach vorn kurz, dann leuchtet die Lampe ringsum
        const c = Math.cos(S.time * 2.1), seite = c >= 0 ? 1 : -1, len = 6 + 2 * Math.round(19 * Math.abs(c));
        for (let k = 0; k < len; k += 2) {
          const q = k / len, h = 1.5 + k * 0.17, bx = seite > 0 ? cx + 3 + k : cx - 5 - k;
          g.globalAlpha = 0.28 * Math.pow(1 - q, 1.3);
          A.R(bx, my - h, 2, 2 * h, LICHT);
          g.globalAlpha = 0.22 * (1 - q);
          A.R(bx, my - h * 0.4, 2, h * 0.8, LICHT);
        }
        const rund = 0.3 * (1 - Math.abs(c));
        if (rund > 0.02) {
          g.globalAlpha = rund;
          A.R(cx - 5, my - 2.5, 10, 5, LICHT);
          A.R(cx - 2.5, my - 5, 5, 10, LICHT);
        }
        g.globalAlpha = 1;
        A.R(cx - 2, cy - 1, 4, 4, LICHT);
      } else if (o.type === T.laterne) {
        if (!o.state.on) continue;
        const y = fy - 28;
        g.globalAlpha = 0.12;                              // runder Schein (zwei Kreuz-Rechtecke statt Kasten)
        A.R(x - 4, y + 1, 18, 10, C.lightWarm);
        A.R(x - 1, y - 2, 12, 16, C.lightWarm);
        g.globalAlpha = 1;
        A.R(x + 2, y + 3, 6, 5, LICHT);
      } else if (o.type === T.bude && nacht) {
        const y = fy - 30 + 13;
        g.globalAlpha = 0.25;
        A.R(x - 1, y - 2, 32, 5, C.lightWarm);
        g.globalAlpha = 1;
        for (let k = 0; k < 5; k++) A.P(x + 3 + k * 6, y, k % 2 ? C.pink : LICHT);
      }
    }
    g.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------
  // Töne (03 §4: erzeugt, kurz, weich; Spitzen unter den Grenzen aus §4.2)
  const sounds = {
    'strand:beach_gull'(A, c, d, t, p, v) {      // Umgebung: zwei leise Möwenrufe
      A.T(c, d, t, { w: 'triangle', fc: [[0, 1350 * p], [0.07, 1650 * p], [0.24, 950 * p]], a: 0.012, h: 0.04, r: 0.16, v: 0.13 * v, lp: 2600 });
      return A.T(c, d, t + 0.32, { w: 'triangle', fc: [[0, 1250 * p], [0.07, 1550 * p], [0.22, 900 * p]], a: 0.012, h: 0.03, r: 0.15, v: 0.1 * v, lp: 2600 });
    },
    'strand:beach_crab'(A, c, d, t, p, v) {      // Scheren klappern
      let end = t;
      for (let i = 0; i < 3; i++) end = Math.max(end, A.N(c, d, t + i * 0.075, { f: 2500 * p, q: 3, a: 0.002, r: 0.035, v: 0.42 * v }));
      return Math.max(end, A.T(c, d, t + 0.24, { f: 620 * p, f2: 820 * p, gl: 0.06, a: 0.004, r: 0.08, v: 0.12 * v }));
    },
    'strand:beach_treasure'(A, c, d, t, p, v) {  // Schatz: helles Glitzer-Arpeggio (C-Dur-Pentatonik)
      const f = [1047, 1319, 1568, 2093];
      let end = t;
      for (let i = 0; i < f.length; i++) end = Math.max(end, A.T(c, d, t + i * 0.09, { f: f[i] * p, a: 0.004, h: 0.02, r: 0.3, v: 0.2 * v }));
      return end;
    },
    'strand:beach_splash'(A, c, d, t, p, v) {    // Welle rauscht heran
      A.N(c, d, t, { ft: 'lowpass', fc: [[0, 700 * p], [0.3, 1400 * p], [0.7, 320 * p]], q: 0.8, a: 0.08, h: 0.15, r: 0.45, v: 0.55 * v });
      return A.N(c, d, t + 0.35, { f: 1800 * p, q: 0.9, a: 0.01, r: 0.25, v: 0.25 * v });
    },
    'strand:beach_bell'(A, c, d, t, p, v) {      // Glöckchen der Strandbude
      A.T(c, d, t, { f: 1760 * p, a: 0.002, r: 0.55, v: 0.15 * v });
      return A.T(c, d, t + 0.01, { f: 2637 * p, a: 0.002, r: 0.32, v: 0.06 * v });
    },
    'strand:beach_shell'(A, c, d, t, p, v) {     // Muschel gefunden
      A.T(c, d, t, { f: 1319 * p, f2: 1760 * p, gl: 0.08, a: 0.004, r: 0.22, v: 0.16 * v });
      return A.T(c, d, t + 0.1, { f: 2093 * p, a: 0.004, r: 0.3, v: 0.12 * v });
    },
    'strand:beach_bottle'(A, c, d, t, p, v) {    // Korken plopp, Papier raschelt
      A.T(c, d, t, { f: 640 * p, f2: 320 * p, gl: 0.04, a: 0.002, r: 0.07, v: 0.35 * v });
      return A.N(c, d, t + 0.12, { f: 3000 * p, q: 0.8, a: 0.01, h: 0.12, r: 0.16, v: 0.22 * v });
    },
    'strand:beach_light'(A, c, d, t, p, v) {     // Leuchtturm: weicher Glockenton
      A.T(c, d, t, { w: 'triangle', f: 784 * p, a: 0.006, r: 0.6, v: 0.13 * v });
      return A.T(c, d, t + 0.16, { w: 'triangle', f: 1175 * p, a: 0.006, r: 0.45, v: 0.08 * v });
    },
  };

  const loops = {
    // Meeresrauschen, solange der Strand angezeigt wird (blendet in 0,3 s ein und aus)
    [WELLEN_LOOP]: {
      start(A, c, d) {
        const t = c.currentTime;
        const src = c.createBufferSource();
        src.buffer = A.noiseBuf(c);
        src.loop = true;
        const f = A.filt(c, 'lowpass', 430, 0.6);
        const gain = c.createGain();
        const lfo = c.createOscillator(), tiefe = c.createGain();
        lfo.frequency.value = 0.13;
        tiefe.gain.value = 0.045;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.07, t + 0.3);
        lfo.connect(tiefe); tiefe.connect(gain.gain);
        src.connect(f); f.connect(gain); gain.connect(d);
        src.start(t, A.rnd(0, 1.5)); lfo.start(t);
        return function stop() {
          const t2 = c.currentTime;
          gain.gain.cancelScheduledValues(t2);
          gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), t2);
          gain.gain.linearRampToValueAtTime(0.0001, t2 + 0.3);
          src.stop(t2 + 0.35);
          lfo.stop(t2 + 0.35);
        };
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Ausflug: Figuren fahren tagsüber von selbst an den Strand und nach tune.bleiben Sekunden oder abends heim
  const GROSS = ['teen', 'erwachsen', 'senior'];
  const klein = (c) => c.stage === 'baby' || c.stage === 'kleinkind' || c.stage === 'kind';
  const gross = (c) => GROSS.indexOf(c.stage) >= 0;
  const home = (c) => PS.Life.homeOf(c);
  // Ist ein Großer aus c's Zuhause am Strand (oder auf dem Weg dorthin)?
  function grossDort(S, c) {
    for (const x of S.chars) {
      if (x !== c && gross(x) && home(x) === home(c) && (ortVon(x) === ORT || (x.travel && x.travel.to === ORT))) return true;
    }
    return false;
  }

  // Darf c los, ohne dass ein Kind allein zurückbleibt? Kinder fahren nur, wenn ein Großer schon dort ist.
  function darfLos(S, c) {
    if (klein(c)) return grossDort(S, c);
    const hier = ortVon(c);
    let grossHier = 0, kleinHier = 0;
    for (const x of S.chars) {
      if (x === c || ortVon(x) !== hier) continue;
      if (gross(x)) grossHier++; else if (klein(x)) kleinHier++;
    }
    return kleinHier === 0 || grossHier > 0;
  }
  const gruppe = (loc) => (loc != null && PS.Loc.groupOf ? PS.Loc.groupOf(loc) : loc);
  // fahrzeuge-API, wenn am Strand ein freies Auto steht (weich), sonst null
  function autoAmStrand(S) {
    const fz = PS.Packs.api('fahrzeuge');
    if (!fz || typeof fz.fahren !== 'function' || typeof fz.autos !== 'function') return null;
    for (const o of fz.autos(S) || []) if (o && ortVon(o) === ORT && !o.held && !o.travel) return fz;
    return null;
  }
  // Im Auto fahren (weich über fahrzeuge). Nicht, solange jemand anderes im Ort gerade zu einem Auto geht, um
  // einzusteigen: fahrzeuge nähme ihn nicht mit, und er bliebe ohne Platz zurück (Fehler in fahrzeuge, gemeldet).
  function imAuto(S, ids, ziel) {
    const fz = PS.Packs.api('fahrzeuge');
    if (!fz || typeof fz.fahren !== 'function') return false;
    const erste = PS.Sim.findChar(S, ids[0]);
    if (typeof fz.autos === 'function' && erste) {
      for (const o of fz.autos(S) || []) {
        if (!o || ortVon(o) !== ortVon(erste) || !Array.isArray(o.occ)) continue;
        for (const id of o.occ) {
          if (id == null || ids.indexOf(id) >= 0) continue;
          const x = PS.Sim.findChar(S, id);
          if (x && !(x.mode === 'use' && x.use && x.use.objId === o.id)) return false;
        }
      }
    }
    return !!fz.fahren(S, ids, ziel);
  }
  const amStrandSeit = (S, c) => {
    const d = c.ext && c.ext[ID];
    return PS.Sim.gameNow(S) - (d && typeof d.an === 'number' ? d.an : -1e9);
  };

  const actions = {
    'strand:hingehen': {
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 900,
      plan(S, c, ctx) {
        // Kern-Schalter (Entscheidung 15); setzt der Kern ihn selbst durch, ist die Abfrage nur doppelt
        if (PS.Settings.get('kern', 'ausfluege') === false) return null;
        if (ctx.loc === ORT || home(c) == null || (ctx.phase !== 'tag' && ctx.phase !== 'morgen')) return null;
        const w = PS.Env.weather(S);
        if (w === 'regen' || w === 'schnee') return null;
        for (const n in c.needs) if (c.needs[n] < 40) return null;
        if (!darfLos(S, c)) return null;
        const zeit = PS.Cal.season(S);
        const score = tune.ausflug * (zeit === 'sommer' ? 2 : zeit === 'winter' ? 0.3 : 1);
        return { score, target: null };
      },
      run(S, c, plan) {
        if (imAuto(S, [c.id], ORT)) return true;              // weich: mit dem Auto, wenn das Pack das anbietet
        return PS.Sim.walkTo(S, c, { loc: ORT, level: 0, x: U.randi(180, 380) }, { action: 'strand:hingehen' });
      },
      arrive(S, c) {
        c.emote = { kind: 'happy', t: 0, dur: 1.0 };
        if (PS.Sim.isVisible(S, ortVon(c))) PS.Sim.say(c, 'excited', 2);
      },
    },
    // Heimfahrt im Auto: abends oder nach tune.bleiben Sekunden fährt eine Erwachsene mit dem Auto heim, das am
    // Strand steht, und nimmt die Kleinen ihres Zuhauses mit (das Auto kommt so wieder heim). Ohne Auto am Strand
    // bringt kern:heimweg die Familie heim (nachts oder wenn ein Bedürfnis fehlt, kein Kind allein).
    'strand:heimfahren': {
      band: 'routine', cooldown: 20, stages: ['erwachsen', 'senior'],
      plan(S, c, ctx) {
        const ziel = home(c);
        if (ctx.loc !== ORT || ziel == null || ziel === ORT) return null;      // Gäste: kern:heimweg
        if (ctx.dl >= 0.5 && ctx.phase !== 'abend' && amStrandSeit(S, c) < tune.bleiben) return null;
        if (!autoAmStrand(S)) return null;
        return { score: 60, target: ziel };
      },
      run(S, c, plan) {
        if (!autoAmStrand(S)) return false;
        const ids = [c.id], heim = gruppe(plan.target);
        for (const x of S.chars) {
          if (x !== c && klein(x) && ortVon(x) === ORT && x.mode !== 'travel' && gruppe(home(x)) === heim) ids.push(x.id);
        }
        return imAuto(S, ids, plan.target);
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Startaufstellung: verschiedene Muscheln
  function aufstellen(S) {
    let n = 0;
    for (const o of S.objects) {
      if (o.type === T.muschel && ortVon(o) === ORT) { o.state.art = [0, 2, 4][n % 3]; n++; }
    }
  }

  function laternen(S, an) {
    for (const o of S.objects) if (o.type === T.laterne && ortVon(o) === ORT) o.state.on = an;
  }

  PS.Packs.register({
    id: ID, version: 1,
    coreApi: 2,
    title: 'Strand – Ferien am Meer',
    requires: ['grundhaus'],
    optional: ['wetter', 'album', 'wasserspass', 'fahrzeuge', 'geld', 'gefuehle', 'charakter'],
    canDisable: true,

    locations: [{
      id: ORT, order: 60, icon: MUSCHEL_ICON, group: null,          // Ortsknopf: 7×7-Karte (Vertrag 1; HD-Bild: Kern-Wunsch)
      width: BREITE, fitW: 352, focusX: 300,           // Blick auf Körbe, Burg, Flaschenpost und Welle
      levels: [{ floorY: BODEN, ceilY: null, walk: [6, BREITE - 6] }],
      stairs: [],
      rooms: [{ id: ZIMMER.id, level: 0, x0: ZIMMER.x0, x1: ZIMMER.x1, y0: ZIMMER.y0, y1: BODEN, paper: TAPETE, paper2: TAPETE2, pattern: 'plain', floor: 'wood' }],
      hotspots: [],
      entry: { level: 0, x: 112 },
      outdoor: true, sky: true,
      isOutdoor(x, y) { return !(x >= 2 && x <= 102 && y >= 98); },
      ground() { return BODEN; },
      backdrop, backdropDyn, night: ortNacht,
      backdropSprite: 'ort.strand',                    // HD-Ortsbild; backdrop bleibt Rückfall (bis H3)
      ambient: 'strand:meer',
    }],

    placements: [
      { id: 'strand:bett', type: T.bett, loc: ORT, level: 0, x: 12 },
      { id: 'strand:lampe', type: T.lampe, loc: ORT, level: 0, x: 47 },
      { id: 'strand:brett', type: T.brett, loc: ORT, level: 0, x: 58 },
      { id: 'strand:laterne', type: T.laterne, loc: ORT, level: 0, x: 108 },
      { id: 'strand:bude', type: T.bude, loc: ORT, level: 0, x: 140 },
      { id: 'strand:korb1', type: T.korb, loc: ORT, level: 0, x: 188 },
      { id: 'strand:korb2', type: T.korb, loc: ORT, level: 0, x: 212 },
      { id: 'strand:muschel1', type: T.muschel, loc: ORT, level: 0, x: 240 },
      { id: 'strand:burg', type: T.burg, loc: ORT, level: 0, x: 266 },
      { id: 'strand:krebs', type: T.krebs, loc: ORT, level: 0, x: 316 },
      { id: 'strand:muschel2', type: T.muschel, loc: ORT, level: 0, x: 344 },
      { id: 'strand:truhe', type: T.truhe, loc: ORT, level: 0, x: 368 },
      { id: 'strand:muschel3', type: T.muschel, loc: ORT, level: 0, x: 394 },
      { id: 'strand:flasche', type: T.flasche, loc: ORT, level: 0, x: 418 },
      { id: 'strand:welle', type: T.welle, loc: ORT, level: 0, x: 440 },
      { id: 'strand:boot', type: T.boot, loc: ORT, level: 0, x: 488 },
      { id: 'strand:leuchtturm', type: T.turm, loc: ORT, level: 0, x: 530 },
    ],

    icons: { 'strand:muschel': MUSCHEL_ICON },

    render: [
      { id: 'strand:wasser', z: 55, loc: ORT, draw: wasserVorn },          // zwischen ACTORS (50) und WEATHER (60)
      { id: 'strand:leuchten', z: 75, loc: null, draw: leuchten },         // Glanz-Durchgang zwischen NIGHT und HELD
    ],

    // Partikel als Bilder (Pivot = Partikelpunkt); die Muschel nimmt das Bild ihrer Art (p.color = Farbe der Art),
    // ohne Bild wie bisher
    particles: {
      'strand:tropfen': 'p.strand:tropfen',
      'strand:muschel'(A, p, x, y) {
        const f = api._muschelFarben, i = f ? f.indexOf(p.color) : -1;
        if (i >= 0 && bild(A, P_MUSCHEL[i], p.x, p.y)) return;
        A.R(x - 1, y - 1, 3, 2, p.color || C.pink); A.P(x, y - 2, C.white);
      },
      'strand:muenze': 'p.strand:muenze',
    },

    sounds, loops,
    ambients: { 'strand:meer': { day: [['strand:beach_gull', 2], ['bird', 1]], night: [['cricket', 1]], gap: [5, 12] } },

    actions,

    filters: {
      // Nichts zu holen: Truhe ohne Schatzkarte oder schon offen, weggespülte Muschel, fehlende Flasche
      objectAvailable(v, e) {
        const o = e && e.o;
        if (!v || !o) return v;
        if (o.type === T.truhe) return o.state.phase === 1 || o.state.phase === 2;
        if (o.type === T.muschel || o.type === T.flasche) return !!o.state.da;
        return v;
      },
    },

    on: {
      objectUseStart(e) {
        if (e.o.type === T.flasche && e.fromUser) api._suchende.add(e.c);
      },
      activated() {               // Sammelsachen beim Album anmelden (weich)
        const al = PS.Packs.api('album');
        const reg = api._stickers;
        if (!al || typeof al.registriere !== 'function' || !reg) return;
        for (let i = 0; i < reg.length; i++) al.registriere(reg[i]);
      },
      viewChanged(e) { PS.Sim.loop(WELLEN_LOOP, e.loc === ORT); },
      // Lage von Truhe/Muschel mitspeichern, auch wenn der Kern sie versetzt hat (Eltern: „Möbel zurück an ihren
      // Platz“); sonst stellt loaded sie auf die alte Meeres-Lage zurück (Dauertest: Hin und zurück verschieden)
      beforeSave(e) {
        for (const o of e.S.objects) {
          if ((o.type === T.truhe || o.type === T.muschel) && o.state.px > 0 && !o.held && ortVon(o) === ORT) o.state.px = o.x;
        }
      },
      locationLeave(e) { if (e.from === ORT && e.e && e.e.ext) delete e.e.ext[ID]; },
      locationEnter(e) {
        const c = e.e;
        if (e.to !== ORT || !c || !c.needs || !e.S.chars || e.S.chars.indexOf(c) < 0) return;
        (c.ext || (c.ext = {}))[ID] = { an: PS.Sim.gameNow(e.S) };
        daten(e.S).besuche++;
        PS.Feelings.cause(e.S, c, 'aufgeregt', { staerke: 2, quelle: ID });
        PS.emit('strand:angekommen', { S: e.S, c });
      },
      dayStart(e) {
        const S = e.S;
        laternen(S, false);
        if (api.flaschenpost) api.flaschenpost(S, true);
        // Wunsch „Strand“ im Sommer (weich über charakter)
        const ch = PS.Packs.api('charakter');
        if (!ch || typeof ch.wunsch !== 'function' || PS.Cal.season(S) !== 'sommer' || !U.chance(0.3)) return;
        const kinder = S.chars.filter((c) => ortVon(c) !== ORT && c.stage !== 'baby');
        if (kinder.length) ch.wunsch(S, U.pick(kinder), { icon: 'strand:muschel', doneOn: 'strand:angekommen' });
      },
      nightStart(e) { laternen(e.S, true); },
    },

    newGame(S) { aufstellen(S); },
    added(S) { aufstellen(S); },
    loaded(S) {                 // vom Meer versetzte Truhe und Muscheln (20-meer.js verschieben)
      for (const o of S.objects) {
        if ((o.type === T.truhe || o.type === T.muschel) && o.state.px > 0 && ortVon(o) === ORT) o.x = o.state.px;
      }
    },

    save: { sanitize },
    api, tune,
  });
})(globalThis.PS = globalThis.PS || {});
