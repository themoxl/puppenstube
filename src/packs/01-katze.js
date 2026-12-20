// Puppenstube – Kernpack 'katze': die Tierart Katze (02 §4.11) und ihr Körbchen. Spur E, seit R-Ende mit Körbchen.
// Verhalten (sitzen, umherstreifen, zu einer Figur laufen, im Körbchen schlafen, hüpfen beim Antippen) ist das
// generische Tierverhalten aus core/23-tiere.js; hier stehen Maße, Töne, Zeichnung und Trefferfläche.
// Typ 'catbed' (Tags tierbett, katzenkorb; Name und Platzierungs-id 'katzenkorb' wie in v0.1, wegen der
// Spielstände) steht unter der Treppe im Ort 'zuhause'.
// newGame: legt die Katze (id 'katze') schlafend vor dem Körbchen an. Beim Laden stellt der Spielstand sie her.
// Die Katze schläft in jedem Objekt mit dem Tag 'tierbett' (species.bed).
// Ereignisse: keine eigenen (petSpawned, petTapped sendet der Kern). Nutzt: PS.Pets, PS.Art, PS.Sprites.
// HD (plan/04 §5.4, §6.4, H2 Teil 2): Bilder im Blatt 01-katze/art/katze.json (Generator art-src/katze.mjs).
//   catbed.sprite = 'catbed' (32×12, unten links).
//   species.sprite(pet) → Frame je Modus: sleep 'tier.katze.schlaf', walk Tag 'tier.katze.lauf', sit Tag
//   'tier.katze.sitzwedeln', fall 'tier.katze.steh', sonst Tag 'tier.katze.wedeln' (Zeit = pet.anim).
//   Pivot (18, 26) = Fußpunkt (k.x, k.y); für dir < 0 spiegelt PS.Sprites um den Pivot.
//   Fell = Rampe FUR (RAMPS.orange, Mitte COLOR) → Umfärben nach pet.look.color (zauber, haustiere) über
//   PS.Sprites.recolor('tier.katze', …), Schlüssel je Farbe gemerkt (nie im Frame neu gebaut).
//   Weil PS.Pets.draw (23-tiere.js) heute nur species.draw ruft, zeichnet draw selbst das Bild; ohne Bild
//   (Blatt nicht eingebettet, Seite lädt noch) die alte Rechteck-Zeichnung (Rückfall bis H3).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P;

  const COLOR = '#f29b4a';
  const darkCache = {};
  const darkOf = (col) => darkCache[col] || (darkCache[col] = U.mix(col, C.ink, 0.35));

  // ---------------------------------------------------------------------------
  // HD-Bild (plan/04 §6.4): Frame je Modus, Umfärben nach look.color, Spiegeln über opts.flip
  const FUR = ['#94452f', '#d06a3a', '#f29b4a', '#ffc27a', '#ffe3b4'];   // RAMPS.orange: Fell-Rampe im Blatt
  const anim = (tag, t) => (PS.Sprites && PS.Sprites.anim ? PS.Sprites.anim(tag, t || 0) : tag + '.0');
  /** Frame-Name zum Zustand der Katze (rein, ohne Zufall; auch für Vertragstests und künftigen Kern-Pfad) */
  function frameOf(k) {
    switch (k.mode) {
      case 'sleep': return 'tier.katze.schlaf';
      case 'walk': return anim('tier.katze.lauf', k.anim);
      case 'sit': return anim('tier.katze.sitzwedeln', k.anim);
      case 'fall': return 'tier.katze.steh';
      default: return anim('tier.katze.wedeln', k.anim);
    }
  }
  const colorOf = (k) => (k.look && k.look.color) || k.color || COLOR;
  const palCache = {};
  /** Umfärbe-Schlüssel für eine Fellfarbe (null = Bild wie gemalt); je Farbe einmal angelegt */
  function palOf(col) {
    const c = typeof col === 'string' ? col.toLowerCase() : '';
    if (!c || c === COLOR) return null;
    if (palCache[c] !== undefined) return palCache[c];
    const Sp = PS.Sprites, to = Sp.ramp && Sp.ramp(c);
    return (palCache[c] = to && Sp.recolor ? Sp.recolor('tier.katze', Sp.rampMap(FUR, to)) || null : null);
  }
  const OPT = { flip: false, anchor: null, pal: null, alpha: null };
  /** Katze als Bild; false, wenn es (noch) nicht geht (dann zeichnet der Code) */
  function drawSprite(k) {
    const Sp = PS.Sprites, g = A.g && A.g();
    if (!Sp || !g || !Sp.drawable) return false;
    const name = frameOf(k);
    if (!Sp.drawable(name)) return false;
    const col = colorOf(k);
    // Fellfarbe, die keine #rrggbb-Farbe ist, kann das Umfärben nicht: dann lieber die Rechteck-Katze in der Farbe
    if (col !== COLOR && !/^#[0-9a-f]{6}$/i.test(col)) return false;
    OPT.flip = k.dir < 0;
    OPT.pal = palOf(col);
    return Sp.draw(g, name, k.x, k.y, OPT);
  }
  function drawKatze(S, k) {
    if (drawSprite(k)) return;
    drawKatzeCode(S, k);
  }

  // ---------------------------------------------------------------------------
  // Katze (Seitenansicht) aus Rechtecken: Rückfall ohne Bild (wird in H3 gelöscht). (x, y) = Mitte unten.
  function drawKatzeCode(S, k) {
    const x = Math.round(k.x), y = Math.round(k.y);
    const col = (k.look && k.look.color) || k.color || COLOR, dark = darkOf(col);
    const d = k.dir >= 0 ? 1 : -1;
    const fx = (dx) => x + dx * d - (d < 0 ? 1 : 0);
    if (k.mode === 'sleep') {
      // eingerollt
      R(x - 6, y - 5, 12, 5, C.ink); R(x - 5, y - 4, 10, 4, col);
      R(x - 5, y - 2, 10, 1, dark);
      R(x + 2, y - 6, 4, 3, col); P(x + 2, y - 7, col); P(x + 5, y - 7, col);
      R(x + 3, y - 5, 2, 1, C.ink);
      return;
    }
    const walking = k.mode === 'walk';
    const ph = walking ? Math.floor(k.anim * 10) % 2 : 0;
    // Körper
    R(x - 5, y - 7, 10, 5, C.ink);
    R(x - 4, y - 6, 8, 3, col);
    R(x - 2, y - 6, 1, 3, dark); R(x + 1, y - 6, 1, 3, dark);
    // Beine
    const leg = 2;
    R(fx(-4), y - 3, 1, leg, dark); R(fx(-2), y - 3 - ph, 1, leg, dark);
    R(fx(2), y - 3, 1, leg, dark); R(fx(3), y - 3 - (1 - ph) * (walking ? 1 : 0), 1, leg, dark);
    // Kopf
    const hx = fx(3), hy = y - 10;
    const earX = Math.min(hx, hx + 4 * d);
    R(earX, hy, 5, 5, C.ink);
    R(earX + 1, hy + 1, 3, 3, col);
    P(earX, hy - 1, C.ink); P(earX + 4, hy - 1, C.ink);
    P(earX + 1 + (d > 0 ? 2 : 0), hy + 2, C.ink);
    P(earX + (d > 0 ? 4 : 0), hy + 3, C.cheek);
    // Schwanz
    const tw = Math.round(Math.sin(k.anim * 3) * 1.5);
    const tx = fx(-5) - d;
    R(tx, y - 9 + tw, 1, 4, col); P(tx - d, y - 10 + tw, col);
    if (k.mode === 'sit') { R(x - 4, y - 3, 8, 1, col); }
  }

  // Fellfarben fürs Gründen (Orange wie gemalt, Grau, Schwarz 03 §2.7, Weiß, Braun); Umfärben über palOf
  const FARBEN = [COLOR, '#9a95a3', '#4a3d3d', '#f3efe8', '#a8714a'];
  /** Die Katze zieht ein (Gründen): sitzt vor dem Körbchen und schaut; gibt es sie schon, bekommt sie die Farbe. */
  function einziehen(S, opts) {
    const col = opts && typeof opts.color === 'string' && /^#[0-9a-f]{6}$/i.test(opts.color) ? opts.color.toLowerCase() : COLOR;
    let k = PS.Pets.find(S, 'katze');
    if (!k) k = PS.Pets.spawn(S, 'katze', { id: 'katze', loc: PS.Loc.home, level: 0, x: (opts && opts.x) || 176, mode: 'sit', wait: 3, look: { color: col } });
    else k.look = Object.assign({}, k.look, { color: col });
    return k || null;
  }

  // Körbchen (aus dem Grundhaus hierher gezogen, Kern-Wunsch spur-E-koerbchen)
  const types = {
    catbed: {
      w: 16, h: 6, movable: true, place: 'beides', tags: ['tierbett', 'katzenkorb'],
      catalog: { group: 'deko', order: 40 }, tap: 'wiggle',
      sprite: 'catbed',                    // HD-Bild 32×12; draw bleibt als Rückfall bis H3
      draw(x, y, w, h) {
        R(x, y + 1, w, h - 1, C.ink);
        R(x + 1, y + 2, w - 2, h - 3, '#a35a9a');
        R(x + 3, y + 2, w - 6, 2, '#e8c7e2');
      },
    },
  };
  const placements = [{ id: 'katzenkorb', type: 'catbed', loc: 'zuhause', level: 0, x: 170 }];

  // Kernpack 'katze' (Kernpacks registrieren ohne '<packId>:')
  PS.Packs.register({
    id: 'katze', version: 1, coreApi: 1, title: 'Katze', types, placements,
    species: {
      katze: {
        w: 12, h: 10, holdH: 8, speed: 26, bed: 'tierbett', bedDy: 3, food: null,   // bed: Tag (oder Typname)
        look: { color: COLOR },
        sounds: { tap: 'meow', pickup: 'meow', land: 'land', happy: 'meow' },
        sprite: frameOf,                   // HD: Frame-Name je Modus (Pets.draw ruft heute draw, das ihn zeichnet)
        furRamp: FUR,                      // Quell-Rampe des Fells im Blatt (für Umfärben nach look.color)
        draw: drawKatze,
        // großzügig für Kinderfinger (03 §5.3)
        box(k) { return { x0: k.x - 10, x1: k.x + 10, y0: k.y - 14, y1: k.y + 3 }; },
      },
    },
    // Neues Spiel: die Katze schläft vor dem Körbchen (nicht beim Gründen einer Familie, S._leer: plan/06 §3)
    newGame(S) {
      if (!S._leer && !PS.Pets.find(S, 'katze')) PS.Pets.spawn(S, 'katze', { id: 'katze', loc: PS.Loc.home, level: 0, x: 176, mode: 'sleep', wait: 8 });
    },
    // Familie gründen (plan/06 §3, familien-editor): Fellfarben zur Auswahl und die Katze einziehen lassen
    api: { FARBEN, einziehen },
  });
})(globalThis.PS = globalThis.PS || {});
