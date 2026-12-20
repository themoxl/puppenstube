// Puppenstube – Pixel-Art: alles wird zur Laufzeit mit Rechtecken in ein kleines Raster gezeichnet
// und dann ohne Glättung hochskaliert. Keine Bilddateien nötig. Spur A.
// Diese Datei: Primitive (R, P, box, map, icon, theme, sprite, g(), view()), drawObject, Blasen, Auswahlmarkierung,
// und die Nähte für PS.Render.frame (Spur C): drawObjects (Möbel je Schicht), drawActors (Figuren, Tiere).
// Weitere Einträge in PS.Art: 41-figuren.js (drawChar, faceFor, drawHead, face, charBox), 43-himmel.js
// (drawSky, drawNight), 62-ui-zeichnen.js (uiButton, needMeter, UI_ICONS), 26-partikel.js (drawParticles),
// packs/00-grundhaus/30-haus.js (drawGround, drawHouse, drawDoors), packs/01-katze.js (drawCat).
// Die Zeichenfunktion je Objekttyp ist PS.R.types[typ].draw (Grundhaus: packs/00-grundhaus/10-moebel.js).
// Ein Typ, dessen Pack in Quarantäne ist oder dessen draw wirft, erscheint als graue Kiste (02 §2 Regel 8).
// Stand A2: Figuren hinter ihrem Objekt über pose.behind, Höhe für Blase aus der Lebensphase; Auswahlklammern um charBox.
// (PS.Sim.metricsOf). Gezeichnet wird nur, was im angezeigten Ort ist (PS.Loc.visibleIn, Spur D, sobald es das
// gibt; vorher alles); unsichtbare Posen (hidden) bekommen keine Auswahlmarkierung.
// Stand A3: icon(name) findet Kern-Symbole, PS.R.icons der Packs und Symbole von Bedürfnissen (needs[n].icon,
// Name oder { rows, pal }). Blase über dem Kopf: Gedanke (niedriges Bedürfnis) oder Symbol einer neuen Stimmung
// (c.bubble, 2,6 s); bei der ausgewählten Figur bleibt das Stimmungssymbol stehen (02 §4.6).
// Stand HD (plan/04 §5, H1-B): gezeichnet wird in ein 2×-Raster (PS.RES, Welt-Transformation in 42-render.js).
// R/P/box/map bleiben ganzzahlig (alte draw-Funktionen erscheinen 2×2-gepixelt), R2/P2 runden auf 0,5 (Sprite-px).
// Typen mit sprite (Name oder Funktion (o, S, night) → Name) zeichnen ein Bild über PS.Sprites.draw, danach
// overlay; fehlt das Bild, läuft draw wie bisher (Mischbetrieb). A.spr(name, x, y, flip) für Hooks und Orte;
// icon(name) nimmt icon.<name>, falls es das Bild gibt. A.glowSoft(cx, cy, rx, ry, col, a): weicher runder Lichtschein
// für glow-Funktionen und Nachthaken (statt halbdurchsichtiger Rechtecke). drawCarried: Getragenes über der Leiste.
// Stand A4: Wer auf dem Arm einer Figur oder eines Tieres ist (Modus carried, Spur E), wird direkt nach seinem
// Halter gezeichnet, in dessen Schicht (02 §4.10 „Tragen“); der Halter hält die Arme vor dem Bauch (41-figuren.js).
(function (PS) {
  'use strict';
  const W = PS.W, C = PS.C;
  const types = PS.R.types;  // Registry, gefüllt von PS.Packs.activate (Typen kommen aus den Packs)
  const A = (PS.Art = PS.Art || {});

  let g = null; // aktueller 2D-Kontext (logische Pixel)
  let view = null; // aktuelle Ansicht { camX, viewW, H, extra, loc? } (setzt begin)

  // Ist e (Figur, Tier, Objekt) im angezeigten Ort? Über PS.Loc.visibleIn (Spur D, Feature-Abfrage); ohne: ja.
  function shown(e, S, v) {
    const vis = PS.Loc && PS.Loc.visibleIn;
    return !vis || !!vis(e, v ? v.loc : undefined, S);
  }
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const P = (x, y, col) => R(x, y, 1, 1, col);
  // Halbpixel (plan/04 §5.3): Raster 0,5 logische px = 1 Sprite-px, für neue Code-Effekte
  const half = (v) => Math.round(v * 2) / 2;
  const R2 = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(half(x), half(y), half(w), half(h)); };
  const P2 = (x, y, col) => R2(x, y, 0.5, 0.5, col);
  // Weicher, runder Lichtschein (QA hd-1: Laternen, Fenster, Lampions statt harter Rechtecke): Ellipse um (cx, cy)
  // mit den Radien rx, ry in Farbe col (#rrggbb), Deckkraft a (Vorgabe 0,5) in der Mitte, nach außen auf 0.
  // Im Browser ein Radialverlauf; ohne Verlauf (Node, Zählkontext) drei gestufte Halbpixel-Ellipsen.
  const GLOW_RGB = {};
  function rgbOf(col) {
    const hit = GLOW_RGB[col];
    if (hit) return hit;
    const m = /^#([0-9a-f]{6})$/i.exec(String(col));
    const n = m ? parseInt(m[1], 16) : 0xffe9a8;
    return (GLOW_RGB[col] = ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255));
  }
  function glowSoft(cx, cy, rx, ry, col, a) {
    if (!g || !(rx > 0) || !(ry > 0)) return;
    a = a == null ? 0.5 : Math.max(0, Math.min(1, a));
    const gr = typeof g.createRadialGradient === 'function' && typeof g.arc === 'function'
      ? g.createRadialGradient(0, 0, 0, 0, 0, rx) : null;
    if (gr && typeof gr.addColorStop === 'function') {
      const c = rgbOf(col);
      g.save();
      g.translate(cx, cy);
      g.scale(1, ry / rx);
      gr.addColorStop(0, 'rgba(' + c + ',' + a + ')');
      gr.addColorStop(0.45, 'rgba(' + c + ',' + (a * 0.55) + ')');
      gr.addColorStop(1, 'rgba(' + c + ',0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, rx, 0, Math.PI * 2);
      g.fill();
      g.restore();
      return;
    }
    const ga = g.globalAlpha;
    g.globalAlpha = ga * a / 3;
    for (let i = 3; i >= 1; i--) {
      const w = rx * i / 3, h = ry * i / 3;
      R2(cx - w * 0.7, cy - h, w * 1.4, h * 2, col);
      R2(cx - w, cy - h * 0.7, w * 2, h * 1.4, col);
    }
    g.globalAlpha = ga;
  }
  // Sprite zeichnen (Anker nach Frame: Pivot-Slice, sonst unten links); flip spiegelt; pal = Umfärbe-Schlüssel
  // (PS.Sprites.recolor, z. B. Fellfarbe oder Figurensatz; hd-int)
  const OPT_SPR = { flip: false, anchor: null, pal: null, alpha: null };
  function spr(name, x, y, flip, anchor, pal) {
    OPT_SPR.flip = !!flip;
    OPT_SPR.anchor = anchor || null;
    OPT_SPR.pal = pal || null;
    const ok = !!PS.Sprites && PS.Sprites.draw(g, name, x, y, OPT_SPR);
    OPT_SPR.pal = null;
    return ok;
  }
  // Rechteck mit Umriss
  const box = (x, y, w, h, fill, ink) => { R(x, y, w, h, ink || C.ink); R(x + 1, y + 1, w - 2, h - 2, fill); };

  // Kleine Pixelkarten (Zeichen → Farbe)
  function map(x, y, rows, pal) {
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < row.length; i++) {
        const col = pal[row[i]];
        if (col) P(x + i, y + j, col);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Symbole (7×7) für Bedürfnisse und Blasen
  const ICONS = {
    hunger: { rows: ['...g...', '..gg...', '.rrrrr.', 'rrrrwrr', 'rrrrrrr', 'rrrrrrr', '.rr.rr.'], pal: { g: '#5aa845', r: '#e5534b', w: '#ffb3ad' } },
    energy: { rows: ['..yyy..', '.yy....', 'yy.....', 'yy.....', 'yy.....', '.yy....', '..yyy..'], pal: { y: '#f7d354' } },
    fun: { rows: ['...y...', '...y...', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', 'y.....y'], pal: { y: '#f29b4a' } },
    hygiene: { rows: ['...b...', '..bbb..', '.bbwbb.', '.bwbbb.', 'bbbbbbb', 'bbbbbbb', '.bbbbb.'], pal: { b: '#5b9bd5', w: '#d4f1ff' } },
    heart: { rows: ['.rr.rr.', 'rrrrrrr', 'rrwrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], pal: { r: '#f25f7a', w: '#ffd0da' } },
    note: { rows: ['...kkk.', '...k.k.', '...k.k.', '...k.k.', '.kkk.k.', 'kkkkkk.', '.kk....'], pal: { k: '#6b4a9a' } },
    star: { rows: ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...y.'], pal: { y: '#f7d354' } },
    flower: { rows: ['.p...p.', 'ppp.ppp', '.ppyp p', '..yyy..', '.ppypp.', 'ppp.ppp', '.p...p.'], pal: { p: '#f49ac1', y: '#f7d354' } },
    zzz: { rows: ['bbbb', '..b.', '.b..', 'bbbb'], pal: { b: '#7d8cd9' } },
  };
  const hasOwn = Object.prototype.hasOwnProperty;
  /**
   * Symbol zu einem Namen: Kern-Symbol, PS.R.icons (Packs) oder Symbol des Bedürfnisses dieses Namens
   * (needs[n].icon: Name oder { rows, pal }); ein { rows, pal } direkt. Sonst null.
   */
  function iconDef(name, depth) {
    if (!name) return null;
    if (typeof name === 'object') return name.rows && name.pal ? name : null;
    if (hasOwn.call(ICONS, name)) return ICONS[name];
    const reg = PS.R.icons;
    if (reg && hasOwn.call(reg, name)) return reg[name];
    const n = PS.R.needs && hasOwn.call(PS.R.needs, name) ? PS.R.needs[name] : null;
    if (n && n.icon && n.icon !== name && !depth) return iconDef(n.icon, 1);
    return null;
  }
  // Symbol-Bild icon.<name> (14×14 Sprite-px), sonst die 7×7-Karte (2×2-gepixelt); x, y = linke obere Ecke
  const OPT_ICON = { anchor: 'oben' };
  function icon(name, x, y) {
    if (typeof name === 'string' && PS.Sprites && PS.Sprites.drawable('icon.' + name)) {
      PS.Sprites.draw(g, 'icon.' + name, Math.round(x), Math.round(y), OPT_ICON);
      return;
    }
    const ic = iconDef(name);
    if (ic) map(Math.round(x), Math.round(y), ic.rows, ic.pal);
  }

  // ---------------------------------------------------------------------------
  // Möbel
  // Bild eines Typs: t.sprite (Name oder Funktion (o, S, night) → Name). Fehler zählen wie in draw (Quarantäne).
  // Liefert den Namen, '' bei Fehler (graue Kiste), null ohne sprite (draw zeichnet), false = bewusst nichts.
  // Die Funktion darf auch { name, flip, dx, dy, pal } liefern (Lage-Angaben wie t.spriteOpts, s. u.).
  // Zusätzlich (hd-int, Kern-Wunsch vieler Packs): t.spriteOpts(o, S, night) → { flip, dx, dy, pal } | null:
  //   flip spiegelt das Bild im eigenen Rechteck (mit Anker-Slice um x + w/2), dx/dy versetzen es samt overlay
  //   (logisch, Halbpixel), pal ist ein Umfärbe-Schlüssel (PS.Sprites.recolor).
  //   t.spriteTheme: true färbt das Bild nach den Themenfarben (Gras, Laub, Boden, Dach) wie die Ortsbilder.
  const SO = { flip: false, dx: 0, dy: 0, pal: null };
  function takeOpts(r) {
    if (!r || typeof r !== 'object') return;
    if (r.flip) SO.flip = true;
    if (typeof r.dx === 'number' && isFinite(r.dx)) SO.dx += r.dx;
    if (typeof r.dy === 'number' && isFinite(r.dy)) SO.dy += r.dy;
    if (typeof r.pal === 'string' && r.pal) SO.pal = r.pal;
  }
  function spriteOf(t, o, S, isNight, owner) {
    const sp = t.sprite;
    SO.flip = false; SO.dx = 0; SO.dy = 0; SO.pal = null;
    if (sp == null) return null;
    let n = sp;
    try {
      if (typeof sp === 'function') {
        n = sp.call(t, o, S, isNight);
        if (n && typeof n === 'object') { takeOpts(n); n = n.name; }
      }
      if (n === false) return false;
      if (typeof n !== 'string' || !n) return null;
      if (typeof t.spriteOpts === 'function') takeOpts(t.spriteOpts(o, S, isNight));
      return n;
    } catch (err) {
      g.globalAlpha = 1;
      PS.Packs.fail(owner, err, 'sprite');   // strikter Modus: wirft
      return '';
    }
  }
  const OPT_TYPE = { flip: false, anchor: null, pal: null, alpha: null };

  function drawObject(S, o, isNight) {
    const t = types[o.type];
    const r = PS.Loc.of(o).objRect(o);      // Geometrie des Orts (Wand/Decke in fremden Orten)
    let x = r.x, y = r.y;
    if (o.held) y = o.heldY - t.h;
    else if (o.fallY != null) y += o.fallY;
    const s = o.state;
    const wv = s.wiggle > 0 ? Math.sin(S.time * 30) * Math.min(1, s.wiggle) * 1.5 : 0;
    const f = t.draw;
    const owner = PS.Packs.owner('types', o.type);
    if (owner && PS.Packs.blocked(owner)) { box(x + Math.round(wv), y, t.w, t.h, C.grey); return; }
    // HD-Bild (plan/04 §5.4): Wackeln auf Halbpixel; fehlt das Bild, übernimmt draw (Mischbetrieb)
    const name = t.sprite != null ? spriteOf(t, o, S, isNight, owner) : null;
    if (name === '') { box(x + Math.round(wv), y, t.w, t.h, C.grey); return; }
    if (name === false) return;                // sprite sagt: jetzt nichts zeichnen (z. B. eingesammelt, weggefahren)
    if (name) {
      const Sp = PS.Sprites;
      if (Sp && Sp.drawable(name)) {
        const sx = x + half(wv) + SO.dx, sy = y + SO.dy;
        let ax = sx;
        if (SO.flip) { const fr = Sp.frame(name); if (fr && fr.pivot) ax = sx + t.w; }   // mit Anker: im Rechteck spiegeln
        OPT_TYPE.flip = SO.flip;
        OPT_TYPE.pal = SO.pal || (t.spriteTheme && PS.Render && PS.Render.themePal ? PS.Render.themePal(name) : null);
        Sp.draw(g, name, ax, sy + t.h, OPT_TYPE);
        OPT_TYPE.flip = false; OPT_TYPE.pal = null;
        if (typeof t.overlay === 'function') {
          try { t.overlay(sx, sy, t.w, t.h, s, S, o, isNight); } catch (err) { g.globalAlpha = 1; PS.Packs.fail(owner, err, 'overlay'); }
          g.globalAlpha = 1;
        }
        return;
      }
      if (!f) {
        if (Sp && !Sp.has(name)) { Sp.miss(name); box(x + Math.round(wv), y, t.w, t.h, C.grey); }
        return;                                // Bild lädt noch: kurz nichts
      }
    }
    x += Math.round(wv);
    if (!f) { box(x, y, t.w, t.h, C.grey); return; }
    try {
      f(x, y, t.w, t.h, s, S, o, isNight);
    } catch (err) {
      g.globalAlpha = 1;
      PS.Packs.fail(owner, err, 'draw');     // strikter Modus: wirft
      box(x, y, t.w, t.h, C.grey);
    }
  }

  // Möbel einer Zeichenschicht (Naht C → A: PS.Render.frame ruft das je Schicht).
  // PS.Z.WALL_OBJ: Wand- und Deckengegenstände; OBJECTS: übrige auf dem Boden; HELD: getragene.
  // Reihenfolge: PS.drawOrder (Ebene, dann Platz in S.objects).
  function drawObjects(S, view, z) {
    const Z = PS.Z, T = types;
    const night = PS.Sim.daylight(S.clock) < 0.5;
    const order = PS.drawOrder(S);
    for (let i = 0; i < order.length; i++) {
      const o = order[i], t = T[o.type];
      const onWall = !!(t.wall || t.ceiling);
      if ((z === Z.WALL_OBJ ? onWall : !onWall && (z === Z.HELD) === !!o.held) && shown(o, S, view)) drawObject(S, o, night);
    }
  }

  // Figuren hinter ihrem Objekt (Pose mit behind, heute: in der Wanne) liegen hinter dem Möbel
  const behind = (c) => !!PS.Sim.poseDef(PS.Sim.poseName(c)).behind;
  const lifted = (c) => c.mode === 'held' || c.mode === 'fall';
  // Auf dem Arm einer Figur oder eines Tieres (Modus carried, e.carrier.kind 'char'/'pet', Spur E): wird direkt
  // nach dem Halter gezeichnet, nicht in seiner eigenen Reihe. Mitfahrer auf Objekten (kind 'obj') wie andere.
  const onArm = (e) => e.mode === 'carried' && !!e.carrier && (e.carrier.kind === 'char' || e.carrier.kind === 'pet');

  // Was by auf dem Arm trägt (kind 'char' für Figuren, 'pet' für Tiere), gleich danach zeichnen; eine Figur als
  // Halter legt danach die Arme noch einmal vor das Getragene (PS.Art.drawCarryArms, 41-figuren.js)
  function drawRiders(S, view, by, kind) {
    const chars = S.chars, pets = PS.Pets.list(S);
    let any = false;
    for (let i = 0; i < chars.length; i++) {
      const r = chars[i];
      if (onArm(r) && r.carrier.kind === kind && r.carrier.id === by.id && r !== by && shown(r, S, view)) {
        PS.Art.drawChar(S, r);
        drawRiders(S, view, r, 'char');
        any = true;
      }
    }
    for (let i = 0; i < pets.length; i++) {
      const r = pets[i];
      if (onArm(r) && r.carrier.kind === kind && r.carrier.id === by.id && r !== by && shown(r, S, view)) {
        PS.Pets.draw(S, r);
        any = true;
      }
    }
    if (any && kind === 'char') PS.Art.drawCarryArms(S, by);
  }
  function drawCharAndRiders(S, view, c) {
    PS.Art.drawChar(S, c);
    drawRiders(S, view, c, 'char');
  }
  function drawPetAndRiders(S, view, pet) {
    PS.Pets.draw(S, pet);
    drawRiders(S, view, pet, 'pet');
  }

  // Figuren und Tiere einer Zeichenschicht (Naht C → A; Tiere über PS.Pets.draw, Spur E).
  // PS.Z.OBJECTS: Figuren hinter ihrem Objekt (vor den Möbeln gezeichnet); ACTORS: Tiere, dann Figuren;
  // HELD: getragene und fallende Figuren, dann getragene Tiere. Wer auf dem Arm ist, folgt jeweils seinem Halter.
  function drawActors(S, view, z) {
    const Z = PS.Z, pets = PS.Pets.list(S);
    if (z === Z.OBJECTS) {
      for (const c of S.chars) if (behind(c) && !onArm(c) && shown(c, S, view)) drawCharAndRiders(S, view, c);
    } else if (z === Z.ACTORS) {
      for (let i = 0; i < pets.length; i++) if (pets[i].mode !== 'held' && !onArm(pets[i]) && shown(pets[i], S, view)) drawPetAndRiders(S, view, pets[i]);
      for (const c of S.chars) if (!lifted(c) && !behind(c) && !onArm(c) && shown(c, S, view)) drawCharAndRiders(S, view, c);
    } else if (z === Z.HELD) {
      for (const c of S.chars) if (lifted(c) && shown(c, S, view)) drawCharAndRiders(S, view, c);
      for (let i = 0; i < pets.length; i++) if (pets[i].mode === 'held' && shown(pets[i], S, view)) drawPetAndRiders(S, view, pets[i]);
    }
  }

  // Getragenes (PS.UI.carried) noch einmal über der Oberfläche zeichnen (42-render.js); nur, was in HELD liegt
  function drawCarried(S, view, car) {
    const e = car && car.e;
    if (!e || !shown(e, S, view)) return;
    if (car.kind === 'obj') { if (e.held) drawObject(S, e, PS.Sim.daylight(S.clock) < 0.5); }
    else if (car.kind === 'char') { if (lifted(e)) drawCharAndRiders(S, view, e); }
    else if (e.mode === 'held') drawPetAndRiders(S, view, e);
  }

  // Themenfarbe (02 §4.13): Farbe aus PS.Theme (43-himmel.js, Spur D), sonst fallback
  const theme = (key, fallback) => PS.Theme.get(key, fallback);

  // Unbewegtes Bild (02 §4.4): einmal zeichnen, dann nur ausgeben. Liefert { key, w, h, draw(x, y) }.
  // Zwischenspeicher (Offscreen-Canvas + drawImage) über PS.Render.sprite, sobald Spur C es anbietet; sonst
  // ruft draw drawFn(x, y) direkt (so auch unter Node).
  const sprites = {};
  function sprite(key, w, h, drawFn) {
    if (PS.Render && PS.Render.sprite) return PS.Render.sprite(key, w, h, drawFn);
    return sprites[key] || (sprites[key] = { key, w, h, draw(x, y) { drawFn(x, y); } });
  }

  // Auswahl-Markierung: helle Eckklammern mit dunklem Rand, unabhängig von Gefühls-/Herzpartikeln.
  // Neben dem Körper statt über Gesicht oder Gedankenblase; auch nachts und auf jeder Tapete deutlich.
  function drawSelect(S, c) {
    if (PS.Sim.poseDef(PS.Sim.poseName(c)).hidden || !shown(c, S, view)) return;
    const b = PS.Art.charBox(c);
    const x0 = Math.floor(b.x0) - 2, x1 = Math.ceil(b.x1) + 2;
    const y0 = Math.floor(b.y0), y1 = Math.ceil(b.y1) - 1;
    const col = '#fff3b0';
    for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
      const rx = dx > 0 ? x : x - 5, ry = dy > 0 ? y : y - 5;
      R(rx - 1, y - 1, 7, 3, C.ink); R(x - 1, ry - 1, 3, 7, C.ink);
      R(rx, y, 6, 1, col); R(x, ry, 1, 6, col);
    }
  }

  // Blase über dem Kopf: c.bubble (Gedanke oder neue Stimmung), sonst bei der ausgewählten Figur das Symbol ihrer
  // Stimmung (bleibt stehen). Nicht bei unsichtbarer Pose oder in einem anderen Ort.
  function drawBubble(S, c) {
    let ic = null, pop = 1;
    if (c.bubble) { ic = c.bubble.icon; pop = Math.min(1, c.bubble.t * 5); }
    else if (S.selectedId === c.id) ic = PS.Sim.moodIcon(c);
    if (!ic || pop < 0.3 || !shown(c, S, view)) return;
    if (!c.bubble && PS.Sim.poseDef(PS.Sim.poseName(c)).hidden) return;
    const h = PS.Sim.metricsOf(c).h;
    const x = Math.round(c.x + 8), y = Math.round(c.y - h - 18);
    R(x - 1, y - 1, 13, 12, C.ink);
    R(x, y, 11, 10, C.white);
    P(x - 1, y - 1, 'rgba(0,0,0,0)');
    P(x - 2, y + 11, C.ink); P(x - 1, y + 10, C.white);
    P(x - 4, y + 13, C.ink);
    icon(ic, x + 2, y + 1);
  }

  Object.assign(A, {
    begin(ctx, v) { g = ctx; view = v || PS.view || null; },
    g: () => g,                // aktueller Kontext (für globalAlpha)
    view: () => view,          // aktuelle Ansicht { camX, viewW, H, extra }
    R, P, R2, P2, glowSoft, spr, box, map, icon, iconDef, theme, sprite,
    drawObject, drawObjects, drawActors, drawCarried, drawSelect, drawBubble,
  });
})(globalThis.PS = globalThis.PS || {});
