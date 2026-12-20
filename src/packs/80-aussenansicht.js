// HD-9: Straßenansicht und Ansicht der Fassaden. Die Kulisse ist eine reine
// Ansicht vorhandener Orte – kein zweiter Spielzustand und kein unsichtbares
// Zimmer. Der UI-Modus fängt alle Eingaben ab. Türen führen zur echten
// Innenansicht; die Figur-Kachel benutzt bei Bedarf den normalen Reiseweg.
(function (PS) {
  'use strict';
  const ID = 'aussenansicht', MODE = ID + ':strasse', ICON = ID + ':strasse', DOOR = ID + ':tuer';
  const HOME = 'zuhause', NEIGHBOR = 'nachbarn', GRAND = 'grosseltern:omahaus', LAND = 'grundstueck:landhaus';
  const W = 288, H = 216, C = PS.C, U = PS.U;
  const NAMES = { [HOME]: 'ZUHAUSE', [NEIGHBOR]: 'NACHBARN', [GRAND]: 'OMA & OPA', [LAND]: 'LANDHAUS' };
  const WALLS = { sand: '#e3b485', creme: '#f1dfbf', blau: '#8ab8cc', gruen: '#a6c58e', rot: '#c87e68', holz: '#af865b' };
  const ROOFS = { ziegel: '#ae5549', schiefer: '#596878', gruen: '#62855e', blau: '#567ca5' };
  const PALE = '#fff6db', BROWN = '#684b40', INK = '#473b38', PATH = '#c9ae8e', SHADOW = '#785c4d';
  // Ein kleiner eigener Bitmap-Zeichensatz. Kein Browserfont im Pixelraster.
  const FONT = {
    'A': '010101111101101', 'B': '110101110101110', 'C': '011100100100011', 'D': '110101101101110',
    'E': '111100110100111', 'F': '111100110100100', 'G': '011100101101011', 'H': '101101111101101',
    'I': '111010010010111', 'J': '001001001101010', 'K': '101101110101101', 'L': '100100100100111',
    'M': '101111111101101', 'N': '101111111111101', 'O': '010101101101010', 'P': '110101110100100',
    'Q': '010101101111011', 'R': '110101110101101', 'S': '011100010001110', 'T': '111010010010010',
    'U': '101101101101111', 'V': '101101101101010', 'W': '101101111111101', 'X': '101101010101101',
    'Y': '101101010010010', 'Z': '111001010100111', '&': '010101010101011', ' ': '000000000000000'
  };
  let session = null; // Nur Bedienansicht, niemals S.ext oder ein Spielstand.
  const rect = (A, x, y, w, h, color) => { if (w > 0 && h > 0) A.R(x, y, w, h, color); };
  // Wörter nur für Erwachsene (kern.beschriftung, Standard aus, 03 §5): das Kind sieht Symbole, Häuser und Köpfe
  const woerter = () => !!(PS.Settings && PS.Settings.get && PS.Settings.get('kern', 'beschriftung') === true);
  function text(A, value, cx, y, scale, color) {
    if (!woerter()) return;
    const s = String(value).toUpperCase(), x = cx - (s.length * 4 - 1) * scale / 2;
    for (let k = 0; k < s.length; ++k) {
      const m = FONT[s[k]] || FONT[' '];
      for (let i = 0; i < 15; ++i) if (m[i] === '1') rect(A, x + (k * 4 + i % 3) * scale, y + Math.floor(i / 3) * scale, scale, scale, color);
    }
  }
  const propertyApi = () => PS.Packs.api('grundstueck');
  function plan(S, loc) {
    const a = propertyApi();
    return loc === LAND && a && typeof a.daten === 'function' ? a.daten(S, loc) : null;
  }
  function landVisible(S) {
    const d = plan(S, LAND);
    return !!d && (d.fertig || !!(PS.Haushalt && PS.Haushalt.erweitert(S)));
  }
  function houses(S) {
    return [HOME, NEIGHBOR, GRAND, LAND].filter((id) => !!PS.Loc.get(id) && (id !== LAND || landVisible(S)));
  }
  function currentHouse(S) {
    const loc = PS.UI.loc(), g = PS.Life.groupOf(loc);
    return houses(S).includes(g) ? g : HOME;
  }
  function palette(S, id, d) {
    if (id === LAND) return { wall: WALLS[d && d.fassade] || WALLS.sand, roof: ROOFS[d && d.dach] || ROOFS.ziegel, trim: '#f8ead2', door: '#886447' };
    if (id === GRAND) return { wall: '#f6e5bd', roof: '#936553', trim: '#fff3d4', door: '#806446' };
    if (id === NEIGHBOR) return { wall: '#bddbbb', roof: '#805e5c', trim: '#eef3d8', door: '#6e9a80' };
    const g = PS.Packs.api('grundhaus');
    const roof = g && g.HAUSFARBEN && g.hausfarbe ? g.HAUSFARBEN[g.hausfarbe(S)] : null;
    return { wall: '#f0d7b4', roof: roof || '#bd554f', trim: '#fff4da', door: '#668d9a' };
  }
  const shade = (a, b, t = 0.19) => U.mix(a, b, t);
  const dark = (c, a = 0.2) => shade(c, '#28223b', a);
  // Knicke im Giebel und einzelne Dachziegel, damit die Häuser nicht aus einer
  // einfarbigen Dreiecksfläche bestehen. Fassadendetails bleiben im HD-Raster.
  function gable(A, x, y, w, rise, roof) {
    for (let i = 0; i < rise; i += 2) {
      const q = Math.max(2, Math.floor(w * (i + 2) / rise));
      rect(A, x + (w - q) / 2, y + i, q, Math.min(2, rise - i), dark(roof, 0.07 + (i % 6 === 0 ? 0.08 : 0)));
      if (i > 3 && q > 13 && i % 4 === 0) rect(A, x + (w - q) / 2 + 3, y + i, q - 6, 1, shade(roof, C.white, 0.16));
    }
    rect(A, x - 3, y + rise - 2, w + 6, 3, dark(roof));
  }
  function windowAt(A, x, y, w, h, p, lit) {
    rect(A, x - 2, y - 2, w + 4, h + 4, dark(p.wall, 0.22));
    rect(A, x - 1, y - 1, w + 2, h + 2, p.trim);
    rect(A, x, y, w, h, lit ? '#fbd78c' : '#7698af');
    rect(A, x + 1, y + 1, Math.max(1, w - 2), 2, lit ? '#fff1b0' : '#c8e3f0');
    rect(A, x + Math.floor(w / 2), y, 1, h, p.trim);
    rect(A, x, y + Math.floor(h / 2), w, 1, p.trim);
    rect(A, x - 3, y + h + 1, w + 6, 2, dark(p.trim));
  }
  function doorAt(A, x, y, w, h, p) {
    rect(A, x - 2, y - 2, w + 4, h + 2, dark(p.wall));
    rect(A, x, y, w, h, p.door);
    rect(A, x + 2, y + 2, w - 4, Math.max(3, h / 3), shade(p.door, '#f3e7d5', 0.35));
    rect(A, x + 2, y + Math.floor(h / 2), w - 4, Math.max(2, h / 2 - 2), dark(p.door, 0.06));
    rect(A, x + w - 4, y + h / 2, 2, 2, '#f1c96a');
    rect(A, x - 3, y + h, w + 6, 3, '#9d928b');
  }
  function tree(A, x, y, scale, colors, autumn) {
    const s = scale;
    rect(A, x - 2 * s, y - 19 * s, 4 * s, 21 * s, '#92704d');
    rect(A, x - 2 * s, y - 15 * s, 2 * s, 17 * s, '#755a42');
    const c = autumn ? ['#d89b52','#bd7848','#e5b263'] : colors;
    rect(A, x - 9 * s, y - 28 * s, 18 * s, 11 * s, c[1]);
    rect(A, x - 7 * s, y - 33 * s, 14 * s, 13 * s, c[0]);
    rect(A, x - 5 * s, y - 37 * s, 10 * s, 14 * s, c[0]);
    rect(A, x - 7 * s, y - 29 * s, 8 * s, 5 * s, c[2]);
    rect(A, x + 4 * s, y - 25 * s, 7 * s, 8 * s, c[1]);
  }
  function flower(A, x, y, color) {
    rect(A, x, y - 5, 1, 5, '#689657'); rect(A, x - 1, y - 6, 3, 3, color);
    rect(A, x + 1, y - 2, 2, 1, '#82af60');
  }
  function garden(A, d, x, y, w, colors) {
    const k = d && d.garten;
    if (k === 'gartenhaus') {
      rect(A, x, y - 20, w, 20, '#c89462'); gable(A, x - 1, y - 31, w + 2, 12, '#728a69');
      doorAt(A, x + w / 2 - 5, y - 13, 10, 13, { wall: '#c89462', trim: PALE, door:'#9a6f4f' });
    } else if (k === 'gewaechshaus') {
      rect(A, x, y - 20, w, 20, '#699e8f'); rect(A, x + 2, y - 18, w - 4, 17, '#bcdfc8');
      gable(A, x, y - 30, w, 11, '#8cc1b2');
      rect(A, x + w / 2, y - 20, 1, 20, '#e8ede0'); rect(A, x, y - 8, w, 1, '#e8ede0');
    } else if (k === 'obst') {
      tree(A, x + w / 2, y, 0.85, colors, false);
      [[-4,-23],[5,-29],[1,-19]].forEach(([dx,dy]) => rect(A, x + w / 2 + dx, y + dy, 3, 3, '#d66060'));
    } else if (k === 'gemuese') {
      rect(A, x, y - 8, w, 9, '#9c6e4e'); rect(A, x, y - 9, w, 2, '#b68a6b');
      for (let k = x + 3; k < x + w - 2; k += 5) { rect(A, k, y - 8, 3, 4, '#6d9d59'); rect(A, k + 1, y - 4, 2, 2, '#e79753'); }
    } else if (k === 'koppel') {
      rect(A, x, y - 8, w, 2, '#e5c79e'); rect(A, x, y - 3, w, 2, '#e5c79e');
      for (let k = x; k <= x + w; k += Math.round(w / 3)) rect(A, k, y - 11, 2, 11, '#b7966d');
    } else {
      rect(A, x + 1, y - 1, w - 2, 4, colors[1]);
      for (let k = x + 4; k < x + w - 2; k += 8) flower(A, k, y, ['#f3d16a','#e78d94','#eee8b7'][k % 3]);
    }
  }
  // Zeichnet die tatsächliche Modulanordnung im Landhaus als Fassadenraster.
  // Jede bebaute Zelle erhält ihre Fenster/Tür und eigene Etage; offene
  // Terrassen sind keine Räume. Bei laufendem Bau wird der Bauplatz gezeigt.
  function landFacade(A, S, d, p, x, base, w, h, night) {
    const cells = Array.isArray(d && d.module) ? d.module : [];
    const bw = Math.floor(w / 3), bh = Math.floor(h / 2), full = cells.some((m) => m && m.art && m.art !== 'terrasse');
    if (!full || !d.fertig && d.typ === 'unbebaut') {
      rect(A, x + 4, base - 4, w - 8, 5, '#b89e79');
      for (let k = 0; k < 4; k++) { rect(A, x + 8 + k * (w - 16) / 3, base - 18, 3, 18, '#b48d62'); }
      rect(A, x + 6, base - 13, w - 12, 3, '#e5c799');
      text(A, 'BAUPLATZ', x + w / 2, base - 30, 1, INK); return;
    }
    for (let fl = 0; fl < 2; ++fl) for (let i = 0; i < 3; ++i) {
      const c = cells[fl * 3 + i], bx = x + i * bw, top = base - bh * (fl + 1), ground = top + bh;
      if (!c || !c.art || c.art === 'terrasse') {
        rect(A, bx, ground - 3, bw, 3, '#d1b795');
        if (fl) { rect(A, bx + 1, ground - 10, bw - 2, 1, p.trim); rect(A, bx + 1, ground - 10, 2, 9, p.trim); rect(A, bx + bw - 3, ground - 10, 2, 9, p.trim); }
        continue;
      }
      rect(A, bx, top, bw, bh, p.wall);
      rect(A, bx, top, 2, bh, dark(p.wall, .17));
      rect(A, bx, ground - 3, bw, 3, dark(p.wall, .18));
      rect(A, bx + 2, top + 2, bw - 4, 2, shade(p.wall, C.white, .24));
      const over = cells[3 + i];
      if (fl || !over || !over.art || over.art === 'terrasse') gable(A, bx, top - Math.max(6, Math.floor(bh / 3)), bw, Math.max(6, Math.floor(bh / 3)), p.roof);
      const dw = Math.max(4, Math.min(12, bw - 6)), dh = Math.max(4, Math.min(24, bh - 4));
      if (!fl && c.tuer) doorAt(A, bx + Math.floor((bw - dw) / 2), ground - dh, dw, dh, p);
      else if (c.fenster !== false) windowAt(A, bx + Math.floor((bw - Math.min(14, bw - 9)) / 2), top + Math.max(5, Math.floor(bh / 4)), Math.min(14, bw - 9), Math.max(4, Math.floor(bh / 3)), p, night);
    }
    if (d.bau) { rect(A, x - 1, base - h - 9, 3, h + 9, '#aa8559'); rect(A, x + w + 1, base - h - 9, 3, h + 9, '#aa8559'); rect(A, x - 1, base - h - 9, w + 5, 3, '#c5a67c'); }
  }
  function oldFacade(A, id, p, x, base, w, h, lit) {
    const ground = base, floors = id === GRAND ? 1 : 2, bh = Math.floor(h / floors), top = ground - h;
    rect(A, x + 2, top, w - 4, h, dark(p.wall));
    rect(A, x + 3, top, w - 10, h, p.wall);
    rect(A, x + w - 6, top + 1, 4, h - 1, dark(p.wall, 0.16));
    for (let yy = top + 8; yy < base - 6; yy += 7) {
      rect(A, x + 3, yy, 8, 1, dark(p.wall, 0.10)); rect(A, x + w - 15, yy, 9, 1, dark(p.wall, 0.12));
    }
    if (floors > 1) { rect(A, x + 1, base - bh, w - 2, 3, p.trim); rect(A, x + 1, base - bh + 3, w - 2, 1, dark(p.wall)); }
    const rise = Math.max(10, Math.floor(w * (id === NEIGHBOR ? .26 : .30)));
    rect(A, x + Math.floor(w * .7), top - rise + 4, Math.max(5, Math.floor(w * .08)), rise - 3, '#9d7261');
    rect(A, x + Math.floor(w * .7) - 1, top - rise + 3, Math.max(7, Math.floor(w * .08) + 2), 2, '#79564f');
    gable(A, x, top - rise, w, rise, p.roof);
    if (id === HOME && w > 90) windowAt(A, x + w / 2 - 7, top - rise + 12, 14, 11, p, lit);
    const ww = Math.min(16, Math.floor(w / 5)), wh = Math.min(20, Math.floor(bh / 2)), doorW = Math.min(19, Math.floor(w / 4));
    if (floors > 1) {
      windowAt(A, x + w * .23 - ww / 2, top + 7, ww, wh, p, lit);
      windowAt(A, x + w * .72 - ww / 2, top + 7, ww, wh, p, lit);
    }
    const dx = x + Math.floor((w - doorW) / 2);
    doorAt(A, dx, base - Math.min(29, bh - 6), doorW, Math.min(29, bh - 6), p);
    windowAt(A, x + w * .22 - ww / 2, base - bh + 8, ww, wh, p, lit);
    windowAt(A, x + w * .78 - ww / 2, base - bh + 8, ww, wh, p, lit);
    if (id === GRAND && w > 70) { rect(A, x + 3, base - 3, w - 6, 3, '#947a64'); rect(A, x + 4, base - 5, 14, 3, '#aa795f'); }
  }
  function house(A, S, id, x, base, w, h, night) {
    const d = plan(S, id), p = palette(S, id, d);
    const lit = night && S.chars.some((c) => c.loc === id && c.mode !== 'travel');
    if (id === LAND) landFacade(A, S, d, p, x, base, w, h, lit);
    else oldFacade(A, id, p, x, base, w, h, lit);
  }
  function colors(S) {
    const dl = PS.Cal.daylight(S), season = PS.Cal.season(S), winter = season === 'winter', dusk = dl < .64;
    const night = dl < .32;
    return { winter, season, night,
      sky: night ? '#536787' : dusk ? '#dfab98' : '#b9def0', far: night ? '#485c70' : winter ? '#d9e3da' : '#a9cebc',
      hill: night ? '#3d6171' : winter ? '#d3ded7' : '#8db7a5', grass: night ? '#587b77' : winter ? '#e5e9e3' : '#b5cf8f',
      bushes: night ? ['#637e70','#486b66','#8aa092'] : ['#78ad77','#5d916d','#b3cc87'] };
  }
  function streetGround(A, S, c) {
    rect(A, 0, 0, W, H, c.sky);
    rect(A, 0, 53, W, H - 53, c.far);
    // Staffeln bilden die entfernten Hügel, Wolken und Wiesen.
    for (let i = 0; i < 3; i++) {
      const x = 33 + i * 95, yy = 47 + (i % 2) * 9;
      rect(A, x - 31, yy, 62, 22, c.far); rect(A, x - 24, yy - 8, 48, 16, c.far);
      rect(A, x - 11, yy - 15, 22, 14, c.far);
      rect(A, x + 10, yy + 13, 60, 33, c.hill);
    }
    if (!c.night) {
      for (let i = 0; i < 3; i++) {
        const x = 16 + i * 91, y = 31 + (i % 2) * 6;
        rect(A, x, y, 34, 6, '#f3f5e5'); rect(A, x + 8, y - 5, 19, 8, '#f3f5e5');
      }
    } else {
      rect(A, 232, 24, 11, 11, '#f8ecc2'); rect(A, 234, 21, 7, 17, '#f8ecc2'); rect(A, 238, 21, 7, 10, c.sky);
      for (let i = 0; i < 8; i++) rect(A, 17 + 27 * i, 29 + ((i * 13) % 18), 1, 1, '#e9e4dc');
    }
    rect(A, 0, 103, W, 76, c.grass);
    rect(A, 0, 172, W, 4, c.night ? '#8b8b8b' : '#dfc7a6');
    rect(A, 0, 176, W, 18, c.night ? '#65717a' : '#9d9c94');
    rect(A, 0, 194, W, 22, c.night ? '#526c63' : '#92b17a');
    for (let x = 4; x < W; x += 22) rect(A, x, 184, 12, 1, c.night ? '#c1c5c0' : '#f1e8cd');
  }
  function streetCells(S) {
    const list = houses(S), n = list.length, step = Math.floor((W - 8) / Math.max(1, n));
    return list.map((id, i) => ({ loc: id, x: (W - step * n) / 2 + i * step + 1, y: 58, w: step - 2, h: 114 }));
  }
  function drawStreet(A, S, c) {
    for (const cell of streetCells(S)) {
      const cx = cell.x + cell.w / 2, hw = Math.min(65, cell.w - 8), hh = cell.loc === GRAND ? 36 : 52;
      rect(A, cx - 5, 148, 10, 24, PATH);
      const lc = cell.loc === LAND ? plan(S, LAND) : null;
      house(A, S, cell.loc, cx - hw / 2, 148, hw, hh, c.night);
      if (!c.winter) garden(A, lc, cell.x + 2, 163, Math.min(21, Math.floor(cell.w / 3)), c.bushes);
      tree(A, cell.x + cell.w - 7, 154, .46, c.bushes, c.season === 'herbst');
      rect(A, cell.x + 1, 156, cell.w - 2, 13, PALE);
      rect(A, cell.x + 2, 167, cell.w - 4, 1, '#bfa17e');
      text(A, NAMES[cell.loc], cx, 160, 1, INK);
      // Zahl sichtbarer Bewohner als kleine Köpfe (keine Aufenthaltsänderung).
      const people = S.chars.filter((p) => p.home !== null && p.loc === cell.loc && p.mode !== 'travel');
      for (let i = 0; i < Math.min(4, people.length); ++i) A.uiIcon('family', cx - 4 * Math.min(4, people.length) + i * 8, 63);
    }
  }
  function drawDetail(A, S, c, id) {
    const d = plan(S, id), w = id === GRAND ? 142 : id === LAND ? 146 : 148, h = id === GRAND ? 55 : 82, x = (W - w) / 2;
    const base = 152;
    rect(A, 117, base, 54, 22, PATH); rect(A, 120, base, 48, 2, '#ddc6a9');
    tree(A, 26, 150, 1.15, c.bushes, c.season === 'herbst'); tree(A, W - 25, 149, 1.05, c.bushes, c.season === 'herbst');
    for (let k = 6; k < 53; k += 10) { rect(A, k, 150, 2, 15, '#c8ad85'); rect(A, W - k, 150, 2, 15, '#c8ad85'); }
    rect(A, 6, 152, 46, 2, '#e4caa2'); rect(A, W - 53, 152, 46, 2, '#e4caa2');
    rect(A, 6, 159, 46, 2, '#e4caa2'); rect(A, W - 53, 159, 46, 2, '#e4caa2');
    house(A, S, id, x, base, w, h, c.night);
    garden(A, d, 14, 170, 35, c.bushes);
    if (!c.winter) for (let i = 0; i < 4; i++) flower(A, W - 50 + i * 9, 169, ['#f0a26b','#efdb76','#e88b9b','#f4e3a9'][i]);
    const list = S.chars.filter((p) => p.loc === id && p.mode !== 'travel').slice(0, 5);
    for (let i = 0; i < list.length; i++) {
      const m = PS.Sim.metricsOf(list[i]), cx = 18 + i * 19, g = A.g();
      rect(A, cx - 2, 45, 17, 18, '#f9eed1');
      g.save(); g.translate(cx + Math.floor((13 - m.hw) / 2), 48); A.drawHead(list[i], 0, 0, m.hw, m.hh, A.faceFor(list[i], list[i].mode), list[i].look); g.restore();
    }
    // Sichtbarer, nicht mit dem Zahnrad kollidierender Navigationseingang.
    button(A, 100, 177, 88, 29, 'HINEIN', DOOR, true);
  }
  function button(A, x, y, w, h, label, icon, active) {
    rect(A, x, y + 2, w, h, SHADOW); rect(A, x, y, w, h, BROWN); rect(A, x + 1, y + 1, w - 2, h - 2, active ? '#ffe4a3' : PALE);
    rect(A, x + 2, y + h - 4, w - 4, 2, '#d9b786');
    const mitWort = !!label && woerter(), sc = h < 20 ? 1 : 2;   // ohne Wort: Symbol mittig
    if (icon) A.bigIcon(icon, mitWort ? x + 5 : x + Math.round((w - 7 * sc) / 2), y + Math.max(2, Math.floor((h - 7 * sc) / 2)), sc);
    if (mitWort) text(A, label, x + (icon ? 12 + w / 2 : w / 2), y + Math.floor((h - 5) / 2), 1, INK);
  }
  function geo(v) { const z = Math.min(v.viewW / W, (v.H || PS.H) / H); return { z, x: (v.viewW - z * W) / 2, y: ((v.H || PS.H) - z * H) / 2 }; }
  function local(p) { const g = geo(PS.view); return { x: (p.sx - g.x) / g.z, y: (p.sy - g.y) / g.z }; }
  function selectable(S, id) {
    const c = S.chars.find((e) => e.id === S.selectedId);
    return c && PS.Life.locOf(c) !== id && c.mode !== 'travel' && c.mode !== 'held' && c.mode !== 'fall' && c.mode !== 'carried' && PS.Loc.canEnter(S, c, id) ? c : null;
  }
  function draw(g, S, view) {
    const A = PS.Art, active = session && session.S === S, layout = geo(view), c = colors(S), id = active && houses(S).includes(session.house) ? session.house : null;
    // Abdecken, auch bei schmalen Bildschirmen mit höherem Sichtbereich.
    rect(A, 0, 0, view.viewW, view.H || PS.H, c.sky);
    g.save(); g.translate(layout.x, layout.y); g.scale(layout.z, layout.z);
    streetGround(A, S, c);
    if (id && houses(S).includes(id)) drawDetail(A, S, c, id); else drawStreet(A, S, c);
    if (woerter()) {   // Namensschild nur mit Wörtern (Eltern-Einstellung), sonst bliebe ein leeres Schild
      rect(A, 58, 8, 172, 20, BROWN); rect(A, 59, 9, 170, 18, PALE);
      text(A, id ? NAMES[id] : 'UNSERE STRASSE', W / 2, 13, 2, INK);
    }
    button(A, 6, 7, 45, 23, '', id ? ICON : 'back', false);
    if (id && selectable(S, id)) button(A, 190, 177, 70, 29, 'HIERHIN', 'journey', false);
    if (!id) button(A, 100, 199, 88, 14, 'ZURUECK', 'back', false);
    g.restore();
  }
  const within = (p, x, y, w, h) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
  function close() { return PS.UI.mode() === MODE && PS.UI.popMode(); }
  function open(S, loc, overview = false) {
    if (!S || S !== PS.state || !houses(S).length || PS.UI.mode() && PS.UI.mode() !== MODE) return false;
    const target = loc && houses(S).includes(loc) ? loc : currentHouse(S);
    session = { S, house: overview ? null : target, down: null };
    PS.UI.panel.close();
    if (PS.UI.mode() === MODE) return true;
    if (!PS.UI.pushMode(MODE)) { session = null; return false; }
    return true;
  }
  // Eine Tür wechselt zur existierenden, bespielbaren Innenansicht. Eine Reise
  // ist davon bewusst getrennt, sodass kein Bewohner durch Anschauen bewegt wird.
  function enter(S, loc, send) {
    if (!session || session.S !== S || !houses(S).includes(loc)) return false;
    let c = null;
    if (send) {
      c = selectable(S, loc);
      // Besuchen darf auch einen noch unbebauten Bauplatz. Der normale
      // Reisepfad prüft Kapazität und Erreichbarkeit; Wohnsitz bleibt gleich.
      if (!c || !PS.Loc.travel(S, c, loc, { fromUser: true })) return false;
    }
    close();
    PS.UI.showLocation(loc, { instant: true });
    PS.Sim.sfx('tap');
    return true;
  }
  function tap(S, p) {
    if (!session || session.S !== S) return false;
    const id = houses(S).includes(session.house) ? session.house : null;
    if (within(p, 4, 5, 49, 28)) { if (id) session.house = null; else close(); return true; }
    if (!id) {
      if (within(p, 98, 197, 92, 19)) return close();
      const picked = streetCells(S).find((cell) => within(p, cell.x, cell.y, cell.w, cell.h));
      if (picked) { session.house = picked.loc; PS.Sim.sfx('tap'); return true; }
      return false;
    }
    if (within(p, 190, 177, 70, 29) && selectable(S, id)) return enter(S, id, true);
    // Große Trefferfläche am Haus und die explizite Tür-Kachel.
    if (within(p, 99, 175, 90, 34) || within(p, 70, 70, 148, 84)) return enter(S, id, false);
    return false;
  }
  function down(p) { if (session) session.down = local(p); return true; }
  function up(p) {
    if (!session || !session.down) return;
    const l = local(p), a = session.down; session.down = null;
    if (Math.hypot(a.x - l.x, a.y - l.y) < 8) tap(session.S, l);
  }
  // Ein kleines Wegweiserschild im echten Garten (nicht die alte Haustür-
  // Klingel). Es ist kein Objekt und erhält keinen dauerhaften Speicherplatz.
  function sign(S, loc) {
    if (loc !== HOME && loc !== NEIGHBOR && loc !== GRAND && loc !== LAND || loc === LAND && !landVisible(S)) return null;
    const L = PS.Loc.get(loc);
    if (!L || !L.entry) return null;
    const x = U.clamp(Math.round(L.entry.x), 25, L.width - 25);
    return { x: x - 11, y: Math.max(33, L.floorY(0) - 69), w: 22, h: 24 };
  }
  function drawSign(A, S, view) {
    if (PS.UI.mode() || PS.UI.panel.isOpen()) return;
    const b = sign(S, view.loc);
    if (!b) return;
    rect(A, b.x + 10, b.y + 16, 3, 8, '#986d49');
    rect(A, b.x, b.y + 1, b.w, 18, BROWN);
    rect(A, b.x + 1, b.y + 2, b.w - 2, 16, '#ffe6ad');
    A.bigIcon(ICON, b.x + 4, b.y + 3, 2);
  }
  function worldTap(e) {
    if (e.handled || e.S !== PS.state || PS.UI.mode()) return;
    const b = sign(e.S, e.loc);
    if (b && within(e, b.x - 2, b.y - 2, b.w + 4, b.h + 4) && open(e.S, e.loc)) e.handled = true;
  }
  function mapTab(S) {
    if (!S || !houses(S).length) return null;
    const first = { id: ID + ':gesamt', draw(A, x, y, w, h) {
      A.bigIcon(ICON, x + Math.floor((w - 28) / 2), y + 3, 4);
      text(A, 'STRASSE', x + w / 2, y + h - 8, 1, INK);
    }, tap(st) { return open(st, null, true); } };
    const items = houses(S).map((id) => ({ id: ID + ':' + id, draw(A, x, y, w, h) {
      house(A, S, id, x + 7, y + h - 10, w - 14, 17, false);
      text(A, NAMES[id], x + w / 2, y + h - 6, 1, INK);
    }, tap(st) { return open(st, id); } }));
    return { icon: ICON, items: [first].concat(items) };
  }
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Außenansichten', canDisable: true,
    optional: ['nachbarn', 'grosseltern', 'grundstueck'],
    icons: { [ICON]: { rows: ['..rr...','.rrrr..','rrrrrr.','.ww..gg','.wkw.g.','.www.g.','kkkkkkk'], pal: { r:'#b65e55', w:'#f6d9a8', k:'#897468', g:'#7dad6b' } },
      [DOOR]: { rows: ['.kkkkk.','.kwwwk.','.kwgwk.','.kwwkk.','.kwwkk.','.kwwwk.','kkkkkkk'], pal: { k:'#875e4a', w:'#d4a579', g:'#e4ddaa' } } },
    render: [{ id: ID + ':wegweiser', z: PS.Z.SELECT - 1, draw: drawSign }],
    on: { worldTapped: worldTap },
    ui: { modes: { [MODE]: { vollbild: true, blocksWorld: true, draw, down, up, move() {}, exit() { session = null; } } },
      parentMenu: [{ id: ID + ':zeigen', label: 'Straße und Hausfassaden ansehen', run(S) {
        if (!open(S, null, true)) return 'Die Ansicht ist gerade nicht verfügbar.';
        PS.UI.closeMenu(); return '';
      } }] },
    api: { oeffnen: open, schliessen: close, kartenReiter: mapTab, haeuser: houses,
      wegweiser: sign, ansicht: () => session ? session.house || 'strasse' : null, grundrissStrasse: streetCells },
  });
})(globalThis.PS = globalThis.PS || {});
