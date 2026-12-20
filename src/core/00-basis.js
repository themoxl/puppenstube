// Puppenstube – Grundlagen: Namensraum, Maße, Hilfsfunktionen, Farben. Fundament (nach R3 eingefroren).
// Alle Dateien sind klassische Skripte und hängen sich an globalThis.PS,
// damit das fertige Spiel als eine einzige HTML-Datei auch von file:// läuft.
(function (PS) {
  'use strict';

  PS.VERSION = '0.2.0';   // core-v2: Kern mit Packs (Grundhaus und Katze sind Packs)
  PS.H = 216;              // logische Höhe in Pixeln (Pixel-Art-Raster)
  PS.WORLD_W = 554;        // Breite der Spielwelt (Haus + Gärten); Kernpflege: 504 → 554, Streifen x 504–550 für die Garage (fahrzeuge)
  PS.MIN_VIEW_W = 288;     // 4:3-Tablet
  PS.MAX_VIEW_W = 400;     // breite Handys
  PS.FIT_W = 352;          // so breit muss die Ansicht mindestens sein (ganzes Haus + Rand)
  PS.MAX_H = 264;          // höchstens so hoch wird das Raster auf schmalen Bildschirmen
  PS.GRAVITY = 520;        // Fallen und Hüpfen (Pixel/s²), für Figuren, Tiere und Möbel
  // Zeichenebenen der Möbel (PS.TYPES[typ].layer), hinten → vorne; Standard SMALL, getragen HELD
  PS.LAYER = { WALL: 0, BACK: 1, TALL: 2, FURN: 3, SMALL: 4, HELD: 9 };
  // Grenzen (02 §4.19). Überschreitungen liefern null bzw. lehnen ab; das Kind sieht nur ein Wackeln.
  PS.LIMITS = Object.freeze({
    // Orte aus Packs (dazu zuhause). hd-10: 32 → 40, denn mit allen Packs sind seit plan/12 (Grundstück, Dorf) alle
    // 32 Plätze belegt; Vertragstest 10 verlangt mindestens einen freien Platz für Erweiterungen
    locs: 40,
    chars: 24,                // Figuren gesamt
    charsPerLoc: 8,           // Figuren je Ort
    away: 24,                 // Figuren in der Ablage
    pets: 12,                 // Tiere gesamt
    petsPerLoc: 6,            // Tiere je Ort
    objectsPerLoc: 120,       // Objekte je Ort (Kernpflege: 80 → 120, zuhause hat mit allen Packs ~77 zum Start)
    particles: 200,           // Partikel über alle Orte
    needs: 6,                 // Bedürfnisse insgesamt
    conditionsPerChar: 2,     // Zustände je Figur
    conditionMaxSeconds: 480, // dauerMax eines Zustands (1 Spieltag)
    loops: 2,                 // gleichzeitige Ton-Schleifen
    buttons: 5,               // Kinder-Knöpfe auf festen Plätzen (§4.16)
    hudWidth: 60,             // HUD oben Mitte, Summe der Breiten in Pixeln
    extBytes: 20480,          // S.ext[id] je Pack, serialisiert
    rectsPerObject: 120,      // fillRect je Objekt (Vertragstest 6)
    rectsPerChar: 60,
    rectsPerHook: 300,
    rectsPerParticle: 3,
    spiele: 6,                // Spiele nebeneinander (plan/05 §2, Spielauswahl und Elternmenü)
    kiste: 60,                // Einträge (verschiedene Dinge) in der Spielzeugkiste (plan/07 §1.1, 52-kiste.js)
    kisteHart: 100,           // … sind alle Einträge gekauft, dürfen es bis zu so viele werden
    kisteN: 9,                // gleiche Dinge je Eintrag (ein zehnter gleicher Ball geht still)
  });

  // Seedbarer Zufall (mulberry32). Die ganze Spiellogik zieht ihren Zufall nur hier,
  // damit eine Simulation mit gleichem Startwert immer gleich abläuft (Tests, Smoke).
  // Zeichenfunktionen rufen ihn nie auf; der Zähler macht das prüfbar.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  let rng = mulberry32(1);
  let rngCalls = 0;
  const random = () => { rngCalls++; return rng(); };

  const U = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    // Startwert setzen (ganze Zahl). Ohne Aufruf ist er 1; der Browser setzt beim Start einen zufälligen.
    seed(n) { rng = mulberry32(n); },
    random,                                  // 0 ≤ x < 1
    rngCalls: () => rngCalls,                // Anzahl Zufallsaufrufe bisher (für Prüfungen)
    mulberry32,                              // eigener, unabhängiger Generator (z. B. für Test-Eingaben)
    rand: (a, b) => a + random() * (b - a),
    randi: (a, b) => Math.floor(a + random() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(random() * arr.length)],
    chance: (p) => random() < p,
    approach(cur, target, step) {
      if (cur < target) return Math.min(cur + step, target);
      return Math.max(cur - step, target);
    },
    easeOutBack(t) {
      const c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    // Farbe "#rrggbb" mischen
    mix(a, b, t) {
      const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
      const r = Math.round(U.lerp(pa >> 16, pb >> 16, t));
      const g = Math.round(U.lerp((pa >> 8) & 255, (pb >> 8) & 255, t));
      const bl = Math.round(U.lerp(pa & 255, pb & 255, t));
      return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
    },
    uid: (() => { let n = 0; return (p) => (p || 'id') + (++n) + random().toString(36).slice(2, 6); })(),
  };
  PS.U = U;

  // Gemütliche Pastell-Palette
  PS.C = {
    ink: '#3b2a2a',          // Umrisse (weiches Dunkelbraun statt Schwarz)
    inkSoft: '#6b4a3a',
    white: '#fffaf2',
    skyDayTop: '#8fd3ff', skyDayBot: '#d4f1ff',
    skyDuskTop: '#6a5bb0', skyDuskBot: '#ffb08a',
    skyNightTop: '#141838', skyNightBot: '#323a74',
    grass: '#7cc95a', grassDark: '#5aa845', grassLight: '#9fdc7a',
    soil: '#8b5a3c', soilDark: '#6e4630', stone: '#b5a596',
    wallOut: '#f1d9b5', wallOutDark: '#d9bb92',
    roof: '#d9544d', roofDark: '#b23e3a', roofLight: '#ea7a6c',
    slab: '#e9d8c4', slabDark: '#c9b39a',
    wood: '#c98b55', woodDark: '#a8703f', woodLight: '#dfa772',
    tile: '#eef7f7', tileDark: '#cfe2e3',
    glass: '#bfe8ff', glassNight: '#2b3566',
    lightWarm: '#ffe9a8',
    red: '#e5534b', orange: '#f29b4a', yellow: '#f7d354', green: '#6cc46a',
    blue: '#5b9bd5', purple: '#a27ad8', pink: '#f49ac1', teal: '#4fc0b5', brown: '#9a6a44',
    grey: '#a3a3ad', greyDark: '#6f6f7c', greyLight: '#d6d6de',
    cheek: '#f7a3a3',
  };

  // Verbindungen zur Außenwelt (Ton). main.js ersetzt die Platzhalter.
  PS.hooks = {
    sfx() {},
    babble() { return 0; },
    radio() {},
  };
})(globalThis.PS = globalThis.PS || {});
