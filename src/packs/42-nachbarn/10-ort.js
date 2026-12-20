// Pack „Das Haus nebenan“, Datei 10: Ort 'nachbarn' (02 §4.12) mit Geometrie, Zimmern, Treppe, Hotspot Haustür,
// Hintergrund und Platzierungen (Pforte zurück, Laterne, zwei Bildschilder für die Wahl), dazu der Lichtschein der
// Laternen bei Nacht (Render-Hook zwischen NIGHT und HELD, 03 §1.8).
// Damit sich die Häuser klar unterscheiden: blaues Dach, Holzfassade mit Brettern, 3 Zimmer je Geschoss, Zaun mit
// Pforte; in der Kulisse links schaut hell das eigene Haus (rotes Dach) herein.
// Hintergrund: backdrop ist unbewegt (Zwischenspeicher). Die Tapeten hängen am Zustand (weiß im leeren Haus, bunt
// nach dem Auspacken); ändert er sich, verwirft 00-pack.js den Zwischenspeicher (PS.Render.invalidate).
// HD (plan/04 §7, H2 Teil 2): backdropSprite 'ort.nachbarn' (art/ort-nachbarn.json) ist das leere Haus mit weißen
// Tapeten; die bunten Zimmer klebt backdropDyn als Teile 'ort.nachbarn.tapete.<zimmer>' darüber (Pivot unten links =
// (r.x0, r.y1), je buntem Zimmer ein drawImage, nur wenn das Ortsbild zeichenbar ist; sonst malt backdrop sie mit).
// backdrop bleibt bis H3 als Rückfall (Bild fehlt oder lädt noch). Keine Jahreszeit-Varianten im Blatt: Gras und
// Erde färbt der Kern über die Themen-Rampen um. Laternenschein (globalAlpha) bleibt Code; das Ortssymbol ist der
// Frame 'ui.ort.nachbarn' (art/nachbarn.json), die icon-Zeilen unten sind sein Rückfall.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'nachbarn', ORT = ID;
  const API = PS.Packs.def(ID).api;
  const G = API.GEO;
  const T = (n) => ID + ':' + n;

  // Farben (einmal gemischt, nie pro Bild)
  const DACH = '#5b8fd5', DACH_D = U.mix(DACH, C.ink, 0.22), DACH_L = U.mix(DACH, C.white, 0.3);
  const HOLZ = '#c98b55', HOLZ_D = U.mix(HOLZ, C.ink, 0.25), HOLZ_L = U.mix(HOLZ, C.white, 0.25);
  const WAND_INNEN = '#e7c79e', WAND_INNEN_D = U.mix(WAND_INNEN, C.ink, 0.2);
  const WEISS = '#fbf6ec', WEISS_2 = '#f0e9dc';
  const ZAUN = C.white, ZAUN_D = U.mix(C.white, C.ink, 0.18);
  const FERN_WAND = U.mix(C.wallOut, '#d4f1ff', 0.45), FERN_DACH = U.mix(C.roof, '#d4f1ff', 0.55);
  const FERN_DACH_D = U.mix(C.roofDark, '#d4f1ff', 0.55), FERN_GLAS = U.mix(C.glass, '#d4f1ff', 0.4);
  const FERN_BAUM = U.mix(C.grassDark, '#d4f1ff', 0.5), FERN_BAUM_L = U.mix(C.grass, '#d4f1ff', 0.5);
  const TUER = '#5b9bd5', TUER2 = '#f29b4a';
  const PAPER_D = G.ROOMS.map((r) => U.mix(r.paper, C.inkSoft, 0.35));
  const WEISS_D = U.mix(WEISS, C.inkSoft, 0.3);
  const SCHEIN = C.lightWarm;

  const theme = (k, f) => PS.Theme.get(k, f);
  const inside = (x) => x >= G.HOUSE_L && x <= G.HOUSE_R;

  // ---------------------------------------------------------------------------
  // Geometrie-Methoden (wie das Grundhaus)
  function landing(x, y) {
    const level = inside(x) && y <= G.FLOOR_Y[1] + 3 ? 1 : 0;
    return { level, x: U.clamp(x, G.WALK[level][0], G.WALK[level][1]) };
  }
  function tapTarget(x, y) {
    const inRow = (lvl) => y >= G.CEIL_Y[lvl] - 4 && y <= G.FLOOR_Y[lvl] + 6;
    if (inside(x) && inRow(1)) return { level: 1, x };
    if ((inside(x) && inRow(0)) || (!inside(x) && y >= G.FLOOR_Y[0] - 50)) return { level: 0, x };
    return null;
  }
  function placeX(level, x, w) {
    const cx = x + w / 2;
    if (level === 0 && !inside(cx)) {
      if (cx < G.HOUSE_L && w <= G.HOUSE_L) return U.clamp(x, 0, G.HOUSE_L - w);
      if (cx > G.HOUSE_R && w <= G.WIDTH - G.HOUSE_R) return U.clamp(x, G.HOUSE_R, G.WIDTH - w);
    }
    let best = G.COLS[0], bestD = 1e9;
    for (const col of G.COLS) {
      const d = cx < col[0] ? col[0] - cx : cx > col[1] ? cx - col[1] : 0;
      if (d < bestD) { bestD = d; best = col; }
    }
    return U.clamp(x, best[0], Math.max(best[0], best[1] - w));
  }
  const dropRange = (level, w) => (level === 1 ? [G.COLS[0][0], G.COLS[2][1] - w] : [0, G.WIDTH - w]);
  function roofLine(x) {
    const mid = (G.HOUSE_L + G.HOUSE_R) / 2, full = (G.HOUSE_R - G.HOUSE_L) / 2 + 10;
    const d = Math.abs(x - mid);
    if (d > full) return null;
    if (d <= 12) return G.ROOF_TOP;
    return G.ROOF_TOP + ((d - 12) / (full - 12)) * (G.ROOF_BASE - G.ROOF_TOP);
  }

  // ---------------------------------------------------------------------------
  // Hintergrund (unbewegt)
  function boden(A, camX, viewW) {
    const y = G.GROUND_Y, R = A.R, P = A.P;
    const gras = theme('gras', C.grass), hell = theme('grasHell', C.grassLight);
    R(camX, y, viewW, PS.H - y + 60, theme('boden', C.soil));
    R(camX, y, viewW, 4, gras);
    R(camX, y + 4, viewW, 2, theme('grasDunkel', C.grassDark));
    for (let x = Math.floor(camX / 8) * 8; x < camX + viewW; x += 8) {
      P(x + 1, y - 1, gras);
      P(x + 4, y - 1, hell);
      if ((x * 13) % 7 === 0) R(x + 2, y + 11 + ((x * 3) % 7), 3, 2, C.soilDark);
    }
  }

  // Ferne Kulisse: links hinten das eigene Haus (hell, ohne Umriss, nicht antippbar), Büsche
  function kulisse(A) {
    const R = A.R;
    // eigenes Haus links hinten, angeschnitten: Wand, Dach, Fenster, Schornstein
    R(0, 58, 52, 132, FERN_WAND);
    for (let y = 18; y < 58; y += 2) {
      const half = 6 + ((y - 18) / 40) * 62;
      R(0, y, Math.max(0, 8 + half - 14), 2, (y / 2) % 2 ? FERN_DACH : FERN_DACH_D);
    }
    R(30, 22, 8, 22, FERN_DACH_D);
    R(10, 76, 16, 14, FERN_GLAS); R(17, 76, 2, 14, FERN_WAND);
    R(10, 140, 16, 14, FERN_GLAS); R(17, 140, 2, 14, FERN_WAND);
    R(40, 150, 6, 40, FERN_DACH_D);
    // Büsche hinter dem rechten Garten
    for (let i = 0; i < 4; i++) {
      const x = G.HOUSE_R + 10 + i * 16;
      R(x, 168 + (i % 2) * 3, 18, 22, FERN_BAUM);
      R(x + 3, 166 + (i % 2) * 3, 10, 6, FERN_BAUM_L);
    }
  }

  function zaun(A, x0, x1, gapL, gapR) {
    const R = A.R, y = G.GROUND_Y;
    for (let x = x0; x < x1; x += 4) {
      if (x + 2 > gapL && x < gapR) continue;
      R(x, y - 12, 2, 12, ZAUN);
      A.P(x, y - 13, ZAUN);
      A.P(x + 1, y - 1, ZAUN_D);
    }
    const seg = (a, b) => { if (b > a) { R(a, y - 9, b - a, 1, ZAUN_D); R(a, y - 4, b - a, 1, ZAUN_D); } };
    seg(x0, Math.min(x1, gapL));
    seg(Math.max(x0, gapR), x1);
  }

  function dach(A) {
    const R = A.R, L = G.HOUSE_L, Rr = G.HOUSE_R, mid = (L + Rr) / 2;
    const top = G.ROOF_TOP, eave = G.ROOF_BASE, full = (Rr - L) / 2 + 10;
    // Schornstein (links, Klinker)
    A.box(L + 40, 12, 12, 26, '#b8664a');
    R(L + 38, 10, 16, 3, C.ink);
    for (let y = top; y < eave; y += 2) {
      const t = (y - top) / (eave - top);
      const half = Math.round(12 + t * (full - 12));
      R(mid - half, y, half * 2, 2, ((y - top) >> 2) % 2 ? DACH : DACH_D);
      R(mid - half, y, 1, 2, C.ink);
      R(mid + half - 1, y, 1, 2, C.ink);
    }
    for (let y = top + 6; y < eave - 2; y += 8) {
      const t = (y - top) / (eave - top);
      const half = Math.round(12 + t * (full - 12));
      R(mid - half + 4, y, half * 2 - 8, 1, DACH_L);
    }
    R(mid - 12, top - 1, 24, 2, C.ink);
    // Giebelfenster: Holzrahmen mit Kreuz
    A.box(mid - 7, 26, 14, 12, C.glass, HOLZ_D);
    R(mid - 1, 27, 2, 10, HOLZ_D);
    R(mid - 6, 31, 12, 2, HOLZ_D);
    // Traufe
    R(L - 8, eave, Rr - L + 16, 3, C.ink);
    R(L - 7, eave + 1, Rr - L + 14, 1, DACH_D);
  }

  function bretter(A, x, y, w, h) {
    const R = A.R;
    R(x, y, w, h, HOLZ);
    R(x, y, w, 1, HOLZ_L);
    for (let yy = y + 3; yy < y + h; yy += 3) R(x, yy, w, 1, HOLZ_D);
  }

  function haus(A) {
    const R = A.R, L = G.HOUSE_L, Rr = G.HOUSE_R;
    dach(A);
    // Holzfassade: Brett-Bänder über dem Obergeschoss und zwischen den Geschossen
    bretter(A, L, G.ROOF_BASE + 3, Rr - L, G.CEIL_Y[1] - G.ROOF_BASE - 3);
    bretter(A, L, G.FLOOR_Y[1] + 3, Rr - L, G.CEIL_Y[0] - G.FLOOR_Y[1] - 3);
    // Fundament
    R(L - 2, G.FLOOR_Y[0], Rr - L + 4, 6, C.stone);
    R(L - 2, G.FLOOR_Y[0] + 6, Rr - L + 4, 1, C.inkSoft);
    for (let x = L + 4; x < Rr; x += 12) R(x, G.FLOOR_Y[0] + 2, 1, 3, U.mix(C.stone, C.ink, 0.25));
    // Wände: außen Holz (senkrechte Bretter), innen hell mit Türöffnungen
    for (let i = 0; i < G.WALLS.length; i++) {
      const x0 = G.WALLS[i][0], x1 = G.WALLS[i][1], outer = i === 0 || i === G.WALLS.length - 1;
      for (let lvl = 0; lvl < 2; lvl++) {
        const top = G.CEIL_Y[lvl], bot = G.FLOOR_Y[lvl], doorTop = bot - G.DOOR_H;
        const col = outer ? HOLZ : WAND_INNEN;
        if (outer && lvl === 1) {
          R(x0, top, x1 - x0, bot - top, col);
          R(x0 + 2, top, 1, bot - top, HOLZ_D);
        } else {
          R(x0, top, x1 - x0, doorTop - top, col);
          if (outer) R(x0 + 2, top, 1, doorTop - top, HOLZ_D);
          R(x0 - 1, doorTop - 1, x1 - x0 + 2, 2, C.woodDark);
          R(x0 - 1, doorTop, 1, bot - doorTop, C.woodDark);
          R(x1, doorTop, 1, bot - doorTop, C.woodDark);
        }
        R(x0, top, 1, bot - top, outer ? C.ink : WAND_INNEN_D);
        R(x1 - 1, top, 1, bot - top, outer ? C.ink : WAND_INNEN_D);
      }
    }
    // Türen: vorne (links) blau, Garten (rechts) orange
    const dy = G.FLOOR_Y[0] - G.DOOR_H;
    R(L, dy, 4, G.DOOR_H, TUER); R(L, dy, 4, 1, C.ink); A.P(L + 2, dy + 17, C.yellow);
    R(Rr - 4, dy, 4, G.DOOR_H, TUER2); R(Rr - 4, dy, 4, 1, C.ink); A.P(Rr - 3, dy + 17, C.yellow);
    // Türschild-Lämpchen und Fußmatte vor der Haustür
    R(L - 10, G.FLOOR_Y[0] - 1, 9, 1, '#c0504d');
  }

  function backdrop(A, S, view) {
    const camX = Math.round(view && view.camX ? view.camX : 0), viewW = (view && view.viewW) || G.WIDTH;
    boden(A, camX, viewW);
    kulisse(A);
    zaun(A, 0, G.ZAUN[1], G.PFORTE_X - 1, G.PFORTE_X + 13);
    zaun(A, G.HOUSE_R + 6, G.WIDTH, 0, 0);
    haus(A);
    zimmer(A, S);
  }

  // ---------------------------------------------------------------------------
  // Tapeten, Böden, Treppe (Tapeten hängen am Zustand)
  function tapete(A, r, i, bunt) {
    const R = A.R;
    const x0 = r.x0, y0 = r.y0, w = r.x1 - r.x0, h = r.y1 - r.y0;
    if (!bunt) {
      R(x0, y0, w, h, WEISS);
      for (let x = x0 + 6; x < x0 + w; x += 16) R(x, y0 + 4, 1, h - 10, WEISS_2);
      R(x0, y0 + h - 3, w, 3, WEISS_D);
      return;
    }
    const p2 = r.paper2;
    R(x0, y0, w, h, r.paper);
    switch (r.pattern) {
      case 'stripes':
        for (let x = x0 + 3; x < x0 + w; x += 10) R(x, y0, 3, h - 3, p2);
        break;
      case 'dots':
        for (let y = y0 + 6; y < y0 + h - 6; y += 14) for (let x = x0 + (((y - y0) / 14) % 2 ? 4 : 11); x < x0 + w - 1; x += 14) R(x, y, 2, 2, p2);
        break;
      case 'stars':
      case 'diamonds': {
        const st = r.pattern === 'stars' ? 18 : 16;
        for (let y = y0 + 6; y < y0 + h - 8; y += st) for (let x = x0 + (((y - y0 - 6) / st) % 2 ? 5 : 13); x < x0 + w - 3; x += st) {
          R(x, y + 1, 3, 1, p2); R(x + 1, y, 1, 3, p2);
        }
        break;
      }
      case 'karo':
        for (let x = x0 + 6; x < x0 + w; x += 12) R(x, y0, 1, h - 3, p2);
        for (let y = y0 + 6; y < y0 + h - 3; y += 12) R(x0, y, w, 1, p2);
        break;
      case 'tiles': {
        const ty = y0 + Math.floor(h * 0.45);
        for (let y = ty; y < y0 + h - 3; y += 6) R(x0, y, w, 1, p2);
        for (let x = x0 + 5; x < x0 + w; x += 12) R(x, ty, 1, y0 + h - 3 - ty, p2);
        R(x0, ty - 1, w, 1, PAPER_D[i]);
        break;
      }
      default:
        R(x0, y0 + h - 6, w, 1, p2);
    }
    R(x0, y0 + h - 3, w, 3, PAPER_D[i]);
  }

  function fussboden(A, r) {
    const R = A.R, y = r.y1;
    if (r.floor === 'tile') {
      R(r.x0, y, r.x1 - r.x0, 3, C.tileDark);
      for (let x = r.x0 + 3; x < r.x1; x += 12) R(x, y, 1, 3, C.tile);
    } else {
      R(r.x0, y, r.x1 - r.x0, 3, C.wood);
      for (let x = r.x0 + (r.level ? 5 : 2); x < r.x1; x += 12) R(x, y, 1, 3, C.woodDark);
      R(r.x0, y, r.x1 - r.x0, 1, C.woodLight);
    }
  }

  function treppe(A) {
    const R = A.R, n = 8;
    const x0 = G.STAIR.bottomX - 4, x1 = G.STAIR.topX + 2;
    const y0 = G.FLOOR_Y[0], y1 = G.FLOOR_Y[1];
    const sw = (x1 - x0) / n, sh = (y0 - y1) / n;
    for (let i = 0; i < n; i++) {
      const sx = x0 + i * sw, sy = y0 - (i + 1) * sh;
      R(sx, sy, sw + 1, y0 - sy, i % 2 ? '#d7b48c' : '#cfa97f');
      R(sx, sy, sw + 1, 2, HOLZ);
      R(sx, sy + 2, sw + 1, 1, HOLZ_D);
    }
    for (let i = 0; i <= n; i += 2) R(x0 + i * sw + 2, y0 - i * sh - 16, 1, 16, C.woodDark);
    // Handlauf schräg: 2-px-Stücke entlang der Linie von unten links nach oben rechts
    const len = x1 - x0 - 2;
    for (let k = 0; k < len; k += 3) R(x0 + 2 + k, Math.round(y0 - 16 - (k / len) * (y0 - y1)), 3, 1, C.woodDark);
  }

  function zimmer(A, S) {
    const d = S && S.ext ? S.ext[ID] : null;
    const bunt = d ? d.bunt : 0;
    for (let i = 0; i < G.ROOMS.length; i++) {
      const r = G.ROOMS[i];
      tapete(A, r, i, (bunt & (1 << i)) !== 0);
      fussboden(A, r);
    }
    treppe(A);
  }

  // ---------------------------------------------------------------------------
  // HD: Ortsbild und bunte Tapeten als Teile (Namen aus dem Zimmer-Id ohne Pack-Präfix: kueche, wohnen, …)
  const BILD = 'ort.' + ORT;
  const TAPETE = G.ROOMS.map((r) => BILD + '.tapete.' + String(r.id).replace(ID + ':', ''));
  function tapetenBild(A, S) {
    const d = S && S.ext ? S.ext[ID] : null;
    const bunt = d ? d.bunt : 0;
    if (!bunt || !PS.Sprites || !PS.Sprites.drawable(BILD)) return;
    for (let i = 0; i < G.ROOMS.length; i++) {
      if ((bunt & (1 << i)) === 0) continue;
      const r = G.ROOMS[i];
      if (PS.Sprites.drawable(TAPETE[i])) A.spr(TAPETE[i], r.x0, r.y1);
    }
  }
  function backdropDyn(A, S) { tapetenBild(A, S); }

  // ---------------------------------------------------------------------------
  // Lichtschein der Laternen (selbstleuchtend, nach dem Nachtschleier)
  function schein(A, S, view) {
    const list = S._nachbarnLicht;
    if (!list || !list.length || !(view && view.night)) return;
    const g = A.g(), loc = view.loc || ORT;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (!o || !o.state || !o.state.on || o.held || (o.loc || 'zuhause') !== loc) continue;
      const x = Math.round(o.x), y = G.FLOOR_Y[o.level === 1 ? 1 : 0] - 26;
      g.globalAlpha = 0.16;
      A.R(x - 8, y - 4, 24, 16, SCHEIN);
      g.globalAlpha = 1;
      A.R(x + 2, y + 2, 4, 4, SCHEIN);
    }
    g.globalAlpha = 1;
  }

  const DOOR_Y = G.FLOOR_Y[0] - G.DOOR_H;

  PS.Packs.addTo(ID, {
    locations: [{
      id: ORT, order: 40, group: null,
      // Ortssymbol: Haus mit blauem Dach und Holzwand (Rückfall; mit Bildern zeichnet der Kern 'ui.ort.nachbarn')
      icon: { rows: ['...b...', '..bbb..', '.bbbbb.', 'bbbbbbb', '.hhhhh.', '.hhdhh.', '.hhdhh.'],
              pal: { b: DACH, h: HOLZ_L, d: TUER } },
      width: G.WIDTH, fitW: PS.FIT_W,
      levels: [0, 1].map((l) => ({ floorY: G.FLOOR_Y[l], ceilY: G.CEIL_Y[l], walk: G.WALK[l] })),
      stairs: [{ id: 'treppe', a: { level: 0, x: G.STAIR.bottomX }, b: { level: 1, x: G.STAIR.topX }, len: 82, cost: 90 }],
      rooms: G.ROOMS,
      entry: { level: 0, x: 10 },
      hotspots: [{ id: 'haustuer', level: 0, x0: G.HOUSE_L - 8, x1: G.HOUSE_L + 6, y0: DOOR_Y - 2, y1: G.FLOOR_Y[0], tags: ['haustuer', 'tuer', T('klingel')] }],
      outdoor: true, sky: true,
      isOutdoor: (x, y) => !inside(x) || y < G.ROOF_BASE,
      landing, tapTarget, dropRange, placeX, roofLine,
      ground: () => G.GROUND_Y,
      backdrop, backdropSprite: BILD, backdropDyn,
      night: null,
      ambient: null,
    }],

    placements: [
      { id: T('pforte_heim'), type: T('gartenpforte_heim'), loc: ORT, level: 0, x: G.PFORTE_X },
      { id: T('laterne'), type: T('laterne'), loc: ORT, level: 0, x: G.LATERNE_X },
      { id: T('schild_familie'), type: T('schild_familie'), loc: ORT, level: 0, x: API.SCHILDER[0][1] },
      { id: T('schild_leer'), type: T('schild_leer'), loc: ORT, level: 0, x: API.SCHILDER[1][1] },
    ],

    render: [{ id: T('schein'), z: PS.Z.NIGHT + 5, loc: ORT, draw: schein }],   // Laterne gibt es nur hier
  });

  // für Tests und den Integrator: Zeichenteile des Ortes
  Object.assign(API, { _ort: { backdrop, backdropDyn, schein, landing, tapTarget, placeX, TAPETE } });
})(globalThis.PS = globalThis.PS || {});
