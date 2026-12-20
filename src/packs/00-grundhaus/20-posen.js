// Puppenstube – Grundhaus: Posen beim Benutzen der Möbel, wie die Figur darin aussieht und ihre
// wiederkehrenden Effekte (02 §4.5, §4.8). Spur A. Teil des Ordner-Packs 'grundhaus' (PS.Packs.addTo).
//
// Stand A2: Je Pose stehen hier ihre Felder für die Figuren-Pipeline (Kopf von core/41-figuren.js): sitting,
// arms/bob (t = c.anim), face, behind, hidden, anchor, draw (ersetzt den Körper), overlay (Hand-Dinge der Möbel:
// Apfel, Pinsel, Buch, Schaum), box (Trefferfläche), sleep (Schlafpose). Dazu fx = { every, run(S, c, o) }: alle
// every Sekunden, solange eine Figur das Möbel benutzt, läuft run (Partikel, Klang, Zustand des Möbels). Ohne fx
// wartet der Kern 2 s. Ein Typ kann den Effekt mit use.fx überschreiben (Fernseher, 10-moebel.js).
// Kernpacks dürfen Namen ohne '<packId>:' registrieren; andere Packs benutzen diese Posen unter diesen Namen.
// Grundposen der Modi (idle, walk, held, fall, chat, pet, busy, carried, travel) stehen im Kern (03-kern-inhalt.js).
// Nutzt: PS.Sim.sfx/puff/say, PS.Art (R, P, spr, drawHead), PS.U (Zufall nur in fx, nie beim Zeichnen).
// HD (plan/04 §6.2/§6.4, H2 Teil 2): overlay zeichnet die Bilder pose.<name>.over aus art/moebel.json (Pivot wie
// im Generator), sonst wie bisher Rechtecke. lie und bath geben sprite(c, S, F) → pose.<name>.<k> und head(c, F)
// für die Figuren-Pipeline aus hd/figuren (Decke bzw. Schultern mit Schlüsselrampen, Kopf aus den Kern-Ebenen);
// bis dahin liest sie niemand und draw zeichnet.
(function (PS) {
  'use strict';
  const U = PS.U, W = PS.W, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P;
  // Bild zeichnen, nur wenn es da ist (sonst false, ohne Fehlzählung: dann zeichnet der Code)
  const spr = (name, x, y) => !!PS.Sprites && PS.Sprites.drawable(name) && A.spr(name, x, y);
  // Kopfklasse der Figur (plan/04 §6.1: 'k' + Kopfbreite; hd/figuren setzt F.k)
  const kOf = (F) => F.k || 'k' + F.hw;
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  // Partikel im Ort der Figur e (02 §4.12)
  const puff = (S, e, kind, x, y, n, opts) => PS.Sim.puff(S, PS.Loc.locId(e), kind, x, y, n, opts);
  // Mitte des Möbels in x (Topf auf dem Herd, Schaum in der Wanne)
  const midX = (o) => o.x + Math.floor(PS.R.types[o.type].w / 2);

  // Arme im Takt: f Wechsel je Sekunde (0 unten, 1 hoch)
  const beat = (t, f) => Math.floor(t * f) % 2;
  const BOTH = [[0, 0], [1, 1]], LEFT = [[0, 0], [1, 0]], RIGHT = [[0, 0], [0, 1]];

  // Essen: rechter Arm führt den Apfel zum Mund, beim Kauen geht der Mund auf
  const eat = {
    arms: (t) => RIGHT[beat(t, 2.5)],
    face: (c) => (Math.floor(c.anim * 5) % 2 ? 'open' : null),
    overlay(S, c, F) {
      if (!F.armR) return;
      if (spr('pose.' + F.pose + '.over', F.bx + F.bw, F.bodyTop)) return;
      R(F.bx + F.bw, F.bodyTop - 6, 3, 3, C.red); P(F.bx + F.bw + 1, F.bodyTop - 7, C.green);
    },
    fx: { every: 1.5, run() { sfx('eat'); } },
  };

  // Bettdecke in hellem Kleiderton (je Farbe einmal gemischt)
  const BLANKET = {};
  const blanket = (col) => BLANKET[col] || (BLANKET[col] = U.mix(col, '#ffffff', 0.35));
  // Betten mit use.lie (Doppelbett, 10-moebel.js): { o, lie } des benutzten Objekts, sonst null.
  // lie.blanket[slot] = Deckenlänge je Platz (18 oder 10, HD-Frames pose.lie.<k> bzw. pose.lie.<k>.kurz).
  // Spätere Plätze liegen vorn: Ihr Kopf liegt auf der Decke des früheren Platzes.
  function lieOf(S, c) {
    if (!S || !c.use) return null;
    const o = PS.Sim.findObj(S, c.use.objId), t = o && PS.R.types[o.type];
    return t && t.use && t.use.lie ? { o, lie: t.use.lie } : null;
  }
  const blanketLen = (S, c) => {
    const b = lieOf(S, c), n = b && b.lie.blanket && b.lie.blanket[c.use.slot];
    return n === 10 ? 10 : 18;
  };

  const poses = {
    // Schlafen im Bett: liegend, Kopf auf dem Kissen, Decke darüber; Zzz und leises Schnarchen
    lie: {
      sleep: true,
      face: () => 'sleep',
      draw(S, c, F) {
        const hx = F.x - 8, hy = F.y - F.hh + 2, len = blanketLen(S, c);
        A.drawHead(c, hx, hy, F.hw, F.hh, F.face, F.look);
        R(hx + F.hw + 1, hy + 2, len, F.hh - 2, blanket(F.out.shirt));
        R(hx + F.hw + 1, hy + 2, len, 1, C.ink);
      },
      // Decke (Schlüsselrampe cloth1, Pivot = Fußpunkt), Kopf auf dem Kissen wie in draw
      sprite: (c, S, F) => 'pose.lie.' + kOf(F) + (blanketLen(S, c) === 10 ? '.kurz' : ''),
      head: (c, F) => ({ x: F.x - 8, y: F.y - F.hh + 2 }),
      // Bett mit use.lie: Wer auf einem späteren Platz liegt, aber in S.chars vor c steht (also schon gezeichnet
      // ist), kommt noch einmal obendrauf. Sonst läge die Decke von c über seinem Kopf.
      overlay(S, c, F) {
        const b = lieOf(S, c), occ = b && b.o.occ;
        if (!occ) return;
        const i = S.chars.indexOf(c);
        for (let j = c.use.slot + 1; j < occ.length; j++) {
          const p = occ[j] != null ? PS.Sim.findChar(S, occ[j]) : null;
          if (p && p.mode === 'use' && p.use && p.use.objId === b.o.id && S.chars.indexOf(p) < i) A.drawChar(S, p);
        }
      },
      box: (c) => ({ x0: c.x - 10, x1: c.x + 8, y0: c.y - 14, y1: c.y + 4 }),
      fx: { every: 3.2, run(S, c) {
        puff(S, c, 'zzz', c.x + 4, c.y - 10, 1, { vx: 6, vy: -10, life: 2.4 });
        sfx('snore', { pitch: c.voice.pitch / 220, volume: 0.6 });
      } },
    },
    eat,
    sit_eat: Object.assign({}, eat, { sitting: true }),
    // Kochen: beide Arme rühren; Dampf über dem Topf
    cook: {
      arms: (t) => BOTH[beat(t, 3)],
      fx: { every: 1.8, run(S, c, o) { puff(S, c, 'steam', midX(o), W.objRect(o).y - 3, 2, { vy: -14, life: 1.4 }); } },
    },
    // Baden: nur Kopf und Schultern über dem Wannenrand, die Figur liegt hinter der Wanne; Schaumblasen
    bath: {
      behind: true,
      face: 'happy',
      draw(S, c, F) {
        const hy = F.y - F.hh - 14 + Math.round(Math.sin(F.t * 2));
        R(F.x - 4, hy + F.hh, 8, 3, F.look.skin);
        A.drawHead(c, F.x - Math.floor(F.hw / 2), hy, F.hw, F.hh, F.face, F.look);
      },
      // Schultern (Schlüsselrampe skin, Pivot = Fußpunkt), Kopf wippt wie in draw
      sprite: (c, S, F) => 'pose.bath.' + kOf(F),
      head: (c, F) => ({ x: F.x - Math.floor(F.hw / 2), y: F.y - F.hh - 14 + Math.round(Math.sin(F.t * 2)) }),
      box: (c) => ({ x0: c.x - 8, x1: c.x + 8, y0: c.y - 24, y1: c.y - 6 }),
      fx: { every: 1.6, run(S, c, o) {
        puff(S, c, 'bubble', midX(o), c.y - 8, 3, { spread: 12, vy: -12 });
        if (U.chance(0.5)) sfx('bubbles');
      } },
    },
    // Schaukeln: sitzt auf dem pendelnden Sitz (Laufzeitfeld der Schaukel); Schaukel schwingt voll
    swing: {
      sitting: true,
      face: 'happy',
      anchor: (S, c, o) => (o && o._seatX != null ? { x: o._seatX, y: o._seatY + 1 } : null),
      fx: { every: 1.4, run(S, c, o) { sfx('swing', { volume: 0.7 }); o.state.v = 1; } },
    },
    // Buddeln im Sand: sitzt, linker Arm schaufelt
    dig: {
      sitting: true,
      arms: (t) => LEFT[beat(t, 4)],
      fx: { every: 1.2, run(S, c) {
        sfx('dig');
        puff(S, c, 'sand', c.x, c.y - 2, 4, { vy: -30, g: 120, life: 0.8, floor: c.y });
      } },
    },
    // Malen: rechter Arm mit Pinsel; jedes Mal ein neues Bild auf der Staffelei
    paint: {
      arms: (t) => RIGHT[beat(t, 3)],
      overlay(S, c, F) {
        const dy = F.armR ? 0 : 6;
        // Pivot des Bilds = Pinselspitze (oben, blau)
        if (spr('pose.paint.over', F.bx + F.bw + 1, F.bodyTop - 7 + dy)) return;
        R(F.bx + F.bw + 1, F.bodyTop - 6 + dy, 1, 4, C.woodDark); P(F.bx + F.bw + 1, F.bodyTop - 7 + dy, C.blue);
      },
      fx: { every: 1.6, run(S, c, o) { sfx('paint'); o.state.v = U.random(); } },
    },
    // Schaukelpferd: sitzt und wippt mit dem Pferd
    ride: {
      sitting: true,
      face: 'happy',
      anchor: (S, c) => ({ x: c.x, y: c.y + Math.round(Math.sin(S.time * 6) * 1) }),
      fx: { every: 1.2, run() { sfx('rock', { volume: 0.7 }); } },
    },
    play: {
      arms: (t) => LEFT[beat(t, 4)],
      fx: { every: 2.2, run(S, c) { sfx('toys', { volume: 0.6 }); puff(S, c, 'star', c.x, c.y - 16, 2); } },
    },
    // Tanzen: Arme im Wechsel, wippt, freut sich
    dance: {
      arms: (t) => (beat(t, 3) ? LEFT[1] : RIGHT[1]),
      bob: (t) => Math.round(Math.sin(t * 9)),
      face: 'happy',
      fx: { every: 1.0, run(S, c) { puff(S, c, 'note', c.x, c.y - 22, 1, { vy: -16 }); } },
    },
    // Waschen und Zähneputzen: beide Arme, Schaum am Mund
    wash: {
      arms: (t) => BOTH[beat(t, 3)],
      overlay(S, c, F) {
        if (spr('pose.wash.over', F.x + 2, F.headTop + F.hh)) return;
        P(F.x + 2, F.headTop + F.hh - 2, C.white); R(F.x + 3, F.headTop + F.hh - 2, 3, 1, C.blue);
      },
      fx: { every: 1.4, run(S, c) { puff(S, c, 'bubble', c.x, c.y - 18, 2, { vy: -8 }); } },
    },
    // Lesen: Buch vor dem Bauch
    read: {
      overlay(S, c, F) {
        if (spr('pose.read.over', F.x, F.bodyTop)) return;
        R(F.x - 4, F.bodyTop + 1, 8, 5, C.red); R(F.x, F.bodyTop + 1, 1, 5, C.white);
      },
      fx: { every: 3 },
    },
    sit: { sitting: true },
    floor: { sitting: true },
    // im Kleiderschrank: unsichtbar
    hidden: { hidden: true },
  };

  PS.Packs.addTo('grundhaus', { poses });
})(globalThis.PS = globalThis.PS || {});
