// Puppenstube – Figuren-Pipeline (02 §4.5, 03 §2): PS.Art.drawChar, faceFor, drawHead, face, charBox. Spur A.
//
// drawChar(S, c) in drei Schritten:
//   1. Maße der Lebensphase: m = PS.Sim.metricsOf(c) (PS.Life.metrics: h, hw×hh Kopf, bw×bh Rumpf, lh, pantsH).
//   2. Pose auswerten (PS.R.poses[PS.Sim.poseName(c)]) und den Rahmen F berechnen. Zeichnet noch nichts.
//   3. Schichten zeichnen; [z] = charLayers der Packs mit diesem z, in Aktivierungsreihenfolge:
//      [unter] Beine [beine] Rumpf [koerper] Arme [arme] Hand-Ding, Kopf, Haare, Gesicht, Bart, Zubehör [kopf]
//      Overlay der Pose [ueber]. Das Hand-Ding liegt hinter dem Kopf (QA hd-1: Stäbe und erhobene Dinge
//      verdecken sonst das Gesicht).
//      Eine Pose mit draw ersetzt Beine bis Kopf: [unter] draw, overlay [ueber].
//
// Felder einer Pose (alle optional; Grundposen in 03-kern-inhalt.js, Möbel-Posen in 00-grundhaus/20-posen.js):
//   sitting          kurze Beine wie beim Sitzen
//   arms(t, c)       → [links, rechts]: 0 unten, 1 hoch, 2 vor dem Bauch (tragen), 3 zur Seite (umarmen)
//   legs(t, c)       → [links, rechts]: Versatz der Beinlänge (Laufen, Strampeln)
//   bob(t, c)        → Wippen in px (Rumpf und Kopf)
//   emote: false     Winken und Freuen ändern Arme und Wippen nicht (Katze streicheln)
//   face             'name': Grundgesicht statt der Stimmung; Reden und Freuen zeigen sich trotzdem
//                    function (c, S) → 'name' | null: geht vor Reden und Freuen (null: wie ohne)
//   behind           Figur wird vor den Möbeln gezeichnet, liegt also hinter ihrem Objekt (Wanne)
//   hidden           unsichtbar und nicht antippbar (Kleiderschrank)
//   anchor(S, c, o)  → {x, y} | null: Fußpunkt vom benutzten Objekt o (Schaukelsitz, Schaukelpferd)
//   draw(S, c, F)    ersetzt den Körper (Bett, Wanne)
//   sprite(c, S, F)  → Frame-Name (pose.<name>.<k>, Pivot = Fußpunkt) statt draw, wenn der Frame da ist (HD, plan/04)
//   head(c, F)       → {x, y}: linke obere Ecke des Kopfs zu sprite (Kopf, Gesicht, Haare aus den Kern-Frames)
//   overlay(S, c, F) zusätzlich nach dem Kopf (Apfel, Pinsel, Buch, Schaum)
//   box(c, m)        → {x0, x1, y0, y1} | null: Trefferfläche
//   sleep            Schlafpose: Antippen weckt, toggleDay beendet (20-sim.js)
//   stages           erlaubte Lebensphasen (Standard: alle)
//   fx               Effekt beim Benutzen (20-sim.js)
// t = c.anim. Pose-Funktionen rufen nie den Zufall auf; nur draw und overlay zeichnen.
//
// Rahmen F (schreibgeschützt, nur während des Aufrufs gültig):
//   { x, y, m, pose, t, dir, sitting, armL, armR, legA, legB, bob, squash, bx, bw, bh, lh, hw, hh,
//     legTop, bodyTop, headTop, handL: {x, y}, handR: {x, y}, out, look, face, sitLeg }
//   x, y: Fußpunkt (gerundet, nach anchor). handL/handR: linkes oberes Pixel der 2×2-Hand.
//   out: Kleid { shirt, pants, style } aus PS.Sim.outfits(). face: Name des Gesichts (faceFor).
//   sitLeg: Länge der sitzenden HD-Beine fig.bein.sitz.<n> ab legTop (hängen vor dem Sitz), 0 = nicht sitzend/alt.
//
// Gesichter (PS.R.faces): f(hx, hy, hw, hh, c) zeichnet Augen, Wangen und Mund. Der Kern registriert hier
// neutral, happy, sad, sleep, wow und open. Packs bauen eigene meist aus PS.Art.face(hx, hy, hw, hh, c, augen, mund):
// augen 'dot' | 'closed' | 'happy' | 'big', mund 'line' | 'smile' | 'sad' | 'open'. Farben (optional in look):
// look.cheek (Wange), look.faceInk (Augen, Mund), look.mouthOpen (offener Mund). Köpfe mit hw ≤ 8 (Baby,
// Kleinkind) haben die Augen weiter außen (03 §2.1).
// HD (plan/04 §6): Mit PS.Sprites kommen Körper und Kopf aus Frames (Abschnitt „HD-Sprites“ unten). Packs geben
// Frames fig.haar.<k>.<stil>.vorn|hinten, fig.gesicht.<k>.<name> (oder faces: 'fig.gesicht.{k}.<name>'),
// fig.zub.<k>.<name>, fig.rumpf.<b>.<stil>, charLayers.sprite(c, S, F) → Name, items.sprite (Name oder Funktion
// (c, F) → Name, Slice griff an F.handR); fehlt der Frame, läuft die Funktion wie bisher (Mischbetrieb).
// Wimpern (plan/08 §2) bei look.geschlecht 'w', nicht Baby: Frame fig.wimpern.<k>.<gesicht> nach dem Gesicht (gleicher
// Pivot, ':' → '.'; figuren.mjs), ohne Frame Halbpixel an den Kern-Gesichtern.
// Frisuren (PS.R.looks.hairStyle, der Kern: short, long, pigtails): f(hx, hy, hw, col, hh).
// Zubehör (PS.R.looks.accessory, Namen in look.accessories): f(F, c), nach dem Kopf.
// Hand-Dinge (PS.R.items[c.item].draw(x, y, dir)) an F.handR.
// Tragen (A4): Wer eine Figur oder ein Tier auf dem Arm hat (e.carrier = { id, kind: 'char' | 'pet' }, Spur E),
// hält beide Arme vor dem Bauch (Arm 2), egal was Pose und Winken sagen. Das Getragene zeichnet 40-art.js
// direkt nach seinem Halter (der Kopf eines Babys liegt dann an der Schulter, 03 §2.1), danach legt
// drawCarryArms(S, c) die Arme noch einmal davor, damit die Hände das Getragene halten.
// Pack-Code läuft geschützt: Ein Fehler zählt für das Pack (strikter Modus: wirft), dann gilt der Standard.
(function (PS) {
  'use strict';
  const C = PS.C;
  const A = PS.Art, R = A.R, P = A.P;      // aus 40-art.js
  const Sim = PS.Sim;                       // poseName, poseDef, metricsOf, outfits, mood, findObj (20-sim.js)
  const hasOwn = Object.prototype.hasOwnProperty;
  const pick = (all, name) => (all && name != null && hasOwn.call(all, name) ? all[name] : null);
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const num = (v) => (isNum(v) ? v : 0);
  const MOUTH_OPEN = '#a3443f';

  // Pack-Code beim Zeichnen geschützt aufrufen (02 §2 Regel 8): Fehler → undefined (strikter Modus: wirft).
  function call(owner, fn, self, a, b, c, d, e) {
    try {
      return fn.call(self, a, b, c, d, e);
    } catch (err) {
      const g = A.g();
      if (g) g.globalAlpha = 1;
      return PS.Packs.fail(owner, err, 'figur');
    }
  }
  // Frisuren und Zubehör haben keinen Besitzer in der Registry: Wer einmal wirft, wird danach übersprungen.
  const brokenLooks = new Set();
  function callLook(fn, a, b, c, d, e) {
    if (brokenLooks.has(fn)) return;
    try {
      fn(a, b, c, d, e);
    } catch (err) {
      brokenLooks.add(fn);
      const g = A.g();
      if (g) g.globalAlpha = 1;
      PS.Packs.fail(null, err, 'looks');
    }
  }

  // ---------------------------------------------------------------------------
  // Frisuren des Kerns (03 §2.4): kein Umriss, überdecken die obere Kopflinie
  const HAIR = {
    short(hx, hy, hw, col) { R(hx, hy - 1, hw, 3, col); R(hx - 1, hy + 1, 1, 3, col); R(hx + hw, hy + 1, 1, 3, col); R(hx + 1, hy - 2, hw - 2, 1, col); },
    long(hx, hy, hw, col, hh) { R(hx, hy - 1, hw, 3, col); R(hx + 1, hy - 2, hw - 2, 1, col); R(hx - 1, hy + 1, 2, hh + 2, col); R(hx + hw - 1, hy + 1, 2, hh + 2, col); },
    pigtails(hx, hy, hw, col) { R(hx, hy - 1, hw, 3, col); R(hx + 1, hy - 2, hw - 2, 1, col); R(hx - 3, hy + 1, 3, 4, col); R(hx + hw, hy + 1, 3, 4, col); P(hx - 1, hy + 1, C.red); P(hx + hw, hy + 1, C.red); },
  };

  // Gesichter (03 §2.6): Augen, Wangen, Mund – in dieser Reihenfolge
  const EYES = {
    dot(x1, x2, ey, ink) { R(x1, ey - 1, 1, 2, ink); R(x2 + 1, ey - 1, 1, 2, ink); },
    closed(x1, x2, ey, ink) { R(x1, ey, 2, 1, ink); R(x2, ey, 2, 1, ink); },
    happy(x1, x2, ey, ink) { P(x1, ey, ink); P(x1 + 1, ey - 1, ink); P(x2, ey - 1, ink); P(x2 + 1, ey, ink); },
    big(x1, x2, ey, ink) { R(x1, ey - 1, 2, 2, ink); R(x2, ey - 1, 2, 2, ink); },
  };
  const MOUTHS = {
    line(mx, my, ink) { R(mx, my, 2, 1, ink); },
    open(mx, my, ink, open) { R(mx, my, 2, 2, open); },
    sad(mx, my, ink) { P(mx, my + 1, ink); P(mx + 1, my, ink); P(mx + 2, my + 1, ink); },
    smile(mx, my, ink) { P(mx, my, ink); P(mx + 1, my + 1, ink); P(mx + 2, my, ink); },
  };
  /**
   * Gesicht aus Bausteinen: Augen, Wangen, Mund. Die Augen schauen in Laufrichtung (c.dir).
   * @param {string} eyes  'dot' | 'closed' | 'happy' | 'big'
   * @param {string} mouth 'line' | 'smile' | 'sad' | 'open'
   */
  function face(hx, hy, hw, hh, c, eyes, mouth) {
    const look = c.look || {};
    const ink = look.faceInk || C.ink, cheek = look.cheek || C.cheek;
    const d = c.dir > 0 ? 1 : 0, narrow = hw <= 8;
    const ex1 = hx + (narrow ? 1 : 2) + d, ex2 = hx + hw - (narrow ? 3 : 4) + d, ey = hy + Math.floor(hh / 2);
    (pick(EYES, eyes) || EYES.dot)(ex1, ex2, ey, ink);
    P(hx + 1, ey + 1, cheek); P(hx + hw - 2, ey + 1, cheek);
    (pick(MOUTHS, mouth) || MOUTHS.line)(hx + Math.floor(hw / 2) - 1 + d, ey + 2, ink, look.mouthOpen || MOUTH_OPEN);
  }
  const FACES = {
    neutral(hx, hy, hw, hh, c) { face(hx, hy, hw, hh, c, 'dot', 'line'); },
    happy(hx, hy, hw, hh, c) { face(hx, hy, hw, hh, c, 'happy', 'smile'); },
    sad(hx, hy, hw, hh, c) { face(hx, hy, hw, hh, c, 'dot', 'sad'); },
    sleep(hx, hy, hw, hh, c) { face(hx, hy, hw, hh, c, 'closed', 'smile'); },
    wow(hx, hy, hw, hh, c) { face(hx, hy, hw, hh, c, 'big', 'open'); },
    open(hx, hy, hw, hh, c) { face(hx, hy, hw, hh, c, 'dot', 'open'); },
  };
  // Gesichter und Frisuren gehören zum internen Pack 'kern' (03-kern-inhalt.js)
  PS.Packs.addTo('kern', { faces: FACES, looks: { hairStyle: HAIR } });

  /**
   * Gesicht einer Figur in einer Pose: Pose mit face-Funktion → Reden (Mund auf) → Freuen → face der Pose →
   * Stimmung (PS.Sim.moodFace: face der Pack-Stimmung, sonst happy/neutral/sad).
   * @param {string} pose  Name der Pose (PS.Sim.poseName(c))
   * @param {object} [S]   Zustand (sonst PS.state)
   * @returns {string}
   */
  function faceFor(c, pose, S) {
    const def = Sim.poseDef(pose);
    if (typeof def.face === 'function') {
      const f = call(PS.Packs.owner('poses', pose), def.face, def, c, S || PS.state);
      if (typeof f === 'string' && f) return f;
    }
    if (c.talkT > 0 && Math.floor(c.anim * 9) % 2) return 'open';
    if (c.emote && c.emote.kind === 'happy') return 'happy';
    if (typeof def.face === 'string' && def.face) return def.face;
    return Sim.moodFace(c);
  }

  // Gesicht zeichnen: aus PS.R.faces; unbekannt oder Pack in Quarantäne → neutral
  function drawFace(name, hx, hy, hw, hh, c) {
    let fn = pick(PS.R.faces, name), owner = fn ? PS.Packs.owner('faces', name) : null;
    if (!fn || (owner && PS.Packs.blocked(owner))) { fn = pick(PS.R.faces, 'neutral') || FACES.neutral; owner = null; }
    call(owner, fn, null, hx, hy, hw, hh, c);
  }

  const lashes = (c, look) => !!look && look.geschlecht === 'w' && (c && c.stage) !== 'baby';
  // ohne Frames: je Auge 2 Halbpixel schräg an der oberen Außenecke (wie figuren.mjs; Lage wie face/EYES, ∪ tiefer)
  const LASH_Y = { neutral: -1, sad: -1, open: -1, happy: -1, wow: -1, sleep: 0 };
  function lashesLegacy(name, hx, hw, ey, c, look) {
    if (!hasOwn.call(LASH_Y, name)) return;
    const P2 = A.P2, ink = look.faceInk || C.ink, d = c && c.dir > 0 ? 1 : 0, n = hw <= 8, y = ey + LASH_Y[name];
    const a = hx + (n ? 1 : 2) + d, b = hx + hw - (n ? 1 : 2) + d;
    P2(a - 0.5, y, ink); P2(a - 1, y - 0.5, ink);
    P2(b, y, ink); P2(b + 0.5, y - 0.5, ink);
  }
  const LN = {};
  const lashFrame = (f) => LN[f] || (LN[f] = 'fig.wimpern.' + f.slice(12).split(':').join('.'));

  // Bärte (Eltern 19.12.2026: „nur Vollbart“): look.beard false | 'voll' | 'kurz' (Stoppeln) | 'schnurr' (Schnurrbart) |
  // 'kinn' (Kinnbart) | 'koteletten'; altes true und jeder andere wahre Wert = 'voll'. Frames fig.bart.<k> (voll) und
  // fig.bart.<k>.<stil> (figuren.mjs, BEARDS), Farbe = Haarfarbe. Sicherheitsnetz: Baby bis Teen tragen nie einen Bart
  // (alte Stände, Stufenwechsel, fremde Packs); die Daten bleiben, gezeichnet wird er erst ab erwachsen.
  const BEARDS = Object.freeze(['voll', 'kurz', 'schnurr', 'kinn', 'koteletten']);
  const NO_BEARD = { baby: 1, kleinkind: 1, kind: 1, teen: 1 };
  /** Bart-Stil zu einem Wert von look.beard: false oder einer aus BEARDS. */
  const beardStyle = (v) => (!v ? false : BEARDS.indexOf(v) >= 0 ? v : 'voll');
  /** Bart, den Figur c mit Aussehen look gezeichnet bekommt (false: keiner oder c ist Baby bis Teen). */
  const beardOf = (c, look) => (c && hasOwn.call(NO_BEARD, c.stage) ? false : beardStyle(look && look.beard));
  const beardFrame = (k, b) => (b === 'voll' ? 'fig.bart.' + k : 'fig.bart.' + k + '.' + b);
  // ohne Frames: Bart aus Rechtecken (Lage wie face: Mund bei ey + 2); voll wie vor den Stilen
  function beardLegacy(b, hx, hy, hw, hh, c, look) {
    const d = c.dir > 0 ? 1 : 0, col = look.hair, mx = hx + Math.floor(hw / 2) - 1 + d, my = hy + Math.floor(hh / 2) + 2;
    if (b === 'schnurr') R(mx - 1, my - 1, 4, 1, col);
    else if (b === 'kinn') R(mx, hy + hh - 1, 2, 2, col);
    else if (b === 'koteletten') { R(hx, hy + 2, 1, hh - 3, col); R(hx + hw - 1, hy + 2, 1, hh - 3, col); }
    else {
      R(hx + 1, hy + hh - 2, hw - 2, 2, b === 'kurz' && isHex(col) && isHex(look.skin) ? mixHex(col, look.skin, 0.5) : col);
      R(mx, my, 2, 1, look.mouthOpen || MOUTH_OPEN);
    }
  }

  /** Kopf mit Haaren, Gesicht und Bart; (hx, hy) = linke obere Ecke ohne Umriss. Auch für Bildchen der Bedienung. */
  function drawHead(c, hx, hy, hw, hh, faceName, look) {
    const SP = sprites(), k = SP ? headClass(SP, hw) : null;
    if (k) {
      const out = outfitOf(look);
      drawHeadSprites(SP, c, k, hx, hy, hw, hh, faceName, look, palSet(look, out, k, 'b0'));
      return;
    }
    R(hx - 1, hy - 1, hw + 2, hh + 2, C.ink);
    R(hx, hy, hw, hh, look.skin);
    const hair = pick(PS.R.looks.hairStyle, look.hairStyle) || pick(HAIR, look.hairStyle) || HAIR.short;
    callLook(hair, hx, hy, hw, look.hair, hh);
    drawFace(faceName, hx, hy, hw, hh, c);
    if (lashes(c, look)) lashesLegacy(faceName, hx, hw, hy + (hh >> 1), c, look);
    const b = beardOf(c, look);
    if (b) beardLegacy(b, hx, hy, hw, hh, c, look);
  }

  // ---------------------------------------------------------------------------
  // HD-Sprites (plan/04 §6): Teil-Frames aus src/core-art/art/figuren.* (Generator art-src/figuren.mjs), gezeichnet
  // über PS.Sprites (§5.1), umgefärbt je Figur. Ohne PS.Sprites oder ohne die Frames der Klasse: alte Zeichnung oben
  // (Mischbetrieb). Bezugspunkte (Pivot der Frames) kommen aus F:
  //   Schatten (F.x, F.y) · Bein Hüftmitte (F.bx + 2 | F.bx + F.bw − 2, F.legTop), links gespiegelt
  //   Rumpf und Arme (F.bx, F.bodyTop) · Kopf, Gesicht, Bart, Haare, Zubehör (hx + hw/2, hy) = Mitte oben des Kopfs
  // Frames schauen nach rechts; bei c.dir < 0 werden Gesicht, Bart und Zubehör gespiegelt (Augen schauen mit).
  // Schlüsselrampen (gleiche Werte wie KEY in figuren.mjs, ein Test vergleicht): Vorlage → Zielrampe der Figur.
  const FIG_KEY = Object.freeze({
    skin: ['#a8604f', '#e3a98d', '#f6d0b1', '#fde3cc', '#fff4e8'],
    hair: ['#4e2828', '#6e3a2c', '#8a4b2a', '#ad6838', '#cf8b52'],
    cloth1: ['#652f6e', '#a13ea7', '#c040b8', '#d67ec0', '#ecc2e1'],
    cloth2: ['#355c71', '#4397ad', '#40b8c0', '#83ccc6', '#c6e6e3'],
    cheek: ['#f7a3a3', '#f4b6ae'],
    eye: '#3b2a2b',
    mouth: '#a3443e',
  });
  // Handgezeichnete Rampen aus tools/pixel (RAMPS) für Haut, Haare und Stoffe; Mitte = Spielfarbe. Andere Farben
  // bekommen makeRamp (wie tools/pixel/lib.mjs: Schatten violett, Licht creme).
  const RAMP_LIST = [
    ['#b0705e', '#eebfa4', '#fbe3cf', '#fff0e2', '#fffaf3'], ['#a8604f', '#e3a98d', '#f6d0b1', '#fde3cc', '#fff4e8'],
    ['#93503f', '#c4876a', '#e2a982', '#f2c4a0', '#fde0c4'], ['#73402f', '#a66b47', '#c68a5c', '#dea677', '#f0c497'],
    ['#4f2b2c', '#7c4a34', '#9c6440', '#b98057', '#d49e72'], ['#33202a', '#55322a', '#6e4430', '#8c5c40', '#ab7a56'],
    ['#9c5f2e', '#d4983a', '#f2c14e', '#f9da7c', '#fff1b8'], ['#a8875a', '#d9c07e', '#f7e3a1', '#fdf0c8', '#fffaf2'],
    ['#4e2828', '#6e3a2c', '#8a4b2a', '#ad6838', '#cf8b52'], ['#1f1824', '#2e2326', '#3b2a2a', '#5a4448', '#7e6668'],
    ['#6e2a26', '#9c4128', '#c8642e', '#e2874a', '#f5ae70'], ['#5e586c', '#8a8496', '#b8b2bf', '#d8d3dc', '#f2eff2'],
    ['#8e8898', '#c9c3cc', '#eeeae4', '#f8f5ef', '#fffaf2'],
    ['#8a2c45', '#bf414c', '#e5534b', '#f57f66', '#ffb38e'], ['#93404f', '#d9705f', '#e98a7a', '#f3a798', '#ffd2c2'],
    ['#94452f', '#d06a3a', '#f29b4a', '#ffc27a', '#ffe3b4'], ['#a86e2a', '#dea23a', '#f7d354', '#ffe98e', '#fff8cf'],
    ['#2c6648', '#459458', '#6cc46a', '#9ee08a', '#d6f6b4'], ['#25645f', '#36958c', '#4fc0b5', '#86dccf', '#c8f4ec'],
    ['#2f3f78', '#3f73b0', '#5b9bd5', '#8dc2ef', '#cde6fb'], ['#4e3a86', '#7d5fb8', '#a27ad8', '#c7a8ef', '#ecdcff'],
    ['#6a5a90', '#a596cc', '#cdbfe8', '#e8d6f0', '#fbf4ff'], ['#9e4373', '#cf6c9c', '#f49ac1', '#ffbfd8', '#ffe2ee'],
    ['#9a8478', '#e2d2c0', '#f6ead8', '#fffaf2', '#ffffff'],
  ];
  const RAMPS = {};
  for (const r of RAMP_LIST) if (!RAMPS[r[2]]) RAMPS[r[2]] = r;
  // Wange, Augen, Mund je Hautton (03 §2.3); look.cheek/faceInk/mouthOpen gehen vor
  const SKIN_EXTRA = {
    '#fbe3cf': ['#f7a3a3', '#3b2a2a', '#a3443f'], '#f6d0b1': ['#f7a3a3', '#3b2a2a', '#a3443f'],
    '#e2a982': ['#ef8f84', '#3b2a2a', '#a3443f'], '#c68a5c': ['#e07f6e', '#3b2a2a', '#8a3434'],
    '#9c6440': ['#c96d5a', '#22171a', '#9c4948'], '#6e4430': ['#c8705e', '#0f090b', '#e08a7c'],
  };
  const hex2 = (v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');
  function mixHex(a, b, t) {
    let out = '#';
    for (let i = 1; i < 7; i += 2) {
      const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16);
      out += hex2(x + (y - x) * t);
    }
    return out;
  }
  const isHex = (c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
  /** 5-Ton-Rampe zu einer Grundfarbe (wie makeRamp in tools/pixel/lib.mjs), bekannte Farben handgezeichnet. */
  function rampFor(base) {
    const b = isHex(base) ? base.toLowerCase() : C.grey;
    return RAMPS[b] || [mixHex(b, '#2e2440', 0.62), mixHex(b, '#4a3a78', 0.26), b, mixHex(b, '#fff2d0', 0.35), mixHex(b, '#fffaf2', 0.7)];
  }
  /**
   * Umfärbe-Tabelle einer Figur: { '#vorlage': '#ziel' } für Haut, Haare, Kleid (out.shirt), Hose (out.pants),
   * Wange, Augen und Mund (plan/04 §5.6, §6.2).
   */
  function figMap(look, out) {
    const map = {};
    const put = (keys, ramp) => { for (let i = 0; i < keys.length; i++) map[keys[i]] = ramp[i]; };
    const skin = rampFor(look.skin), ex = SKIN_EXTRA[String(look.skin).toLowerCase()] || null;
    put(FIG_KEY.skin, skin);
    put(FIG_KEY.hair, rampFor(look.hair));
    put(FIG_KEY.cloth1, rampFor(out.shirt));
    put(FIG_KEY.cloth2, rampFor(out.pants));
    const cheek = isHex(look.cheek) ? look.cheek : ex ? ex[0] : C.cheek;
    map[FIG_KEY.cheek[0]] = cheek;
    map[FIG_KEY.cheek[1]] = mixHex(cheek, skin[2], 0.5);
    map[FIG_KEY.eye] = isHex(look.faceInk) ? look.faceInk : ex ? ex[1] : C.ink;
    map[FIG_KEY.mouth] = isHex(look.mouthOpen) ? look.mouthOpen : ex ? ex[2] : MOUTH_OPEN;
    // Pack-Blätter mit Schlüsselrampen nach plan/04 §3.1 (rampFrom statt makeRamp/RAMPS) färben genauso um
    const RF = PS.Sprites && PS.Sprites.rampFrom;
    if (RF) {
      for (const k of ['skin', 'hair', 'cloth1', 'cloth2']) {
        const alt = RF(FIG_KEY[k][2]);
        for (let i = 0; i < alt.length; i++) if (!(alt[i] in map)) map[alt[i]] = map[FIG_KEY[k][i]];
      }
    }
    return map;
  }

  // Umfärbe-Sätze je Figur: Schlüssel fig|k|b|Haut|Haar|Hemd|Hose|Wange|Augen|Mund; je Gruppe (Frame-Präfix) ein
  // Schlüssel von PS.Sprites.recolor, erst beim ersten Zeichnen der Gruppe angelegt (dann aus dem Cache).
  const palSets = new Map();
  function palSet(look, out, k, b) {
    const sig = 'fig|' + k + '|' + b + '|' + look.skin + '|' + look.hair + '|' + out.shirt + '|' + out.pants + '|' +
      (look.cheek || '') + '|' + (look.faceInk || '') + '|' + (look.mouthOpen || '');
    let set = palSets.get(sig);
    if (!set) {
      if (palSets.size >= 96) palSets.clear();
      set = { sig, map: figMap(look, out), keys: {} };
      palSets.set(sig, set);
    }
    return set;
  }
  function palOf(SP, set, group) {
    if (!set) return null;
    let key = set.keys[group];
    if (key === undefined) {
      key = typeof SP.recolor === 'function' ? SP.recolor(group, set.map) : null;
      set.keys[group] = key == null ? null : key;
    }
    return key;
  }

  // Sprites bereit? (PS.Sprites aus 44-sprites.js; ohne: alte Zeichnung)
  function sprites() {
    const SP = PS.Sprites;
    if (!SP || typeof SP.draw !== 'function' || typeof SP.has !== 'function') return null;
    if (typeof SP.ready === 'function' && !SP.ready(1)) return null;
    return SP;
  }
  // Klassen aus den Maßen (§6.1); fehlt eine Klasse, gilt die nächstkleinere (einmal gewarnt)
  const warned = new Set();
  function warnOnce(msg) {
    if (warned.has(msg)) return;
    warned.add(msg);
    if (PS.Packs.strict && PS.Packs.strict()) console.warn('[PS] ' + msg);
  }
  function headClass(SP, hw) {
    for (let w = hw; w >= 8; w--) {
      if (SP.has('fig.kopf.k' + w)) { if (w !== hw) warnOnce('Kopfklasse k' + hw + ' fehlt, nehme k' + w); return 'k' + w; }
    }
    return null;
  }
  function bodyClass(SP, bw, bh) {
    for (let w = bw; w >= 6; w--) for (let h = w === bw ? bh : 8; h >= 3; h--) {
      if (SP.has('fig.rumpf.b' + w + 'x' + h + '.shirt')) { if (w !== bw || h !== bh) warnOnce('Rumpfklasse b' + bw + 'x' + bh + ' fehlt, nehme b' + w + 'x' + h); return 'b' + w + 'x' + h; }
    }
    return null;
  }
  const OPTS = { flip: false, pal: null, alpha: 1 };
  function spr(SP, name, x, y, flip, pal, alpha) {
    OPTS.flip = !!flip;
    OPTS.pal = pal || null;
    OPTS.alpha = alpha == null ? 1 : alpha;
    SP.draw(A.g(), name, x, y, OPTS);
    OPTS.alpha = 1;
  }
  const NO_SHADOW = { held: 1, fall: 1, carried: 1 };   // in der Luft oder auf dem Arm: kein Bodenschatten
  const STYLE_ARMS = { swim: 1, winter: 1 };           // Stile mit eigenen Ärmeln (fig.arm.<b>.<stil>.…)
  const legLen = (n) => (n < 1 ? 1 : n > 8 ? 8 : n);

  // Bezugspunkt eines Frames fig.<ebene>.… (charLayers, Posen der Packs; plan/04 §6.2, hd-int): Kopfteile an der Kopfmitte
  // oben (hx + hw/2, headTop), bei dir < 0 gespiegelt außer haar und schminke; rumpf, arm, bauch, koerper an (F.bx,
  // F.bodyTop); bein(e) an (F.bx, F.legTop); hals an (F.x, F.bodyTop); hinten, schulter an (F.bx, F.bodyTop), bei
  // dir < 0 gespiegelt an (F.bx + F.bw, F.bodyTop); sonst der Fußpunkt (F.x, F.y).
  const HEAD_PARTS = { kopf: 2, gesicht: 2, haar: 1, bart: 2, zub: 2, schminke: 1 };
  const BODY_PARTS = { rumpf: 1, arm: 1, bauch: 1, koerper: 1 };
  function partAt(name, F, P0) {
    const seg = name.indexOf('fig.') === 0 ? name.slice(4, name.indexOf('.', 4) < 0 ? undefined : name.indexOf('.', 4)) : '';
    if (HEAD_PARTS[seg]) { P0.x = F.x - Math.floor(F.hw / 2) + F.hw / 2; P0.y = F.headTop; P0.flip = HEAD_PARTS[seg] === 2 && F.dir < 0; }
    else if (BODY_PARTS[seg]) { P0.x = F.bx; P0.y = F.bodyTop; P0.flip = false; }
    else if (seg === 'bein' || seg === 'beine') { P0.x = F.bx; P0.y = F.legTop; P0.flip = false; }
    else if (seg === 'hals') { P0.x = F.x; P0.y = F.bodyTop; P0.flip = false; }
    else if (seg === 'hinten' || seg === 'schulter') { P0.flip = F.dir < 0; P0.x = P0.flip ? F.bx + F.bw : F.bx; P0.y = F.bodyTop; }
    else { P0.x = F.x; P0.y = F.y; P0.flip = F.dir < 0; }
    return P0;
  }
  const AT = { x: 0, y: 0, flip: false };

  // Gesicht als Frame: fig.gesicht.<k>.<name>, sonst ein Name mit {k} aus PS.R.faces; null = Funktion (Mischbetrieb)
  function faceFrame(SP, name, k) {
    let entry = pick(PS.R.faces, name);
    const owner = entry ? PS.Packs.owner('faces', name) : null;
    if (!entry || (owner && PS.Packs.blocked(owner))) { name = 'neutral'; entry = pick(PS.R.faces, 'neutral'); }
    const direct = 'fig.gesicht.' + k + '.' + name;
    if (SP.has(direct)) return direct;
    if (typeof entry === 'string') {
      const t = entry.split('{k}').join(k);
      if (SP.has(t)) return t;
    }
    return SP.has('fig.gesicht.' + k + '.neutral') && typeof entry !== 'function' ? 'fig.gesicht.' + k + '.neutral' : null;
  }

  /** Kopf aus Frames: Haare hinten, Kopf, Gesicht, Bart, Haare vorn (Ebenen 5–9). (hx, hy) wie drawHead. */
  function drawHeadSprites(SP, c, k, hx, hy, hw, hh, faceName, look, set) {
    const cx = hx + hw / 2, flip = c.dir < 0;
    let style = typeof look.hairStyle === 'string' ? look.hairStyle : 'short';
    const legacyHair = SP.has('fig.haar.' + k + '.' + style + '.vorn') ? null : pick(PS.R.looks.hairStyle, style);
    if (!legacyHair && !SP.has('fig.haar.' + k + '.' + style + '.vorn')) style = 'short';
    const hairGroup = 'fig.haar.' + k + '.' + style;
    if (!legacyHair && SP.has(hairGroup + '.hinten')) spr(SP, hairGroup + '.hinten', cx, hy, false, palOf(SP, set, hairGroup));
    spr(SP, 'fig.kopf.' + k, cx, hy, false, palOf(SP, set, 'fig.kopf.' + k));
    if (legacyHair && typeof legacyHair === 'function') callLook(legacyHair, hx, hy, hw, look.hair, hh);
    const fn = faceFrame(SP, faceName, k);
    const w = lashes(c, look);
    if (fn) {
      spr(SP, fn, cx, hy, flip, palOf(SP, set, 'fig.gesicht.' + k));
      if (w && SP.has(lashFrame(fn))) spr(SP, lashFrame(fn), cx, hy, flip, palOf(SP, set, 'fig.wimpern.' + k));
    } else {
      drawFace(faceName, hx, hy, hw, hh, c);
      if (w) lashesLegacy(faceName, hx, hw, hy + (hh >> 1), c, look);
    }
    const b = beardOf(c, look);
    if (b) {                                       // Stil fehlt im Blatt (Mischbetrieb): Vollbart
      const n = SP.has(beardFrame(k, b)) ? beardFrame(k, b) : 'fig.bart.' + k;
      if (SP.has(n)) spr(SP, n, cx, hy, flip, palOf(SP, set, 'fig.bart.' + k));
    }
    if (!legacyHair && SP.has(hairGroup + '.vorn')) spr(SP, hairGroup + '.vorn', cx, hy, false, palOf(SP, set, hairGroup));
  }

  // ---------------------------------------------------------------------------
  // Rahmen F: einer je Verschachtelungstiefe (ein charLayer darf selbst eine Figur zeichnen)
  const frames = [];
  let depth = 0;
  const newFrame = () => ({
    x: 0, y: 0, m: null, pose: '', t: 0, dir: 1, sitting: false, armL: 0, armR: 0, legA: 0, legB: 0, bob: 0, squash: 0,
    bx: 0, bw: 0, bh: 0, lh: 0, hw: 0, hh: 0, legTop: 0, bodyTop: 0, headTop: 0,
    handL: { x: 0, y: 0 }, handR: { x: 0, y: 0 }, out: null, look: null, face: '',
    kit: null, k: '', b: '', pal: null, sitLeg: 0,
  });

  function outfitOf(look) {
    const list = Sim.outfits();
    return list[look.outfit % list.length] || list[0];
  }

  // Armstellung aus einer Pose: 0 unten, 1 hoch, 2 vor dem Bauch, 3 zur Seite (alles andere Wahre: hoch)
  const armOf = (v) => (v === 2 || v === 3 ? v : v ? 1 : 0);
  // Trägt c jemanden auf dem Arm? (Figur oder Tier mit carrier.kind 'char' und carrier.id = c.id, Spur E)
  function carrying(S, c) {
    if (!S || !S.chars) return false;
    const chars = S.chars;
    for (let i = 0; i < chars.length; i++) {
      const r = chars[i].carrier;
      if (r && chars[i].mode === 'carried' && r.kind === 'char' && r.id === c.id) return true;
    }
    const pets = PS.Pets.list(S);
    for (let i = 0; i < pets.length; i++) {
      const r = pets[i].carrier;
      if (r && pets[i].mode === 'carried' && r.kind === 'char' && r.id === c.id) return true;
    }
    return false;
  }
  // Hand (linkes oberes Pixel der 2×2-Hand) je Armstellung; side −1 links, 1 rechts
  function hand(P0, F, arm, side) {
    const bx = F.bx, bw = F.bw, top = F.bodyTop, mid = bx + Math.floor(bw / 2);
    if (side < 0) {
      P0.x = arm === 1 ? bx - 4 : arm === 2 ? mid - 2 : arm === 3 ? bx - 6 : bx - 2;
    } else {
      P0.x = arm === 1 ? bx + bw + 2 : arm === 2 ? mid : arm === 3 ? bx + bw + 4 : bx + bw;
    }
    P0.y = arm === 1 ? top - 6 : arm === 2 ? top + Math.max(1, F.bh - 2) : arm === 3 ? top + 1 : top + F.bh - 1;
  }

  // Schritt 2: Pose auswerten, Rahmen füllen (zeichnet nichts)
  function evaluate(F, S, c, name, def, owner) {
    const m = Sim.metricsOf(c), t = c.anim;
    let x = Math.round(c.x), y = Math.round(c.y);
    if (def.anchor) {
      const o = c.use ? Sim.findObj(S, c.use.objId) : null;
      const a = call(owner, def.anchor, def, S, c, o || null);
      if (a && isNum(a.x) && isNum(a.y)) { x = Math.round(a.x); y = Math.round(a.y); }
    }
    let armL = 0, armR = 0, legA = 0, legB = 0, bob = 0;
    if (def.legs) {
      const l = call(owner, def.legs, def, t, c);
      if (l) { legA = num(l[0]); legB = num(l[1]); }
    }
    if (def.arms) {
      const a = call(owner, def.arms, def, t, c);
      if (a) { armL = armOf(a[0]); armR = armOf(a[1]); }
    }
    if (def.bob) bob = num(call(owner, def.bob, def, t, c));
    const e = c.emote;
    if (e && def.emote !== false && (e.kind === 'happy' || e.kind === 'wave')) {
      armR = 1;
      if (e.kind === 'happy') { armL = 1; bob = -Math.round(Math.abs(Math.sin(e.t * 9)) * 3); }
    }
    if (carrying(S, c)) { armL = 2; armR = 2; }        // Getragenes auf dem Arm geht vor Pose und Winken
    const squash = c.bounce > 0 ? Math.round(c.bounce * 2) : 0;
    const sitting = !!def.sitting;
    const legTop = y - m.lh - squash + (sitting ? 2 : 0) + bob;
    const bodyTop = legTop - m.bh;
    const bx = x - Math.floor(m.bw / 2);
    F.x = x; F.y = y; F.m = m; F.pose = name; F.t = t; F.dir = c.dir; F.sitting = sitting;
    F.armL = armL; F.armR = armR; F.legA = legA; F.legB = legB; F.bob = bob; F.squash = squash;
    F.bx = bx; F.bw = m.bw; F.bh = m.bh; F.lh = m.lh; F.hw = m.hw; F.hh = m.hh;
    F.legTop = legTop; F.bodyTop = bodyTop; F.headTop = bodyTop - m.hh + 1;
    hand(F.handL, F, armL, -1);
    hand(F.handR, F, armR, 1);
    F.look = c.look; F.out = outfitOf(c.look);
    F.face = faceFor(c, name, S);
    // HD-Sprites: Klassen und Umfärbe-Satz (kit null = alte Zeichnung)
    const SP = sprites(), k = SP ? headClass(SP, m.hw) : null, b = k ? bodyClass(SP, m.bw, m.bh) : null;
    F.kit = b ? SP : null; F.k = b ? k : ''; F.b = b || '';
    F.pal = b ? palSet(c.look, F.out, k, b) : null;
    F.sitLeg = sitting && F.kit ? sitLen(F, c) : 0;
  }

  // Körper aus Frames (Ebenen 0-4, plan/04 §6.2); die Pack-Haken liegen dazwischen wie in der alten Zeichnung
  const legStoff = (style) => (style === 'dress' || style === 'swim' ? 'haut' : style === 'rain' ? 'stiefel' : 'hose');
  function armFrame(F, n, side, front) {
    const tail = n + '.' + (side < 0 ? 'l' : 'r') + (front ? '.vorn' : '');
    if (STYLE_ARMS[F.out.style]) {
      const own = 'fig.arm.' + F.b + '.' + F.out.style + '.' + tail;
      if (F.kit.has(own)) return own;
    }
    return 'fig.arm.' + F.b + '.' + tail;
  }
  // Sitzende Beine (QA hd-1): auf einem Sitz (Fußpunkt ≥ 3 px über dem Boden, Möbel mit sitY, Schaukel) hängen die
  // Unterschenkel vor der Sitzfläche bis 4 px unter den Fußpunkt, nie bis auf den Boden; am Boden kurz (Knie, Schuh).
  // Länge in logischen px ab F.legTop; F.sitLeg (0 = steht) lesen Packs für eigene Sitz-Beine.
  function seatHeight(c, y) {
    if (c.mode !== 'use' && c.mode !== 'busy') return 0;
    if (!Number.isInteger(c.level) || !PS.Loc || typeof PS.Loc.of !== 'function') return 0;
    const L = PS.Loc.of(c), fy = L && typeof L.floorY === 'function' ? L.floorY(c.level) : NaN;
    return isNum(fy) ? fy - y : 0;
  }
  function sitLen(F, c) {
    const seat = seatHeight(c, F.y);
    const n = seat >= 3 ? Math.min(F.lh + 2, F.y + seat - 1 - F.legTop) : 4;
    return n < 2 ? 2 : n > 10 ? 10 : n;
  }
  function drawLegsSprite(F) {
    const SP = F.kit, stoff = legStoff(F.out.style), pal = palOf(SP, F.pal, 'fig.bein');
    if (F.sitLeg) {
      const name = 'fig.bein.sitz.' + F.sitLeg + '.' + stoff;
      if (SP.has(name)) {
        spr(SP, name, F.bx + 2, F.legTop, true, pal);
        spr(SP, name, F.bx + F.bw - 2, F.legTop, false, pal);
        return;
      }
    }
    const a = F.sitting ? 4 : F.lh + F.legA, b = F.sitting ? 4 : F.lh + F.legB;
    spr(SP, 'fig.bein.' + legLen(a) + '.' + stoff, F.bx + 2, F.legTop, true, pal);
    spr(SP, 'fig.bein.' + legLen(b) + '.' + stoff, F.bx + F.bw - 2, F.legTop, false, pal);
  }
  function drawBodySprite(F) {
    let name = 'fig.rumpf.' + F.b + '.' + F.out.style;
    if (!F.kit.has(name)) name = 'fig.rumpf.' + F.b + '.shirt';
    spr(F.kit, name, F.bx, F.bodyTop, false, palOf(F.kit, F.pal, name));
  }
  function drawArmSprite(F, arm, side, front) {
    spr(F.kit, armFrame(F, arm, side, front), F.bx, F.bodyTop, false, palOf(F.kit, F.pal, 'fig.arm.' + F.b));
  }

  // charLayers nach z, einmal sortiert (die Registry ändert sich nur beim Aktivieren)
  const Z_ORDER = ['unter', 'beine', 'koerper', 'arme', 'kopf', 'ueber'];
  let byZ = null, byZn = -1;
  function layersAt(z) {
    const all = PS.R.charLayers;
    if (!byZ || all.length !== byZn) {
      byZ = {};
      for (const k of Z_ORDER) byZ[k] = [];
      for (const l of all) if (byZ[l.z]) byZ[l.z].push(l);
      byZn = all.length;
    }
    return byZ[z];
  }
  function layers(S, c, z, F) {
    const list = layersAt(z);
    for (let i = 0; i < list.length; i++) {
      const l = list[i], owner = PS.Packs.owner('charLayers', l.id);
      if (owner && PS.Packs.blocked(owner)) continue;
      if (l.when && !call(owner, l.when, l, c, S)) continue;
      if (typeof l.sprite === 'function' && F.kit) {
        const name = call(owner, l.sprite, l, c, S, F);
        if (typeof name === 'string' && F.kit.has(name)) {
          partAt(name, F, AT);
          spr(F.kit, name, AT.x, AT.y, AT.flip, palOf(F.kit, F.pal, name));
          continue;
        }
      }
      if (typeof l.draw === 'function') call(owner, l.draw, l, S, c, F);
    }
  }

  // Schichten des Körpers
  const HEM = {};    // dunklerer Rocksaum je Stofffarbe (nicht in jedem Bild neu mischen)
  const hem = (col) => HEM[col] || (HEM[col] = PS.U.mix(col, C.ink, 0.3));

  function drawLegs(F) {
    const bx = F.bx, bw = F.bw, top = F.legTop, lh = F.lh;
    const col = F.out.style === 'dress' ? F.look.skin : F.out.pants;
    if (F.sitting) {
      // nach vorne gestreckt (Frontalansicht: kurze Stummel)
      R(bx + 1, top, 2, 3, col);
      R(bx + bw - 3, top, 2, 3, col);
      R(bx, top + 3, 3, 1, C.ink); R(bx + bw - 3, top + 3, 3, 1, C.ink);
    } else {
      R(bx + 1, top, 2, lh + F.legA, col);
      R(bx + bw - 3, top, 2, lh + F.legB, col);
      R(bx, top + lh + F.legA - 1, 3, 1, C.ink);
      R(bx + bw - 3, top + lh + F.legB - 1, 3, 1, C.ink);
    }
  }

  function drawBody(F) {
    const bx = F.bx, bw = F.bw, bh = F.bh, top = F.bodyTop, out = F.out;
    R(bx - 1, top - 1, bw + 2, bh + 2, C.ink);
    R(bx, top, bw, bh, out.shirt);
    if (out.style === 'stripes') for (let i = 1; i < bh; i += 2) R(bx, top + i, bw, 1, out.pants);
    if (out.style === 'overall') { R(bx + 1, top + Math.floor(bh / 2), bw - 2, Math.ceil(bh / 2), out.pants); P(bx + 1, top + 1, out.pants); P(bx + bw - 2, top + 1, out.pants); }
    if (out.style === 'dress') { R(bx - 2, top + bh - 2, bw + 4, 3, out.shirt); R(bx - 2, top + bh, bw + 4, 1, hem(out.shirt)); }
    if (out.style === 'pyjama') { for (let i = 1; i < bh; i += 3) P(bx + 2 + (i % 4), top + i, C.white); }
    const ph = F.m.pantsH || 0;
    if (out.style === 'shirt' && ph > 0) R(bx, top + bh - ph, bw, ph, out.pants);
  }

  // Arm (ax = linke Spalte neben dem Rumpf). 1: hoch, schräg nach außen (der Kopf verdeckt ihn nicht); 2: vor dem
  // Bauch, Unterarm quer, Hände vorn in der Mitte (hält ein Baby); 3: waagrecht zur Seite (umarmen); sonst hängend.
  // front: nur Unterarm und Hand (2), zweiter Durchgang vor dem Getragenen (drawCarryArms).
  function drawArm(F, ax, arm, side, front) {
    const top = F.bodyTop, shirt = F.out.shirt;
    if (arm === 1) {
      const ox = ax + side * 2;
      R(ax, top, 2, 2, shirt);
      R(ox, top - 4, 2, 5, shirt);
      R(ox, top - 6, 2, 2, F.look.skin);
    } else if (arm === 2) {
      const y = top + Math.max(1, F.bh - 2), mid = F.bx + Math.floor(F.bw / 2);
      if (!front) R(ax, top + 1, 2, Math.max(1, F.bh - 3), shirt);
      if (side < 0) { R(ax, y, Math.max(1, mid - 2 - ax), 2, shirt); R(mid - 2, y, 2, 2, F.look.skin); }
      else { R(mid + 2, y, Math.max(1, ax - mid), 2, shirt); R(mid, y, 2, 2, F.look.skin); }
    } else if (arm === 3) {
      R(side < 0 ? ax - 2 : ax, top + 1, 4, 2, shirt);
      R(side < 0 ? ax - 4 : ax + 4, top + 1, 2, 2, F.look.skin);
    } else {
      R(ax, top + 1, 2, F.bh - 2, shirt);
      R(ax, top + F.bh - 1, 2, 2, F.look.skin);
    }
  }

  function drawAccessories(c, F) {
    const list = c.look.accessories;
    if (!list || !list.length) return;
    for (let i = 0; i < list.length; i++) {
      const name = F.kit ? 'fig.zub.' + F.k + '.' + list[i] : null;
      if (name && F.kit.has(name)) { spr(F.kit, name, F.x - Math.floor(F.hw / 2) + F.hw / 2, F.headTop, F.dir < 0, null); continue; }
      const fn = pick(PS.R.looks.accessory, list[i]);
      if (typeof fn === 'function') callLook(fn, F, c);
    }
  }

  function drawItem(c, F) {
    const it = pick(PS.R.items, c.item);
    if (!it) return;
    const owner = PS.Packs.owner('items', c.item);
    if (owner && PS.Packs.blocked(owner)) return;
    if (F.kit && it.sprite) {
      const name = typeof it.sprite === 'function' ? call(owner, it.sprite, it, c, F) : it.sprite;
      if (typeof name === 'string' && F.kit.has(name)) { spr(F.kit, name, F.handR.x, F.handR.y, c.dir < 0, null); return; }
    }
    if (typeof it.draw === 'function') call(owner, it.draw, it, F.handR.x, F.handR.y, c.dir);
  }

  /**
   * Ganzkörper-Pose (Posen mit draw, plan/04 §6.2): sprite(c, S, F) → Frame (Pivot = Fußpunkt), dazu der Kopf aus
   * den Kern-Ebenen an head(c, F) → {x, y} (linke obere Ecke wie drawHead). false = Frame fehlt, die alte draw läuft.
   */
  function drawPoseSprite(S, c, F, def, owner) {
    const name = call(owner, def.sprite, def, c, S, F);
    if (typeof name !== 'string' || !F.kit.has(name)) return false;
    spr(F.kit, name, F.x, F.y, false, palOf(F.kit, F.pal, name));
    const h = typeof def.head === 'function' ? call(owner, def.head, def, c, F) : null;
    if (h && isNum(h.x) && isNum(h.y)) drawHeadSprites(F.kit, c, F.k, h.x, h.y, F.hw, F.hh, F.face, F.look, F.pal);
    return true;
  }

  /** Eine Figur zeichnen (Pipeline oben). (c.x, c.y) = Mitte der Füße. */
  function drawChar(S, c) {
    const name = Sim.poseName(c), def = Sim.poseDef(name);
    if (def.hidden) return;
    const owner = PS.Packs.owner('poses', name);
    const F = frames[depth] || (frames[depth] = newFrame());
    depth++;
    try {
      evaluate(F, S, c, name, def, owner);
      if (F.kit && !def.draw && !F.sitting && !NO_SHADOW[c.mode]) spr(F.kit, 'fig.schatten.' + F.b, F.x, F.y, false, null, 0.2);
      layers(S, c, 'unter', F);
      if (def.draw && F.kit && typeof def.sprite === 'function' && drawPoseSprite(S, c, F, def, owner)) {
        // Ganzkörper-Pose aus Frames (pose.<name>.<k>) plus Kopf
      } else if (def.draw) {
        call(owner, def.draw, def, S, c, F);
      } else if (F.kit) {
        drawLegsSprite(F);
        layers(S, c, 'beine', F);
        drawBodySprite(F);
        layers(S, c, 'koerper', F);
        drawArmSprite(F, F.armL, -1, false);
        drawArmSprite(F, F.armR, 1, false);
        layers(S, c, 'arme', F);
        if (c.item) drawItem(c, F);
        drawHeadSprites(F.kit, c, F.k, F.x - Math.floor(F.hw / 2), F.headTop, F.hw, F.hh, F.face, F.look, F.pal);
        drawAccessories(c, F);
        layers(S, c, 'kopf', F);
      } else {
        drawLegs(F);
        layers(S, c, 'beine', F);
        drawBody(F);
        layers(S, c, 'koerper', F);
        drawArm(F, F.bx - 2, F.armL, -1);
        drawArm(F, F.bx + F.bw, F.armR, 1);
        layers(S, c, 'arme', F);
        if (c.item) drawItem(c, F);
        drawHead(c, F.x - Math.floor(F.hw / 2), F.headTop, F.hw, F.hh, F.face, F.look);
        drawAccessories(c, F);
        layers(S, c, 'kopf', F);
      }
      if (def.overlay) call(owner, def.overlay, def, S, c, F);
      layers(S, c, 'ueber', F);
    } finally {
      depth--;
    }
  }

  /**
   * Unterarme und Hände vor dem Bauch noch einmal zeichnen, nachdem das Getragene gezeichnet ist (40-art.js): So
   * halten die Hände das Baby, statt dahinter zu verschwinden. Nichts bei Posen mit draw oder hidden.
   */
  function drawCarryArms(S, c) {
    const name = Sim.poseName(c), def = Sim.poseDef(name);
    if (def.hidden || def.draw) return;
    const F = frames[depth] || (frames[depth] = newFrame());
    depth++;
    try {
      evaluate(F, S, c, name, def, PS.Packs.owner('poses', name));
      if (F.kit) {
        if (F.armL === 2) drawArmSprite(F, 2, -1, true);
        if (F.armR === 2) drawArmSprite(F, 2, 1, true);
      } else {
        if (F.armL === 2) drawArm(F, F.bx - 2, 2, -1, true);
        if (F.armR === 2) drawArm(F, F.bx + F.bw, 2, 1, true);
      }
    } finally {
      depth--;
    }
  }

  /**
   * Trefferfläche einer Figur (Antippen, Tragen): box der Pose, sonst nach der Höhe der Lebensphase.
   * Unsichtbare Posen (hidden) liefern eine leere Fläche (x1 < x0), die nichts trifft.
   * @returns {{x0: number, x1: number, y0: number, y1: number}}
   */
  function charBox(c) {
    const name = Sim.poseName(c), def = Sim.poseDef(name), m = Sim.metricsOf(c);
    if (def.hidden) return { x0: c.x, x1: c.x - 1, y0: c.y, y1: c.y - 1 };
    if (def.box) {
      const b = call(PS.Packs.owner('poses', name), def.box, def, c, m);
      if (b && isNum(b.x0) && isNum(b.x1) && isNum(b.y0) && isNum(b.y1)) return b;
    }
    return { x0: c.x - 8, x1: c.x + 8, y0: c.y - m.h - 4, y1: c.y + 3 };
  }

  Object.assign(A, { drawChar, drawCarryArms, faceFor, drawHead, face, charBox, FIG_KEY, figMap, figRamp: rampFor, lashes, lashFrame,
    BEARDS, beardStyle, beardOf, beardFrame });
})(globalThis.PS = globalThis.PS || {});
