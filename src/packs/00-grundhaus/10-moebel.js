// Puppenstube – Grundhaus: Möbel als Objekttypen in der Registry (02 §4.2), ihre Tipp-Reaktionen (§4.8),
// Sonderregeln beim Benutzen, Zeichnen und Zeichenebene je Typ, Startaufstellung. Spur A.
//
// Das Kernpack 'grundhaus' ist ein Ordner-Pack: Diese Datei registriert es, 20-posen.js (Posen und Effekte
// beim Benutzen, Spur A) und 30-haus.js (Ort 'zuhause', Spur D) ergänzen es über PS.Packs.addTo.
// Registriert:
// - types: alle Möbel unter ihren alten Namen (Spielstände enthalten sie). Der Kern liest sie aus PS.R.types
//   (PS.TYPES ist derselbe Verweis).
// - taps: die übrigen heutigen Tipp-Arten aus 03 §5.1 unter ihren alten Namen (paint, rock, lights, flush,
//   water, push, dig, shake, bloom, letter, curtain); wiggle, open, toggle, light, sparkle liefert der Kern.
// Andere Packs sprechen diese Möbel nur über Tags an (PS.World.hasTag(o, 'herd')), nie über den Typnamen:
//   kuehlschrank herd tisch sofa fernseher spielkiste radio regal lampe deckenlampe licht pflanze garderobe
//   bett kinderbett kleiderschrank staffelei schaukelpferd puppenhaus wanne toilette waschbecken spiegel
//   schaukel sandkasten baum busch blumen briefkasten fenster bild (das Körbchen mit tierbett/katzenkorb
//   registriert das Kernpack katze)
//   und Gruppen: essen kueche sitzen schlafen spielzeug musik buecher bad waschen garten deko wand
// catalog.group (Bildtafel des Packs einrichten): schlafen, essen, bad, spielen, draussen, deko; ohne price
// (Grundhaus-Möbel sind gratis, 02 §4.2). skill (KW10): Herd kochen, Staffelei malen, Radio musik, Regal
// lernen, Schaukel sport.
// - placements (A5, 02 §4.3): die Startaufstellung im Ort 'zuhause' (ids wie in v0.1), dazu je Zimmer eine
//   Deckenlampe mit room. Das Katzenkörbchen ('katzenkorb') platziert das Kernpack katze.
// - loaded(S): Radio-Musik nach dem Laden wieder an (PS.Sim.loop('radio'), sonst PS.hooks.radio).
// - HD (plan/04 §5.4, H2 Teil 2): jeder Typ hat sprite (Frame-Name oder (o, S, night) → Name aus art/moebel.json,
//   Animationen über PS.Sprites.anim) und spriteStates (Vertrag 11). overlay zeichnet, was sich frei bewegt:
//   Schein der Stehlampe (R2) und den pendelnden Schaukelsitz (Ketten R2, Bild swing.sitz). DRAW bleibt Rückfall,
//   solange ein Bild fehlt oder noch lädt (wird in H3 gelöscht).
// Die Startfamilie legt 40-familie.js an.
// Nutzt: PS.Sim.sfx/puff/later/say/occupied/loop, PS.World.hasTag, PS.hooks.radio. Sendet keine eigenen Ereignisse.
(function (PS) {
  'use strict';
  const U = PS.U, W = PS.W, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;

  // Helfer für Reaktionen und Sonderregeln (laufen zur Spielzeit, nie beim Laden)
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  // Partikel im Ort des Objekts e (02 §4.12: in einem Ort ohne Zuschauer entstehen keine)
  const puff = (S, e, kind, x, y, n, opts) => PS.Sim.puff(S, PS.Loc.locId(e), kind, x, y, n, opts);
  const hasTag = (o, tag) => PS.World.hasTag(o, tag);
  // Liegt etwas in der Spielzeugkiste? (52-kiste.js; Zeichnen ohne Zustand: nein)
  const full = (S) => !!(S && PS.Kiste && PS.Kiste.voll(S));

  // Radio-Musik läuft, solange irgendein Radio (Tag 'radio') an ist
  function radioOn(S) {
    const objs = S.objects;
    for (let i = 0; i < objs.length; i++) if (objs[i].state.on && hasTag(objs[i], 'radio')) return true;
    return false;
  }
  // Musik über die Schleife 'radio' (PS.Sim.loop, Spur C); ohne Schleifen-Unterstützung über PS.hooks.radio
  function syncRadio(S) {
    const on = radioOn(S);
    if (!PS.Sim.loop('radio', on)) PS.hooks.radio(on);
  }

  // Herd und Wanne gehen aus, sobald niemand mehr daran ist (03 §1.7; nach dem Laden: resetOnLoad)
  function offWhenFree(S, c, o) { if (!PS.Sim.occupied(o)) o.state.on = false; }

  // Sofa: doppelt so viel Spaß, wenn in der Nähe ein Fernseher läuft
  function tvBonus(S, c, o) {
    const objs = S.objects;
    for (let i = 0; i < objs.length; i++) {
      const x = objs[i];
      if (x.state.on && x.level === o.level && Math.abs(x.x - o.x) < 110 && hasTag(x, 'fernseher')) return 2;
    }
    return 1;
  }

  // Tipp-Reaktionen mit eigenem Klang oder Effekt (die übrigen Typen nennen einen Namen der Bibliothek)
  const TAP = {
    fridge(S, o) { o.state.open = 1.6; sfx('fridge'); },
    toybox(S, o, r) {
      o.state.open = 1.6;
      sfx('toys');
      puff(S, o, 'toy', r.cx, r.y, 4, { vy: -50, g: 140, life: 1.4, floor: W.FLOOR_Y[o.level] - 1, spread: 5 });
    },
    tv(S, o) { o.state.on = !o.state.on; sfx(o.state.on ? 'tv_on' : 'tv_off'); },
    radio(S, o) { o.state.on = !o.state.on; syncRadio(S); sfx('tap'); },
    stove(S, o) { o.state.on = !o.state.on; sfx(o.state.on ? 'stove' : 'tap'); },
    tub(S, o, r) {
      o.state.on = !o.state.on;
      sfx(o.state.on ? 'splash' : 'tap');
      if (o.state.on) puff(S, o, 'bubble', r.cx, r.y + 4, 5, { spread: 12, vy: -12 });
    },
  };

  // ---------------------------------------------------------------------------
  // Möbelkatalog (02 §4.2).
  // w/h: Größe; wall: Abstand der Unterkante über dem Boden (Wandgegenstände); ceiling: an der Decke;
  // use: was eine Figur damit macht (need, rate pro Sekunde, dur Sekunden, pose, slots = x-Versatz der Plätze,
  // sitY = Sitz-/Liegehöhe über dem Boden, open = Tür beim Benutzen auf, start/end/rateMod = Sonderregeln,
  // fx = eigener Effekt statt dem der Pose); tap: Reaktion beim Antippen ohne Figur; light: 'room' macht das
  // Zimmer hell, solange es an ist; tick: je Spielschritt; resetOnLoad: nach dem Laden setzen.
  // use.prefer: Lebensphasen, die das Möbel bevorzugen (Doppelbett die Großen, Kinderbett die Kleinen); andere
  // nehmen es nur, wenn nichts anderes frei ist (kern:objekt ×0,3, kern:schlafen +400 Weg).
  // use.lie (Pose lie, 20-posen.js): { blanket: [Länge je Platz, 18 oder 10] }; spätere Plätze liegen vorn.
  const T = {
    fridge: { w: 16, h: 30, movable: true, place: 'innen', tags: ['kuehlschrank', 'kueche', 'essen'],
      catalog: { group: 'essen', order: 10 }, tap: TAP.fridge,
      use: { need: 'hunger', rate: 13, dur: 5, pose: 'eat', slots: [8], sfx: 'fridge', open: 1.4 } },
    stove: { w: 18, h: 17, movable: true, place: 'innen', tags: ['herd', 'kueche', 'essen'], skill: 'kochen',
      catalog: { group: 'essen', order: 20 }, tap: TAP.stove, resetOnLoad: { on: false },
      use: { need: 'hunger', rate: 9, dur: 6, pose: 'cook', slots: [9], sfx: 'stove', turnOn: true, end: offWhenFree } },
    table: { w: 40, h: 12, movable: true, place: 'beides', tags: ['tisch', 'essen', 'sitzen'],
      catalog: { group: 'essen', order: 30 }, tap: 'wiggle',
      use: { need: 'hunger', rate: 11, dur: 6, pose: 'sit_eat', slots: [4, 36], sitY: 7, sfx: 'eat' } },
    sofa: { w: 36, h: 17, movable: true, place: 'innen', tags: ['sofa', 'sitzen'],
      catalog: { group: 'spielen', order: 10 }, tap: 'wiggle',
      use: { need: 'fun', rate: 7, dur: 8, pose: 'sit', slots: [11, 25], sitY: 7, rateMod: tvBonus } },
    tv: { w: 22, h: 24, movable: true, place: 'innen', tags: ['fernseher'],
      catalog: { group: 'spielen', order: 20 }, tap: TAP.tv,
      use: { need: 'fun', rate: 10, dur: 8, pose: 'floor', slots: [-7], turnOn: true, sfx: 'tv_on',
        // beim Fernsehen ab und zu vergnügt plappern
        fx: { every: 4, run(S, c) { if (U.chance(0.3)) PS.Sim.say(c, 'happy', 2); } } } },
    toybox: { w: 16, h: 11, movable: true, place: 'beides', tags: ['spielkiste', 'spielzeug'],
      catalog: { group: 'spielen', order: 30 }, tap: TAP.toybox,
      // Spielzeugkiste (plan/07 §1.3 Nr. 3): Figur mit Kram in der Hand darauf loslassen legt ihn hinein (52-kiste.js);
      // sonst false, dann spielt sie wie bisher (use). Kram-Objekte selbst nimmt PS.Sim.dropAt in 52-kiste.js an.
      receive(S, o, c) { return !!(PS.Kiste && PS.Kiste.vonFigur(S, o, c)); },
      // Trefferfläche samt Häufchen, das oben herausschaut (toybox.voll ist 8 px höher als die Kiste)
      hit(o, x, y, r) {
        const top = r.y - (o.held || !full(PS.state) ? 0 : (PS.Kiste && PS.Kiste.HEAP) || 8);
        return x >= r.x - 2 && x <= r.x + r.w + 2 && y >= top - 2 && y <= r.y + r.h + 2;
      },
      use: { need: 'fun', rate: 12, dur: 6, pose: 'play', slots: [8], sfx: 'toys' } },
    radio: { w: 14, h: 18, movable: true, place: 'innen', tags: ['radio', 'musik'], skill: 'musik',
      catalog: { group: 'spielen', order: 40 }, tap: TAP.radio,
      // Tanzen schaltet das Radio ein; ist es aus, macht es nur halb so viel Spaß
      use: { need: 'fun', rate: 10, dur: 7, pose: 'dance', slots: [7], turnOn: true, start: syncRadio,
        rateMod(S, c, o) { return o.state.on ? 1 : 0.5; } } },
    bookshelf: { w: 22, h: 34, movable: true, place: 'innen', tags: ['regal', 'buecher'], skill: 'lernen',
      catalog: { group: 'spielen', order: 50 }, tap: 'wiggle',
      use: { need: 'fun', rate: 7, dur: 6, pose: 'read', slots: [11] } },
    lamp: { w: 9, h: 28, movable: true, place: 'innen', tags: ['lampe', 'licht'], light: 'room',
      catalog: { group: 'deko', order: 10 }, tap: 'toggle' },
    plant: { w: 10, h: 16, movable: true, place: 'beides', tags: ['pflanze', 'deko'],
      catalog: { group: 'deko', order: 20 }, tap: 'wiggle' },
    coatrack: { w: 12, h: 30, movable: true, place: 'innen', tags: ['garderobe', 'deko'],
      catalog: { group: 'deko', order: 30 }, tap: 'wiggle' },
    bed_double: { w: 44, h: 16, movable: true, place: 'innen', tags: ['bett', 'schlafen'],
      catalog: { group: 'schlafen', order: 10 }, tap: 'wiggle',
      // Zwei Köpfe nebeneinander am Kopfende: Platz 2 liegt mit kurzer Decke vorn (use.lie, 20-posen.js)
      use: { need: 'energy', rate: 6, dur: 0, pose: 'lie', slots: [14, 27], sitY: 9, prefer: ['teen', 'erwachsen', 'senior'],
        lie: { blanket: [18, 10] } } },
    bed_kid: { w: 30, h: 15, movable: true, place: 'innen', tags: ['bett', 'kinderbett', 'schlafen'],
      catalog: { group: 'schlafen', order: 20 }, tap: 'wiggle',
      use: { need: 'energy', rate: 7, dur: 0, pose: 'lie', slots: [15], sitY: 8, prefer: ['kleinkind', 'kind'] } },
    wardrobe: { w: 22, h: 36, movable: true, place: 'innen', tags: ['kleiderschrank', 'schlafen'],
      catalog: { group: 'schlafen', order: 30 }, tap: 'open',
      use: { need: null, dur: 1.6, pose: 'hidden', slots: [11], sfx: 'wardrobe', outfit: true, open: 1.4 } },
    easel: { w: 16, h: 26, movable: true, place: 'beides', tags: ['staffelei', 'spielzeug'], skill: 'malen',
      catalog: { group: 'spielen', order: 60 }, tap: 'paint',
      use: { need: 'fun', rate: 11, dur: 7, pose: 'paint', slots: [-3], sfx: 'paint' } },
    rockinghorse: { w: 20, h: 16, movable: true, place: 'beides', tags: ['schaukelpferd', 'spielzeug'],
      catalog: { group: 'spielen', order: 70 }, tap: 'rock',
      use: { need: 'fun', rate: 12, dur: 6, pose: 'ride', slots: [10], sitY: 8, sfx: 'rock' } },
    minihouse: { w: 14, h: 14, movable: true, place: 'innen', tags: ['puppenhaus', 'spielzeug'],
      catalog: { group: 'spielen', order: 80 }, tap: 'lights',
      use: { need: 'fun', rate: 11, dur: 6, pose: 'play', slots: [7], sfx: 'toys' } },
    tub: { w: 34, h: 14, movable: true, place: 'innen', tags: ['wanne', 'bad', 'waschen'],
      catalog: { group: 'bad', order: 10 }, tap: TAP.tub, resetOnLoad: { on: false },
      use: { need: 'hygiene', rate: 15, dur: 6, pose: 'bath', slots: [17], sitY: 3, sfx: 'splash', turnOn: true, end: offWhenFree } },
    toilet: { w: 11, h: 16, movable: true, place: 'innen', tags: ['toilette', 'bad'],
      catalog: { group: 'bad', order: 20 }, tap: 'flush',
      use: { need: 'hygiene', rate: 9, dur: 3, pose: 'sit', slots: [5], sitY: 6, endSfx: 'flush' } },
    sink: { w: 14, h: 20, movable: true, place: 'innen', tags: ['waschbecken', 'bad', 'waschen'],
      catalog: { group: 'bad', order: 30 }, tap: 'water',
      use: { need: 'hygiene', rate: 7, dur: 4, pose: 'wash', slots: [7], sfx: 'wash' } },
    // Katzenkörbchen: Die Katze schläft darin (Tag 'tierbett': PS.Sim.Cmd.drop)
    // Garten
    swing: { w: 30, h: 42, movable: true, place: 'aussen', tags: ['schaukel', 'garten', 'spielzeug'], skill: 'sport',
      catalog: { group: 'draussen', order: 10 }, tap: 'push',
      use: { need: 'fun', rate: 14, dur: 7, pose: 'swing', slots: [15], sitY: 12, sfx: 'swing' },
      // schwingt, solange jemand daran ist (oder hinwill), danach langsam aus
      // schwingt in echter Zeit aus (auch in der Pause, nach dem Anstoßen)
      tick(S, o, dt, rdt) { o.state.v = PS.Sim.occupied(o) ? 1 : Math.max(0, o.state.v - (rdt == null ? dt : rdt) * 0.25); } },
    sandbox: { w: 32, h: 8, movable: true, place: 'aussen', tags: ['sandkasten', 'garten', 'spielzeug'],
      catalog: { group: 'draussen', order: 20 }, tap: 'dig',
      use: { need: 'fun', rate: 10, dur: 7, pose: 'dig', slots: [9, 23], sfx: 'dig' } },
    tree: { w: 40, h: 76, movable: false, place: 'aussen', tags: ['baum', 'garten'], tap: 'shake' },
    bush: { w: 20, h: 12, movable: true, place: 'aussen', tags: ['busch', 'pflanze', 'garten'],
      catalog: { group: 'draussen', order: 30 }, tap: 'wiggle' },
    flowers: { w: 16, h: 9, movable: true, place: 'aussen', tags: ['blumen', 'pflanze', 'garten'],
      catalog: { group: 'draussen', order: 40 }, tap: 'bloom' },
    mailbox: { w: 8, h: 20, movable: true, place: 'aussen', tags: ['briefkasten', 'garten'],
      catalog: { group: 'draussen', order: 50 }, tap: 'letter' },
    // Wandgegenstände (fest)
    window: { w: 20, h: 18, wall: 24, movable: false, place: 'innen', tags: ['fenster', 'wand'], tap: 'curtain' },
    picture: { w: 14, h: 11, wall: 30, movable: false, place: 'innen', tags: ['bild', 'wand', 'deko'], tap: 'wiggle' },
    mirror: { w: 10, h: 12, wall: 24, movable: false, place: 'innen', tags: ['spiegel', 'wand'], tap: 'sparkle' },
    ceilinglamp: { w: 10, h: 7, ceiling: true, movable: false, place: 'innen', tags: ['deckenlampe', 'lampe', 'licht'],
      light: 'room', tap: 'light' },
  };

  // Tipp-Bibliothek des Grundhauses (02 §4.8): die übrigen heutigen Arten aus 03 §5.1, für alle Packs.
  // Signatur wie im Kern: (S, o, r), r = Rechteck plus Mitte cx.
  const taps = {
    paint(S, o, r) { o.state.v = U.random(); sfx('paint'); puff(S, o, 'paint', r.cx, r.y + 6, 4, { spread: 4 }); },
    rock(S, o) { o.state.wiggle = 2; sfx('rock'); },
    lights(S, o, r) { o.state.on = !o.state.on; sfx('sparkle'); puff(S, o, 'sparkle', r.cx, r.y, 4, { spread: 6 }); },
    flush(S, o, r) { sfx('flush'); puff(S, o, 'bubble', r.cx, r.y + 6, 4, { spread: 3, vy: -10 }); },
    water(S, o) { o.state.open = 1.5; sfx('wash'); },
    push(S, o) { o.state.v = 1; sfx('swing'); },
    dig(S, o, r) { sfx('dig'); puff(S, o, 'sand', r.cx, r.y, 7, { vy: -40, g: 130, life: 1, floor: W.FLOOR_Y[o.level], spread: 10 }); },
    shake(S, o, r) {
      o.state.wiggle = 1.5;
      sfx('leaves');
      puff(S, o, 'leaf', r.cx, r.y + 20, 6, { spread: 16, vy: 4, g: 10, life: 2.6 });
      if (U.chance(0.6)) puff(S, o, 'apple', r.cx + U.rand(-12, 12), r.y + 30, 1, { vy: 0, vx: 0, g: 260, life: 3, floor: W.FLOOR_Y[o.level] - 1 });
      if (U.chance(0.5)) PS.Sim.later(S, 0.25, 'bird');
    },
    bloom(S, o, r) { o.state.wiggle = 1.5; sfx('pop'); puff(S, o, 'flower', r.cx, r.y, 3, { spread: 6, vy: -18 }); },
    letter(S, o, r) { o.state.open = 1.6; sfx('letter'); puff(S, o, 'letter', r.cx, r.y + 4, 1, { vx: 6, vy: -30, life: 2 }); },
    curtain(S, o) { o.state.on = !o.state.on; sfx('tap'); },
  };

  // Startaufstellung als Platzierungen (02 §4.3): Ort 'zuhause', ids bleiben stabil, damit Spielstände passen.
  // Reihenfolge = Reihenfolge in S.objects (bei gleicher Ebene zeichnet die spätere davor).
  const START = [
    // Erdgeschoss
    ['kuechenfenster', 'window', 0, 92],
    ['kuehlschrank', 'fridge', 0, 46],
    ['herd', 'stove', 0, 64],
    ['esstisch', 'table', 0, 88],
    ['bild_treppe', 'picture', 0, 150],
    ['wohnfenster', 'window', 0, 254],
    ['bild_wohnen', 'picture', 0, 206],
    ['sofa', 'sofa', 0, 199],
    ['stehlampe', 'lamp', 0, 238],
    ['fernseher', 'tv', 0, 252],
    ['spielkiste', 'toybox', 0, 278],
    ['garderobe', 'coatrack', 0, 303],
    ['regal', 'bookshelf', 0, 318],
    ['radio', 'radio', 0, 345],
    ['flurbild', 'picture', 0, 344],
    // Obergeschoss
    ['elternfenster', 'window', 1, 52],
    ['doppelbett', 'bed_double', 1, 48],
    ['kleiderschrank', 'wardrobe', 1, 104],
    ['pflanze_oben', 'plant', 1, 140],
    ['treppenfenster', 'window', 1, 158],
    ['kinderfenster', 'window', 1, 202],
    ['kinderbett', 'bed_kid', 1, 198],
    ['schaukelpferd', 'rockinghorse', 1, 232],
    ['staffelei', 'easel', 1, 262],
    ['puppenhaus', 'minihouse', 1, 280],
    ['bild_kinder', 'picture', 1, 252],
    ['badewanne', 'tub', 1, 302],
    ['toilette', 'toilet', 1, 340],
    ['waschbecken', 'sink', 1, 356],
    ['spiegel', 'mirror', 1, 358],
    // Garten
    ['blumen_links', 'flowers', 0, 4],
    ['briefkasten', 'mailbox', 0, 26],
    ['blumen_rechts', 'flowers', 0, 380],
    ['schaukel', 'swing', 0, 398],
    ['sandkasten', 'sandbox', 0, 434],
    ['busch', 'bush', 0, 484],
    ['baum', 'tree', 0, 458],
  ];
  // Deckenlampen: eine je Zimmer, mittig (Zimmer und Spalten wie W.ROOMS/W.COLS in der Geometrie von 'zuhause',
  // hier als Zahlen, weil die Geometrie erst nach dieser Datei vollständig sein kann); o.room schaltet das Licht
  const LAMPS = [['kueche', 0, 83], ['treppe0', 0, 159], ['wohnen', 0, 241], ['flur', 0, 331],
    ['eltern', 1, 83], ['treppe1', 1, 159], ['kinder', 1, 241], ['bad', 1, 331]];
  const placements = START.map(([id, type, level, x]) => ({ id, type, loc: 'zuhause', level, x }))
    .concat(LAMPS.map(([room, level, x]) => ({ id: 'deckenlampe_' + room, type: 'ceilinglamp', loc: 'zuhause', level, x, room })));

  // ---------------------------------------------------------------------------
  // Zeichnen je Typ: draw(x, y, w, h, state, S, o, isNight)
  const DRAW = {
    fridge(x, y, w, h, s) {
      box(x, y, w, h, '#eaf6fb');
      R(x + 1, y + 11, w - 2, 1, C.ink);
      R(x + w - 4, y + 4, 1, 5, C.greyDark);
      R(x + w - 4, y + 14, 1, 8, C.greyDark);
      // Magnete
      P(x + 4, y + 5, C.red); P(x + 6, y + 17, C.yellow); P(x + 4, y + 20, C.blue);
      if (s.open > 0) {
        // Tür auf: Inneres mit Essen
        R(x + 1, y + 12, w - 2, h - 13, '#fdfbe6');
        R(x + 2, y + 18, w - 4, 1, C.greyLight);
        R(x + 3, y + 14, 3, 3, C.red); R(x + 8, y + 13, 3, 4, C.orange);
        R(x + 3, y + 20, 4, 3, C.green); R(x + 9, y + 21, 3, 2, C.yellow);
        R(x - 7, y + 11, 7, h - 11, '#dfeef4'); R(x - 7, y + 11, 1, h - 11, C.ink); R(x - 7, y + 11, 7, 1, C.ink);
      }
      R(x + 2, y + h, 2, 1, C.ink); R(x + w - 4, y + h, 2, 1, C.ink);
    },
    stove(x, y, w, h, s, S) {
      box(x, y + 3, w, h - 3, '#f5f0e6');
      R(x + 3, y + 8, w - 6, 6, C.ink); R(x + 4, y + 9, w - 8, 4, s.on ? '#ff9a5a' : '#555566');
      R(x + 1, y + 4, w - 2, 1, C.greyDark);
      // Topf
      box(x + 4, y - 3, 10, 7, '#7aa7d9');
      R(x + 3, y - 3, 12, 1, C.ink);
      if (s.on) {
        const b = Math.floor(S.time * 6) % 3;
        P(x + 6 + b, y - 5, '#ffffff'); P(x + 10 - b, y - 6, '#ffffff');
      }
      R(x + 5, y + 5, 2, 1, C.red); R(x + 11, y + 5, 2, 1, C.red);
    },
    table(x, y, w, h) {
      // zwei Hocker + Tisch
      const stool = (sx) => { R(sx - 3, y + 5, 7, 2, C.woodDark); R(sx - 2, y + 7, 1, h - 7, C.woodDark); R(sx + 2, y + 7, 1, h - 7, C.woodDark); };
      stool(x + 4); stool(x + 36);
      R(x + 8, y, 24, 3, C.ink); R(x + 9, y + 1, 22, 1, C.woodLight);
      R(x + 10, y + 3, 2, h - 3, C.woodDark); R(x + 28, y + 3, 2, h - 3, C.woodDark);
      // Schale mit Obst
      R(x + 16, y - 3, 8, 3, '#fffaf2'); P(x + 17, y - 4, C.red); P(x + 19, y - 5, C.yellow); P(x + 21, y - 4, C.green);
    },
    sofa(x, y, w, h) {
      box(x, y + 2, w, h - 4, '#e98a7a');
      R(x + 1, y + 3, w - 2, 1, '#f3a798');
      box(x - 1, y + 6, 6, h - 8, '#d9705f');
      box(x + w - 5, y + 6, 6, h - 8, '#d9705f');
      R(x + 4, y + 8, w - 8, 4, '#f09a8a');
      R(x + 17, y + 8, 1, 4, '#d9705f');
      R(x + 3, y + h - 2, 2, 2, C.woodDark); R(x + w - 5, y + h - 2, 2, 2, C.woodDark);
      // Kissen
      R(x + 6, y + 5, 5, 4, C.yellow); R(x + w - 11, y + 5, 5, 4, C.teal);
    },
    tv(x, y, w, h, s, S) {
      // Schränkchen
      box(x + 1, y + 14, w - 2, 10, C.wood);
      R(x + 3, y + 17, w - 6, 1, C.woodDark);
      // Bildschirm
      box(x, y, w, 14, '#3f3f52');
      if (s.on) {
        const k = Math.floor(S.time * 2) % 4;
        const sky = ['#8fd3ff', '#ffd27a', '#b5e8a0', '#f7a8c8'][k];
        R(x + 2, y + 2, w - 4, 10, sky);
        // kleines Programm: hüpfender Ball
        const bx = x + 3 + Math.abs(((S.time * 14) % 28) - 14);
        const by = y + 9 - Math.abs(Math.sin(S.time * 5)) * 5;
        R(bx, by, 3, 3, C.red);
        R(x + 2, y + 10, w - 4, 2, C.green);
      } else {
        R(x + 2, y + 2, w - 4, 10, '#22232e');
        P(x + 4, y + 3, '#5a5d72');
      }
      R(x + w - 4, y + 12, 1, 1, s.on ? C.green : C.red);
    },
    toybox(x, y, w, h, s, S) {
      const open = s.open > 0;
      box(x, y + 2, w, h - 2, '#5b9bd5');
      R(x + 3, y + 5, w - 6, 1, '#88bdf0');
      R(x + 5, y + 7, 2, 2, C.yellow); R(x + 9, y + 7, 2, 2, C.red);
      if (open) { R(x - 1, y - 6, 2, 8, '#4a84bf'); R(x + 2, y, 3, 2, C.red); R(x + 7, y - 1, 3, 3, C.yellow); }
      else if (full(S)) { R(x + 2, y - 2, 3, 3, C.yellow); R(x + 7, y - 2, 4, 3, C.brown); R(x + 12, y - 2, 3, 3, C.red); box(x - 1, y - 4, w + 2, 3, '#4a84bf'); }
      else box(x - 1, y, w + 2, 3, '#4a84bf');
    },
    radio(x, y, w, h, s, S) {
      // Tischchen
      R(x, y + 8, w, 2, C.woodDark); R(x + 2, y + 10, 1, h - 10, C.woodDark); R(x + w - 3, y + 10, 1, h - 10, C.woodDark);
      // Radio
      const bump = s.on ? Math.round(Math.abs(Math.sin(S.time * 7))) : 0;
      box(x + 1, y + 1 - bump, w - 2, 8, '#e5a04b');
      R(x + 3, y + 3 - bump, 4, 4, '#8a5a3c');
      R(x + 8, y + 3 - bump, 3, 1, C.ink); R(x + 8, y + 5 - bump, 2, 1, C.ink);
      R(x + 9, y - 3 - bump, 1, 4, C.greyDark);
      if (s.on && Math.floor(S.time * 2) % 2) P(x + 12, y - 1, '#6b4a9a');
    },
    bookshelf(x, y, w, h) {
      box(x, y, w, h, C.wood);
      for (let i = 0; i < 3; i++) {
        const sy = y + 2 + i * 10;
        R(x + 2, sy + 8, w - 4, 2, C.woodDark);
        const cols = [C.red, C.blue, C.green, C.yellow, C.purple, C.teal, C.orange];
        for (let b = 0; b < 5; b++) R(x + 3 + b * 3, sy + 1 + ((b + i) % 2), 2, 7 - ((b + i) % 2), cols[(b * 3 + i * 2) % cols.length]);
      }
    },
    lamp(x, y, w, h, s) {
      const g = A.g();
      R(x + 4, y + 8, 1, h - 10, C.greyDark);
      R(x + 2, y + h - 2, 5, 2, C.greyDark);
      // Schirm
      R(x + 1, y, 7, 1, C.ink); R(x, y + 1, 9, 7, C.ink);
      R(x + 1, y + 1, 7, 6, s.on ? '#fff3b0' : '#f2c6a0');
      if (s.on) { g.globalAlpha = 0.25; R(x - 6, y + 8, 21, 20, C.lightWarm); g.globalAlpha = 1; }
    },
    plant(x, y, w, h, s) {
      box(x + 2, y + 9, 6, 7, '#c9724a');
      R(x + 3, y + 9, 4, 1, '#e08a5f');
      R(x + 4, y + 2, 2, 7, C.grassDark);
      R(x, y + 3, 4, 3, C.green); R(x + 6, y + 1, 4, 3, C.green); R(x + 2, y, 3, 3, C.grassLight); R(x + 5, y + 5, 4, 3, C.grassDark);
    },
    coatrack(x, y, w, h) {
      R(x + 5, y + 2, 2, h - 2, C.woodDark);
      R(x + 2, y + h - 2, 8, 2, C.woodDark);
      R(x + 1, y + 2, 10, 1, C.woodDark);
      // Jacke + Mütze
      R(x, y + 3, 5, 10, C.red); R(x + 1, y + 13, 3, 1, '#b83e38');
      R(x + 7, y + 1, 5, 3, C.blue); P(x + 9, y, C.white);
      R(x + 7, y + 4, 4, 7, C.yellow);
    },
    bed_double(x, y, w, h) {
      // Kopfteil
      box(x, y - 6, 6, h + 6, C.wood);
      box(x + w - 4, y + 2, 4, h - 2, C.wood);
      R(x + 5, y + 6, w - 9, 3, C.white); // Matratze
      R(x + 5, y + 9, w - 9, 4, C.woodDark);
      R(x + 6, y + 12, 2, 4, C.woodDark); R(x + w - 7, y + 12, 2, 4, C.woodDark);
      // Kissen + Decke
      R(x + 7, y + 3, 7, 4, C.white); R(x + 7, y + 3, 7, 1, C.greyLight);
      R(x + 23, y + 3, 7, 4, C.white);
      R(x + 13, y + 5, w - 17, 4, '#8fb8e8');
      for (let i = x + 15; i < x + w - 5; i += 5) R(i, y + 6, 2, 2, '#b8d4f5');
    },
    bed_kid(x, y, w, h) {
      box(x, y - 4, 5, h + 4, '#f49ac1');
      box(x + w - 4, y + 1, 4, h - 1, '#f49ac1');
      R(x + 4, y + 6, w - 8, 3, C.white);
      R(x + 4, y + 9, w - 8, 3, '#d97aa3');
      R(x + 5, y + 11, 2, 4, '#d97aa3'); R(x + w - 7, y + 11, 2, 4, '#d97aa3');
      R(x + 6, y + 3, 6, 4, C.white);
      R(x + 11, y + 5, w - 15, 4, '#ffe08a');
      for (let i = x + 13; i < x + w - 5; i += 4) P(i, y + 6, C.orange);
      // Teddy
      R(x + w - 9, y + 1, 4, 4, C.brown); P(x + w - 9, y, C.brown); P(x + w - 6, y, C.brown);
    },
    wardrobe(x, y, w, h, s) {
      box(x, y, w, h, '#c98b55');
      R(x + w / 2, y + 1, 1, h - 4, C.woodDark);
      P(x + w / 2 - 2, y + h / 2, C.yellow); P(x + w / 2 + 2, y + h / 2, C.yellow);
      R(x + 2, y + h - 3, w - 4, 1, C.woodDark);
      if (s.open > 0) {
        R(x + 1, y + 1, w - 2, h - 4, '#5a3c28');
        R(x + 2, y + 4, w - 4, 1, C.greyDark);
        const cols = PS.OUTFITS;    // die ersten fünf Kleider des Kerns hängen im Schrank
        for (let i = 0; i < 5; i++) R(x + 3 + i * 3.4, y + 5, 3, 12, cols[i].shirt);
        R(x - 5, y + 1, 6, h - 4, '#dfa772'); R(x - 5, y + 1, 1, h - 4, C.ink);
        R(x + w - 1, y + 1, 6, h - 4, '#dfa772'); R(x + w + 4, y + 1, 1, h - 4, C.ink);
      }
    },
    easel(x, y, w, h, s) {
      R(x + 2, y + 6, 1, h - 6, C.woodDark); R(x + w - 3, y + 6, 1, h - 6, C.woodDark); R(x + w / 2, y, 1, h, C.woodDark);
      box(x, y + 2, w, 13, C.white);
      // Bild (wechselt)
      const k = Math.floor((s.v || 0) * 5);
      const cols = [C.red, C.blue, C.green, C.purple, C.orange];
      R(x + 3, y + 4, 4, 4, C.yellow);
      R(x + 2, y + 10, w - 4, 3, C.green);
      R(x + 6 + (k % 3), y + 6, 5, 4, cols[k]);
      P(x + 9, y + 5, cols[(k + 2) % 5]);
      R(x + 2, y + 15, w - 4, 1, C.woodDark);
    },
    rockinghorse(x, y, w, h, s, S, o) {
      const rock = s.wiggle > 0 || (o.occ && o.occ.some(Boolean)) ? Math.sin(S.time * 6) * 1.5 : 0;
      const ry = Math.round(rock);
      // Kufe
      R(x, y + h - 2, w, 2, '#c0504d'); P(x - 1, y + h - 3 - ry, '#c0504d'); P(x + w, y + h - 3 + ry, '#c0504d');
      R(x + 4, y + 8 + ry, 2, 6, '#f5ddb0'); R(x + w - 6, y + 8 - ry, 2, 6, '#f5ddb0');
      // Körper
      box(x + 3, y + 4 + Math.round(ry / 2), w - 6, 6, '#f5ddb0');
      // Kopf
      box(x + w - 6, y - 2 - ry, 6, 7, '#f5ddb0');
      P(x + w - 3, y - ry, C.ink);
      R(x + w - 7, y - 3 - ry, 2, 6, C.orange); // Mähne
      R(x + 1, y + 4, 3, 4, C.orange); // Schweif
      R(x + 7, y + 3, 6, 2, C.red); // Sattel
    },
    minihouse(x, y, w, h, s, S) {
      box(x + 1, y + 5, w - 2, h - 5, '#f1d9b5');
      for (let i = 0; i < 6; i++) R(x + 1 + i, y + 5 - i, w - 2 - i * 2, 1, C.roof);
      const lit = s.on ? '#fff07a' : '#9fd2f2';
      R(x + 3, y + 7, 3, 3, lit); R(x + w - 6, y + 7, 3, 3, lit);
      R(x + 6, y + 10, 2, 4, C.woodDark);
      if (s.on && Math.floor(S.time * 3) % 2) P(x + w / 2, y + 1, '#fff07a');
    },
    tub(x, y, w, h, s, S, o) {
      const used = o.occ && o.occ.some(Boolean);
      box(x, y + 2, w, h - 4, '#ffffff');
      R(x + 1, y + 3, w - 2, 1, C.tileDark);
      R(x + 3, y + h - 2, 3, 2, C.yellow); R(x + w - 6, y + h - 2, 3, 2, C.yellow);
      // Wasserhahn
      R(x + w - 3, y - 6, 2, 8, C.greyDark); R(x + w - 6, y - 6, 4, 2, C.greyDark);
      if (s.on || used) {
        R(x + 2, y + 1, w - 4, 2, '#9fdcf2');
        for (let i = 0; i < 6; i++) {
          const bx = x + 3 + ((i * 7 + Math.floor(S.time * 2)) % (w - 7));
          R(bx, y - 1 - (i % 2), 4, 3, '#ffffff');
          P(bx + 1, y - 1 - (i % 2), '#d8f3ff');
        }
      }
      // Ente
      R(x + 6, y - 1, 3, 2, C.yellow); P(x + 9, y, C.orange); P(x + 7, y - 2, C.yellow);
    },
    toilet(x, y, w, h) {
      box(x, y, 5, 8, '#ffffff');
      box(x + 1, y + 7, w - 1, 4, '#ffffff');
      R(x + 3, y + 11, 5, 5, '#ffffff'); R(x + 3, y + 11, 1, 5, C.ink); R(x + 7, y + 11, 1, 5, C.ink);
      R(x + 2, y + 1, 2, 1, C.greyLight);
      R(x + 1, y + 7, w - 1, 1, C.ink);
    },
    sink(x, y, w, h, s) {
      R(x + 5, y + 6, 4, h - 6, '#ffffff'); R(x + 5, y + 6, 1, h - 6, C.ink); R(x + 8, y + 6, 1, h - 6, C.ink);
      box(x, y + 2, w, 5, '#ffffff');
      R(x + 6, y - 2, 2, 4, C.greyDark); R(x + 6, y - 2, 4, 1, C.greyDark);
      if (s.open > 0) R(x + 9, y - 1, 1, 4, '#7fc8f0');
      // Zahnbecher
      R(x + 1, y, 3, 2, C.pink); P(x + 2, y - 2, C.green); P(x + 3, y - 1, C.blue);
    },
    swing(x, y, w, h, s, S, o) {
      // Gestell
      R(x, y, w, 2, C.woodDark);
      for (let i = 0; i < h; i++) { P(x + 1 + i * 0.18, y + i, C.woodDark); P(x + w - 2 - i * 0.18, y + i, C.woodDark); }
      // Sitz pendelt
      const ang = Math.sin(S.time * 4.4) * 0.45 * (s.v || 0);
      const cx = x + w / 2, len = h - 16;
      const sx = cx + Math.sin(ang) * len, sy = y + 2 + Math.cos(ang) * len;
      for (let i = 0; i < 20; i++) {
        const t = i / 19;
        P(U.lerp(cx - 4, sx - 4, t), U.lerp(y + 2, sy, t), C.greyDark);
        P(U.lerp(cx + 4, sx + 4, t), U.lerp(y + 2, sy, t), C.greyDark);
      }
      R(sx - 6, sy, 12, 2, C.red);
      // Sitzposition für die Figur auf der Schaukel: Laufzeitfeld (_), gehört nicht zum Zustand (02 §1 Befund 4)
      o._seatX = sx; o._seatY = sy;
    },
    sandbox(x, y, w, h) {
      box(x, y + 2, w, h - 2, '#c98b55');
      R(x + 2, y + 2, w - 4, 3, '#f5dc9b');
      R(x + 5, y + 1, 5, 2, '#f5dc9b'); R(x + 20, y, 4, 3, '#f5dc9b');
      // Schaufel + Eimer
      R(x + w - 9, y - 3, 4, 4, C.red); R(x + w - 9, y - 3, 4, 1, '#b83e38');
      R(x + 4, y - 4, 1, 5, C.blue); R(x + 3, y - 5, 3, 2, C.blue);
    },
    tree(x, y, w, h, s, S) {
      const sway = Math.round(Math.sin(S.time * 0.8) * 0.6 + (s.wiggle > 0 ? Math.sin(S.time * 25) * s.wiggle * 1.5 : 0));
      // Stamm
      R(x + 16, y + 34, 9, h - 34, '#8a5a3c');
      R(x + 17, y + 34, 2, h - 34, '#a8703f');
      R(x + 13, y + h - 3, 15, 3, '#8a5a3c');
      R(x + 22, y + 44, 8, 3, '#8a5a3c'); // Ast für Vögel
      // Krone
      const k = (dx, dy, rw, rh, col) => R(x + dx + sway, y + dy, rw, rh, col);
      k(4, 10, 32, 26, C.grassDark);
      k(0, 16, 40, 16, C.grassDark);
      k(8, 2, 24, 12, C.grassDark);
      k(6, 6, 28, 24, C.green);
      k(2, 16, 34, 12, C.green);
      k(10, 4, 18, 8, C.grassLight);
      k(8, 12, 10, 6, C.grassLight);
      // Äpfel
      P(x + 10 + sway, y + 20, C.red); P(x + 26 + sway, y + 14, C.red); P(x + 30 + sway, y + 26, C.red); P(x + 16 + sway, y + 28, C.red);
    },
    bush(x, y, w, h) {
      R(x + 2, y + 2, w - 4, h - 2, C.grassDark);
      R(x, y + 5, w, h - 5, C.grassDark);
      R(x + 3, y + 3, w - 8, 5, C.green);
      P(x + 5, y + 6, C.pink); P(x + 12, y + 4, C.pink); P(x + 15, y + 8, C.pink);
    },
    flowers(x, y, w, h, s, S) {
      const cols = [C.red, C.yellow, C.purple, C.pink];
      for (let i = 0; i < 4; i++) {
        const fx = x + 1 + i * 4, sw = s.wiggle > 0 ? Math.round(Math.sin(S.time * 20 + i) * s.wiggle) : 0;
        const fy = y + (i % 2 ? 2 : 0);
        R(fx + 1, fy + 3, 1, h - (fy - y) - 3, C.grassDark);
        P(fx + sw, fy + 1, cols[i]); P(fx + 2 + sw, fy + 1, cols[i]); P(fx + 1 + sw, fy, cols[i]); P(fx + 1 + sw, fy + 2, cols[i]);
        P(fx + 1 + sw, fy + 1, C.yellow === cols[i] ? C.orange : C.yellow);
      }
    },
    mailbox(x, y, w, h, s) {
      R(x + 3, y + 7, 2, h - 7, C.woodDark);
      box(x, y, w, 8, '#5b9bd5');
      R(x + 1, y + 1, w - 2, 1, '#88bdf0');
      if (s.open > 0) R(x - 3, y + 2, 3, 4, '#4a84bf');
      R(x + w, y + 1, 1, 4, C.red); R(x + w, y + 1, 3, 1, C.red);
    },
    window(x, y, w, h, s, S, o, isNight) {
      box(x, y, w, h, isNight ? '#30386e' : '#bfe8ff');
      if (!isNight) { P(x + 3, y + 3, '#ffffff'); P(x + 4, y + 4, '#ffffff'); }
      else { P(x + 5, y + 4, '#fff6c8'); P(x + 14, y + 7, '#fff6c8'); }
      R(x + w / 2, y + 1, 1, h - 2, C.white);
      R(x + 1, y + h / 2, w - 2, 1, C.white);
      R(x - 1, y + h, w + 2, 2, C.white);
      // Vorhänge
      const cw = s.on ? w / 2 : 3;
      R(x - 1, y - 1, cw + 1, h + 1, '#f49ac1'); R(x + w - cw, y - 1, cw + 1, h + 1, '#f49ac1');
      R(x - 2, y - 2, w + 4, 2, C.woodDark);
    },
    picture(x, y, w, h, s, S, o) {
      box(x, y, w, h, '#fffaf2', C.woodDark);
      // Motiv je nach Bild
      const k = o.id.length % 3;
      if (k === 0) { R(x + 2, y + 6, w - 4, 3, C.green); R(x + 3, y + 2, 3, 3, C.yellow); R(x + 8, y + 4, 3, 2, C.blue); }
      else if (k === 1) { R(x + 4, y + 3, 6, 5, C.red); P(x + 6, y + 2, C.green); P(x + 7, y + 4, '#ffb3ad'); }
      else { R(x + 3, y + 2, 8, 2, C.purple); R(x + 3, y + 4, 8, 2, C.blue); R(x + 3, y + 6, 8, 2, C.teal); }
    },
    mirror(x, y, w, h, s, S) {
      R(x, y, w, h, C.ink); R(x + 1, y + 1, w - 2, h - 2, '#d4f1ff');
      R(x + 2, y + 2, 2, 1, '#ffffff'); R(x + 2, y + 3, 1, 2, '#ffffff');
    },
    ceilinglamp(x, y, w, h, s) {
      R(x + 4, y, 2, 3, C.greyDark);
      R(x + 1, y + 3, 8, 1, C.ink); R(x, y + 4, 10, 3, C.ink);
      R(x + 1, y + 4, 8, 2, s.on ? '#fff3b0' : '#e8d6f0');
    },
  };

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5.4, Blatt art/moebel.json): sprite(o, S, night) → Frame-Name, Zustände wie in DRAW.
  // Bewegtes, das kein ganzes Bild ist, zeichnet overlay danach (Schein der Stehlampe, Schaukelsitz mit Ketten).
  // DRAW bleibt Rückfall (Bild noch nicht geladen oder fehlt), wird in H3 gelöscht.
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');
  const used = (o) => !!(o.occ && o.occ.some(Boolean));
  const opened = (base, s) => base + (s.open > 0 ? '.offen' : '.zu');
  const onOff = (base, s) => base + (s.on ? '.an' : '.aus');
  // Frame zeichnen, nur wenn er da ist (sonst false, ohne Fehlzählung: der Aufrufer zeichnet selbst)
  const spr = (name, x, y) => !!PS.Sprites && PS.Sprites.drawable(name) && A.spr(name, x, y);

  // Schaukel: Sitz pendelt (wie DRAW.swing). Ruht er (Versatz < 1 Sprite-px), reicht das ganze Bild 'swing'.
  function seatOf(x, y, w, h, s, S) {
    const ang = Math.sin(S.time * 4.4) * 0.45 * (s.v || 0);
    const len = h - 16;
    return { cx: x + w / 2, sx: x + w / 2 + Math.sin(ang) * len, sy: y + 2 + Math.cos(ang) * len };
  }
  const swingRests = (s, S) => Math.abs(Math.sin(Math.sin(S.time * 4.4) * 0.45 * (s.v || 0)) * (42 - 16)) < 0.25;   // h − 16
  const CHAIN = '#6f6f7c';     // steel1 wie die Ketten im Bild 'swing'
  // Kette als Treppe aus höchstens 5 Halbpixel-Stücken (Budget: ≤ 12 Zeichenaufrufe je Objekt)
  function chain(ax, ay, bx, by) {
    const n = Math.max(1, Math.min(5, Math.round(Math.abs(bx - ax) * 2) + 1));
    for (let i = 0; i < n; i++) {
      const y0 = Math.round((ay + (by - ay) * i / n) * 2) / 2, y1 = Math.round((ay + (by - ay) * (i + 1) / n) * 2) / 2;
      A.R2(ax + (bx - ax) * (i + 0.5) / n, y0, 0.5, Math.max(0.5, y1 - y0), CHAIN);
    }
  }

  const SPRITE = {
    fridge: (o) => opened('fridge', o.state),
    stove: (o, S) => (o.state.on ? anim('stove.an', S.time) : 'stove.aus'),
    table: 'table',
    sofa: 'sofa',
    tv: (o, S) => (o.state.on ? anim('tv.an', S.time) : 'tv.aus'),
    // etwas in der Spielzeugkiste (S.kiste, plan/07): Häufchen schaut heraus
    toybox: (o, S) => (o.state.open > 0 ? 'toybox.offen' : full(S) ? 'toybox.voll' : 'toybox.zu'),
    radio: (o, S) => (o.state.on ? anim('radio.an', S.time) : 'radio.aus'),
    bookshelf: 'bookshelf',
    lamp: (o) => onOff('lamp', o.state),
    plant: 'plant',
    coatrack: 'coatrack',
    bed_double: 'bed_double',
    bed_kid: 'bed_kid',
    wardrobe: (o) => opened('wardrobe', o.state),
    easel: (o) => 'easel.bild' + Math.max(0, Math.min(4, Math.floor((o.state.v || 0) * 5))),
    rockinghorse: (o, S) => (o.state.wiggle > 0 || used(o) ? anim('rockinghorse.schaukeln', S.time) : 'rockinghorse'),
    minihouse: (o, S) => (o.state.on ? anim('minihouse.an', S.time) : 'minihouse.aus'),
    tub: (o, S) => (o.state.on || used(o) ? anim('tub.an', S.time) : 'tub.aus'),
    toilet: 'toilet',
    sink: (o) => opened('sink', o.state),
    swing: (o, S) => (swingRests(o.state, S) ? 'swing' : 'swing.gestell'),
    sandbox: 'sandbox',
    // Antippen: Krone wackelt (Tag); sonst wiegt sie sich leise um ±1 px (tree.wackeln.0 = +1, .2 = −1)
    tree(o, S) {
      if (o.state.wiggle > 0) return anim('tree.wackeln', S.time);
      const sway = Math.round(Math.sin(S.time * 0.8) * 0.6);
      return sway > 0 ? 'tree.wackeln.0' : sway < 0 ? 'tree.wackeln.2' : 'tree';
    },
    bush: 'bush',
    flowers: (o, S) => (o.state.wiggle > 0 ? anim('flowers.wackeln', S.time) : 'flowers'),
    mailbox: (o) => opened('mailbox', o.state),
    // Vorhang zu (s.on) deckt das Glas ganz, darum nur offen mit Nachtglas
    window: (o, S, night) => (o.state.on ? 'window.zu' : night ? 'window.offen.nacht' : 'window.offen'),
    picture: (o) => 'picture.motiv' + (o.id.length % 3),
    mirror: 'mirror',
    ceilinglamp: (o) => onOff('ceilinglamp', o.state),
  };
  // Zustände für den Vertragstest 11 (jeder Frame <typ>.<zustand> muss es geben), auch die das Zustandsraster nicht trifft
  const SPRITE_STATES = {
    fridge: ['zu', 'offen'], stove: ['aus', 'an'], tv: ['aus', 'an'], toybox: ['zu', 'offen', 'voll'], radio: ['aus', 'an'],
    lamp: ['aus', 'an'], wardrobe: ['zu', 'offen'], easel: ['bild0', 'bild1', 'bild2', 'bild3', 'bild4'],
    rockinghorse: ['schaukeln'], minihouse: ['aus', 'an'], tub: ['aus', 'an'], sink: ['zu', 'offen'],
    swing: ['gestell', 'sitz'], tree: ['wackeln'], flowers: ['wackeln'], mailbox: ['zu', 'offen'],
    window: ['zu', 'offen', 'offen.nacht'], picture: ['motiv0', 'motiv1', 'motiv2'], ceilinglamp: ['aus', 'an'],
  };
  // Code-Teile nach dem Bild: overlay(x, y, w, h, s, S, o, night), x/y = linke obere Ecke des Typ-Rechtecks
  const OVERLAY = {
    // warmer Schein der Stehlampe (wie DRAW.lamp, auf Halbpixel)
    lamp(x, y, w, h, s) {
      if (!s.on) return;
      const g = A.g();
      g.globalAlpha = 0.25; A.R2(x - 6, y + 8, 21, 20, C.lightWarm); g.globalAlpha = 1;
    },
    // Ketten (R2) und Sitz (Bild swing.sitz, Pivot = Sitzmitte oben); merkt die Sitzposition für die Pose swing
    swing(x, y, w, h, s, S, o) {
      const p = seatOf(x, y, w, h, s, S);
      if (!swingRests(s, S)) {
        chain(p.cx - 4, y + 3, p.sx - 4, p.sy);
        chain(p.cx + 4, y + 3, p.sx + 4, p.sy);
        if (!spr('swing.sitz', p.sx, p.sy)) R(p.sx - 6, p.sy, 12, 2, C.red);
      }
      // Laufzeitfeld (_), gehört nicht zum Zustand (02 §1 Befund 4)
      o._seatX = p.sx; o._seatY = p.sy;
    },
  };

  // Zeichenreihenfolge der Möbel (hinten → vorne)
  const LAYER = {
    window: 0, picture: 0, mirror: 0, ceilinglamp: 0,
    tree: 1,
    wardrobe: 2, bookshelf: 2, fridge: 2, coatrack: 2, lamp: 2, easel: 2, swing: 2,
    bed_double: 3, bed_kid: 3, sofa: 3, table: 3, tub: 3, stove: 3, tv: 3, radio: 3, sink: 3, toilet: 3,
  };

  for (const k in T) {
    if (DRAW[k]) T[k].draw = DRAW[k];
    if (SPRITE[k]) T[k].sprite = SPRITE[k];
    if (SPRITE_STATES[k]) T[k].spriteStates = SPRITE_STATES[k];
    if (OVERLAY[k]) T[k].overlay = OVERLAY[k];
    if (LAYER[k] != null) T[k].layer = LAYER[k];
  }

  // Kernpack 'grundhaus' (Ordner-Pack; diese Datei lädt als erste, weitere Dateien nutzen PS.Packs.addTo).
  // loaded: das Radio spielt nach dem Laden weiter, wenn es an war (Schleife über PS.Sim.loop).
  PS.Packs.register({ id: 'grundhaus', version: 1, coreApi: 1, title: 'Grundhaus', types: T, taps, placements,
    loaded(S) { syncRadio(S); } });
})(globalThis.PS = globalThis.PS || {});
