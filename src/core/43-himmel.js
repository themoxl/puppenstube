// Puppenstube – Himmel und Nacht je Ort (PS.Art.drawSky, PS.Art.drawNight), Themenfarben (PS.Theme). Spur D.
// Einträge dieser Datei aus 02 §4.12/§4.13/§4.17: PS.Art.drawSky, drawNight; PS.Theme.KEYS, set, clear, get, colors.
//
// drawSky(S, camX, viewW, L?) / drawNight(S, camX, viewW, L?): ohne L der Ort der aktuellen Ansicht (view.loc,
// sonst PS.Loc.home). Ein Ort mit sky: false hat keinen Himmel. night(A, S, view, dark) eines Ortes ersetzt die
// Standard-Nacht: draußen abgedunkelt (Orte mit Himmel oder outdoor), Zimmer ohne Licht dunkel, mit Licht warm.
// Himmelsfarben: Themenfarben himmelOben/himmelUnten für den Tag, danach der Filter skyColors ({top, bot, dl}).
// HD (plan/04 §5.5, H1-B): Gibt es die Kern-Himmelsbilder (sky.sonne, src/core-art), zeichnet der Himmel fein:
// 28 Halbpixel-Bänder (R2, optional sky.dither je Übergang), Sterne P2 (sky.stern.<n>, falls vorhanden), Sonne,
// Mond und Wolken als Sprites (sky.sonne, sky.mond, sky.wolke.<n>[.nacht]); Bewegung bleibt Code. Ohne diese
// Bilder genau wie bisher (Rechtecke im logischen Raster).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, R2 = A.R2, P2 = A.P2;      // aus 40-art.js

  // Ort zum Zeichnen: angegeben, sonst der der aktuellen Ansicht, sonst das Zuhause
  function locFor(L) {
    if (L) return L;
    const v = A.view();
    return PS.Loc.get(v && v.loc) || PS.Loc.get();
  }

  // ---------------------------------------------------------------------------
  // Himmel: Farbverlauf, Sterne, Sonne und Mond, Wolken
  function skyColors(S, L) {
    const dl = PS.Sim.daylight(S.clock);
    const c = S.clock;
    // Dämmerung (Abend 0.70–0.75, Morgen 0.95–1.0) färbt warm
    const dusk = c > 0.68 && c < 0.78 ? 1 - Math.abs(c - 0.73) / 0.05 : c > 0.93 ? 1 - Math.abs(c - 0.975) / 0.045 : 0;
    const k = U.clamp(dusk, 0, 1);
    let top = U.mix(C.skyNightTop, Theme.get('himmelOben', C.skyDayTop), dl);
    let bot = U.mix(C.skyNightBot, Theme.get('himmelUnten', C.skyDayBot), dl);
    top = U.mix(top, C.skyDuskTop, k * 0.6);
    bot = U.mix(bot, C.skyDuskBot, k * 0.7);
    const out = { top, bot, dl };
    const f = PS.filter('skyColors', out, { S, dl, loc: L ? L.id : null });
    if (f && typeof f === 'object' && f !== out) {
      if (typeof f.top === 'string') out.top = f.top;
      if (typeof f.bot === 'string') out.bot = f.bot;
    }
    return out;
  }

  // HD-Himmel (Sprites); Namen der Wolken- und Sternbilder einmal je Stand der Bilddaten gesucht
  const SP_MID = { anchor: 'mitte' };
  let skyIdx = -1, clouds = [], cloudsN = [], stars = [];
  function skyFrames() {
    const Sp = PS.Sprites, v = PS.ArtData ? PS.ArtData.version() : 0;
    if (v === skyIdx) return;
    skyIdx = v;
    clouds = []; cloudsN = []; stars = [];
    for (let i = 0; Sp.has('sky.wolke.' + i); i++) {
      clouds.push('sky.wolke.' + i);
      cloudsN.push(Sp.has('sky.wolke.' + i + '.nacht') ? 'sky.wolke.' + i + '.nacht' : null);
    }
    for (let i = 0; Sp.has('sky.stern.' + i); i++) stars.push('sky.stern.' + i);
  }

  function drawSkyHD(S, camX, viewW, L, width, ground, top, bot, dl) {
    const Sp = PS.Sprites, g = A.g(), view = A.view();
    skyFrames();
    const bands = 28;
    const y0 = -((view && (view.zoom > 1 ? view.fullExtra : view.extra)) || 0), hh = ground - y0;
    for (let i = 0; i < bands; i++) {
      R2(camX, y0 + (i * hh) / bands, viewW, hh / bands + 0.5, U.mix(top, bot, i / (bands - 1)));
    }
    // je Übergang eine vorberechnete Dither-Zeile (sky.dither, gekachelt), falls es das Bild gibt
    if (Sp.drawable('sky.dither')) {
      const w = Sp.size('sky.dither').w / (PS.RES || 1);
      for (let i = 1; i < bands; i++) {
        const y = y0 + (i * hh) / bands;
        for (let x = Math.floor(camX / w) * w; x < camX + viewW; x += w) Sp.draw(g, 'sky.dither', x, y, SP_MID);
      }
    }
    if (dl < 0.6) {
      g.globalAlpha = 1 - dl / 0.6;
      for (let i = 0; i < 40; i++) {
        const sx = (i * 97.3) % width, sy = (i * 37.7) % 110;
        const on = Math.sin(S.time * 2 + i) > 0.7;
        if (stars.length && i % 5 === 0) Sp.draw(g, stars[(i / 5 + (on ? 1 : 0)) % stars.length], sx, sy + 2, SP_MID);
        else P2(sx, sy + 2, on ? '#ffffff' : '#fff6c8');
      }
      g.globalAlpha = 1;
    }
    const c = S.clock;
    if (c < 0.74) {
      const t = c / 0.74;
      Sp.draw(g, 'sky.sonne', U.lerp(-10, width + 10, t), 70 - Math.sin(t * Math.PI) * 58, SP_MID);
    } else if (Sp.drawable('sky.mond')) {
      const t = (c - 0.74) / 0.26;
      Sp.draw(g, 'sky.mond', U.lerp(-10, width + 10, t), 64 - Math.sin(t * Math.PI) * 50, SP_MID);
    }
    if (clouds.length) {
      g.globalAlpha = 0.55 + dl * 0.35;
      for (let i = 0; i < 4; i++) {
        const w = 26 + i * 6;
        const x = ((S.time * (2 + i * 0.6) + i * 140) % (width + 80)) - 40;
        const k = i % clouds.length;
        Sp.draw(g, dl > 0.5 || !cloudsN[k] ? clouds[k] : cloudsN[k], x + w / 2, 14 + i * 13 + 4, SP_MID);
      }
      g.globalAlpha = 1;
    }
  }

  function drawSky(S, camX, viewW, L) {
    L = locFor(L);
    if (L && !L.sky) return;
    const width = L ? L.width : PS.WORLD_W;
    const ground = L ? L.levels[0].floorY : 190;
    const g = A.g(), view = A.view();
    const { top, bot, dl } = skyColors(S, L);
    if (PS.Sprites && PS.Sprites.drawable('sky.sonne')) { drawSkyHD(S, camX, viewW, L, width, ground, top, bot, dl); return; }
    const bands = 14;
    const y0 = -((view && (view.zoom > 1 ? view.fullExtra : view.extra)) || 0), hh = ground - y0;
    for (let i = 0; i < bands; i++) {
      R(camX, y0 + (i * hh) / bands, viewW, hh / bands + 1, U.mix(top, bot, i / (bands - 1)));
    }
    // Sterne
    if (dl < 0.6) {
      const a = 1 - dl / 0.6;
      g.globalAlpha = a;
      for (let i = 0; i < 40; i++) {
        const sx = (i * 97.3) % width, sy = (i * 37.7) % 110;
        const tw = Math.sin(S.time * 2 + i) > 0.7 ? '#ffffff' : '#fff6c8';
        P(sx, sy + 2, tw);
      }
      g.globalAlpha = 1;
    }
    // Sonne bzw. Mond wandern über den Himmel
    const c = S.clock;
    if (c < 0.74) {
      const t = c / 0.74;
      const sx = U.lerp(-10, width + 10, t), sy = 70 - Math.sin(t * Math.PI) * 58;
      R(sx - 6, sy - 6, 12, 12, '#ffe066');
      R(sx - 8, sy - 4, 16, 8, '#ffe066');
      R(sx - 4, sy - 8, 8, 16, '#ffe066');
      R(sx - 4, sy - 4, 8, 8, '#fff3b0');
    } else {
      const t = (c - 0.74) / 0.26;
      const mx = U.lerp(-10, width + 10, t), my = 64 - Math.sin(t * Math.PI) * 50;
      R(mx - 5, my - 5, 10, 10, '#f4f1d0');
      R(mx - 6, my - 3, 12, 6, '#f4f1d0');
      R(mx - 3, my - 6, 6, 12, '#f4f1d0');
      R(mx - 1, my - 4, 7, 8, U.mix(C.skyNightTop, C.skyNightBot, 0.3));
    }
    // Wolken
    g.globalAlpha = 0.55 + dl * 0.35;
    for (let i = 0; i < 4; i++) {
      const w = 26 + i * 6;
      const x = ((S.time * (2 + i * 0.6) + i * 140) % (width + 80)) - 40;
      const y = 14 + i * 13;
      const col = dl > 0.5 ? '#ffffff' : '#8f95c4';
      R(x, y + 3, w, 6, col);
      R(x + 5, y, w - 12, 4, col);
      R(x + 10, y - 2, 8, 3, col);
    }
    g.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------
  // Nacht: draußen abgedunkelt, Zimmer ohne Licht dunkel, beleuchtete warm (oder night des Ortes)
  function drawNight(S, camX, viewW, L) {
    L = locFor(L);
    const dl = PS.Sim.daylight(S.clock);
    if (dl >= 1) return;
    const dark = (1 - dl);
    const g = A.g(), view = A.view();
    if (L && L.night) {
      L.night(A, S, view, dark);
      g.globalAlpha = 1;
      return;
    }
    // draußen (bzw. der ganze Ort, wenn er Himmel hat)
    if (!L || L.sky || L.outdoor) {
      g.globalAlpha = dark * 0.45;
      const ex = (view && view.extra) || 0;
      // Außenhimmel, Dach und Garten abdunkeln, Innenräume jedoch aussparen. Sie erhalten unten
      // genau ihren eigenen Schleier; vorher wurden dunkle Zimmer zweimal getönt (45 % + 38 %).
      const rooms = L && L.rooms || [];
      if (rooms.length) {
        g.save(); g.beginPath(); g.rect(camX, -ex, viewW, PS.H + ex);
        for (const r of rooms) g.rect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0 + 3);
        g.clip('evenodd');
      }
      R(camX, -ex, viewW, PS.H + ex, '#141838');
      if (rooms.length) g.restore();
      g.globalAlpha = 1;
    }
    for (const r of L ? L.rooms : []) {
      const lit = PS.Sim.roomLit(S, r.id);
      g.globalAlpha = dark * (lit ? 0.0 : 0.38);
      R(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0 + 3, '#141838');
      if (lit) {
        g.globalAlpha = dark * 0.16;
        R(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, C.lightWarm);
      }
    }
    g.globalAlpha = 1;
  }

  // Tagsüber leicht abgedunkelte Zimmer ohne Fenster? Nein: immer hell und freundlich.

  Object.assign(A, { drawSky, drawNight });

  // ---------------------------------------------------------------------------
  // Themenfarben (02 §4.13): Gras, Laub, Boden, Himmel, Dach. Zeichnen liest sie über PS.Art.theme(key, fallback)
  // bzw. PS.Theme.get. Quellen je Pack: def.theme (PS.R.theme, beim Aktivieren) und PS.Theme.set zur Laufzeit
  // (ersetzt die Laufzeit-Farben des Packs). Bei mehreren Packs gewinnt das später aktivierte. Nur aktive Packs,
  // nur die festgelegten Schlüssel, nur Farben '#rrggbb'. Laufzeit-Farben liegen nicht in S: ein Pack setzt sie
  // nach dem Laden (loaded) neu.
  const KEYS = ['gras', 'grasDunkel', 'grasHell', 'laub', 'laubDunkel', 'laubHell', 'boden', 'himmelOben', 'himmelUnten', 'dach'];
  const COLOR = /^#[0-9a-fA-F]{6}$/;
  const runtime = Object.create(null);     // packId → { key: Farbe }
  let resolved = null, resolvedFor = null, version = 0;

  function resolve() {
    const act = !!(PS.Packs && PS.Packs.activated());
    if (resolved && resolvedFor === act) return resolved;
    const out = Object.create(null);
    const ids = act ? PS.Packs.active() : [];
    for (const id of ids) {
      if (PS.Packs.blocked(id)) continue;
      for (const src of [PS.R.theme && PS.R.theme[id], runtime[id]]) {
        if (!src || typeof src !== 'object') continue;
        for (const k of KEYS) if (typeof src[k] === 'string' && COLOR.test(src[k])) out[k] = src[k];
      }
    }
    resolved = out;
    resolvedFor = act;
    return out;
  }

  const Theme = (PS.Theme = {
    KEYS: Object.freeze(KEYS.slice()),
    /**
     * Farben eines aktiven Packs setzen ({ laub: '#e8a33c', … }); ersetzt dessen bisherige Laufzeit-Farben.
     * Bei mehreren Setzern gewinnt die Aktivierungsreihenfolge (das später aktivierte Pack).
     * @returns {boolean} übernommen (false: Pack nicht aktiv oder keine gültige Farbe)
     */
    set(packId, colors) {
      if (!PS.Packs || !PS.Packs.has(packId) || !colors || typeof colors !== 'object') return false;
      const ok = {};
      let n = 0;
      for (const k of KEYS) if (typeof colors[k] === 'string' && COLOR.test(colors[k])) { ok[k] = colors[k]; n++; }
      if (!n) return false;
      runtime[packId] = ok;
      resolved = null;
      version++;
      return true;
    },
    /** Laufzeit-Farben eines Packs zurücknehmen. @returns {boolean} es gab welche */
    clear(packId) {
      if (!runtime[packId]) return false;
      delete runtime[packId];
      resolved = null;
      version++;
      return true;
    },
    /** Stand der Laufzeit-Farben: zählt bei jedem set/clear hoch (Hintergrund-Cache zeichnet dann neu) */
    version: () => version,
    /** Farbe zu einem Schlüssel, sonst fallback */
    get(key, fallback) {
      const v = resolve()[key];
      return v !== undefined ? v : fallback;
    },
    /** alle gerade geltenden Themenfarben (Kopie) */
    colors() { return Object.assign({}, resolve()); },
  });
})(globalThis.PS = globalThis.PS || {});
