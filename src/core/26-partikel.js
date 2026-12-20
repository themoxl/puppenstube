// Puppenstube – Partikel: erzeugen, bewegen, zeichnen (PS.Sim.puff, updateParticles, PS.Art.drawParticles).
// Spur C (02 §4.17). Je puff ≤ 12, insgesamt ≤ PS.LIMITS.particles über alle Orte (älteste gehen zuerst), je
// Partikel ≤ 3 Rechtecke. Unbekannte Arten aus PS.R.particles (Fehler → Quarantäne). p.loc (fehlt = home): nur
// der angezeigte Ort wird gezeichnet, ein Ort ohne Zuschauer bekommt keine. Ohne Allokation: Aufräumen an Ort und
// Stelle, tote Partikel kommen in einen Vorrat. Sparmodus (kern.sparmodus): jedes zweite entfällt, der Zufall
// wird trotzdem gezogen (Simulation bleibt gleich).
// HD (plan/04 §5.7, H1-B): Gibt es das Bild, zeichnet ein Kernpartikel ein Sprite (heart/note/star/flower/zzz über
// icon.<name>, sparkle p.sparkle.0–2 nach Lebenszeit, apple/leaf/letter p.<name>, toy/paint p.<name>.0–3), sonst
// wie bisher. bubble, steam, sand bleiben Code (Halbpixel R2). Pack-Partikel: Funktion (A, p, x, y) wie bisher
// oder ein Frame-Name bzw. frameTag (PS.R.particles[kind] = 'p.x:tropfen'), mittig auf dem Partikel.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const Sim = (PS.Sim = PS.Sim || {});

  const PER_PUFF = 12;
  const POOL_MAX = 240;
  const pool = [];
  const NO_OPTS = {};
  const PAINT = [C.red, C.blue, C.yellow, C.green];
  const TOY = [C.red, C.yellow, C.blue, C.green];

  const spar = () => !!(PS.Settings && PS.Settings.get('kern', 'sparmodus') === true);

  /**
   * Partikel erzeugen: puff(S, loc, kind, x, y, n, opts), loc null = home. Alte Form puff(S, kind, x, y, n, opts)
   * gilt weiter (drittes Argument eine Zahl). @param {{spread?, vx?, vy?, life?, color?, g?, floor?}} [opts]
   */
  function puff(S, loc, kind, x, y, n, opts) {
    if (typeof kind === 'number') { opts = n; n = y; y = x; x = kind; kind = loc; loc = null; }
    // ohne Ort (alte Form): der Ort, den der Kern gerade rechnet (isVisible(S, null), still bei grober Simulation)
    if (Sim.isVisible && !Sim.isVisible(S, loc)) return;
    opts = opts || NO_OPTS;
    n = n || 1;
    if (n > PER_PUFF) n = PER_PUFF;
    const thin = spar();
    const list = S.particles;
    const sp = opts.spread || 3;
    for (let i = 0; i < n; i++) {
      // Reihenfolge der Zufallsaufrufe wie im Objekt-Literal der v0.1 (Zustands-Hash)
      const px = x + U.rand(-sp, sp);
      const vx = opts.vx != null ? opts.vx + U.rand(-4, 4) : U.rand(-10, 10);
      const vy = opts.vy != null ? opts.vy + U.rand(-4, 4) : U.rand(-28, -14);
      const life = opts.life || U.rand(1.2, 1.8);
      const seed = U.random();
      if (thin && i % 2 === 1) continue;
      const p = pool.length ? pool.pop() : {};
      p.kind = kind; p.x = px; p.y = y; p.vx = vx; p.vy = vy; p.t = 0; p.life = life;
      p.color = opts.color || null; p.g = opts.g || 0; p.floor = opts.floor || null; p.seed = seed;
      if (loc != null) p.loc = loc;
      else if ('loc' in p) delete p.loc;
      list.push(p);
    }
    // höchstens PS.LIMITS.particles gleichzeitig (über alle Orte); die ältesten gehen zuerst
    const max = PS.LIMITS.particles;
    const over = list.length - max;
    if (over > 0) {
      for (let i = 0; i < over; i++) if (pool.length < POOL_MAX) pool.push(list[i]);
      for (let i = over; i < list.length; i++) list[i - over] = list[i];
      list.length = max;
    }
  }

  // Bewegen und Aufräumen an Ort und Stelle (keine neue Liste, keine Closures)
  function updateParticles(S, dt) {
    const list = S.particles;
    let j = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      p.t += dt;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.floor != null && p.y > p.floor) { p.y = p.floor; p.vy *= -0.35; p.vx *= 0.6; }
      if (p.t < p.life) list[j++] = p;
      else if (pool.length < POOL_MAX) pool.push(p);
    }
    list.length = j;
  }

  // Partikel zeichnen (Naht: PS.Render.frame, Schicht PS.Z.PARTICLES)
  const owners = {};
  const OPT_P = { anchor: 'mitte' };
  // Sprite-Partikel: Frame oder frameTag (nach p.t), mittig auf (x, y) im Halbpixel-Raster; false = kein Bild
  function sprite(name, p, g) {
    const Sp = PS.Sprites;
    if (!Sp) return false;
    const n = Sp.anim(name, p.t);
    return Sp.drawable(n) && Sp.draw(g, n, Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2, OPT_P);
  }
  function packParticle(A, p, x, y) {
    const f = PS.R && PS.R.particles ? PS.R.particles[p.kind] : null;
    if (typeof f === 'string') { if (!sprite(f, p, A.g()) && PS.Sprites && !PS.Sprites.has(f)) A.P(x, y, '#ffffff'); return; }
    if (typeof f !== 'function') { A.P(x, y, '#ffffff'); return; }
    let owner = owners[p.kind];
    if (owner === undefined) owner = owners[p.kind] = (PS.Packs && PS.Packs.owner('particles', p.kind)) || null;
    if (owner && PS.Packs.blocked(owner)) return;
    try { f(A, p, x, y); } catch (err) { PS.Packs.fail(owner, err, 'particles.' + p.kind); }
  }

  /** Alle Partikel des angezeigten Ortes (view.loc, sonst home) zeichnen. */
  function drawParticles(S, view) {
    const A = PS.Art, g = A.g(), R = A.R, P = A.P, R2 = A.R2, icon = A.icon;   // 40-art.js lädt später
    const Sp = PS.Sprites;
    const home = PS.Loc ? PS.Loc.home : null;
    const vloc = (view && view.loc) || home;
    const list = S.particles;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if ((p.loc || home) !== vloc) continue;
      const a = 1 - Math.max(0, (p.t - p.life * 0.6) / (p.life * 0.4));
      g.globalAlpha = U.clamp(a, 0, 1);
      const x = Math.round(p.x), y = Math.round(p.y);
      const hx = Math.round(p.x * 2) / 2, hy = Math.round(p.y * 2) / 2;
      // Kern-Bilder (p.<name>[.<n>]), falls vorhanden
      const fr = Sp ? coreFrame(p) : null;
      if (fr && Sp.drawable(fr)) { Sp.draw(g, fr, hx, hy, OPT_P); continue; }
      switch (p.kind) {
        case 'heart': icon('heart', x - 3, y - 3); break;
        case 'note': icon('note', x - 3, y - 3); break;
        case 'star': icon('star', x - 3, y - 3); break;
        case 'flower': icon('flower', x - 3, y - 3); break;
        case 'zzz': icon('zzz', x, y); break;
        case 'sparkle': {
          const col = p.color || '#fff6a0';
          P(x, y - 1, col); P(x - 1, y, col); P(x, y, '#ffffff'); P(x + 1, y, col); P(x, y + 1, col);
          break;
        }
        case 'bubble': R2(hx, hy, 2, 2, '#ffffff'); R2(hx, hy, 1, 1, '#cfefff'); break;
        case 'steam': g.globalAlpha *= 0.6; R2(hx, hy, 3, 2, '#ffffff'); break;
        case 'sand': R2(hx, hy, 1, 1, '#e8c77f'); break;
        case 'paint': P(x, y, PAINT[Math.floor(p.seed * 4)]); break;
        case 'leaf': R(x, y, 2, 1, p.seed > 0.5 ? C.green : C.grassDark); break;
        case 'apple': R(x - 1, y - 2, 3, 3, C.red); P(x, y - 3, C.green); break;
        case 'toy': R(x - 1, y - 1, 3, 3, TOY[Math.floor(p.seed * 4)]); break;
        case 'letter': R(x - 3, y - 2, 7, 5, C.white); R(x - 3, y - 2, 7, 1, C.greyDark); P(x, y, C.red); break;
        default: packParticle(A, p, x, y);
      }
    }
    g.globalAlpha = 1;
  }

  // Bildname eines Kernpartikels (null: Code bzw. Symbol über A.icon, das selbst icon.<name> nimmt)
  const SPARK = ['p.sparkle.0', 'p.sparkle.1', 'p.sparkle.2'];
  const TOYS = ['p.toy.0', 'p.toy.1', 'p.toy.2', 'p.toy.3'], PAINTS = ['p.paint.0', 'p.paint.1', 'p.paint.2', 'p.paint.3'];
  function coreFrame(p) {
    switch (p.kind) {
      case 'sparkle': return SPARK[Math.min(2, Math.max(0, Math.floor((p.t / (p.life || 1)) * 3)))];
      case 'apple': return 'p.apple';
      case 'leaf': return 'p.leaf';
      case 'letter': return 'p.letter';
      case 'toy': return TOYS[Math.floor(p.seed * 4) & 3];
      case 'paint': return PAINTS[Math.floor(p.seed * 4) & 3];
      default: return null;
    }
  }

  /** Kernarten, die drawParticles selbst zeichnet (für Prüfungen) */
  const CORE_KINDS = ['heart', 'note', 'star', 'flower', 'zzz', 'sparkle', 'bubble', 'steam', 'sand', 'paint',
    'leaf', 'apple', 'toy', 'letter'];

  Sim.puff = puff;
  Sim.updateParticles = updateParticles;
  Sim.PARTICLE_KINDS = CORE_KINDS;
  (PS.Art = PS.Art || {}).drawParticles = drawParticles;
})(globalThis.PS = globalThis.PS || {});
