// Puppenstube – Oberfläche zeichnen: Knöpfe, Bedürfnisse, Symbole, Bildtafel, Ortsknöpfe (PS.Art.uiButton, uiIcon,
// needMeter, panelBox, tileBox, tabButton, pageDots, locButton, bigIcon, mapTile, mapButton, sendBadge, MAP_ICON).
// Spur C. Maße nach 03 §5: Knöpfe 16×17, Knopf Landkarte 24×23 (plan/09), Symbole 7×7, Kacheln 48×44,
// Seitenpunkte 2×2, aktiv gelb. Nur Rechtecke; Text nur für Erwachsene hinter kern.beschriftung (reiseText, hd-10).
// HD (plan/04 §8): Gibt es die Frames aus src/core-art/art/ui.* und symbole.* (PS.Sprites.has, Phase 1 fertig), zeichnet
// die Oberfläche nur über A.spr bzw. PS.Sprites.draw/nine; Plätze, Maße und Trefferflächen bleiben logisch. Fehlen
// sie (Node ohne Bilddaten, H1-B noch nicht da), zeichnen die Rechtecke wie bisher (Rückfall).
(function (PS) {
  'use strict';
  const C = PS.C, U = PS.U;
  const A = PS.Art, R = A.R, map = A.map, icon = A.icon, box = A.box;   // aus 40-art.js

  const CREAM = '#fffaf2', SHADE = '#e0d2c2', ACTIVE = '#fff3b0', TILE = '#f6ecdf', DOT = '#d6c6b2';
  const INK = { k: C.ink };

  // ---------------------------------------------------------------------------
  // Sprites (HD): Frame da und dekodiert? Dann oben links (x, y) zeichnen; Anker der Frames ist unten links.
  function hasSpr(name) {
    const SP = PS.Sprites;
    return !!(SP && SP.has && SP.has(name) && (!SP.ready || SP.ready()));
  }
  function spr(name, x, y, pal) {
    const sz = PS.Sprites.size(name);
    const by = y + (sz ? sz.h / 2 : 0);
    if (A.spr) A.spr(name, x, by, false, null, pal);
    else PS.Sprites.draw(A.g(), name, x, by, pal ? { pal } : null);
  }
  // k-fach vergrößert (ganzzahlig, nie krumm, 04 §8): über die Transformation, ein drawImage
  function sprScaled(name, x, y, k, pal) {
    if (k === 1) { spr(name, x, y, pal); return; }
    const g = A.g();
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    spr(name, 0, 0, pal);
    g.restore();
  }
  // Dach in der Hausfarbe des Spiels (plan/09): Umfärbe-Schlüssel für den Frame f (Rampe RAMPS.roof → Farbe), gemerkt
  const ROOF = ['#7a2a3a', '#b23e3a', '#d9544d', '#ea7a6c', '#f7aa92'];   // tools/pixel RAMPS.roof
  const roofPals = {};
  function roofPal(f, roof) {
    const Sp = PS.Sprites, k = f + roof;
    if (!roof || !Sp || !Sp.recolor) return null;
    return k in roofPals ? roofPals[k] : (roofPals[k] = Sp.recolor(f, Sp.rampMap(ROOF, Sp.rampFrom(roof))));
  }
  const roofRows = (d, roof) => (roof && d.pal && d.pal.r ? { rows: d.rows, pal: Object.assign({}, d.pal, { r: roof }) } : d);
  function nine(name, x, y, w, h) { PS.Sprites.nine(A.g(), name, x, y, w, h); }
  // Frame eines Symbols: ui.<name> (Knopfsymbole, 14×14) vor icon.<name>; HOUSE_ICON/MAP_ICON → ui.ort.haus/ui.karte;
  // ein Frame-Name 'ui.ort.<locId>' (Ortssymbol, plan/04 §8) oder 'ui.spiele.*' (Spielauswahl) steht für sich
  function iconFrame(ic, big) {
    let n = null;
    if (ic === HOUSE_ICON) n = 'ui.ort.haus';
    else if (ic === MAP_ICON) n = 'ui.karte';
    else if (typeof ic === 'string') {
      if (ic.indexOf('ui.ort.') === 0 || ic.indexOf('ui.spiele.') === 0) n = ic;
      else if (UI_ICONS[ic] && hasSpr('ui.' + ic)) n = 'ui.' + ic;
      else n = 'icon.' + ic;
    }
    if (!n) return null;
    if (big && hasSpr(n + '.gross')) return n + '.gross';
    return hasSpr(n) ? n : null;
  }

  // Oberfläche (Bildschirmkoordinaten im logischen Raster). Einfarbige Symbole: k = C.ink.
  const UI_ICONS = {
    sound: ['..k....', '.kk..k.', 'kkk.k..', 'kkk.k.k', 'kkk.k..', '.kk..k.', '..k....'],
    mute: ['..k....', '.kk....', 'kkk.k.k', 'kkk..k.', 'kkk.k.k', '.kk....', '..k....'],
    sun: ['k..k..k', '.k.k.k.', '..kkk..', 'kkkkkkk', '..kkk..', '.k.k.k.', 'k..k..k'],
    moon: ['..kkk..', '.kk....', 'kk.....', 'kk.....', 'kk.....', '.kk....', '..kkk..'],
    full: ['kkk.kkk', 'k.....k', 'k.....k', '.......', 'k.....k', 'k.....k', 'kkk.kkk'],
    gear: ['..k.k..', '.kkkkk.', 'kkk.kkk', 'kk...kk', 'kkk.kkk', '.kkkkk.', '..k.k..'],
    house: ['...k...', '..kkk..', '.kkkkk.', 'kkkkkkk', '.k...k.', '.k.k.k.', '.kkkkk.'],
    back: ['...k...', '..kk...', '.kkkkkk', 'kkkkkkk', '.kkkkkk', '..kk...', '...k...'],
    prev: ['....k..', '...kk..', '..kkk..', '.kkkk..', '..kkk..', '...kk..', '....k..'],
    next: ['..k....', '..kk...', '..kkk..', '..kkkk.', '..kkk..', '..kk...', '..k....'],
    family: ['.kk.kk.', 'kkkkkkk', 'kkkkkkk', '.kk.kk.', '..k.k..', '.kkkkk.', 'kk.k.kk'],
    eye: ['.......', '..kkk..', '.k...k.', 'k.kkk.k', '.k...k.', '..kkk..', '.......'],
    journey: ['.kkk...', 'kk.kk..', 'k...k..', '.kkk...', '..k.k..', '...kkk.', '..kkkkk'],
    director: ['kkkkkkk', 'k.k.k.k', 'kkkkkkk', 'k.....k', 'k..k..k', 'k.kkk.k', 'kkkkkkk'],
    check: ['......k', '.....kk', '....kk.', 'k..kk..', 'kkkk...', '.kk....', '.......'],
    zoomIn: ['.kkk...', 'k.k.k..', 'kkkkk..', 'k.k.k..', '.kkk...', '....kk.', '.....kk'],
    zoomOut: ['.kkk...', 'k...k..', 'kkkkk..', 'k...k..', '.kkk...', '....kk.', '.....kk'],
    skip: ['k.....k', '.k...k.', '..k.k..', '...k...', '..k.k..', '.k...k.', 'k.....k'],
    undo: ['..k....', '.kk....', 'kkkkkk.', '.kk...k', '..k...k', '.....k.', '..kkk..'],
    guideHand: ['..kk...', '..kk...', '..kk...', 'k.kkkk.', 'kkkkkkk', '.kkkkk.', '..kkk..'],
    down: ['.......', 'kkkkkkk', '.kkkkk.', '..kkk..', '...k...', '.......', '.......'],
    // Möbel-Schloss (Knopf unten links): zu = Möbel stehen fest, auf = verschiebbar (HD: ui.schloss(.auf), ui_unterwegs)
    schloss: ['..kkk..', '.k...k.', '.k...k.', 'kkkkkkk', 'kkk.kkk', 'kkk.kkk', 'kkkkkkk'],
    'schloss.auf': ['..kkk..', '.k...k.', '.k.....', 'kkkkkkk', 'kkk.kkk', 'kkk.kkk', 'kkkkkkk'],
    // Personenleiste (hd-11): Aktentasche = arbeitet
    arbeit: ['..kkk..', '.k...k.', 'kkkkkkk', 'k.....k', 'kkkkkkk', 'k.....k', 'kkkkkkk'],
  };
  // Ortssymbol für Orte ohne eigenes icon (Haus mit rotem Dach, 03 §5.15)
  const HOUSE_ICON = {
    rows: ['...r...', '..rrr..', '.rrrrr.', 'rrrrrrr', '.wwwww.', '.wkwbw.', '.wkwww.'],
    pal: { r: C.roof, w: C.wallOut, k: C.ink, b: C.glass },
  };

  // Landkarte (letzter Knopf der Ortsleiste, Entscheidung 3): Land, Wasser und eine rote Stecknadel
  const MAP_ICON = {
    rows: ['gg.r.gg', 'g.rrr.g', 'gg.r.bb', 'ggg.bbb', 'gbbbbgg', 'bbbgggg', 'bbggggg'],
    pal: { g: C.grass, b: '#6fb7e8', r: C.red },
  };

  // Symbol: Name aus UI_ICONS (ink), PS.R.icons (Packs) oder PS.Art.icon, oder direkt { rows, pal }.
  // Benannte Symbole gehen über PS.Render.sprite (im Browser einmal gezeichnet, dann drawImage).
  function rawIcon(ic, x, y) {
    const u = UI_ICONS[ic];
    if (u) { map(x, y, u, INK); return; }
    const r = PS.R && PS.R.icons ? PS.R.icons[ic] : null;
    if (r) { map(x, y, r.rows, r.pal); return; }
    icon(ic, x, y);
  }
  const sprites = {};
  function uiIcon(ic, x, y) {
    if (!ic) return;
    const f = iconFrame(ic, false);
    if (f) { spr(f, x, y); return; }
    if (typeof ic === 'object') { if (ic.rows && ic.pal) map(x, y, ic.rows, ic.pal); return; }
    const sp = sprites[ic] || (sprites[ic] = PS.Render.sprite('icon:' + ic, 7, 7, (sx, sy) => rawIcon(ic, sx, sy)));
    sp.draw(x, y);
  }

  // Knopf 16×17 mit Schattenkante und Symbol (uiIcon); aktiv gelb (oder col)
  function uiButton(x, y, name, active, col) {
    const f = active ? 'ui.knopf.aktiv' : 'ui.knopf';
    if (!(active && col) && hasSpr(f)) { spr(f, x, y); uiIcon(name, x + 5, y + 4); return; }
    R(x, y + 1, 16, 15, C.ink);
    R(x + 1, y, 14, 17, C.ink);
    R(x + 1, y + 1, 14, 14, active ? (col || ACTIVE) : CREAM);
    R(x + 1, y + 14, 14, 1, SHADE);
    uiIcon(name, x + 5, y + 4);
  }

  // Symbol eines Bedürfnisses: needs[n].icon (Name oder { rows, pal }), sonst der Name selbst
  function needIcon(need) {
    const d = PS.R && PS.R.needs ? PS.R.needs[need] : null;
    return d && d.icon ? d.icon : need;
  }

  function needMeter(x, y, need, value) {
    if (hasSpr('ui.meter') && hasSpr('ui.meter.rahmen')) {
      spr('ui.meter', x, y);
      uiIcon(needIcon(need), x + 2, y + 2);
      nine('ui.meter.rahmen', x, y + 12, 11, 3);
    } else {
      R(x, y, 11, 11, C.ink);
      R(x + 1, y + 1, 9, 9, CREAM);
      uiIcon(needIcon(need), x + 2, y + 2);
      // Füllstand-Balken darunter
      R(x, y + 12, 11, 3, C.ink);
    }
    const col = value > 60 ? C.green : value > 35 ? C.yellow : C.red;
    R(x + 1, y + 13, Math.max(1, Math.round((value / 100) * 9)), 1, col);
  }

  // Kasten mit 1 px Umriss (Anzeige oben links, Bildtafel)
  function panelBox(x, y, w, h) {
    if (hasSpr('ui.panel')) { nine('ui.panel', x, y, w, h); return; }
    R(x, y, w, h, C.ink);
    R(x + 1, y + 1, w - 2, h - 2, CREAM);
  }

  // Kachel der Bildtafel (48×44): etwas dunkler als die Tafel, Schattenkante unten
  function tileBox(x, y, w, h) {
    if (hasSpr('ui.kachel')) { nine('ui.kachel', x, y, w, h); return; }
    R(x, y, w, h, TILE);
    R(x, y + h - 1, w, 1, SHADE);
  }

  // Reiter der Bildtafel: Knopf, der aktive ist gelb und 2 px höher
  function tabButton(x, y, name, active) {
    const f = active ? 'ui.reiter.aktiv' : 'ui.reiter', ty = active ? y - 2 : y;
    if (hasSpr(f)) { spr(f, x, ty); uiIcon(name, x + 5, ty + 4); return; }
    uiButton(x, ty, name, active);
  }

  // Das Vorzeichen zeigt die nächste Richtung, die drei Punkte zeigen die aktuelle Vergrößerung.
  function zoomButton(x, y, zoom) {
    uiButton(x, y, zoom === 2 ? 'zoomOut' : 'zoomIn', zoom > 1);
    pageDots(x + 8, y + 12, 3, (zoom - 1) * 2);
  }

  // Seitenpunkte 2×2 mit 2 px Abstand, mittig um cx; aktive Seite ink
  function pageDots(cx, y, n, cur) {
    if (n < 2) return;
    const x0 = Math.round(cx - (n * 4 - 2) / 2);
    if (hasSpr('ui.punkt') && hasSpr('ui.punkt.aktiv')) {
      for (let i = 0; i < n; i++) spr(i === cur ? 'ui.punkt.aktiv' : 'ui.punkt', x0 + i * 4, y);
      return;
    }
    for (let i = 0; i < n; i++) R(x0 + i * 4, y, 2, 2, i === cur ? C.ink : DOT);
  }

  // Ortssymbol als Bild (plan/04 §8): Frame ui.ort.<locId> bzw. icon.<locId> aus Kern- oder Pack-Atlas; sonst icon.<name>, wenn das
  // Symbol des Ortes ({ rows, pal }) ein registriertes PS.R.icons[name] ist (dasselbe Objekt oder dieselben Zeilen);
  // sonst null. Einmal je Symbol gesucht (WeakMap), nie im Frame neu.
  const iconNames = new WeakMap();
  function iconNameOf(ic) {
    if (!ic || typeof ic !== 'object' || !Array.isArray(ic.rows)) return null;
    if (iconNames.has(ic)) return iconNames.get(ic);
    const reg = PS.R && PS.R.icons, sig = ic.rows.join('|');
    let name = null;
    if (reg) for (const k in reg) if (reg[k] === ic) { name = k; break; }
    if (!name && reg) for (const k in reg) if (reg[k] && Array.isArray(reg[k].rows) && reg[k].rows.join('|') === sig) { name = k; break; }
    iconNames.set(ic, name);
    return name;
  }
  function locFrame(locId, ic) {
    if (typeof locId === 'string' && locId) {
      if (hasSpr('ui.ort.' + locId)) return 'ui.ort.' + locId;
      if (hasSpr('icon.' + locId)) return locId;                 // icon.<locId> (z. B. icon.grosseltern:omahaus)
    }
    const n = iconNameOf(ic);
    return n && hasSpr('icon.' + n) ? n : null;
  }

  // Ortsknopf (03 §5.15): mehrfarbiges Symbol, aktuell gelb und 2 px nach rechts; heads: Figuren dort, bis zu 4 kleine
  // Köpfe rechts daneben, leicht übereinander (plan/09, statt der Hemdfarben-Punkte; side: Leiste steht eng, gleich).
  // locId (optional): Ortssymbol ui.ort.<locId> vor ic.
  function locButton(x, y, ic, active, heads, hover, side, locId) {
    const bx = x + (active ? 2 : 0);
    uiButton(bx, y, locFrame(locId, ic) || ic || HOUSE_ICON, active || hover);
    const n = heads ? Math.min(4, heads.length) : 0;
    for (let i = n - 1; i >= 0; i--) head(heads[i], bx + 18 + i * 6, y + 14);   // hinten zuerst: der erste liegt vorn
  }

  // kleiner Kopf einer Figur, unten bündig an by (Bildchen der Bedienung: Landkarte, Ortsleiste, Schick-Modus)
  function head(c, x, by) {
    if (!c || typeof c !== 'object' || !c.look) return 0;
    const m = PS.Sim.metricsOf(c);
    A.drawHead(c, x, by - m.hh, m.hw, m.hh, A.faceFor(c, c.mode), c.look);
    return m.hw;
  }
  // Pfötchen 7×7 (Tiere an einem Ort)
  function paw(x, y) {
    if (hasSpr('ui.landkarte.pfote')) { spr('ui.landkarte.pfote', x, y); return; }
    R(x + 1, y + 3, 5, 4, C.ink); R(x, y + 1, 2, 2, C.ink); R(x + 3, y, 2, 2, C.ink); R(x + 5, y + 1, 2, 2, C.ink);
  }
  // „mehr“: Plus und Perlen (keine Ziffern, 03 §5, wie in der Spielzeugkiste), rechts bündig an rx; n ≥ 1, höchstens 5 Perlen
  const BEAD = ['#e8604c', '#f2b33d', '#58b368', '#4a8fd8', '#b070d0'];
  function plusBeads(rx, y, n) {
    const k = Math.min(5, n), bw = 7 + k * 4, bx = rx - bw;
    R(bx, y, bw, 7, C.ink); R(bx + 1, y + 1, bw - 2, 5, '#fff6e0');
    R(bx + 2, y + 3, 3, 1, C.green); R(bx + 3, y + 2, 1, 3, C.green);
    for (let i = 0; i < k; i++) R(bx + 6 + i * 4, y + 2, 3, 3, BEAD[i]);
  }

  // Symbol vergrößert (s px je Punkt): Name (UI_ICONS, PS.R.icons, Kern) oder { rows, pal }
  function iconRows(ic) {
    if (!ic) return null;
    if (typeof ic === 'object') return ic.rows && ic.pal ? ic : null;
    if (UI_ICONS[ic]) return { rows: UI_ICONS[ic], pal: INK };
    return A.iconDef ? A.iconDef(ic) : null;
  }
  function bigIcon(ic, x, y, s, roof) {
    const fb = s % 2 === 0 ? iconFrame(ic, true) : null;      // .gross (28×28 = 14 logisch) bei geradem s
    if (fb && /\.gross$/.test(fb)) { sprScaled(fb, x, y, s / 2, roofPal(fb, roof)); return; }
    const f = iconFrame(ic, false);
    if (f) { sprScaled(f, x, y, s, roofPal(f, roof)); return; }
    const d = roofRows(iconRows(ic) || {}, roof);
    if (!d.rows) return;
    for (let j = 0; j < d.rows.length; j++) {
      const row = d.rows[j];
      for (let i = 0; i < row.length; i++) { const col = d.pal[row[i]]; if (col) R(x + i * s, y + j * s, s, s, col); }
    }
  }

  const ortName = L => {
    const k = (typeof L === 'string' ? L : L && L.id || '').split(':').pop();
    return ({ kita: 'Kindergarten', buecherei: 'Bücherei', omahaus: 'Großeltern' })[k] || (k.charAt(0).toUpperCase() + k.slice(1));
  };
  // Wörter nur für Erwachsene (plan/03 §5: das Kind muss nie lesen). Ortsnamen, Beschriftungen der Reise-Tafeln, Titel und
  // Hinweiszeile (60-ui.js, hd-10) zeichnet reiseText nur mit der Eltern-Einstellung kern.beschriftung („Beschriftungen
  // für Erwachsene“, Standard aus) – die einzige Textstelle dieser Datei. Ohne sie: Kacheln nur mit Symbol (mittig), statt
  // Titel und Hinweis eine Bildzeile aus Köpfen, Ortsbildern und Symbolen (bildZeile).
  const beschriftung = () => !!(PS.Settings && PS.Settings.get && PS.Settings.get('kern', 'beschriftung') === true);
  function reiseText(t, x, y, w, size = 7) {
    if (!t || !beschriftung()) return;
    const g = A.g(); g.save();
    Object.assign(g, { fillStyle: C.ink, font: '600 ' + size + 'px system-ui, sans-serif', textAlign: 'center', textBaseline: 'middle' });
    g.fillText(t, x + w / 2, y, w); g.restore();
  }
  function reiseKachel(x, y, w, h, ic, t, u) {
    const text = !!t && beschriftung();
    bigIcon(ic, x + Math.round((w - 21) / 2), text ? y + 3 : y + Math.round((h - 21) / 2), 3);
    if (!text) return;
    reiseText(t, x + 2, y + h - (u ? 16 : 9), w - 4);
    if (u) reiseText(u, x + 2, y + h - 7, w - 4, 6);
  }
  // Ortsbild eines Ortes für die Bildzeile: ui.ort.<Ort> bzw. icon.<Ort>, sonst das seiner Gruppe, sonst sein Symbol, sonst Haus
  function ortBild(locId) {
    const L = PS.Loc && PS.Loc.get(locId), M = L && L.group && L.group !== L.id ? PS.Loc.get(L.group) : null;
    return locFrame(locId, L && L.icon) || (M && locFrame(M.id, M.icon)) || (L && L.icon) || (M && M.icon) || HOUSE_ICON;
  }
  // Bildzeile statt Wörtern: Teile { c } (Kopf einer Figur, Tier: Pfötchen), { ort } (Ortsbild) oder ein Symbol (Name aus
  // UI_ICONS/icon.*, { rows, pal }), 2 px Abstand. bildBreite: Breite in logischen px; bildZeile: mittig in (x, y, w, h).
  const teilBreite = (t) => (t && typeof t === 'object' && t.c ? (t.c.look ? PS.Sim.metricsOf(t.c).hw : 7) : 7);
  function bildBreite(parts) {
    let w = -2;
    for (const t of parts || []) if (t) w += teilBreite(t) + 2;
    return Math.max(0, w);
  }
  function bildZeile(parts, x, y, w, h) {
    let px = x + Math.round((w - bildBreite(parts)) / 2);
    const iy = y + Math.round((h - 7) / 2);
    for (const t of parts || []) {
      if (!t) continue;
      if (typeof t === 'object' && t.c) { if (t.c.look) head(t.c, px, iy + 7); else paw(px, iy); }
      else uiIcon(typeof t === 'object' && t.ort ? ortBild(t.ort) : t, px, iy);
      px += teilBreite(t) + 2;
    }
  }

  // Kachel der Landkarte (48×44): Himmel oder fester Grund des Ortes, Boden, Ortssymbol 4-fach (ohne icon: Haus; roof:
  // Dach in der Hausfarbe des Spiels). Das Bild ist unbewegt (PS.Render.sprite); darüber der gelbe Rahmen des angezeigten
  // Ortes und wer dort ist (plan/09): bis 4 kleine Köpfe unten, bei mehr Plus und Perlen oben rechts, Tiere als Pfötchen
  // oben links.
  const tiles = {};
  function mapTile(x, y, w, h, key, ic, L, here, heads, pets, roof) {
    const sky = !L || L.sky !== false;
    const lf = locFrame(L && L.id, ic);                // Ortssymbol ui.ort.<locId> bzw. icon.<name> (plan/04 §8), sonst ic
    // Sprites erst nach dem Laden und Ortsname nur mit kern.beschriftung: je eigener Zwischenspeicher
    const hd = (hasSpr('ui.ort.haus') ? ':hd' + (lf ? ':o' : '') : '') + (roof || '') + (beschriftung() ? ':t' : '');
    const sp = tiles[key + hd] || (tiles[key + hd] = PS.Render.sprite('karte:' + key + hd, w, h, (sx, sy) => {
      R(sx + 2, sy + 2, w - 4, h - 19, sky ? C.skyDayBot : (L && L.bg) || C.slabDark);
      R(sx + 2, sy + h - 17, w - 4, 6, sky ? C.grass : U.mix((L && L.bg) || C.slabDark, C.ink, 0.3));
      R(sx + 2, sy + h - 11, w - 4, 8, CREAM);
      bigIcon(lf || ic || HOUSE_ICON, sx + Math.round((w - 21) / 2), sy + 3, 3, roof);
      reiseText(ortName(L || key), sx + 2, sy + h - 7, w - 4);
    }));
    sp.draw(x, y);
    if (here) { R(x, y, w, 2, C.yellow); R(x, y + h - 3, w, 2, C.yellow); R(x, y, 2, h - 1, C.yellow); R(x + w - 2, y, 2, h - 1, C.yellow); }
    const n = heads ? heads.length : 0, k = Math.min(4, n);
    let hw = -1;
    for (let i = 0; i < k; i++) hw += PS.Sim.metricsOf(heads[i]).hw + 1;
    let hx = x + Math.round((w - hw) / 2);
    for (let i = 0; i < k; i++) hx += head(heads[i], hx, y + h - 12) + 1;
    if (n > 4) plusBeads(x + w - 3, y + 3, n - 4);
    if (pets > 0) paw(x + 3, y + 3);
  }

  // Knopf Landkarte (plan/09, 24×23): großer Knopf mit aufgefalteter Karte, aktiv gelb; away: ein anderer Ort als das
  // Zuhause ist zu sehen, dann unten rechts ein rundes Abzeichen mit dem Haus des Spiels (Dach in roof).
  function mapButton(x, y, active, away, roof) {
    if (hasSpr('ui.knopf.gross') && hasSpr('ui.landkarte')) {
      spr(active ? 'ui.knopf.gross.aktiv' : 'ui.knopf.gross', x, y);
      spr('ui.landkarte', x + 2, y + 1);
    } else {
      R(x, y + 1, 24, 21, C.ink); R(x + 1, y, 22, 23, C.ink);
      R(x + 1, y + 1, 22, 19, active ? ACTIVE : CREAM); R(x + 1, y + 20, 22, 2, SHADE);
      bigIcon(MAP_ICON, x + 5, y + 3, 2);
    }
    if (!away) return;
    const bx = x + 15, by = y + 11, L = PS.Loc.get(PS.Loc.home), f = iconFrame(locFrame(PS.Loc.home, L && L.icon), false);
    if (hasSpr('ui.landkarte.abzeichen')) spr('ui.landkarte.abzeichen', bx, by);
    else { R(bx + 1, by, 9, 11, C.ink); R(bx, by + 1, 11, 9, C.ink); R(bx + 1, by + 1, 9, 9, CREAM); }
    if (f) spr(f, bx + 2, by + 2, roofPal(f, roof));
    else { const d = roofRows(HOUSE_ICON, roof); map(bx + 2, by + 2, d.rows, d.pal); }
  }

  // Schick-Modus der Landkarte (plan/09): wer reisen soll, als Kopf (Tier: Pfötchen) in einem Kästchen neben dem Reiter
  function sendBadge(x, y, c) {
    if (Array.isArray(c)) {          // mehrere (Zusammen reisen, hd-7): bis 3 Köpfe nebeneinander, mehr als Perlen
      const cs = c.filter((e) => e && e.look), k = Math.min(3, cs.length);
      if (!k) return;
      let w = 5, hh = 0;
      for (let i = 0; i < k; i++) { const m = PS.Sim.metricsOf(cs[i]); w += m.hw + 1; hh = Math.max(hh, m.hh); }
      panelBox(x, y, w, hh + 6);
      let hx = x + 3;
      for (let i = 0; i < k; i++) hx += head(cs[i], hx, y + 3 + hh) + 1;
      if (cs.length > 3) plusBeads(x + w + 9 + Math.min(5, cs.length - 3) * 4, y + 2, cs.length - 3);   // rechts daneben
      return;
    }
    const m = c && c.look ? PS.Sim.metricsOf(c) : { hw: 7, hh: 7 };
    panelBox(x, y, m.hw + 6, m.hh + 6);
    if (c && c.look) head(c, x + 3, y + 3 + m.hh);
    else paw(x + 3, y + 3);
  }

  // Preis ohne Ziffer (03 §5.5/§5.11), rechts unten an (x, y): 1–5 Münzen (7 breit, je 1 px höher), ab 10 Säckchen,
  // ab 100 Truhe; mit ink-Umriss
  const GOLD = C.yellow, SHINE = '#fff3b0', EDGE = '#d9a93a', EDGE2 = '#c08a2c';
  function priceBadge(x, y, n) {
    if (!(n > 0)) return;
    const pf = n >= 100 ? 'ui.preis.truhe' : n >= 10 ? 'ui.preis.sack' : 'ui.preis.' + Math.max(1, Math.min(5, Math.round(n)));
    if (hasSpr(pf)) { const sz = PS.Sprites.size(pf); spr(pf, x - sz.w / 2, y - sz.h / 2); return; }
    if (n >= 100) { box(x - 13, y - 10, 13, 10, C.brown); R(x - 12, y - 6, 11, 1, GOLD); R(x - 11, y - 9, 4, 1, SHINE); R(x - 8, y - 5, 3, 2, GOLD); return; }
    if (n >= 10) { box(x - 9, y - 9, 9, 9, C.brown); R(x - 8, y - 8, 7, 1, GOLD); R(x - 7, y - 6, 1, 3, '#b07a50'); return; }
    const k = Math.min(5, Math.round(n)), h = k + 2;
    R(x - 9, y - h - 2, 9, h + 2, C.ink);
    for (let i = 0; i < k; i++) {
      const cy = y - 4 - i;
      R(x - 8, cy, 7, 2, GOLD); R(x - 8, cy, 1, 1, SHINE); R(x - 8, cy + 2, 7, 1, i % 2 ? EDGE2 : EDGE);
    }
  }

  // Personenleiste (hd-11, 60-ui.js): runder Kopf in einem Platz 28×27: helle Scheibe, Kopf doppelt groß, darüber ein
  // Ring (r 12, ausgewählt gelb und breiter, r 13), der die Ränder des Kopfes rund abdeckt; unten rechts ein Kästchen mit
  // dem Tun (Symbolname oder null), unten links eines mit dem Ort (Ortssymbol oder null). dim: blass (nicht in der Welt,
  // gerade gezogen). Nur Rechtecke, kein Text; Scheibe und Ringe einmal gezeichnet (PS.Render.sprite).
  const RING = '#f2c230';
  const halb = (r, dy) => Math.floor(Math.sqrt(r * r - dy * dy) + 0.35);
  // Kreisring zwischen ri (innen frei; < 0 = volle Scheibe) und ro um (cx, cy)
  function ring(cx, cy, ro, ri, col) {
    for (let dy = -ro; dy <= ro; dy++) {
      const ho = halb(ro, dy), hi = Math.abs(dy) <= ri ? halb(ri, dy) : -1;
      if (hi < 0) R(cx - ho, cy + dy, ho * 2 + 1, 1, col);
      else { R(cx - ho, cy + dy, ho - hi, 1, col); R(cx + hi + 1, cy + dy, ho - hi, 1, col); }
    }
  }
  const kopfGrund = () => PS.Render.sprite('ui:kopfrund:grund', 27, 27, (x, y) => ring(x + 13, y + 13, 12, -1, CREAM));
  const kopfRing = (sel) => PS.Render.sprite('ui:kopfrund:ring' + (sel ? 1 : 0), 27, 27, (x, y) => {
    if (sel) { ring(x + 13, y + 13, 13, 12, C.ink); ring(x + 13, y + 13, 12, 9, RING); }
    else { ring(x + 13, y + 13, 12, 11, C.ink); ring(x + 13, y + 13, 11, 10, CREAM); }
  });
  function kopfAbzeichen(x, y, ic) {
    R(x, y, 9, 9, C.ink);
    R(x + 1, y + 1, 7, 7, CREAM);
    uiIcon(ic, x + 1, y + 1);
  }
  function kopfRund(x, y, c, chosen, dim, tun, ort) {
    const g = A.g(), m = PS.Sim.metricsOf(c);
    kopfGrund().draw(x, y);
    if (dim) g.globalAlpha = 0.5;
    g.save(); g.translate(x + 14 - m.hw, y + 14 - m.hh); g.scale(2, 2);
    A.drawHead(c, 0, 0, m.hw, m.hh, A.faceFor(c, c.mode || 'idle'), c.look); g.restore();
    g.globalAlpha = 1;
    kopfRing(!!chosen).draw(x, y);
    if (ort) kopfAbzeichen(x - 1, y + 18, ort);
    if (tun) kopfAbzeichen(x + 19, y + 18, tun);
  }

  Object.assign(A, { uiButton, uiIcon, needMeter, panelBox, tileBox, tabButton, pageDots, zoomButton, locButton, priceBadge, bigIcon,
    mapTile, mapButton, sendBadge, ortName, reiseText, reiseKachel, beschriftung, bildBreite, bildZeile, UI_ICONS, HOUSE_ICON, MAP_ICON,
    uiFrame: iconFrame, kopfRund });
})(globalThis.PS = globalThis.PS || {});
