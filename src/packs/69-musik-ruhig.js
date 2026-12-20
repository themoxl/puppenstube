// Pack „Ruhige Musik“ (musik-ruhig, Datei 69): leise Hintergrundmusik wie in ruhigen Spielen.
//
// Tut: Spielt ab und zu ein ruhiges Stück, danach ist es 60–180 s still (nur Umgebungston), dann kommt das
//   nächste, passend zu Tageszeit, Wetter, Jahreszeit und Ort. Alles wird zur Laufzeit mit Web Audio erzeugt
//   (keine Tondateien): Spieluhr, Celesta, Filzklavier, warme Fläche, Marimba, Kalimba, weicher Bass, Flöte,
//   dazu ein kleiner Hall (Faltung mit erzeugtem Rauschen). Ein- und Ausblenden je 2,5 s.
//   Stücke (alle eigene Kompositionen, außer den drei gemeinfreien Wiegenliedern):
//     Morgen (sonnig, D-Dur), Mittag im Haus (gemütlich, F-Dur), Garten (verspielt, D-Dur Pentatonik),
//     Regentag (weich, Es-Dur), Abend (warm, 3/4, F-Dur) und zum Schlafen: Schlaflied (eigen) oder als
//     Spieluhr „Der Mond ist aufgegangen“ (J. A. P. Schulz 1790), „Weißt du, wie viel Sternlein stehen“
//     (Volksweise) und „Guten Abend, gut' Nacht“ (J. Brahms 1868). Die Begleitsätze sind eigene.
//   Wann: am Morgen eher „Morgen“, tagsüber „Mittag“ (Haus) oder „Garten“ (draußen), bei Regen/Schnee
//     „Regentag“, am Abend „Abend“. Wird es Nacht (19:30), kommt bald ein Schlaflied, danach bleibt es bis zum
//     Morgen still (Grillen). Nie, solange das Radio läuft, ein Kind oder eine Figur ein Instrument spielt,
//     ein Fest oder eine Vorstellung im angezeigten Ort läuft, der Eiswagen bimmelt, der Ton aus ist oder der
//     Ort eigene Musik/viel Lärm hat (Jahrmarkt, Bahnhof, Baustelle, Schwimmbad). Danach geht es sanft weiter.
//   Lautstärke deutlich unter dem Radio und unter den Geräuschen.
//   Startbildschirm (api.titel, von PS.Titel): eigenes Stück „Puppenstube“ (eigene Komposition, 3/4, Spieluhr),
//     beginnt gleich mit dem ersten Tipp (2,5 s einblenden) und läuft in Schleife (ohne die Einleitung), solange der
//     Startbildschirm offen ist. titel(false) (Weiterspielen, Schließen) blendet in 1 s aus; danach gilt der gewohnte
//     Plan (erstes Stück im Spiel nach 20–40 s). Still bei Elterneinstellung aus, Ton aus, Radio.
//   Musik-Knopf für das Kind (Note oben rechts nach der Kamera, Eltern können ihn ausblenden): Bildtafel ohne Text mit
//     Musik aus (Note durchgestrichen; Geräusche und Stimmen bleiben), nächstes Stück (Pfeil, reihum), je Stück ein Bild
//     (Sonnenaufgang, Haus in der Sonne, Blume, Regenwolke, Abendhimmel, Spieluhr = Titelstück, schlafender Teddy, Mond,
//     Stern, Bett mit Nachtlicht), Radio (das Radio im Haus an/aus, ohne es zu suchen), Vogel (natur an/aus) und
//     Lautstärke (1–3 Balken: leise, mittel, laut; laut bleibt unter dem Radio). Dieselben Einstellungen wie im
//     Elternmenü (an, natur.an und die eine Musik-Lautstärke kern.tonMusik), alles umkehrbar. Ein gewähltes Stück spielt gleich (0,3 s Übergang), einmal (auch
//     in der stillen Nacht), danach gilt der gewohnte Plan; darf es gerade nicht (Ton aus, Eiswagen, lauter Ort …),
//     wartet es und kommt, sobald es darf. Nie Radio und ruhige Musik zugleich: ein Stück schaltet das Radio aus, das
//     Radio blendet die ruhige Musik in 0,5 s aus. Bilder: 69-musik-ruhig/art (Generator art-src/musik-ruhig.mjs).
// Technik: Kein Loop (die 2 Plätze bleiben Radio, Regen, Wellen). Die Logik läuft in tick (echte Zeit) und
//   reicht alle 0,25 s den Ton „musik-ruhig:music_step“ an PS.Sim.sfx; der plant die Noten der nächsten
//   Sekunde auf einem eigenen Bus (Gain → Tiefpass → trocken + Hall → Master). Ton aus: PS.audio spielt
//   nichts, der Master ist stumm; die Logik hält an und beginnt später neu. Unter Node läuft nur die Logik.
//   Auf dem Startbildschirm ruht tick (das Spiel pausiert): dort reicht PS.Titel.update je Bild die echte Zeit an
//   api.titelTakt(dt) (kein eigener Zeitgeber im Pack); ausgewertet wird wie in tick alle 0,25 s. Ohne Bilder (Seite
//   verborgen) endet das Stück über die Lücke leise und beginnt danach neu.
// Bietet: Ereignis 'musik-ruhig:stueck' {S, id, gewaehlt} (nicht für die Titelmusik); api: titel(on), titelTakt(dt),
//   stuecke(), stueck(id), noten(id) (auch 'titel'), zustand(), waehle(S), sperre(S), render(ctx, dest, id, t0, laut)
//   für Hörproben (OfflineAudioContext), Musik-Knopf: waehlen(S, id), weiter(S), aus(S), radio(S), vogel(), lauter(),
//   tafel(), reihe(); _seed(n), _reset(). Kinder-Knopf ui.buttons 'musik-ruhig:knopf' (Platz oben-rechts, order 40).
// Nutzt: PS.Cal (phase, time, daylight, season, day), PS.Env.weather, PS.Loc.get/locId, PS.Settings (auch natur.an),
//   PS.Sim.sfx/loop/Cmd.tapObj (Radio), PS.World.hasTag, PS.UI.panel, PS.Sprites.drawable, PS.audio.loops/isMuted
//   (nur lesen), PS.UI.settings.muted; weich über PS.Packs.api: musik (spielt, istInstrument), party (istFest), buehne
//   (vorstellung); Ereignisse objectTapped, eiswagen:kommt/geht.
// Kern-Wunsch: Knopfplatz oben-rechts auch für musik-ruhig (plan/core-requests/musik-ruhig-knopf.md, im Zweig umgesetzt).
(function (PS) {
  'use strict';
  const ID = 'musik-ruhig';
  const SEQ = ID + ':music_step';
  const TUNE = {
    pauseMin: 60, pauseMax: 180,       // Stille zwischen zwei Stücken (s, echte Zeit)
    startMin: 20, startMax: 40,        // erstes Stück nach dem Start
    sanftMin: 10, sanftMax: 25,        // nach einer Unterbrechung (Radio, Instrument, Ton aus …)
    instrPause: 30,                    // nach dem letzten Antippen eines Instruments
    leise: 0.3, mittel: 0.48,          // Busverstärkung: leise ≈ 6–8 dB, mittel ≈ 2–4 dB unter dem Radio (gemessen)
    laut: 0.54,                        // + 1 dB über mittel: immer noch ≥ 1 dB unter dem Radio (Musik-Knopf, drei Balken)
    // hd-7: Das Stück spielt immer mit laut auf dem Musik-Bus des Kerns; leiser macht nur kern.tonMusik (50/75/100 %
    // = 1–3 Balken, Radio auf demselben Bus). So bleibt der Abstand zum Radio, und nichts wird doppelt leiser.
    wahlAus: 1, radioAus: 0.5,         // Ausblenden, wenn das Kind „Musik aus“ bzw. das Radio wählt (s)
    hall: 0.3,                         // Hallanteil
    titelAus: 1,                       // Titelmusik ausblenden (s), wenn der Startbildschirm zugeht
  };
  const FADE_IN = 2.5, FADE_OUT = 2.5, LOOKAHEAD = 1.0, EVAL = 0.25;

  // ---------------------------------------------------------------------------
  // Klangfarben: (A, ctx, ziel, t, Hz, Dauer s, Stärke 0..1). A = PS.audio.synth (T Ton mit Hüllkurve).
  const INST = {
    spieluhr(A, c, d, t, f, l, v) {
      A.T(c, d, t, { f, a: 0.006, r: 2.2, v: 0.2 * v });
      A.T(c, d, t, { f: f * 4.01, a: 0.004, r: 0.25, v: 0.025 * v });
    },
    celesta(A, c, d, t, f, l, v) {
      A.T(c, d, t, { f, a: 0.008, r: 1.5, v: 0.17 * v });
      A.T(c, d, t, { f: f * 2, a: 0.006, r: 0.4, v: 0.035 * v });
    },
    klavier(A, c, d, t, f, l, v) {
      A.T(c, d, t, { w: 'triangle', f, a: 0.014, r: Math.min(2.6, 0.9 + l), v: 0.3 * v, lp: Math.min(2400, 600 + f * 2.2) });
      A.T(c, d, t, { f: f * 2, a: 0.012, r: 0.5, v: 0.03 * v });
    },
    pad(A, c, d, t, f, l, v) {
      const a = Math.min(1.2, l * 0.45), h = Math.max(0, l - a);
      A.T(c, d, t, { w: 'triangle', f, a, h, r: 1.3, v: 0.065 * v, lp: 1300 });
      A.T(c, d, t, { w: 'sawtooth', f: f * 1.003, a, h, r: 1.3, v: 0.018 * v, lp: 650 });
    },
    marimba(A, c, d, t, f, l, v) {
      A.T(c, d, t, { f, a: 0.005, r: 0.6, v: 0.24 * v });
      A.T(c, d, t, { f: f * 3.98, a: 0.004, r: 0.07, v: 0.035 * v });
    },
    kalimba(A, c, d, t, f, l, v) {
      A.T(c, d, t, { f, a: 0.005, r: 0.95, v: 0.17 * v });
      A.T(c, d, t, { f: f * 5.95, a: 0.003, r: 0.06, v: 0.02 * v });
    },
    bass(A, c, d, t, f, l, v) {
      A.T(c, d, t, { f, a: 0.03, h: Math.min(l * 0.5, 1.5), r: 0.7, v: 0.26 * v });
      A.T(c, d, t, { w: 'triangle', f, a: 0.03, h: Math.min(l * 0.3, 1), r: 0.4, v: 0.08 * v, lp: 320 });
    },
    floete(A, c, d, t, f, l, v) {
      const a = Math.min(0.12, l * 0.3);
      A.T(c, d, t, { f, a, h: Math.max(0, l - a - 0.05), r: 0.3, v: 0.13 * v, vib: [4.5, f * 0.004] });
      A.T(c, d, t, { f: f * 2, a, h: Math.max(0, l - a - 0.05), r: 0.2, v: 0.012 * v });
    },
  };

  // ---------------------------------------------------------------------------
  // Noten: 'E5:2' = Ton und Länge in Achteln, '-:2' = Pause. Akkorde: 'Am7:8', '-' = keiner.
  // Ein Stück: tr (Halbtöne), bpm (Viertel), takt (Achtel je Takt), vor (Einleitung, nur Begleitung),
  // teile { A: [Melodie, Akkorde] }, sets { x: { m: Instrument, o: Oktave, v: Stärke, a: [[Muster, Instr., Stärke]] } },
  // form [[Teil, Set], …], nach (Schlussakkord mit Set 'z'). Muster: pad, bass, arp (Achtel), arp4 (Viertel),
  // tupf (Akkord je halbem Takt), walzer (3/4: Bass, Akkord, Akkord), tropf (Regentropfen), schluss (Akkord hinauf).
  const Z = { a: [['pad', 'pad', 1], ['bass', 'bass', 0.8], ['schluss', 'spieluhr', 0.7]] };
  const STUECKE = [
    { id: 'morgen', name: 'Morgen', art: 'tag', tr: 2, bpm: 74, takt: 8,
      vor: 'C:8 Cmaj7:8',
      teile: {
        A: ['E5:2 G5:2 C6:3 B5:1 A5:2 G5:2 E5:4 F#5:2 G5:2 A5:2 B5:2 G5:6 -:2 E5:2 G5:2 C6:3 D6:1 E6:2 D6:2 C6:2 A5:2 G5:2 E5:2 D5:2 E5:2 C5:6 -:2',
          'C:8 Am:8 D:8 G:8 C:8 Am:4 F:4 G:8 C:8'],
        B: ['A5:3 G5:1 E5:2 G5:2 F5:2 E5:2 D5:4 G5:3 F5:1 D5:2 F5:2 E5:2 D5:2 C5:4 A5:3 G5:1 E5:2 G5:2 C6:2 B5:2 A5:4 G5:2 A5:2 B5:2 D6:2 C6:6 -:2',
          'F:8 C:4 G:4 Dm:8 Am:4 C:4 F:8 Am:8 G:8 C:8'],
      },
      sets: {
        a: { m: 'spieluhr', o: -1, v: 0.9, a: [['arp4', 'kalimba', 0.7], ['bass', 'bass', 0.6]] },
        b: { m: 'spieluhr', o: -1, v: 0.9, a: [['arp', 'kalimba', 0.55], ['pad', 'pad', 0.8], ['bass', 'bass', 0.6]] },
        c: { m: 'floete', o: -1, v: 0.9, a: [['arp4', 'celesta', 0.6], ['pad', 'pad', 0.8], ['bass', 'bass', 0.6]] },
      },
      form: [['A', 'a'], ['B', 'b'], ['A', 'c']], nach: 'C:16' },

    { id: 'mittag', name: 'Mittag im Haus', art: 'tag', tr: -7, bpm: 66, takt: 8,
      vor: 'C:8 G:8',
      teile: {
        A: ['G5:3 E5:1 C5:2 E5:2 D5:2 C5:2 A4:4 F5:3 E5:1 D5:2 C5:2 B4:2 C5:2 D5:4 G5:3 E5:1 C5:2 E5:2 D5:2 C5:2 A4:2 C5:2 F5:2 E5:2 D5:2 B4:2 C5:8',
          'C:4 Cmaj7:4 Am:4 Am7:4 F:4 Fmaj7:4 G:8 C:8 Am:4 F:4 Dm7:4 G:4 C:8'],
        B: ['E5:2 F5:2 A5:4 G5:2 F5:2 E5:4 D5:2 E5:2 G5:4 F5:2 E5:2 D5:4 C5:2 D5:2 E5:2 F5:2 G5:3 A5:1 G5:2 E5:2 F5:2 D5:2 G4:2 B4:2 C5:8',
          'F:8 C:4 Em:4 Dm:8 G:8 Am:4 F:4 C:4 Am:4 Dm7:4 G:4 C:8'],
      },
      sets: {
        a: { m: 'klavier', o: 0, v: 0.9, a: [['tupf', 'klavier', 0.45], ['bass', 'bass', 0.6]] },
        b: { m: 'klavier', o: 0, v: 0.9, a: [['tupf', 'klavier', 0.4], ['pad', 'pad', 0.8], ['bass', 'bass', 0.6]] },
        c: { m: 'celesta', o: 1, v: 0.75, a: [['arp4', 'klavier', 0.4], ['pad', 'pad', 0.8], ['bass', 'bass', 0.6]] },
      },
      form: [['A', 'a'], ['B', 'b'], ['A', 'c']], nach: 'C:16' },

    { id: 'garten', name: 'Garten', art: 'tag', tr: 2, bpm: 76, takt: 8,
      vor: 'C:8 C:8',
      teile: {
        A: ['C5:1 D5:1 E5:2 G5:2 E5:2 D5:1 C5:1 D5:2 E5:4 G5:1 A5:1 G5:2 E5:2 C5:2 D5:6 -:2 C5:1 D5:1 E5:2 G5:2 A5:2 C6:2 A5:1 G5:1 E5:4 D5:2 E5:1 G5:1 E5:2 D5:2 C5:6 -:2',
          'C:8 G:8 Am:4 F:4 G:8 C:8 F:4 C:4 G:8 C:8'],
        B: ['A5:2 G5:2 E5:2 G5:2 A5:1 G5:1 E5:1 D5:1 C5:4 D5:2 E5:2 G5:2 A5:2 G5:6 -:2 A5:2 C6:2 A5:2 G5:2 E5:2 G5:2 D5:4 E5:2 G5:2 D5:2 E5:1 D5:1 C5:6 -:2',
          'F:8 C:8 Dm:4 F:4 G:8 F:4 Am:4 C:4 G:4 Am:4 G:4 C:8'],
      },
      sets: {
        a: { m: 'marimba', o: 0, v: 0.85, a: [['arp4', 'kalimba', 0.55], ['bass', 'bass', 0.6]] },
        b: { m: 'marimba', o: 0, v: 0.85, a: [['tupf', 'kalimba', 0.45], ['pad', 'pad', 0.7], ['bass', 'bass', 0.6]] },
        c: { m: 'spieluhr', o: 0, v: 0.8, a: [['arp4', 'marimba', 0.45], ['pad', 'pad', 0.7], ['bass', 'bass', 0.6]] },
      },
      form: [['A', 'a'], ['B', 'b'], ['A', 'c']], nach: 'C:16' },

    { id: 'regentag', name: 'Regentag', art: 'tag', tr: 3, bpm: 60, takt: 8,
      vor: 'Cmaj7:8',
      teile: {
        A: ['E5:4 D5:2 C5:2 D5:6 -:2 E5:4 G5:2 E5:2 D5:6 -:2 C5:4 B4:2 A4:2 B4:2 C5:2 D5:4 E5:2 D5:2 C5:2 B4:2 C5:6 -:2',
          'Cmaj7:8 G:8 Am7:8 Fmaj7:8 Fmaj7:8 Em7:8 Dm7:4 G:4 Cmaj7:8'],
        B: ['G5:4 A5:2 G5:2 E5:6 -:2 F5:4 G5:2 F5:2 D5:6 -:2 E5:2 F5:2 G5:2 A5:2 G5:4 E5:4 D5:2 C5:2 D5:2 E5:2 C5:8',
          'Fmaj7:8 Cmaj7:8 Dm7:8 G:8 Am7:8 Fmaj7:4 C:4 Dm7:4 G:4 C:8'],
      },
      sets: {
        a: { m: 'klavier', o: -1, v: 0.95, a: [['pad', 'pad', 0.9], ['tropf', 'celesta', 0.5], ['bass', 'bass', 0.5]] },
        b: { m: 'klavier', o: -1, v: 0.95, a: [['pad', 'pad', 0.9], ['arp4', 'kalimba', 0.35], ['bass', 'bass', 0.5]] },
        c: { m: 'celesta', o: 0, v: 0.8, a: [['pad', 'pad', 0.9], ['tropf', 'spieluhr', 0.4], ['bass', 'bass', 0.5]] },
      },
      form: [['A', 'a'], ['B', 'b'], ['A', 'c']], nach: 'Cmaj7:16' },

    { id: 'abend', name: 'Abend', art: 'tag', tr: 5, bpm: 63, takt: 6,
      vor: 'C:6 C:6',
      teile: {
        A: ['G4:2 C5:2 E5:2 D5:4 C5:2 A4:2 C5:2 F5:2 E5:6 F5:2 E5:2 D5:2 C5:4 A4:2 B4:2 C5:2 D5:2 G4:6',
          'C:6 G:6 F:6 C:6 Dm:6 Am:6 G:6 G:6'],
        E: ['G4:2 C5:2 E5:2 D5:4 C5:2 A4:2 C5:2 F5:2 A5:6 G5:2 E5:2 C5:2 D5:4 F5:2 E5:2 D5:2 B4:2 C5:6',
          'C:6 G:6 F:6 F:6 C:6 Dm:6 G:6 C:6'],
        B: ['E5:4 F5:2 G5:4 E5:2 F5:2 E5:2 D5:2 C5:6 D5:4 E5:2 F5:4 D5:2 E5:2 D5:2 C5:2 B4:6',
          'C:6 Em:6 F:6 C:6 Dm:6 F:6 C:6 G:6'],
      },
      sets: {
        a: { m: 'klavier', o: 0, v: 0.9, a: [['walzer', 'klavier', 0.4], ['pad', 'pad', 0.7]] },
        b: { m: 'floete', o: 0, v: 0.85, a: [['walzer', 'klavier', 0.4], ['pad', 'pad', 0.8]] },
      },
      form: [['A', 'a'], ['E', 'a'], ['B', 'b'], ['E', 'b']], nach: 'C:12' },

    { id: 'schlaflied', name: 'Schlaflied', art: 'schlaf', tr: 0, bpm: 56, takt: 6,
      vor: 'C:6 C:6',
      teile: {
        A: ['E5:4 C5:2 D5:4 B4:2 C5:2 E5:2 G5:2 G5:4 -:2 A5:4 G5:2 F5:2 E5:2 D5:2 E5:2 D5:2 C5:2 D5:6',
          'C:6 G:6 C:6 C:6 F:6 Dm:6 C:6 G:6'],
        E: ['E5:4 C5:2 D5:4 B4:2 C5:2 E5:2 G5:2 C6:6 A5:4 F5:2 G5:4 E5:2 D5:2 E5:2 D5:2 C5:6',
          'C:6 G:6 Am:6 F:6 F:6 C:6 G:6 C:6'],
      },
      sets: {
        a: { m: 'spieluhr', o: 0, v: 0.85, a: [['pad', 'pad', 0.8], ['bass', 'bass', 0.45]] },
        b: { m: 'klavier', o: -1, v: 0.85, a: [['pad', 'pad', 0.8], ['arp4', 'celesta', 0.3]] },
      },
      form: [['A', 'a'], ['E', 'a'], ['E', 'b']], nach: 'C:12' },

    // gemeinfrei: Melodie J. A. P. Schulz (1790), Satz eigen
    { id: 'mond', name: 'Der Mond ist aufgegangen', art: 'schlaf', tr: 0, bpm: 63, takt: 8,
      vor: 'F:8',
      teile: {
        A: ['F4:2 G4:2 F4:2 Bb4:2 A4:2 G4:4 F4:2 A4:2 A4:2 A4:2 D5:2 C5:2 Bb4:4 A4:2 A4:2 A4:2 A4:2 Bb4:2 A4:2 G4:6 ' +
            'F4:2 G4:2 F4:2 Bb4:2 A4:2 G4:4 F4:2 A4:2 A4:2 A4:2 D5:2 C5:2 Bb4:4 A4:2 A4:2 A4:2 A4:2 Bb4:2 A4:2 G4:2 G4:2 F4:2',
          'F:2 C:2 F:2 Bb:2 F:2 C:4 F:4 Dm:4 Bb:2 F:2 Gm:4 F:4 Dm:4 Gm:2 F:2 C:6 ' +
            'F:2 C:2 F:2 Bb:2 F:2 C:4 F:4 Dm:4 Bb:2 F:2 Gm:4 F:4 Dm:4 Gm:2 F:2 C:4 F:2'],
      },
      sets: {
        a: { m: 'spieluhr', o: 1, v: 0.85, a: [['pad', 'pad', 0.7], ['bass', 'bass', 0.45]] },
        b: { m: 'klavier', o: 0, v: 0.9, a: [['pad', 'pad', 0.7], ['bass', 'bass', 0.4]] },
      },
      form: [['A', 'a'], ['A', 'b']], nach: 'F:16' },

    // gemeinfrei: Volksweise (19. Jh.), Satz eigen
    { id: 'sternlein', name: 'Weißt du, wie viel Sternlein stehen', art: 'schlaf', tr: 0, bpm: 66, takt: 6,
      vor: 'F:6',
      teile: {
        A: ['F4:1 G4:1 A4:2 A4:2 Bb4:1 G4:1 D5:1 C5:1 C5:2 A4:1 C5:1 C5:1 Bb4:1 Bb4:2 C5:1 Bb4:1 A4:4 ' +
            'F4:1 G4:1 A4:2 A4:2 Bb4:1 G4:1 D5:1 C5:1 C5:2 A4:1 C5:1 C5:1 Bb4:1 Bb4:2 C5:1 Bb4:1 A4:4 ' +
            'C5:1 A4:1 A4:1 G4:1 G4:2 D5:1 Bb4:1 Bb4:1 A4:1 A4:2 C5:1 A4:1 A4:1 G4:1 G4:2 D5:1 Bb4:1 Bb4:1 A4:1 A4:2 ' +
            'F4:1 G4:1 A4:2 A4:2 Bb4:1 G4:1 D5:2 C5:2 A4:1 C5:1 C5:1 Bb4:1 Bb4:2 C5:1 Bb4:1 A4:4',
          'F:2 F:4 C7:2 Bb:2 F:4 Gm:2 C7:4 F:6 F:4 C7:2 Bb:2 F:4 Gm:2 C7:4 F:6 ' +
            'C:4 Gm:2 C7:2 F:4 C:4 Gm:2 C7:2 F:4 F:4 C7:2 Bb:2 F:4 Gm:2 C7:4 F:4'],
      },
      sets: {
        a: { m: 'spieluhr', o: 1, v: 0.85, a: [['pad', 'pad', 0.7], ['bass', 'bass', 0.4]] },
        b: { m: 'celesta', o: 0, v: 0.9, a: [['walzer', 'klavier', 0.35], ['pad', 'pad', 0.6]] },
      },
      form: [['A', 'a'], ['A', 'b']], nach: 'F:12' },

    // gemeinfrei: Melodie J. Brahms (1868), Satz eigen
    { id: 'gutenacht', name: 'Guten Abend, gut\' Nacht', art: 'schlaf', tr: 0, bpm: 60, takt: 6,
      vor: 'Eb:6',
      teile: {
        A: ['G4:1 G4:1 Bb4:3 G4:1 G4:2 Bb4:2 -:2 G4:1 Bb4:1 Eb5:2 D5:3 C5:1 C5:2 Bb4:2 F4:1 G4:1 Ab4:2 F4:2 F4:1 G4:1 ' +
            'Ab4:2 -:2 F4:1 Ab4:1 D5:1 C5:1 Bb4:2 D5:2 Eb5:2 -:2 Eb4:1 Eb4:1 Eb5:4 C5:1 Ab4:1 Bb4:4 G4:1 Eb4:1 ' +
            'Ab4:2 Bb4:2 C5:2 Bb4:4 Eb4:1 Eb4:1 Eb5:4 C5:1 Ab4:1 Bb4:4 G4:1 Eb4:1 Ab4:2 G4:2 F4:2 Eb4:4',
          'Eb:2 Eb:6 Eb:6 Bb7:6 Bb:6 Bb7:6 Bb7:6 Bb:6 Eb:6 Ab:6 Eb:6 Fm:2 Bb7:4 Eb:6 Ab:6 Eb:6 Ab:2 Eb:2 Bb7:2 Eb:4'],
      },
      sets: {
        a: { m: 'spieluhr', o: 1, v: 0.85, a: [['pad', 'pad', 0.7], ['bass', 'bass', 0.4]] },
        b: { m: 'klavier', o: 0, v: 0.9, a: [['walzer', 'klavier', 0.3], ['pad', 'pad', 0.7]] },
      },
      form: [['A', 'a'], ['A', 'b']], nach: 'Eb:12' },
  ];
  const SCHLAF = STUECKE.filter((s) => s.art === 'schlaf').map((s) => s.id);

  // Titelmusik „Puppenstube“ (eigene Komposition, nicht in stuecke()/waehle): A endet halb, B führt zurück, E schließt.
  // schleife: Nach E geht es nahtlos bei A weiter, die Einleitung spielt nur einmal (nach nur für Hörproben).
  const TITEL = { id: 'titel', name: 'Puppenstube', art: 'titel', tr: 0, bpm: 66, takt: 6, schleife: true,
    vor: 'C:6 C:6',
    teile: {
      A: ['E5:2 G5:2 C6:2 B5:3 A5:1 G5:2 A5:2 F5:2 A5:2 G5:6 F5:2 E5:2 D5:2 E5:2 G5:2 C5:2 D5:2 E5:2 F5:2 D5:6',
        'C:6 G:6 F:6 C:6 Dm:6 C:6 G7:6 G:6'],
      B: ['A5:3 G5:1 F5:2 E5:2 C5:2 E5:2 D5:2 F5:2 A5:2 G5:6 C6:3 B5:1 A5:2 G5:2 E5:2 C5:2 D5:2 E5:2 F5:2 E5:2 D5:4',
        'F:6 C:6 Dm:6 G:6 Am:6 C:6 G7:6 G:6'],
      E: ['E5:2 G5:2 C6:2 B5:3 A5:1 G5:2 A5:2 F5:2 A5:2 G5:6 F5:2 E5:2 D5:2 E5:2 C5:2 A4:2 D5:2 G5:2 B4:2 C5:6',
        'C:6 G:6 F:6 C:6 Dm:6 Am:6 G7:6 C:6'],
    },
    sets: {
      a: { m: 'spieluhr', o: 0, v: 0.85, a: [['arp4', 'kalimba', 0.45], ['pad', 'pad', 0.7], ['bass', 'bass', 0.45]] },
      b: { m: 'celesta', o: 0, v: 0.8, a: [['walzer', 'klavier', 0.32], ['pad', 'pad', 0.7]] },
      c: { m: 'spieluhr', o: 0, v: 0.85, a: [['arp4', 'celesta', 0.4], ['pad', 'pad', 0.8], ['bass', 'bass', 0.45]] },
    },
    form: [['A', 'a'], ['B', 'b'], ['E', 'c']], nach: 'C:12' };

  // ---------------------------------------------------------------------------
  // Übersetzen in Ereignisse { t, d (s), f (Hz), m (MIDI), i (Instrument), v }
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 6: [0, 4, 7, 9], sus4: [0, 5, 7] };
  const acc = (s) => (s === '#' ? 1 : s === 'b' ? -1 : 0);
  function midi(s) {
    const m = /^([A-G])([#b]?)(\d)$/.exec(s);
    if (!m) throw new Error(ID + ': Note ' + s);
    return 12 * (+m[3] + 1) + NOTE[m[1]] + acc(m[2]);
  }
  function tokens(str) {
    return str.trim().split(/\s+/).map((tok) => {
      const p = tok.split(':'), l = +p[1];
      if (!(l > 0)) throw new Error(ID + ': Länge ' + tok);
      return [p[0], l];
    });
  }
  function melodie(str) {
    let p = 0;
    return tokens(str).map(([n, l]) => { const e = { p, l, n: n === '-' ? null : midi(n) }; p += l; return e; });
  }
  function akkorde(str) {
    let p = 0;
    return tokens(str).map(([n, l]) => {
      const m = /^([A-G])([#b]?)(.*)$/.exec(n);
      const e = { p, l, r: null, q: null };
      if (m) {
        if (!QUAL[m[3]]) throw new Error(ID + ': Akkord ' + n);
        e.r = NOTE[m[1]] + acc(m[2]); e.q = QUAL[m[3]];
      } else if (n !== '-') throw new Error(ID + ': Akkord ' + n);
      p += l;
      return e;
    });
  }
  const laenge = (list) => list.reduce((s, e) => s + e.l, 0);
  // Akkordtöne aufsteigend, Grundton in [lo, lo + 12)
  function lage(e, lo) {
    let r = e.r;
    while (r < lo) r += 12;
    while (r >= lo + 12) r -= 12;
    return e.q.map((iv) => r + iv);
  }
  function zufall(seed) {   // kleiner fester Zufall (Mulberry32) für Anschlag und Tropfen: jedes Mal gleich
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function compile(s) {
    const e8 = 30 / s.bpm, ev = [], rnd = zufall(s.id.length * 7919 + s.bpm);
    const add = (p, l, m, i, v) => {
      if (m == null) return;
      const mm = m + s.tr;
      ev.push({ t: p * e8, d: l * e8, m: mm, f: 440 * Math.pow(2, (mm - 69) / 12), i, v: Math.min(1, v * (0.94 + rnd() * 0.08)) });
    };
    function begleitung(list, pos, art, inst, v) {
      for (const e of list) {
        if (e.r == null) continue;
        const p = pos + e.p;
        if (art === 'pad') for (const m of lage(e, 53)) add(p, e.l, m, inst, v);
        else if (art === 'bass') {
          const r = lage(e, 40)[0];
          add(p, Math.min(e.l, s.takt), r, inst, v);
          if (e.l >= 8 && s.takt === 8) add(p + 4, Math.min(4, e.l - 4), r + 7, inst, v * 0.8);
        } else if (art === 'arp' || art === 'arp4') {
          const ton = lage(e, 60), folge = [ton[0], ton[1], ton[2], ton[0] + 12, ton[2], ton[1]], st = art === 'arp' ? 1 : 2;
          for (let k = 0, j = 0; k < e.l; k += st, j++) add(p + k, st * 2, folge[j % folge.length], inst, v * (k % 4 === 0 ? 1 : 0.8));
        } else if (art === 'tupf') {
          for (let k = 0; k < e.l; k += 4) for (const m of lage(e, 57)) add(p + k, 3, m, inst, v * (k ? 0.85 : 1));
        } else if (art === 'walzer') {
          const r = lage(e, 41)[0], ton = lage(e, 57);
          for (let k = 0; k < e.l; k += 6) {
            add(p + k, 2, r, inst, v * 1.2);
            for (const b of [2, 4]) if (k + b < e.l) for (const m of ton) add(p + k + b, 2, m, inst, v * 0.7);
          }
        } else if (art === 'tropf') {
          const ton = lage(e, 72);
          for (let k = 0; k < e.l; k++) if (rnd() < 0.2) add(p + k, 2, ton[(rnd() * ton.length) | 0], inst, v * (0.6 + rnd() * 0.4));
        } else if (art === 'schluss') {
          const ton = lage(e, 72);
          ton.concat([ton[0] + 12]).forEach((m, k) => add(p + k * 2, 6, m, inst, v * (1 - k * 0.12)));
        }
      }
    }
    function teil(mel, akk, set, pos) {
      if (mel && set.m) for (const n of mel) add(pos + n.p, n.l, n.n == null ? null : n.n + 12 * (set.o || 0), set.m, set.v * (n.p % s.takt === 0 ? 1 : 0.88));
      for (const [art, inst, v] of set.a) begleitung(akk, pos, art, inst, v);
      return pos + Math.max(akk ? laenge(akk) : 0, mel ? laenge(mel) : 0);
    }
    const first = s.sets[s.form[0][1]];
    let pos = teil(null, akkorde(s.vor), { a: first.a.filter((x) => x[0] !== 'bass') }, 0);
    const von = pos, teile = {};
    for (const k of Object.keys(s.teile)) {
      const mel = melodie(s.teile[k][0]), akk = akkorde(s.teile[k][1]);
      if (laenge(mel) !== laenge(akk)) throw new Error(ID + ': ' + s.id + '.' + k + ' Melodie ' + laenge(mel) + ' ≠ Akkorde ' + laenge(akk));
      teile[k] = [mel, akk];
    }
    for (const [k, set] of s.form) pos = teil(teile[k][0], teile[k][1], s.sets[set], pos);
    const bis = pos;
    pos = teil(null, akkorde(s.nach), Z, pos);
    ev.sort((a, b) => a.t - b.t);
    const ende = ev.reduce((x, e) => Math.max(x, e.t + e.d), 0);
    // Schleife [Anfang, Ende des Hauptteils (s), erste Note des Hauptteils]
    const a = von * e8, schleife = s.schleife && bis > von ? [a, bis * e8, ev.findIndex((e) => e.t >= a - 1e-6)] : null;
    return { id: s.id, name: s.name, art: s.art, bpm: s.bpm, ev, dauer: ende + 2.5, achtel: pos, schleife };
  }
  const CACHE = {};
  function stueck(id) {
    const s = id === TITEL.id ? TITEL : STUECKE.find((x) => x.id === id);
    if (!s) return null;
    return CACHE[id] || (CACHE[id] = compile(s));
  }

  // ---------------------------------------------------------------------------
  // Klang: eigener Bus je Audio-Kontext (Gain → Tiefpass → trocken + Hall → Master)
  const BUSSE = typeof WeakMap === 'function' ? new WeakMap() : null;
  function hall(c) {
    const sr = c.sampleRate, n = Math.floor(sr * 2.2), pre = Math.floor(sr * 0.018), b = c.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch), rnd = zufall(17 + ch * 101);
      let y = 0;
      for (let i = pre; i < n; i++) {
        y = y * 0.6 + (rnd() * 2 - 1) * 0.4;                  // weich (Tiefpass)
        d[i] = y * Math.exp((-3.4 * (i - pre)) / (n - pre));
      }
    }
    return b;
  }
  function bus(A, c, d) {
    let b = BUSSE && BUSSE.get(c);
    if (b && b.d === d) return b;
    const g = c.createGain(), lp = A.filt(c, 'lowpass', 5200, 0.5);
    g.gain.value = 0.0001;
    g.connect(lp); lp.connect(d);
    try {
      const cv = c.createConvolver(), wet = c.createGain();
      cv.buffer = hall(c); wet.gain.value = TUNE.hall;
      lp.connect(cv); cv.connect(wet); wet.connect(d);
    } catch (e) { /* ohne Hall */ }
    b = { g, d, vol: 0, bis: 0 };
    if (BUSSE) BUSSE.set(c, b);
    return b;
  }
  function rampe(c, b, ziel, sek) {
    const p = b.g.gain, n = c.currentTime;
    p.cancelScheduledValues(n);
    p.setValueAtTime(Math.max(0.0001, p.value), n);
    p.linearRampToValueAtTime(Math.max(0.0001, ziel), n + sek);
    b.vol = ziel;
    b.bis = n + sek;          // bis dahin klingt ein Ausblenden noch
  }

  // Laufzeit (gemeinsam für Logik und Ton, nie gespeichert). schleife: Titelmusik (Hauptteil wiederholen)
  // gewaehlt: das laufende Stück hat das Kind über den Musik-Knopf gewählt (spielt einmal, auch nachts)
  const L = { stueck: null, nr: 0, cmd: null, fade: FADE_OUT, vol: TUNE.laut, audio: null, fertig: false, luecke: false,
    schleife: false, gewaehlt: false };

  // Der Ton music_step: plant die Noten der nächsten Sekunde (gerufen über PS.Sim.sfx, nur mit Audio-Kontext)
  function schritt(A, c, d, t) {
    const b = bus(A, c, d), now = c.currentTime;
    if (L.cmd === 'aus') {
      L.cmd = null; L.audio = null;
      if (b.vol > 0.0001) rampe(c, b, 0, L.fade);
      return t + 0.05;
    }
    const s = L.stueck;
    if (!s) return t + 0.05;
    let au = L.audio;
    if (!au || au.nr !== L.nr || au.c !== c) {
      // Klingt der Bus noch (Stück läuft, eben ausgeblendet: Startbildschirm zu und gleich wieder auf), erst 0,3 s
      // ganz leise, dann neu einblenden: nie ein harter Schnitt
      const p = b.g.gain, ab = b.vol > 0.001 || now < b.bis ? 0.3 : 0;
      au = L.audio = { nr: L.nr, c, t0: now + ab + 0.2, i: 0, last: now, schleife: !!(L.schleife && s.schleife) };
      p.cancelScheduledValues(now);
      if (ab) { p.setValueAtTime(Math.max(0.0001, p.value), now); p.linearRampToValueAtTime(0.0001, now + ab); }
      else p.setValueAtTime(0.0001, now);
      p.linearRampToValueAtTime(L.vol, now + ab + FADE_IN);
      b.vol = L.vol; b.bis = 0;
    } else if (now - au.last > 1.5) {          // Pause (Elternmenü, Tab im Hintergrund): leise beenden
      L.luecke = true; L.audio = null;
      rampe(c, b, 0, 0.8);
      return t + 0.05;
    }
    au.last = now;
    if (Math.abs(b.vol - L.vol) > 0.001 && now > au.t0 + FADE_IN) rampe(c, b, L.vol, 1.5);
    spielen(A, c, b.g, au, s, now + LOOKAHEAD, now);
    if (!au.schleife && au.i >= s.ev.length && now > au.t0 + s.dauer) L.fertig = true;
    return t + 0.05;
  }
  function spielen(A, c, d, au, s, bis, now) {
    const ev = s.ev, w = au.schleife ? s.schleife : null;
    for (;;) {
      while (au.i < ev.length && (!w || ev[au.i].t < w[1] - 1e-6) && au.t0 + ev[au.i].t < bis) {
        const e = ev[au.i++], at = au.t0 + e.t;
        if (at >= now - 0.02) INST[e.i](A, c, d, Math.max(at, now), e.f, e.d, e.v);
      }
      // Schleife (Titelmusik): am Ende des Hauptteils nahtlos an seinem Anfang weiter (gleiche Uhr, kein neues Einblenden)
      if (!w || au.t0 + w[1] >= bis || (au.i < ev.length && ev[au.i].t < w[1] - 1e-6)) return;
      au.t0 += w[1] - w[0];
      au.i = w[2];
    }
  }

  // Hörprobe: ganzes Stück auf einen (Offline-)Kontext, ab t0, mit Lautstärke laut. @returns Dauer in s
  function render(c, d, id, t0, laut) {
    const s = stueck(id), A = PS.audio.synth;
    const b = bus(A, c, d), p = b.g.gain;
    const v = laut == null ? TUNE.leise : laut;
    p.setValueAtTime(0.0001, t0); p.linearRampToValueAtTime(v, t0 + FADE_IN);
    spielen(A, c, b.g, { i: 0, t0 }, s, Infinity, t0);
    return s.dauer;
  }

  // ---------------------------------------------------------------------------
  // Logik (echte Zeit aus tick)
  // wunsch: Stück, das das Kind gewählt hat und das noch wartet (Ton aus, Eiswagen, lauter Ort …); kommt, sobald es darf
  const M = { t: 0, acc: 0, naechste: 0, pos: 0, letzte: null, schlaf: false, instrBis: 0, sperreBis: 0, fremd: null,
    grund: null, warGesperrt: false, wunsch: null, rnd: zufall(0x5eed) };
  const zwischen = (a, b) => a + M.rnd() * (b - a);
  // Startbildschirm: an (api.titel), acc (echte Zeit aus api.titelTakt seit der letzten Auswertung)
  const TI = { an: false, acc: 0 };
  function reset(seed) {
    Object.assign(TI, { an: false, acc: 0 });
    Object.assign(L, { stueck: null, nr: 0, cmd: null, audio: null, fertig: false, luecke: false, schleife: false, gewaehlt: false });
    Object.assign(M, { t: 0, acc: 0, pos: 0, letzte: null, schlaf: false, instrBis: 0, sperreBis: 0, fremd: null, grund: null,
      warGesperrt: false, wunsch: null, rnd: zufall(seed == null ? 0x5eed : seed) });
    M.naechste = zwischen(TUNE.startMin, TUNE.startMax);
  }
  reset();

  const viewLoc = (S) => (S && S._viewLoc) || (PS.view && PS.view.loc) || (PS.Loc && PS.Loc.home) || 'zuhause';
  // Orte: haus | draussen | aus (eigene Musik oder viel Lärm)
  const ORTE = { zuhause: 'haus', jahrmarkt: 'aus', bahnhof: 'aus', baustelle: 'aus', schwimmbad: 'aus', kita: 'haus',
    nachbarn: 'haus', 'grosseltern:omahaus': 'haus', buecherei: 'haus' };
  function ortArt(S) {
    const id = viewLoc(S);
    if (ORTE[id]) return ORTE[id];
    const loc = PS.Loc && PS.Loc.get ? PS.Loc.get(id) : null;
    if (!loc) return 'haus';
    return loc.group === 'zuhause' && !loc.outdoor ? 'haus' : loc.outdoor ? 'draussen' : 'haus';
  }
  const an = () => !PS.Settings || PS.Settings.get(ID, 'an') !== false;
  // Lautstärke: eine Quelle, kern.tonMusik (30-audio.js, Elternmenü „Musik“). Balken: bis 50 % einer, bis 75 % zwei, sonst drei
  const STUFEN = ['leise', 'mittel', 'laut'], PROZENT = { leise: '50', mittel: '75', laut: '100' };
  const prozent = () => { const v = Number(PS.Settings ? PS.Settings.get('kern', 'tonMusik') : NaN); return isFinite(v) ? v : 50; };
  const stufe = () => { const v = prozent(); return v > 75 ? 'laut' : v > 50 ? 'mittel' : 'leise'; };
  const lautWert = () => TUNE.laut;   // fest auf dem Musik-Bus (keine zweite Abschwächung)
  // Früher (bis hd-6) eigene Einstellung musik-ruhig.laut: einmal in kern.tonMusik übernehmen, wenn dort noch die Vorgabe steht
  let altDa = true;
  function altUebernehmen() {
    if (!altDa || !PS.Settings) return;
    altDa = false;
    const alt = PS.Settings.get(ID, 'laut');
    if (alt !== 'mittel' && alt !== 'laut') return;
    if (PS.Settings.get('kern', 'tonMusik') === PROZENT.leise) PS.Settings.set('kern', 'tonMusik', PROZENT[alt]);
    PS.Settings.set(ID, 'laut', 'kern');
    if (PS.audio && PS.audio.applyVolumes) PS.audio.applyVolumes();
  }
  const stumm = () => !!((PS.UI && PS.UI.settings && PS.UI.settings.muted) || (PS.audio && PS.audio.isMuted && PS.audio.isMuted()));
  const radioAn = () => !!(PS.audio && PS.audio.loops && PS.audio.loops().indexOf('radio') >= 0);
  const stunde = (S) => PS.Cal.time(S).h;
  const nacht = (S) => PS.Cal.daylight(S) < 0.5;
  const schlaflied = () => !!(L.stueck && L.stueck.art === 'schlaf');   // ein laufendes Schlaflied spielt zu Ende
  // Wahl des Kindes (wartend oder laufend): darf auch in der stillen Nacht einmal spielen
  const gewaehlt = () => !!(M.wunsch || (L.stueck && L.gewaehlt));

  /** Warum gerade keine Musik? null = darf spielen */
  function sperre(S) {
    if (!an()) return 'aus';
    if (stumm()) return 'stumm';
    if (radioAn()) return 'radio';
    if (M.t < M.instrBis) return 'instrument';
    if (M.t < M.sperreBis) return 'eiswagen';
    if (M.fremd) return M.fremd;
    if (ortArt(S) === 'aus') return 'ort';
    if (M.schlaf && nacht(S) && !schlaflied() && !gewaehlt()) return 'nacht';
    return null;
  }
  // Schlafenszeit: es ist Nacht (ab 19:30) und das Schlaflied kam heute noch nicht
  const bettZeit = (S) => !M.schlaf && nacht(S) && (stunde(S) >= 19 || stunde(S) < 1);

  /** Nächstes Stück (Id) für Tageszeit, Wetter, Jahreszeit und Ort */
  function waehle(S) {
    if (bettZeit(S)) return SCHLAF[(PS.Cal.day(S) + (M.rnd() * SCHLAF.length | 0)) % SCHLAF.length];
    const ph = PS.Cal.phase(S), h = stunde(S), w = PS.Env.weather(S), sz = PS.Cal.season(S), ort = ortArt(S);
    const nass = w === 'regen' || w === 'schnee';
    const g = {
      morgen: ph === 'morgen' ? 6 : ph === 'tag' && h < 12 ? 1 : 0.1,
      mittag: (ph === 'tag' ? 3 : ph === 'morgen' ? 1 : 0.2) * (ort === 'haus' ? 1 : 0.4),
      garten: (ph === 'tag' ? 3 : ph === 'morgen' ? 1 : 0.1) * (ort === 'draussen' ? 2 : 0.7) * (nass ? 0.15 : 1) *
        (sz === 'sommer' || sz === 'fruehling' ? 1.3 : sz === 'winter' ? 0.6 : 1),
      regentag: (ph === 'nacht' ? 0.1 : 0.4) * (nass ? 8 : w === 'wolkig' ? 2.5 : 1) * (sz === 'herbst' ? 1.5 : 1),
      abend: ph === 'abend' ? 6 : ph === 'tag' && h >= 16 ? 2 : 0.1,
    };
    if (g[M.letzte]) g[M.letzte] = 0;              // nie zweimal hintereinander dasselbe
    let sum = 0;
    for (const k in g) sum += g[k];
    let r = M.rnd() * sum;
    for (const k in g) { r -= g[k]; if (r <= 0) return k; }
    return 'mittag';
  }

  function starten(S, id, wahl) {
    const s = stueck(id);
    if (!s) return;
    L.nr++; L.stueck = s; L.cmd = null; L.audio = null; L.fertig = false; L.luecke = false; L.vol = lautWert();
    L.schleife = false; L.gewaehlt = !!wahl;
    M.pos = 0;
    PS.emit(ID + ':stueck', { S, id, gewaehlt: !!wahl });
    PS.Sim.sfx(SEQ);
  }
  function beenden(pause, schlaf) {
    M.letzte = L.stueck ? L.stueck.id : M.letzte;
    if (schlaf) M.schlaf = true;
    L.stueck = null; L.audio = null;
    M.naechste = M.t + pause;
  }

  function lenken(S, step) {
    // Nacht: nach 1 Uhr kein Schlaflied mehr; am Morgen (Tageslicht) wieder Musik, bald ein Morgenstück
    if (!M.schlaf && nacht(S) && stunde(S) >= 1 && stunde(S) < 7 && !schlaflied()) M.schlaf = true;
    if (M.schlaf && !nacht(S) && stunde(S) < 12) { M.schlaf = false; M.naechste = Math.min(M.naechste, M.t + zwischen(5, 15)); }
    const grund = (M.grund = sperre(S));
    if (L.stueck) {
      if (grund) {
        L.cmd = 'aus'; L.fade = grund === 'stumm' ? 0.3 : FADE_OUT;
        PS.Sim.sfx(SEQ);
        M.warGesperrt = true;
        return beenden(zwischen(TUNE.sanftMin, TUNE.sanftMax), false);
      }
      if (L.luecke) { L.luecke = false; return beenden(zwischen(TUNE.sanftMin, TUNE.sanftMax), false); }
      M.pos += step;
      if (L.fertig || M.pos >= L.stueck.dauer + 4) {
        const schlaf = L.stueck.art === 'schlaf';
        return beenden(bettZeit(S) && !schlaf ? zwischen(5, 8) : zwischen(TUNE.pauseMin, TUNE.pauseMax), schlaf);
      }
      L.vol = lautWert();                          // Lautstärke (Eltern, Musik-Knopf) gilt gleich, sanft über 1,5 s
      PS.Sim.sfx(SEQ);
      return;
    }
    if (grund) { M.warGesperrt = true; return; }
    // Wahl des Kindes: gleich, sobald es darf (einmal; danach der gewohnte Plan)
    if (M.wunsch) { const id = M.wunsch; M.wunsch = null; M.warGesperrt = false; return starten(S, id, true); }
    if (M.warGesperrt) { M.warGesperrt = false; M.naechste = Math.max(M.naechste, M.t + zwischen(TUNE.sanftMin, TUNE.sanftMax)); }
    if (bettZeit(S) && M.naechste > M.t + 12) M.naechste = M.t + zwischen(4, 8);
    if (M.t >= M.naechste) starten(S, waehle(S));
  }

  // ---------------------------------------------------------------------------
  // Startbildschirm (api.titel). Dort ruht tick; die echte Zeit kommt von PS.Titel.update über api.titelTakt(dt).
  /** Warum gerade keine Titelmusik? null = darf spielen (Ort, Instrument, Fest … gibt es auf dem Startbildschirm nicht) */
  function sperreTitel() {
    if (!an()) return 'aus';
    if (stumm()) return 'stumm';
    if (radioAn()) return 'radio';
    return null;
  }
  function titelStarten() {
    L.nr++; L.stueck = stueck(TITEL.id); L.schleife = true; L.cmd = null; L.audio = null; L.fertig = false; L.luecke = false;
    L.vol = lautWert(); L.gewaehlt = false;
    M.pos = 0;
    PS.Sim.sfx(SEQ);
  }
  function titelLenken(step) {
    const grund = (M.grund = sperreTitel());
    if (L.stueck) {
      if (grund) {                 // Ton aus, Radio, Eltern: ausblenden; darf es wieder, beginnt es neu
        L.cmd = 'aus'; L.fade = grund === 'stumm' ? 0.3 : FADE_OUT;
        PS.Sim.sfx(SEQ);
        L.stueck = null; L.audio = null; L.schleife = false;
        return;
      }
      // Lücke (Seite verborgen: keine Bilder, also kein Takt): im nächsten Takt sanft neu
      if (L.luecke) { L.luecke = false; L.stueck = null; L.audio = null; return; }
      M.pos += step;
      L.vol = lautWert();
      PS.Sim.sfx(SEQ);
      return;
    }
    if (!grund) titelStarten();
  }
  /** Echte Zeit für die Titelmusik (PS.Titel.update je Bild, solange sie an ist); wertet wie tick alle 0,25 s aus */
  function titelTakt(dt) {
    if (!TI.an) return;
    const r = typeof dt === 'number' && dt > 0 ? Math.min(dt, 1) : 0;
    M.t += r; TI.acc += r;
    if (TI.acc < EVAL) return;
    const step = TI.acc;
    TI.acc = 0;
    titelLenken(step);
  }
  // Titelmusik aus: 1 s ausblenden, zurück zum gewohnten Plan (erstes Stück im Spiel wie nach dem Start)
  function titelAus() {
    if (!TI.an) return;
    TI.an = false;
    if (L.stueck) {
      L.cmd = 'aus'; L.fade = TUNE.titelAus;
      PS.Sim.sfx(SEQ);
      L.stueck = null; L.audio = null;
    }
    L.schleife = false;
    M.naechste = M.t + zwischen(TUNE.startMin, TUNE.startMax);
    M.warGesperrt = false; M.grund = null; M.pos = 0;
  }
  /**
   * Titelmusik des Startbildschirms (PS.Titel): on → gleich das Stück „Puppenstube“ (sanft einblenden, Schleife; weiter
   * mit titelTakt(dt)), sonst aus (1 s ausblenden, danach der gewohnte Plan). @returns {boolean} Titelmusik an; false,
   * wenn die Eltern die ruhige Musik ausgeschaltet haben. Bei Ton aus oder Radio ist sie an, aber still, bis sie darf.
   */
  function titel(on) {
    if (!on || !an()) { titelAus(); return false; }
    if (TI.an) return true;
    TI.an = true;
    TI.acc = 0;
    M.wunsch = null;
    if (L.stueck) { M.letzte = L.stueck.id; L.stueck = null; }   // ein Stück aus dem Spiel geht im Ton-Schritt sanft über
    titelLenken(0);
    return true;
  }

  // ---------------------------------------------------------------------------
  // Musik-Knopf für das Kind (Note oben rechts, nach der Kamera). Tippen öffnet eine Bildtafel ohne Text: Musik aus (Note
  // durchgestrichen; Geräusche und Stimmen bleiben), nächstes Stück (Pfeil), je Stück ein Bild (REIHE), Radio, Vogel
  // (natur an/aus) und Lautstärke (1–3 Balken). Alles setzt dieselben Einstellungen wie das Elternmenü (an, laut,
  // natur.an) und ist umkehrbar. Ein gewähltes Stück spielt gleich (sanft) und einmal, danach gilt der gewohnte Plan.
  // Nie zwei Musiken zugleich: ein Stück schaltet das Radio aus, das Radio blendet die ruhige Musik in 0,5 s aus.
  const KNOPF = ID + ':knopf', TAFEL = ID + ':tafel', SYMBOL = ID + ':note';
  const BILD = (n) => 'ui.' + ID + ':' + n;
  const REIHE = ['morgen', 'mittag', 'garten', 'regentag', 'abend', 'titel', 'schlaflied', 'mond', 'sternlein', 'gutenacht'];

  const istRadio = (o) => !!(o && PS.World && PS.World.hasTag && PS.World.hasTag(o, 'radio'));
  const ortVon = (o) => (PS.Loc && PS.Loc.locId ? PS.Loc.locId(o) : o.loc);
  // Radios der Welt (nicht in der Hand); nurAn: nur die laufenden
  function radios(S, nurAn) {
    const out = [];
    for (const o of (S && S.objects) || []) if (!o.held && istRadio(o) && (!nurAn || (o.state && o.state.on))) out.push(o);
    return out;
  }
  // Radio für den Knopf: im angezeigten Ort, sonst zuhause, sonst irgendeins
  function einRadio(S) {
    const l = radios(S, false), v = viewLoc(S), home = (PS.Loc && PS.Loc.home) || 'zuhause';
    return l.find((o) => ortVon(o) === v) || l.find((o) => ortVon(o) === home) || l[0] || null;
  }
  // Radio aus: jedes laufende über seine eigene Tipp-Reaktion (wie ein Finger darauf, also auch Stopptanz)
  function radioAus(S) {
    for (const o of radios(S, true)) PS.Sim.Cmd.tapObj(S, o);
    if (radioAn()) PS.Sim.loop('radio', false);
  }
  // laufendes Stück ausblenden (fade s); danach der gewohnte Plan
  function ausblenden(fade) {
    if (!L.stueck || TI.an) return;
    L.cmd = 'aus'; L.fade = fade;
    PS.Sim.sfx(SEQ);
    M.warGesperrt = true;
    beenden(zwischen(TUNE.sanftMin, TUNE.sanftMax), false);
  }

  /**
   * Das Kind wählt ein Stück: Musik an, Radio aus, gleich sanft (sonst, sobald es darf), einmal; danach der gewohnte
   * Plan. Läuft es schon, läuft es weiter. @returns {boolean} angenommen
   */
  function waehlen(S, id) {
    if (TI.an || !STUECKE.concat(TITEL).some((s) => s.id === id)) return false;
    if (!an()) PS.Settings.set(ID, 'an', true);
    if (radioAn()) radioAus(S);
    M.instrBis = 0;                          // das Kind will jetzt Musik (Klimpern davor zählt nicht)
    if (L.stueck && L.stueck.id === id && !L.schleife) { M.wunsch = null; L.gewaehlt = true; return true; }
    ausblenden(0.3);                         // ein anderes Stück macht in 0,3 s Platz
    M.wunsch = id;
    lenken(S, 0);
    return true;
  }
  /** Pfeil: das nächste Stück der Reihe (nach dem laufenden, gewählten oder zuletzt gespielten; sonst wie der Plan) */
  function weiter(S) {
    const jetzt = (L.stueck && L.stueck.id) || M.wunsch || M.letzte, i = REIHE.indexOf(jetzt);
    return waehlen(S, i < 0 ? waehle(S) : REIHE[(i + 1) % REIHE.length]);
  }
  /** Musik aus (wie die Eltern-Einstellung): ruhige Musik in 1 s und Radio aus; Geräusche, Stimmen, Vögel bleiben */
  function aus(S) {
    if (an()) PS.Settings.set(ID, 'an', false);
    M.wunsch = null;
    if (radioAn()) radioAus(S);
    ausblenden(TUNE.wahlAus);
    M.grund = sperre(S);
    return true;
  }
  /** Radio an oder aus, ohne es suchen zu müssen. @returns {boolean} false: es gibt kein Radio (Kachel wackelt) */
  function radioKnopf(S) {
    if (radioAn()) { radioAus(S); return true; }
    const o = einRadio(S);
    if (!o) return false;
    M.wunsch = null;
    ausblenden(TUNE.radioAus);
    PS.Sim.Cmd.tapObj(S, o);
    return true;
  }
  const naturDa = () => !!(PS.Packs && PS.Packs.has && PS.Packs.has('natur'));
  const vogelAn = () => PS.Settings.get('natur', 'an') !== false;
  /** Vogelstimmen (Pack natur) an/aus. @returns {boolean} false ohne natur */
  function vogel() {
    if (!naturDa()) return false;
    return PS.Settings.set('natur', 'an', !vogelAn());
  }
  /**
   * Lautstärke reihum leise → mittel → laut → leise (kern.tonMusik 50 → 75 → 100 → 50 %; unter 50 % zuerst 50 %, auch
   * aus „Aus“); gilt gleich für Stück, Titelmusik und Radio (der Kern blendet den Musik-Bus sanft). @returns {string} Stufe
   */
  function lauter() {
    altUebernehmen();
    const v = prozent();
    const neu = v < 50 ? 'leise' : v < 75 ? 'mittel' : v < 100 ? 'laut' : 'leise';
    PS.Settings.set('kern', 'tonMusik', PROZENT[neu]);
    if (PS.audio && PS.audio.applyVolumes) PS.audio.applyVolumes();
    return neu;
  }

  // Kacheln (48×44): Bild 40×36 (ui.musik-ruhig:<name>, Anker oben links), was gerade gilt, gelb umrandet.
  // Ohne Bilddaten (Node, noch nicht geladen): Grund und ein großes Symbol.
  const bildDa = (n) => !!(PS.Sprites && typeof PS.Sprites.drawable === 'function' && PS.Sprites.drawable(n));
  const GELB = PS.C.yellow, ROT = PS.C.red;
  const SONNE = { rows: ['k..k..k', '.k.k.k.', '..kkk..', 'kkkkkkk', '..kkk..', '.k.k.k.', 'k..k..k'], pal: { k: '#f2b83a' } };
  const MOND = { rows: ['..kkk..', '.kk....', 'kk.....', 'kk.....', 'kk.....', '.kk....', '..kkk..'], pal: { k: '#f7d354' } };
  const PFEIL = { rows: ['...k...', '...kk..', 'kkkkkk.', 'kkkkkkk', 'kkkkkk.', '...kk..', '...k...'], pal: { k: '#459458' } };
  const WOLKE = { rows: ['..ww...', '.wwwww.', 'wwwwwww', '.wwwww.', '.b.b.b.', 'b.b.b..', '.......'], pal: { w: '#a3a3ad', b: '#5b9bd5' } };
  const VOGEL = { rows: ['.......', '.bbb...', 'bkbbbo.', 'bbbbb..', '.bbbbbb', '..bbbb.', '...o.o.'], pal: { b: '#5b9bd5', k: '#3b2a2a', o: '#f29b4a' } };
  const NACHT = '#323a74', CREME = '#f6ead8';
  const ERSATZ = {
    aus: [CREME, 'note'], weiter: [CREME, PFEIL], radio: [CREME, 'sound'], 'radio.an': [CREME, 'sound'],
    vogel: ['#d4f1ff', VOGEL], 'vogel.aus': ['#d4f1ff', VOGEL],
    'stueck.morgen': ['#ffe3b4', SONNE], 'stueck.mittag': ['#d4f1ff', 'house'], 'stueck.garten': ['#d6f6b4', 'flower'],
    'stueck.regentag': ['#cfe2e3', WOLKE], 'stueck.abend': ['#ffb08a', SONNE], 'stueck.titel': ['#e8d6f0', 'note'],
    'stueck.schlaflied': [NACHT, 'heart'], 'stueck.mond': [NACHT, MOND], 'stueck.sternlein': [NACHT, 'star'],
    'stueck.gutenacht': [NACHT, 'zzz'],
  };
  function ersatz(A, name, x, y) {
    if (/^laut\./.test(name)) {                    // 1–3 Balken
      A.R(x + 4, y + 4, 40, 36, CREME);
      const n = +name.slice(5);
      for (let i = 0; i < 3; i++) A.R(x + 10 + i * 11, y + 30 - i * 8, 8, 6 + i * 8, i < n ? '#a27ad8' : '#e2d2c0');
      return;
    }
    const e = ERSATZ[name] || [CREME, 'note'];
    A.R(x + 4, y + 4, 40, 36, e[0]);
    if (typeof A.bigIcon === 'function') A.bigIcon(e[1], x + 10, y + 8, 4);
    if (name === 'aus' || name === 'vogel.aus') for (let i = 0; i < 6; i++) A.R(x + 9 + i * 5, y + 34 - i * 5, 6, 3, ROT);
  }
  function kachelBild(A, name, x, y, w, h, hell) {
    const f = BILD(name);
    if (bildDa(f)) A.spr(f, x + 4, y + 4);
    else ersatz(A, name, x, y);
    if (hell) { A.R(x, y, w, 2, GELB); A.R(x, y + h - 2, w, 2, GELB); A.R(x, y, 2, h, GELB); A.R(x + w - 2, y, 2, h, GELB); }
  }
  // Kachel: bild() → Name, hell() → umranden, tun(S) → false = wackeln, dim(S) → blass
  function kachel(id, bild, hell, tun, dim) {
    const it = {
      id: ID + ':' + id,
      draw(A, x, y, w, h) { kachelBild(A, bild(), x, y, w, h, !!(hell && hell())); },
      tap(S) { return tun(S) !== false; },
    };
    if (dim) it.dim = dim;
    return it;
  }
  const spieltJetzt = (id) => !TI.an && ((L.stueck && L.stueck.id === id && !L.schleife) || M.wunsch === id);
  /** Die Bildtafel (Spezifikation für PS.UI.panel; bleibt nach dem Tippen offen) */
  function tafel() {
    const items = [
      kachel('aus', () => 'aus', () => !an(), aus),
      kachel('weiter', () => 'weiter', null, weiter),
    ];
    for (const id of REIHE) items.push(kachel(id, () => 'stueck.' + id, () => an() && spieltJetzt(id), (S) => waehlen(S, id)));
    items.push(kachel('radio', () => (radioAn() ? 'radio.an' : 'radio'), radioAn, radioKnopf,
      (S) => !radioAn() && !einRadio(S)));
    if (naturDa()) items.push(kachel('vogel', () => (vogelAn() ? 'vogel' : 'vogel.aus'), null, vogel));
    items.push(kachel('laut', () => 'laut.' + (STUFEN.indexOf(stufe()) + 1), null, lauter));
    return { id: TAFEL, pack: ID, stay: true, rows: 2, tabs: [{ icon: SYMBOL, items }] };
  }
  const tafelOffen = () => !!(PS.UI && PS.UI.panel && PS.UI.panel.isOpen(TAFEL));
  function knopfDruck() {
    if (tafelOffen()) PS.UI.panel.close();
    else PS.UI.panel.open(tafel());
  }

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Ruhige Musik', canDisable: true,
    optional: ['musik', 'party', 'buehne', 'wetter', 'eiswagen', 'natur'],

    sounds: { [SEQ]: schritt },
    // Knopfsymbol (HD: icon.musik-ruhig:note im Pack-Atlas): zwei Achtelnoten
    icons: { [SYMBOL]: { rows: ['..kkkkk', '..kkkkk', '..k...k', '..k...k', '.kk..kk', 'kkk.kkk', '.k...k.'], pal: { k: '#6b4a9a' } } },

    tick(S, dt, realDt) {
      // Startbildschirm offen: die Titelmusik hat ihren eigenen Takt. Läuft das Spiel, obwohl sie noch an ist (zu ohne
      // titel(false)), endet sie wie mit titel(false).
      if (TI.an) {
        if (PS.Titel && PS.Titel.isOpen && PS.Titel.isOpen()) return;
        titelAus();
      }
      if (altDa) altUebernehmen();
      const r = typeof realDt === 'number' && realDt > 0 ? realDt : dt > 0 ? dt : 0;
      M.t += r; M.acc += r;
      if (M.acc < EVAL) return;
      const step = M.acc;
      M.acc = 0;
      lenken(S, step);
    },

    // Musik anderer im angezeigten Ort (Schleifen über Figuren und Dinge nur hier, 1× je Spielsekunde)
    tickSlow(S) {
      const loc = viewLoc(S), mu = PS.Packs.api('musik'), pa = PS.Packs.api('party'), bu = PS.Packs.api('buehne');
      let f = null;
      if (mu && mu.spielt) for (const c of S.chars) if ((c.loc || PS.Loc.home) === loc && mu.spielt(S, c)) { f = 'instrument'; break; }
      if (!f && pa && pa.istFest && pa.istFest(S, loc)) f = 'fest';
      if (!f && bu && bu.vorstellung && bu.vorstellung(S, loc)) f = 'buehne';
      M.fremd = f;
    },

    on: {
      objectTapped(e) {
        const mu = PS.Packs.api('musik');
        if (mu && mu.istInstrument && e.o && mu.istInstrument(e.o)) M.instrBis = M.t + TUNE.instrPause;
      },
      'eiswagen:kommt'() { M.sperreBis = M.t + 60; },
      'eiswagen:geht'() { M.sperreBis = Math.min(M.sperreBis, M.t + 5); },
    },

    ui: {
      // Musik-Knopf (Note) oben rechts nach der Kamera; die Eltern können ihn ausblenden
      buttons: [{
        id: KNOPF, slot: 'oben-rechts', order: 40, icon: SYMBOL,
        visible() { return PS.Settings.get(ID, 'knopf') !== false; },
        active() { return tafelOffen(); },
        press() { knopfDruck(); },
      }],
      settings: {
        // Lautstärke: nur noch kern.tonMusik („Musik“ unter Ton, Grafik & Komfort), dieselbe wie die Balken des Knopfs
        an: { label: 'Ruhige Hintergrundmusik', type: 'toggle', default: true },
        knopf: { label: 'Musik-Knopf für das Kind (Note oben rechts)', type: 'toggle', default: true },
      },
    },

    api: {
      titel,
      titelTakt,
      /** alle Stücke [{ id, name, art ('tag' | 'schlaf'), bpm, dauer (s) }] (ohne die Titelmusik 'titel') */
      stuecke: () => STUECKE.map((s) => { const c = stueck(s.id); return { id: s.id, name: s.name, art: s.art, bpm: s.bpm, dauer: c.dauer }; }),
      stueck: (id) => { const c = stueck(id); return c ? { id: c.id, name: c.name, art: c.art, bpm: c.bpm, dauer: c.dauer } : null; },
      /** Noten eines Stücks (für Tests): [{ t, d, m, f, i, v }] */
      noten: (id) => { const c = stueck(id); return c ? c.ev.slice() : null; },
      instrumente: () => Object.keys(INST),
      /**
       * { spielt: Id | null, pos, naechsteIn (s), grund, schlaf, letzte, titel (Titelmusik an), wunsch (wartende Wahl des
       * Kindes), gewaehlt (das laufende Stück hat das Kind gewählt), stufe ('leise' | 'mittel' | 'laut' aus kern.tonMusik),
       * prozent (kern.tonMusik als Zahl), vol (Busverstärkung des Stücks, fest TUNE.laut) }
       */
      zustand: () => ({ spielt: L.stueck ? L.stueck.id : null, pos: M.pos, naechsteIn: Math.max(0, M.naechste - M.t),
        grund: M.grund, schlaf: M.schlaf, letzte: M.letzte, t: M.t, vol: L.vol, titel: TI.an, wunsch: M.wunsch,
        gewaehlt: !!(L.stueck && L.gewaehlt), stufe: stufe(), prozent: prozent() }),
      waehle,
      sperre,
      render,
      // Musik-Knopf (auch für andere Packs): waehlen(S, id), weiter(S), aus(S), radio(S) (an/aus), vogel(), lauter(),
      // tafel() (Spezifikation der Bildtafel), reihe() (Stücke in Kachel-Reihenfolge, mit 'titel')
      waehlen,
      weiter,
      aus,
      radio: radioKnopf,
      vogel,
      lauter,
      tafel,
      reihe: () => REIHE.slice(),
      _seed: (n) => reset(n),
      _reset: () => reset(),
    },

    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
