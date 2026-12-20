// Puppenstube – ein Bild zeichnen, ohne DOM: PS.Render.frame(g, S, view). Spur C (02 §4.4).
// g: 2D-Kontext im logischen Raster (Browser: kleine Zeichenfläche, Tests: Zähl-Kontext); view = { camX, viewW,
// H, extra, loc?, zoom?, zoomTop? }. In der Nahansicht ist die Welt 2×, die UI bleibt unverändert groß.
// Je Schicht PS.Z zeichnet erst der Kern, dann die Render-Hooks der Packs mit diesem z
// (dazwischenliegende z dazwischen; loc null = jeder Ort). Hooks laufen geschützt (Quarantäne) und bekommen
// view = { loc, L, camX, viewW, H, extra, night, dl, zoom } (geteilt, bei UI-Hooks Bildschirmmaße). Nähte: Himmel/Nacht und L.backdrop(Dyn) (D),
// PS.Art.drawObjects/drawActors (A), Partikel (26-partikel.js).
// Hintergrund-Cache: L.backdrop ist statisch (02 §4.12) und wird je Ort einmal offscreen gezeichnet, dann per
// drawImage ausgegeben. Vorher misst der Kern, ob das stimmt (zwei Zeitpunkte, Zähl-Kontexte); bewegt sich etwas,
// wird direkt gezeichnet (Bewegtes gehört in L.backdropDyn). Node hat keine Offscreen-Fläche: immer direkt, so
// bleiben die Zeichen-Hashes gültig. PS.Render.invalidate(prefix) verwirft Zwischengespeichertes.
// Nachtleuchten (Entscheidung 9): Typen mit glow(x, y, w, h, s, S, o) zeichnet der Kern nachts in einem einzigen
// Durchgang auf PS.Z.GLOW (nach der Nacht-Abdunklung, vor Getragenem), nur sichtbare Objekte des angezeigten Ortes.
// PS.Render.glow(S, view) ist dieser Durchgang; Packs erkennen ihn daran und lassen eigene Leucht-Schleifen weg.
// HD (plan/04 §5.3/§5.5, H1-B): Das Raster ist PS.RES-mal (2×) so fein wie die Welt. frame setzt die Welt-
// Transformation setTransform(RES, 0, 0, RES, −RES·camX, RES·extra), die UI setTransform(RES, …, 0, 0); alle Logik
// bleibt in logischen px. Offscreen-Caches (cached, sprite, Hintergrund) sind RES-fach groß und werden mit logischer
// Zielgröße ausgegeben. Orte mit backdropSprite ('ort.<id>' oder Funktion (S, L) → Name) zeichnen ihr Bild direkt
// (das dekodierte Bild ist der Cache, Themenfarben über eine Umfärbe-Variante); bis es da ist, wie bisher.
// Typen mit glowSprite (Name oder Funktion (o, S)) bekommen im Glanz-Durchgang ein Leucht-Bild.
(function (PS) {
  'use strict';

  // Zeichenschichten von hinten nach vorne (02 §4.4). UI zeichnet in Bildschirmkoordinaten.
  const Z = {
    SKY: 10, BACKDROP: 20, BACKDROP_DYN: 25, WALL_OBJ: 30, OBJECTS: 40, ACTORS: 50,
    WEATHER: 60, NIGHT: 70, GLOW: 75, HELD: 80, PARTICLES: 85, BUBBLES: 90, SELECT: 95, UI: 100,
  };
  PS.Z = Z;

  // Rand über dem Weltraster: so hoch kann die Ansicht auf schmalen Bildschirmen werden (V.extra)
  const TOP = PS.MAX_H - PS.H;
  // Rasterfaktor (PS.RES aus 44-sprites.js, lädt danach; gelesen erst beim Zeichnen)
  const res = () => PS.RES || 1;

  // Offscreen-Flächen: factory(w, h) → Canvas oder null (Node: null, kein Cache)
  function defaultFactory(w, h) {
    if (typeof document !== 'undefined' && document.createElement) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    return null;
  }
  let factory = defaultFactory, canCache = null;

  const store = Object.create(null);    // key → { canvas, ctx, w, h, sig }
  let lastS = null;

  /**
   * Zwischengespeichertes Bild: beim ersten Aufruf (oder neuem opts.sig) zeichnet drawFn(ctx, RES) mit PS.Art in
   * eine Offscreen-Fläche (w×h logisch, RES-fach groß; ctx steht auf setTransform(RES, …); A.g() = ctx, view =
   * opts.view). Ausgeben mit logischer Größe: g.drawImage(c, 0, 0, c.width, c.height, x, y, w, h).
   * @returns {object|null} Canvas für drawImage; null ohne Offscreen-Fläche (dann direkt zeichnen)
   */
  function cached(key, w, h, drawFn, opts) {
    const sig = opts && opts.sig !== undefined ? opts.sig : null;
    let e = store[key];
    if (e && e.w === w && e.h === h && e.sig === sig) return e.canvas;
    if (!e || e.w !== w || e.h !== h) {
      const k = res();
      const cv = factory(Math.ceil(w * k), Math.ceil(h * k));
      const ctx = cv && cv.getContext ? cv.getContext('2d') : null;
      if (!ctx) return null;
      e = store[key] = { canvas: cv, ctx, w, h, sig: null };
    }
    const A = PS.Art, g0 = A.g(), v0 = A.view();
    const ctx = e.ctx, k = res();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, e.canvas.width, e.canvas.height);
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    e.sig = sig;
    try {
      A.begin(ctx, (opts && opts.view) || { camX: 0, viewW: w, H: h, extra: 0 });
      drawFn(ctx, k);
    } catch (err) {
      delete store[key];
      throw err;
    } finally {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      A.begin(g0, v0);
    }
    return e.canvas;
  }

  /** Zwischengespeichertes verwerfen: Schlüssel mit diesem Anfang ('backdrop:<ort>', 'sprite:…'), ohne alle. */
  function invalidate(prefix) {
    for (const k of Object.keys(store)) if (prefix == null || k.indexOf(prefix) === 0) delete store[k];
    // Hintergründe: auch die Messung „statisch?“ wiederholen
    for (const id of Object.keys(statics)) if (prefix == null || ('backdrop:' + id).indexOf(prefix) === 0) delete statics[id];
  }

  const sprites = Object.create(null);
  /**
   * Unbewegtes Bild (02 §4.4): drawFn(x, y) einmal offscreen zeichnen, danach drawImage (Node: jedes Mal direkt).
   * @returns {{key, w, h, draw(x, y)}}
   */
  function sprite(key, w, h, drawFn) {
    let s = sprites[key];
    if (s) return s;
    const paint = () => drawFn(0, 0);
    s = sprites[key] = {
      key, w, h,
      draw(x, y) {
        const c = cached('sprite:' + key, w, h, paint);
        if (c) PS.Art.g().drawImage(c, 0, 0, c.width, c.height, Math.round(x), Math.round(y), w, h);
        else drawFn(x, y);
      },
    };
    return s;
  }

  // Hintergrund eines Ortes
  const statics = Object.create(null);   // Orts-Id → true (statisch) | false (bewegt)
  const bview = { loc: null, L: null, camX: 0, viewW: 0, H: PS.MAX_H, extra: TOP, night: false, dl: 1 };

  function fillBView(L) {
    bview.loc = L.id;
    bview.L = L;
    bview.camX = 0;
    bview.viewW = L.width;
    return bview;
  }

  // Theme-Stand (PS.Theme.version, falls vorhanden): ändert er sich, wird neu gezeichnet
  function themeSig() {
    const T = PS.Theme;
    return T && typeof T.version === 'function' ? T.version() : 0;
  }

  /** Ist der Hintergrund eines Ortes statisch (unabhängig von S.time/S.clock)? Einmal je Ort gemessen. */
  function backdropStatic(S, L) {
    if (!L || typeof L.backdrop !== 'function') return true;
    const known = statics[L.id];
    if (known !== undefined) return known;
    const D = PS.Debug;
    if (!D || !D.countingContext) return (statics[L.id] = true);
    const A = PS.Art, g0 = A.g(), v0 = A.view();
    const t0 = S.time, c0 = S.clock;
    const logs = [];
    try {
      for (const [dt, dc] of [[0, 0], [7.37, 0.43]]) {
        S.time = t0 + dt;
        S.clock = (c0 + dc) % 1;
        const cc = D.countingContext({ log: true });
        A.begin(cc, fillBView(L));
        cc.setTransform(1, 0, 0, 1, 0, TOP);
        L.backdrop(A, S, bview);
        logs.push(cc.log.join('\n'));
      }
    } finally {
      S.time = t0;
      S.clock = c0;
      A.begin(g0, v0);
    }
    return (statics[L.id] = logs[0] === logs[1]);
  }

  // mode: 'auto' (Cache nur für statische Hintergründe), 'force' (immer), 'off' (nie)
  const cache = { mode: 'auto' };

  function backdropCanvas(S, L) {
    if (canCache === null) canCache = !!factory(1, 1);
    if (cache.mode === 'off' || !canCache) return null;
    if (cache.mode !== 'force' && !backdropStatic(S, L)) return null;
    return cached('backdrop:' + L.id, L.width, PS.MAX_H, (ctx, k) => {
      ctx.setTransform(k, 0, 0, k, 0, k * TOP);
      L.backdrop(PS.Art, S, bview);
    }, { sig: themeSig() + ':' + L.width, view: fillBView(L) });
  }

  // Render-Hooks der Packs (PS.R.render), stabil nach z sortiert, zwischengespeichert
  const EMPTY = [];
  let hooks = EMPTY, hookOwner = EMPTY, hooksSrc = null, hooksN = -1;
  function hookList() {
    const src = PS.R && PS.R.render;
    if (!src || !src.length) return EMPTY;
    if (src !== hooksSrc || src.length !== hooksN) {
      hooksSrc = src;
      hooksN = src.length;
      const idx = src.map((h, i) => i);
      idx.sort((a, b) => src[a].z - src[b].z || a - b);
      hooks = idx.map((i) => src[i]);
      hookOwner = hooks.map((h) => (PS.Packs && PS.Packs.owner('render', h.id)) || null);
    }
    return hooks;
  }

  // geteilte Ansicht für Hooks und Orts-Zeichner (keine Allokation je Bild)
  const hv = { loc: null, L: null, camX: 0, viewW: 0, H: PS.H, extra: 0, night: false, dl: 1, zoom: 1, fullExtra: 0 };
  const uv = { loc: null, L: null, camX: 0, viewW: 0, H: PS.H, extra: 0, night: false, dl: 1, zoom: 1 };
  let hi = 0, hmax = Infinity;

  // Hooks bis z < upto (strict) bzw. z ≤ upto zeichnen
  function flush(S, upto, inclusive, screenView) {
    const list = hooks;
    while (hi < list.length) {
      const h = list[hi];
      if (h.z > hmax || (inclusive ? h.z > upto : h.z >= upto)) return;
      const owner = hookOwner[hi];
      hi++;
      if (h.loc != null && h.loc !== hv.loc) continue;
      if (owner && PS.Packs.blocked(owner)) continue;
      const g = PS.Art.g();
      try { h.draw(PS.Art, S, screenView || hv); } catch (err) { PS.Packs.fail(owner, err, 'render.' + h.id); }
      g.globalAlpha = 1;
      if (g.globalCompositeOperation && g.globalCompositeOperation !== 'source-over') g.globalCompositeOperation = 'source-over';
    }
  }

  // Nachtleuchten: Typ-Feld glow(x, y, w, h, s, S, o), this = Typ. Nur nachts (view.night), nur Objekte im
  // angezeigten Ort, die nicht getragen werden und ins Bild ragen. Fehler zählen für das Pack des Typs (Quarantäne).
  let glowSrc = null, glowN = -1, glowAny = false;
  function hasGlow(T) {
    const n = Object.keys(T).length;
    if (T !== glowSrc || n !== glowN) {
      glowSrc = T;
      glowN = n;
      glowAny = false;
      for (const k in T) if (T[k] && (typeof T[k].glow === 'function' || T[k].glowSprite != null)) { glowAny = true; break; }
    }
    return glowAny;
  }
  const GLOW_OPT = { alpha: 1 };
  /**
   * Glanz-Durchgang (PS.Z.GLOW) für view = { loc, camX, viewW, night }; ohne view die Ansicht des laufenden Bildes.
   * @returns {number} Anzahl gezeichneter Objekte
   */
  function glow(S, view) {
    const v = view || hv;
    const T = PS.R && PS.R.types;
    if (!S || !T || !v.night || !hasGlow(T)) return 0;
    const g = PS.Art.g();
    const loc = v.loc || PS.Loc.home, x0 = v.camX, x1 = v.camX + v.viewW;
    const vis = PS.Loc.visibleIn;
    let n = 0;
    const objs = S.objects;
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i], t = T[o.type];
      if (!t || (typeof t.glow !== 'function' && t.glowSprite == null) || o.held) continue;
      if (vis ? !vis(o, loc, S) : (o.loc || PS.Loc.home) !== loc) continue;
      const L = PS.Loc.of ? PS.Loc.of(o) : PS.Loc.get(loc);
      const r = L.objRect(o);
      if (r.x + r.w < x0 || r.x > x1) continue;
      const owner = PS.Packs.owner('types', o.type);
      if (owner && PS.Packs.blocked(owner)) continue;
      try {
        if (t.glowSprite != null) {
          const name = typeof t.glowSprite === 'function' ? t.glowSprite.call(t, o, S) : t.glowSprite;
          if (typeof name === 'string' && name && PS.Sprites && PS.Sprites.drawable(name)) PS.Sprites.draw(g, name, r.x, r.y + t.h, GLOW_OPT);
        }
        if (typeof t.glow === 'function') t.glow(Math.round(r.x), Math.round(r.y), t.w, t.h, o.state, S, o);
        n++;
      } catch (err) { PS.Packs.fail(owner, err, 'glow'); }
      g.globalAlpha = 1;
      if (g.globalCompositeOperation && g.globalCompositeOperation !== 'source-over') g.globalCompositeOperation = 'source-over';
    }
    return n;
  }

  // ---------------------------------------------------------------------------
  // Ortsbild (plan/04 §7): L.backdropSprite ('ort.<id>' oder Funktion (S, L) → Name). Themenfarben (02 §4.13):
  // Schlüsselrampen → Rampen der geltenden Themenfarbe, als Umfärbe-Variante je Ort (bzw. Typ) und Stand.
  // Schlüssel je Themenfläche (hd-int, plan/04 §3.3): die Rampen aus tools/pixel (RAMPS.grass/green/leaf/soil/roof),
  // KEY (= PS.Sprites.ramp der Kernfarbe) und rampFrom der Kernfarbe; alle fünf Töne folgen der Jahreszeit.
  // Ziel: [Schatten, Dunkel, Mitte, Hell, Licht] aus den Themenfarben (gras/grasDunkel/grasHell bzw. laub/…),
  // fehlende Töne aus PS.Sprites.ramp(Mitte). Ein Test hält die Tabellen gleich mit tools/pixel/lib.mjs (RAMPS).
  const PIXEL_RAMPS = {
    grass: ['#2f6a45', '#5aa845', '#7cc95a', '#9fdc7a', '#d2f29a'],
    green: ['#2c6648', '#459458', '#6cc46a', '#9ee08a', '#d6f6b4'],
    leaf: ['#24553e', '#3f8a48', '#5aa845', '#7cc95a', '#b4e68a'],
    soil: ['#4a2c2c', '#6e4630', '#8b5a3c', '#ad7a52', '#cf9e72'],
    roof: ['#7a2a3a', '#b23e3a', '#d9544d', '#ea7a6c', '#f7aa92'],
  };
  // [Themenschlüssel, Kernfarbe, Dunkel-Schlüssel, Hell-Schlüssel, Werkzeug-Rampen]; laub vor gras: Töne, die in
  // RAMPS.leaf und RAMPS.grass zugleich vorkommen (#5aa845, #7cc95a), folgen dem Gras (größere Fläche)
  const THEME_RAMPS = [
    ['laub', 'green', 'laubDunkel', 'laubHell', ['leaf', 'green']],
    ['gras', 'grass', 'grasDunkel', 'grasHell', ['grass']],
    ['boden', 'soil', null, null, ['soil']],
    ['dach', 'roof', null, null, ['roof']],
    ['himmelUnten', 'skyDayBot', null, null, []],
  ];
  const palCache = Object.create(null);
  let palSig = null, themeMap = null;
  // Zielrampe für eine Schlüsselrampe src: Mitte = Themenfarbe, Dunkel/Hell = Themen-Töne (sonst der Ton der Quelle,
  // solange die Mitte gleich bleibt, sonst aus PS.Sprites.ramp); die Außentöne folgen ihren Nachbarn. So bleibt ein
  // Blatt in den Grundfarben genau wie gemalt (Sommer), und jede Jahreszeit färbt alle fünf Töne.
  function rampTo(Sp, src, base, mid, dark, light, into) {
    const same = mid.toLowerCase() === base.toLowerCase(), r = Sp.ramp(mid);
    const t1 = dark || (same ? src[1] : r[1]), t3 = light || (same ? src[3] : r[3]);
    const t0 = t1.toLowerCase() === src[1].toLowerCase() ? src[0] : Sp.ramp(t1)[1];
    const t4 = t3.toLowerCase() === src[3].toLowerCase() ? src[4] : Sp.ramp(t3)[3];
    const to = [t0, t1, mid, t3, t4];
    // auch gleichbleibende Töne eintragen: so überschreibt Gras (später) geteilte Laub-Töne; PS.Sprites.recolor
    // lässt Einträge ohne Änderung ohnehin weg
    for (let i = 0; i < 5; i++) into[src[i].toLowerCase()] = to[i];
    return into;
  }
  function themeMapNow() {
    const T = PS.Theme, Sp = PS.Sprites;
    const map = {};
    for (const [key, c, dk, hk, tools] of THEME_RAMPS) {
      const base = PS.C[c], col = T.get(key, null), dark = dk ? T.get(dk, null) : null, light = hk ? T.get(hk, null) : null;
      if (!base || (!col && !dark && !light)) continue;
      const mid = col || base;
      for (const tn of tools) rampTo(Sp, PIXEL_RAMPS[tn], base, mid, dark, light, map);
      rampTo(Sp, Sp.ramp(base), base, mid, dark, light, map);                    // KEY (makeRamp der Kernfarbe)
      if (Sp.rampFrom) rampTo(Sp, Sp.rampFrom(base), base, mid, dark, light, map);   // rampFrom-Schlüssel (§3.1)
    }
    for (const k in map) if (map[k].toLowerCase() !== k) return map;
    return null;
  }
  /**
   * Umfärbe-Schlüssel für die Themenfarben: name = Frame-Präfix (Ortsbild 'ort.<id>', Typ '<typeId>'); null ohne
   * Änderung (Grundfarben). Je Stand der Themenfarben einmal gebaut (Cache), nie im Frame neu.
   */
  function themePal(name) {
    const T = PS.Theme, Sp = PS.Sprites;
    if (!T || !Sp) return null;
    const sig = themeSig() + '|' + (PS.Packs && PS.Packs.activated ? PS.Packs.activated() : '') + '|' + (PS.ArtData ? PS.ArtData.version() : 0);
    if (sig !== palSig) { palSig = sig; themeMap = themeMapNow(); for (const k in palCache) delete palCache[k]; }
    if (name in palCache) return palCache[name];
    return (palCache[name] = themeMap ? Sp.recolor(name, themeMap) : null);
  }

  const BD_OPT = { anchor: 'oben', pal: null, alpha: null, flip: false };
  // Name des Ortsbilds, wenn es zeichenbar ist (sonst null; eine fehlende Seite wird nachgeladen)
  function backdropName(S, L) {
    const bs = L.backdropSprite, Sp = PS.Sprites;
    if (bs == null || !Sp) return null;
    let name = bs;
    if (typeof bs === 'function') {
      try { name = bs.call(L, S, L); } catch (err) { PS.Packs.fail(PS.Packs.owner('locations', L.id), err, 'backdropSprite'); return null; }
    }
    return typeof name === 'string' && Sp.drawable(name) ? name : null;
  }
  // Einblenden (0,3 s) eines gerade erst dekodierten Ortsbilds; von Anfang an da: 1
  function backdropFade(name) {
    const t = PS.Sprites.readySince(name);
    if (t == null || t === -Infinity) return 1;
    return Math.max(0, Math.min(1, (PS.Sprites.now() - t) / 300));
  }
  function drawBackdropSprite(g, L, name, camX, viewW, alpha) {
    const Sp = PS.Sprites, k = res();
    BD_OPT.pal = themePal(name);
    BD_OPT.alpha = alpha < 1 ? alpha : null;
    Sp.draw(g, name, 0, -TOP, BD_OPT);
    // schmaler Ort (mittig): Ränder mit der äußersten Spalte füllen
    const sz = Sp.size(name);
    if (camX < 0) Sp.part(g, name, 0, 0, 1, sz.h, camX, -TOP, -camX, sz.h / k, BD_OPT.pal);
    const re = camX + viewW;
    if (re > L.width) Sp.part(g, name, sz.w - 1, 0, 1, sz.h, L.width, -TOP, re - L.width, sz.h / k, BD_OPT.pal);
  }

  /** Ein Bild zeichnen. opts.maxZ: nur Schichten bis einschließlich dieser (Prüfstand: ohne UI). */
  function frame(g, S, view, opts) {
    const A = PS.Art;
    const maxZ = opts && opts.maxZ != null ? opts.maxZ : Infinity;
    if (S !== lastS) { lastS = S; for (const k of Object.keys(store)) if (k.indexOf('backdrop:') === 0) delete store[k]; }
    const camX = Math.round(view.camX);
    const zoom = view.zoom === 2 || view.zoom === 1.5 ? view.zoom : 1;
    const loc = view.loc || PS.Loc.home;
    const L = PS.Loc.get(loc) || PS.Loc.get();
    const dl = PS.Sim.daylight(S.clock);
    hv.loc = L.id === loc ? loc : L.id;
    hv.L = L;
    hv.camX = camX;
    hv.zoom = zoom;
    hv.fullExtra = view.extra || 0;
    hv.viewW = Math.ceil(view.viewW / zoom);
    hv.H = Math.ceil(view.H / zoom);
    hv.extra = zoom > 1 ? -(Number.isFinite(view.zoomTop) ? Math.round(view.zoomTop) : 0) : hv.fullExtra;
    hv.dl = dl;
    hv.night = dl < 0.5;
    hookList();
    hi = 0;
    hmax = maxZ;

    A.begin(g, hv);
    const k = res();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, view.viewW * k, view.H * k);
    g.imageSmoothingEnabled = false;
    const wk = k * zoom;
    g.setTransform(wk, 0, 0, wk, -wk * camX, wk * hv.extra);

    if (maxZ >= Z.SKY) {
      flush(S, Z.SKY, false);
      if (L.sky !== false) A.drawSky(S, camX, hv.viewW);
      else A.R(camX, -hv.extra, hv.viewW, hv.H, L.bg || PS.C.slabDark);   // Ort ohne Himmel: fester Grund
      flush(S, Z.SKY, true);
    }
    if (maxZ >= Z.BACKDROP && (L.backdrop || L.backdropSprite != null)) {
      flush(S, Z.BACKDROP, false);
      const bd = L.backdropSprite != null ? backdropName(S, L) : null;
      const fade = bd ? backdropFade(bd) : 0;
      if (fade < 1) {
        // ohne (fertiges) Ortsbild wie bisher: Hintergrund-Funktion bzw. ihr Cache, sonst Bodenfläche in L.bg
        const c = L.backdrop ? backdropCanvas(S, L) : null;
        if (c) {
          g.drawImage(c, 0, 0, c.width, c.height, 0, -TOP, L.width, PS.MAX_H);
          // schmaler Ort (mittig): Ränder mit der äußersten Spalte des Hintergrunds füllen statt dunkel lassen
          if (camX < 0) g.drawImage(c, 0, 0, k, c.height, camX, -TOP, -camX, PS.MAX_H);
          const re = camX + hv.viewW;
          if (re > L.width) g.drawImage(c, c.width - k, 0, k, c.height, L.width, -TOP, re - L.width, PS.MAX_H);
        } else if (L.backdrop) L.backdrop(A, S, hv);
        else {
          const fy = L.levels && L.levels[0] ? L.levels[0].floorY : PS.H;
          A.R(camX, fy, hv.viewW, PS.H - fy, L.bg || PS.C.slabDark);
        }
      }
      if (bd) drawBackdropSprite(g, L, bd, camX, hv.viewW, fade);
      flush(S, Z.BACKDROP, true);
    }
    if (maxZ >= Z.BACKDROP_DYN) {
      flush(S, Z.BACKDROP_DYN, false);
      if (typeof L.backdropDyn === 'function') L.backdropDyn(A, S, hv);
      flush(S, Z.BACKDROP_DYN, true);
    }
    // Wandsachen zuerst, dann Figuren hinter ihrem Objekt (Wanne), dann die Möbel
    if (maxZ >= Z.WALL_OBJ) {
      flush(S, Z.WALL_OBJ, false);
      A.drawObjects(S, hv, Z.WALL_OBJ);
      flush(S, Z.WALL_OBJ, true);
    }
    if (maxZ >= Z.OBJECTS) {
      flush(S, Z.OBJECTS, false);
      A.drawActors(S, hv, Z.OBJECTS);
      A.drawObjects(S, hv, Z.OBJECTS);
      flush(S, Z.OBJECTS, true);
    }
    // Tiere, dann Figuren; Getragenes erst nach der Nacht
    if (maxZ >= Z.ACTORS) {
      flush(S, Z.ACTORS, false);
      A.drawActors(S, hv, Z.ACTORS);
      flush(S, Z.ACTORS, true);
    }
    if (maxZ >= Z.NIGHT) {
      flush(S, Z.NIGHT, false);
      if (typeof L.night === 'function') {
        if (dl < 1) L.night(A, S, hv, 1 - dl);
      } else A.drawNight(S, camX, hv.viewW);
      flush(S, Z.NIGHT, true);
    }
    if (maxZ >= Z.GLOW) {
      flush(S, Z.GLOW, false);
      glow(S, hv);
      flush(S, Z.GLOW, true);
    }
    if (maxZ >= Z.HELD) {
      flush(S, Z.HELD, false);
      A.drawObjects(S, hv, Z.HELD);
      A.drawActors(S, hv, Z.HELD);
      flush(S, Z.HELD, true);
    }
    if (maxZ >= Z.PARTICLES) {
      flush(S, Z.PARTICLES, false);
      A.drawParticles(S, hv);
      flush(S, Z.PARTICLES, true);
    }
    if (maxZ >= Z.BUBBLES) {
      flush(S, Z.BUBBLES, false);
      const chars = S.chars;
      for (let i = 0; i < chars.length; i++) A.drawBubble(S, chars[i]);
      flush(S, Z.BUBBLES, true);
    }
    if (maxZ >= Z.SELECT) {
      flush(S, Z.SELECT, false);
      const sel = S.selectedId ? PS.Sim.findChar(S, S.selectedId) : null;
      if (sel) A.drawSelect(S, sel);   // unsichtbare Posen (hidden) bekommen keine Auswahlmarkierung
      flush(S, Z.SELECT, true);
    }
    flush(S, Z.UI, false);

    // Oberfläche (Bildschirmkoordinaten); Hooks ab PS.Z.UI ebenfalls in Bildschirmkoordinaten
    if (maxZ >= Z.UI) {
      g.setTransform(k, 0, 0, k, 0, 0);
      // UI-Hooks behalten unabhängig von der Weltkamera Breite/Höhe der Bedienoberfläche.
      Object.assign(uv, hv, { viewW: view.viewW, H: view.H, extra: view.extra || 0 });
      A.begin(g, uv);
      flush(S, Infinity, true, uv);
      PS.UI.draw(g, S, view);
      // Was der Finger trägt, liegt über Ortsleiste und Knöpfen (QA hd-1: sonst sieht das Kind nicht, wen es trägt).
      // Es wurde in HELD schon gezeichnet; hier nur noch einmal obenauf, in Weltkoordinaten.
      const car = PS.UI.carried ? PS.UI.carried() : null;
      if (car && A.drawCarried) {
        g.setTransform(wk, 0, 0, wk, -wk * camX, wk * hv.extra);
        A.begin(g, hv);
        A.drawCarried(S, hv, car);
        g.setTransform(k, 0, 0, k, 0, 0);
        A.begin(g, view);
      }
    }
  }

  /** Offscreen-Flächen-Erzeuger setzen (Tests: Zähl-Kontexte), null = Standard. */
  function setFactory(fn) {
    factory = fn || defaultFactory;
    canCache = null;
    invalidate();
  }

  // Neue Jahreszeit: zwischengespeicherte Hintergründe neu zeichnen (Packs müssen das nicht mehr selbst tun)
  if (PS.on) PS.on('seasonChange', () => invalidate('backdrop:'));

  PS.Render = {
    frame, Z, cached, sprite, invalidate, backdropStatic, setFactory, cache, glow,
    TOP,
    /** Themenfarben-Umfärbung für einen Frame-Präfix (Ortsbild oder Typ, plan/04 §5.6/§7); null = Grundfarben */
    themePal, PIXEL_RAMPS,
    /** Anzahl Einträge im Cache (für Tests) */
    cacheSize: () => Object.keys(store).length,
  };
})(globalThis.PS = globalThis.PS || {});
