// Puppenstube – Bedienung mit dem Finger (02 §4.16, 03 §5): antippen, tragen, Ansicht schieben, Knöpfe auf
// festen Plätzen, HUD oben Mitte, Anzeige der ausgewählten Figur, Bildtafel, Modus-Stapel, Ablageziele,
// Landkarte, Ortsleiste und Kamera je Ort. Spur C. Aufteilung: oben links Figur (≤ 100×21), oben Mitte ui.hud
// (≤ 60 px), oben rechts Ton, Tag/Nacht, 'oben-rechts'; unten links ab 2 Orten der große Knopf Landkarte, dann
// 'unten-links' mit dem Möbel-Schloss nach der Möbelkiste; unten rechts Zahnrad (1,5 s halten), daneben der Zurück-Pfeil
// eines Modus; links die Ortsleiste nur mit der Eltern-Einstellung kern.ortsleiste (plan/09: die Leiste hat ein Kind
// nicht verstanden). Möbel-Schloss (Wunsch der Eltern): zu (Standard) = Möbel lassen sich nicht ziehen, nur antippen;
// Figuren, Tiere und Dinge immer. Wer ein Möbel benutzt (Auto, Sofa, Bett …), wird beim Ziehen statt des Möbels gefasst.
// Lebendige Puppenstube (plan/10, seit hd-7): Nahansicht (Lupe) und Regieklappe neben dem Zahnrad, ein Schritt zurück
// für die letzte reine Verschiebung (nur, was das Schloss gerade ziehen ließe), Bild-Einführung, Blätterpfeile und
// Reiterfenster der Bildtafel, Familien-Reiter der Landkarte (Familie, Zusammen reisen, Ideen, Geschichten).
// Ein Finger geht an: Knöpfe/HUD/Ortsleiste → Bildtafel → Modi (oberster zuerst) → Welt. Pack-Funktionen laufen
// geschützt (Quarantäne). Nähte: PS.Art.charBox (A), PS.Pets.box (E), L.tapTarget (D), PS.Sim.Cmd.travel (A → D).
// Tests ohne DOM: PS.UI.input.down/move/up(sx, sy) in logischen Bildschirmkoordinaten, PS.UI.update(dt).
// Startbildschirm (plan/06, T1): Ist PS.Titel offen, bekommt er jeden Finger und die Zeit, das Spiel pausiert, HUD weg.
// Vollbild-Ebene (plan/06 §3, QA start-1): Liegt ein Modus mit vollbild: true auf dem Stapel (Familie gründen), bleiben
// von der Spielleiste nur Ton und Zahnrad: keine Pack-Knöpfe, kein Tag/Nacht, kein „Häuser“, keine Anzeigen oben Mitte,
// keine Ortsleiste, kein Kasten der Figur und kein Zurück-Pfeil des Kerns (der Modus bringt seinen eigenen mit).
// Personenleiste (hd-11, Wunsch der Eltern): unten zwischen den Knopfgruppen runde Köpfe aller, die da sind, mit Tun und
// Ort; antippen = auswählen, mit Auswahl ein Ding antippen (oder den Kopf darauf ziehen) = hingehen und benutzen, auch von
// einem anderen Ort aus (erst herreisen). Eltern-Einstellung kern.personenleiste (Standard an).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;

  const V = (PS.view = {
    cw: 0, ch: 0, dpr: 1, scale: 1, viewW: 320, H: PS.H, extra: 0, offX: 0, offY: 0,
    camX: 92, camV: 0, lastPanT: -99, portrait: false,
    zoom: 1, zoomTop: 0,                     // optionale Nahansicht; die Bedienleiste bleibt gleich groß
    loc: (PS.Loc && PS.Loc.home) || 'zuhause',   // angezeigter Ort
    cams: {},                                    // camX je Ort
    fade: null,                                  // Überblendung beim Ortswechsel { t, to, done }
  });

  const DRAG_PX = 10;        // ab so vielen Bildschirmpixeln wird aus Tippen Tragen/Schieben
  const HOLD_GEAR = 1.5;     // Sekunden halten für das Elternmenü
  const FADE = 0.5, FADE_MAX = 0.6, FADE_COL = '#2a2440';   // Ortswechsel (03 §3.5)
  const SEL_MAX = 100;       // Breite der Anzeige oben links
  const BAR_X = 4, BAR_Y = 28, BAR_STEP = 20, BAR_END = 44, BAR_MAX = 7;
  const PANEL_H = 54, PANEL_TILE_W = 48, PANEL_TILE_H = 44, PANEL_GAP = 2, PANEL_SWIPE = 16;
  const PANEL_CALM = 0.4;    // Doppeltipp: Kacheln zählen 0,4 s nach dem Öffnen per Finger (plan/07 §1.4)
  const MAP_W = 24, MAP_H = 23;   // Knopf Landkarte (plan/09): unter der Bildtafel, Trefferfläche bis an den Rand
  // Möbel-Schloss: Platz in der Knopfreihe (vor Pack-Knöpfen mit größerem order, Möbelkiste 10, Familienbuch 20), Abstand
  // links, Trefferfläche 27×28 (≥ 48 CSS-px auch am Handy quer), Dauer des Funkelns, Frist für frisch Aufgestelltes
  const SCHLOSS_ORDER = 15, SCHLOSS_GAP = 5, SCHLOSS_FX = 0.9, FRISCH = 60;
  const CREAM = '#fffaf2';

  let ptr = null;            // aktueller Finger
  let gearHold = 0;          // Fortschritt Elternmenü
  let unlocked = false;
  let uiT = 0;               // Uhr der Oberfläche (echte Zeit), für Animationen
  let live = false;          // init(canvas) lief (Browser): Ortswechsel blenden über
  let follow = null;         // Id der Figur, die das Kind an einen anderen Ort geschickt hat
  // Hinweiszeile der Reisen: Wörter (nur mit kern.beschriftung) und dieselbe Aussage als Bildzeile (A.bildZeile)
  let reiseHinweis = '', reiseBild = null, reiseBis = 0;
  // V.cams bleibt für Packs eine Liste von x-Positionen. Die übrigen Kameradaten gehören zur Sitzung.
  const cameras = new Map();
  let manualZoom = false, manualPan = false, modeCamera = null;
  let guideStep = -1, guideAt = 0;
  let undoMove = null;      // nur der letzte echte, reversible Gegenstandsortwechsel in diesem Spiel
  const settings = { muted: false };

  const S = () => PS.state;
  const typeOf = (o) => (PS.TYPES && PS.TYPES[o.type]) || (PS.R && PS.R.types[o.type]) || null;
  const curL = () => PS.Loc.get(V.loc) || PS.Loc.get();
  const locOf = (e) => (e && e.loc) || PS.Loc.home;
  const sfx = (name, opts) => (PS.Sim && PS.Sim.sfx ? PS.Sim.sfx(name, opts) : PS.hooks.sfx(name, opts));
  const lift = (c) => c.mode === 'held' || c.mode === 'fall';

  // Drei rein visuelle, frei überspringbare Gestenbeispiele. Keine Aktion in der Welt wird ausgelöst.
  function startGuide() {
    if (guideStep >= 0 || !S() || V.portrait || TI() || SA() || modes.length || pan.spec || ptr) return false;
    guideStep = 0; guideAt = uiT;
    return true;
  }
  function finishGuide() {
    if (guideStep < 0) return false;
    guideStep = -1;
    if (PS.Settings && PS.Settings.get('kern', 'einstieg') !== undefined) PS.Settings.set('kern', 'einstieg', false);
    return true;
  }
  function guideGeo() {
    const w = Math.min(224, V.viewW - 20), h = Math.min(136, V.H - 20), x = Math.round((V.viewW - w) / 2), y = Math.round((V.H - h) / 2);
    return { x, y, w, h, skip: [x + w - 34, y + 7], prev: [x + 10, y + h - 34], next: [x + w - 34, y + h - 34] };
  }
  function guideHit(sx, sy) {
    const p = guideGeo();
    for (const k of ['skip', 'prev', 'next']) {
      const xy = p[k]; if (sx >= xy[0] - 3 && sx < xy[0] + 27 && sy >= xy[1] - 3 && sy < xy[1] + 27) return k;
    }
    return null;
  }
  function guideTap(action) {
    if (action === 'skip' || (action === 'next' && guideStep >= 2)) { finishGuide(); sfx('tap'); }
    else if (action === 'next' || (action === 'prev' && guideStep > 0)) { guideStep += action === 'next' ? 1 : -1; guideAt = uiT; sfx('tap'); }
  }
  function drawGuide(g, st, view) {
    const A = PS.Art, p = guideGeo(), x = p.x, y = p.y, w = p.w;
    g.globalAlpha = 0.6; A.R(0, 0, view.viewW, view.H, FADE_COL); g.globalAlpha = 1;
    A.panelBox(x, y, w, p.h);
    const button = (xy, icon) => { A.tileBox(xy[0], xy[1], 24, 24); A.bigIcon(icon, xy[0] + 5, xy[1] + 5, 2); };
    button(p.skip, 'skip'); if (guideStep > 0) button(p.prev, 'prev'); button(p.next, guideStep === 2 ? 'check' : 'next');
    // Zwei große Kacheln zeigen Anfang und Ergebnis, das Handbild demonstriert den Weg dazwischen.
    const cx = x + w / 2, l = Math.round(cx - 78), r = Math.round(cx + 18), top = y + 34;
    A.tileBox(l, top, 60, 58); A.tileBox(r, top, 60, 58);
    const c = st.chars.find((e) => e.id === st.selectedId) || st.chars[0];
    const drawPerson = (px, py) => {
      if (!c) { A.bigIcon('family', px + 9, py + 7, 4); return; }
      const m = PS.Sim.metricsOf(c), sc = 3;
      g.save(); g.translate(px + Math.round(30 - m.hw * sc / 2), py + 4); g.scale(sc, sc);
      A.drawHead(c, 0, 0, m.hw, m.hh, 'happy', c.look); g.restore();
    };
    const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = reduce ? 0.6 : ((uiT - guideAt) % 1.8) / 1.8;
    const dot = (px, py) => { A.R(px, py, 3, 3, C.ink); };
    for (let i = 0; i < 4; i++) dot(Math.round(cx - 12 + i * 7), top + 23);
    if (guideStep === 0) {
      drawPerson(l, top); drawPerson(r, top); A.bigIcon('check', r + 39, top + 36, 2);
      A.bigIcon('guideHand', l + 23, top + 42 - Math.round(t * 8), 3);
    } else if (guideStep === 1) {
      drawPerson(l, top); A.bigIcon('check', l + 39, top + 36, 2);
      A.bigIcon(A.MAP_ICON || 'house', r + 16, top + 9, 4); A.bigIcon('guideHand', r + 24, top + 42 - Math.round(t * 8), 3);
    } else {
      A.bigIcon('house', l + 16, top + 9, 4); A.bigIcon('journey', r + 16, top + 9, 4);
      A.bigIcon('guideHand', (t < 0.5 ? l : r) + 24, top + 39, 3);
      A.bigIcon('check', r + 39, top + 36, 2);
    }
    for (let i = 0; i < 3; i++) A.R(Math.round(cx) - 12 + i * 10, y + p.h - 18, 6, 6, i === guideStep ? C.ink : '#d6c6b2');
  }

  // Pack-Funktion geschützt aufrufen (this = Eintrag); Fehler → PS.Packs.fail (strikt: wirft)
  function safe(owner, fn, self, a, b, c, d, e) {
    if (typeof fn !== 'function') return undefined;
    if (owner && PS.Packs.blocked(owner)) return undefined;
    try { return fn.call(self, a, b, c, d, e); } catch (err) { return PS.Packs.fail(owner, err, 'ui'); }
  }
  const ownerOf = (reg, id) => (PS.Packs && PS.Packs.owner(reg, id)) || null;

  // Kamera je Ort
  function focusX(L) {
    if (L.focusX != null) return L.focusX;
    return L.width / 2;
  }

  // Ort schmaler als die Ansicht: mittig stellen (die Ränder füllt PS.Render mit dem Rand des Hintergrunds). Sonst
  // darf die Kamera um die Ortsleiste über den linken Rand hinaus, damit nichts am Rand (Ankunft, Tor) unter den
  // Knöpfen liegen muss (QA hd-1).
  function clampCam() {
    const w = curL().width;
    const ww = worldW();
    V.camX = w < ww ? Math.round((w - ww) / 2) : U.clamp(V.camX, -barInset() / zoom(), w - ww);
    V.zoomTop = U.clamp(V.zoomTop, 0, Math.max(0, PS.H - worldH()));
  }

  // Ortsleiste links (x 0–26, nur mit kern.ortsleiste): Die Ansicht ist um ihre Breite breiter (PS.Main.resize, so weit
  // PS.MAX_H es zulässt), und die Kamera stellt den Ort mittig in den freien Teil rechts davon. Ohne Leiste: 0.
  const BAR_W = 26;
  const barInset = () => (barVisible() ? BAR_W : 0);
  /** so breit soll die Ansicht für Ort L sein: L.fitW (sonst PS.FIT_W) plus Ortsleiste */
  function fitW(L) { return ((L && L.fitW) || PS.FIT_W) + barInset(); }
  const zoom = () => V.zoom === 2 || V.zoom === 1.5 ? V.zoom : 1;
  const worldW = () => V.viewW / zoom();
  const worldH = () => V.H / zoom();
  const camFor = (L) => focusX(L) - (V.viewW + barInset()) / (2 * zoom());
  function centerWorld(x, y, manual = true) {
    manualPan = manual;
    V.camX = x - (V.viewW + barInset()) / (2 * zoom()); V.camV = 0;
    if (zoom() > 1 && Number.isFinite(y)) V.zoomTop = Math.round(y - worldH() / 2);
    clampCam();
  }
  function setZoom(on) {
    const z = on === true ? 2 : on === false ? 1 : on;
    if (z !== 1 && z !== 1.5 && z !== 2) return false;
    if (zoom() === z) return false;
    if (z > 1 && (V.portrait || guideStep >= 0 || modes.length || TI() || SA())) return false;
    const st = S(), sel = st && PS.Sim.findChar(st, st.selectedId);
    const here = !manualPan && sel && locOf(sel) === V.loc && sel.mode !== 'travel';
    const x = here ? sel.x : V.camX + worldW() / 2;
    const y = here ? sel.y - PS.Sim.metricsOf(sel).h / 2 : zoom() > 1 ? V.zoomTop + worldH() / 2 :
      curL().levels.length === 1 ? curL().floorY(0) - 25 : PS.H * 0.65;
    V.zoom = z; V.zoomTop = 0;
    manualZoom = true;
    centerWorld(x, y, manualPan);
    V.lastPanT = uiT;
    sfx('tap', { volume: 0.5 });
    return true;
  }

  function camera() {
    return { loc: V.loc, x: V.camX, top: V.zoomTop, zoom: zoom(), manualZoom, manualPan };
  }
  function restoreCamera(c) {
    manualZoom = !!(c && c.manualZoom);
    manualPan = !!(c && c.manualPan);
    V.zoom = c ? c.zoom : 1;
    V.zoomTop = c ? c.top : 0;
    V.camX = c ? c.x : camFor(curL());
    V.camV = 0;
    clampCam();
  }

  // Einräumige Orte und z. B. das Schulhaus rücken bei Figurenauswahl näher.
  // Eine manuell gewählte Stufe (auch die Übersicht) hat Vorrang.
  const nahBeiAuswahl = (L) => L.focusOnSelect || (L.levels.length === 1 && V.loc !== PS.Loc.home && V.loc !== 'schloss');
  function focusTarget(target) {
    const L = curL();
    if (target.arrival) {
      V.zoom = 1; V.zoomTop = 0; manualZoom = false;
    } else if (target.person && !manualZoom && !modes.length && nahBeiAuswahl(L)) {
      V.zoom = 1.5;
    }
    centerWorld(target.x, target.y, false);
    V.lastPanT = uiT;
  }
  const personTarget = (c) => ({ x: c.x, y: c.y - PS.Sim.metricsOf(c).h / 2, person: true });

  /** Ansicht auf den Mittelpunkt des angezeigten Ortes (Haus) stellen. */
  function focus() {
    manualPan = false;
    V.camX = camFor(curL());
    V.camV = 0;
    clampCam();
  }

  const point = (sx, sy) => ({ sx, sy, x: zoom() > 1 ? sx / zoom() + Math.round(V.camX) : sx + V.camX,
    y: zoom() > 1 ? sy / zoom() + Math.round(V.zoomTop) : sy - (V.extra || 0) });

  function switchTo(loc, target, fresh = false) {
    if (loc !== V.loc && ptr) cancel();
    const prev = V.loc;
    if (!fresh) {
      const saved = modeCamera && modeCamera.loc === prev ? modeCamera : camera();
      cameras.set(prev, saved);
      V.cams[prev] = saved.x;
    }
    V.loc = loc;
    const L = curL();
    if (PS.Main && PS.Main.fitW && PS.Main.fitW() !== fitW(L)) PS.Main.resize(true);
    const c = cameras.get(loc);
    // Ein Pack kann die Ankunft in der Übersicht über V.cams vorgeben (z.B. Zug).
    restoreCamera(c && V.cams[loc] === c.x && !modes.length ? c : null);
    if (target) focusTarget(target);
    else if (V.cams[loc] != null) { V.camX = V.cams[loc]; clampCam(); }
    const st = S();
    if (st) st._viewLoc = loc;
    remember(groupKeyOf(loc), recentRoom());   // Ortsleiste: zuletzt besucht
    if (prev !== loc) PS.emit('viewChanged', { S: st, loc });
  }

  /**
   * Ansicht zu einem Ort (ohne Angabe home): im Browser abblenden (0,5 s), umschalten, viewChanged senden.
   * Ohne DOM oder mit { instant: true } sofort. @returns {boolean} der Ort existiert
   */
  function showLocation(loc, opts) {
    if (loc == null) loc = PS.Loc.home;
    if (!PS.Loc.get(loc)) return false;
    const target = opts && opts.target;
    if (loc === V.loc && !V.fade) { if (target) focusTarget(target); return true; }
    if (!live || (opts && opts.instant)) { V.fade = null; switchTo(loc, target); return true; }
    V.fade = { t: V.fade && !V.fade.done ? V.fade.t : 0, to: loc, target, done: false };
    return true;
  }

  // Knöpfe auf festen Plätzen (02 §4.16). Kern: Ton, Tag/Nacht (oben rechts), Zahnrad (unten rechts).
  const CORE_BUTTONS = {
    sound: { id: 'kern:ton', icon: () => (settings.muted ? 'mute' : 'sound'), press: () => pressButton('sound') },
    day: { id: 'kern:tag', icon: (st) => (PS.Sim.daylight(st.clock) > 0.5 ? 'moon' : 'sun'), press: () => pressButton('day') },
    gear: { id: 'kern:zahnrad', icon: () => 'gear', hold: true },
    back: { id: 'kern:zurueck', icon: () => 'back', press: () => popMode() },
    regie: { id: 'kern:regie', icon: () => 'director', press: (st) => { PS.Regie.set(st, !PS.Regie.active(st)); sfx('tap'); } },
    zoom: { id: 'kern:nahansicht', press: () => setZoom(zoom() === 2 ? 1 : zoom() + 0.5) },
    undo: { id: 'kern:zurueckstellen', icon: () => 'undo', press: (st) => undoPlacement(st) },
    // Spielauswahl (plan/05 §2): zwei kleine Häuser unten links hinter den Pack-Knöpfen, sobald es Spiele gibt
    spiele: { id: 'kern:spiele', icon: () => (PS.Sprites && PS.Sprites.has('ui.spiele.haeuser') ? 'ui.spiele.haeuser' : 'house'),
      press: () => { sfx('tap'); PS.Spielauswahl.open(); } },
    // Landkarte (plan/09): großer Knopf ganz links unten, ab 2 Orten; tippen öffnet bzw. schließt die Karte
    karte: { id: 'kern:landkarte', big: true, press: () => { sfx('tap'); openMap(); } },
    // Möbel-Schloss: zu = Möbel fest (Standard), auf = verschiebbar; breite Trefferfläche (wide)
    schloss: { id: 'kern:schloss', wide: true, icon: (st) => (schlossZu(st) ? 'schloss' : 'schloss.auf'),
      press: (st) => { setSchloss(!schlossZu(st), st); sfx('tap', { pitch: schlossZu(st) ? 0.8 : 1.2 }); } },
  };
  const SA = () => (PS.Spielauswahl && PS.Spielauswahl.isOpen() ? PS.Spielauswahl : null);
  const TI = () => (PS.Titel && PS.Titel.isOpen() ? PS.Titel : null);

  // Registry-Liste nach order (stabil) mit Besitzer, zwischengespeichert bis sich die Liste ändert:
  // [{ b: Eintrag, owner, x, y, w }]
  const sortedCache = {};
  function sorted(reg, src) {
    let c = sortedCache[reg];
    if (!c || c.src !== src || c.n !== src.length) {
      const list = src.map((b, i) => ({ b, i, owner: ownerOf(reg, b.id), x: 0, y: 4, w: b.w }))
        .sort((a, b) => (a.b.order || 0) - (b.b.order || 0) || a.i - b.i);
      c = sortedCache[reg] = { src, n: src.length, list };
    }
    return c.list;
  }
  const packButtons = () => sorted('buttons', PS.R.ui.buttons);

  const placed = [];          // [{ id, b, owner, core, x, y }] (geteilt; layout füllt neu)
  const slots = [];
  function slot(i) { return slots[i] || (slots[i] = { id: '', b: null, owner: null, core: false, x: 0, y: 0 }); }

  function layout(st, view) {
    view = view || V;
    const W = view.viewW, H = view.H || PS.H;
    let n = 0;
    const put = (b, owner, core, x, y) => { const s = slot(n++); s.id = b.id; s.b = b; s.owner = owner; s.core = core; s.x = x; s.y = y; };
    let xr = W - 21, xl = 5;
    put(CORE_BUTTONS.sound, null, true, xr, 4); xr -= 20;
    const voll = vollbild();
    if (voll) {
      put(CORE_BUTTONS.gear, null, true, W - 21, H - 21);
      placed.length = n;
      for (let i = 0; i < n; i++) placed[i] = slots[i];
      return placed;
    }
    put(CORE_BUTTONS.day, null, true, xr, 4); xr -= 20;
    if (mapShown()) { put(CORE_BUTTONS.karte, null, true, 3, H - MAP_H - 1); xl = MAP_W + 7; }
    let lock = !TI();          // Möbel-Schloss: einmal, nach den Pack-Knöpfen bis order 15 (nicht auf dem Startbildschirm)
    const putLock = () => { lock = false; put(CORE_BUTTONS.schloss, null, true, xl + SCHLOSS_GAP, H - 21); xl += SCHLOSS_GAP + 24; };
    const list = packButtons();
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.b.visible && safe(e.owner, e.b.visible, e.b, st, view) === false) continue;
      if (e.b.slot === 'oben-rechts') { put(e.b, e.owner, false, xr, 4); xr -= 20; }
      else if (e.b.slot === 'unten-links') {
        if (lock && (e.b.order || 0) > SCHLOSS_ORDER) putLock();
        put(e.b, e.owner, false, xl, H - 21); xl += 20;
      }
    }
    if (lock) putLock();
    if (PS.Spielauswahl && PS.Spielauswahl.available()) { put(CORE_BUTTONS.spiele, null, true, xl, H - 21); xl += 20; }
    // Ein Schritt zurück (plan/10): nur für die letzte reine Verschiebung, die das Möbel-Schloss gerade erlaubt
    if (!modes.length && !pan.spec && guideStep < 0 && canUndo(st)) put(CORE_BUTTONS.undo, null, true, xl, H - 21);
    put(CORE_BUTTONS.gear, null, true, W - 21, H - 21);
    if (modes.length) put(CORE_BUTTONS.back, null, true, W - 41, H - 21);
    // Neben dem Zahnrad (plan/10): Regieklappe und Lupe. Die Familie (früher Familien-Kompass) steckt in der Landkarte.
    let br = W - (modes.length ? 61 : 41);
    const extra = !TI() && PS.Packs.has('familien-editor');   // nicht auf dem Startbildschirm (wie Landkarte und Schloss)
    if (extra && PS.Regie && PS.Regie.active && PS.Regie.set) { put(CORE_BUTTONS.regie, null, true, br, H - 21); br -= 20; }
    if (!TI() && !modes.length && (extra || manyLocs() || zoom() > 1)) put(CORE_BUTTONS.zoom, null, true, br, H - 21);
    placed.length = n;
    for (let i = 0; i < n; i++) placed[i] = slots[i];
    return placed;
  }

  function hitButton(st, sx, sy) {
    const list = layout(st);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.b.big ? sx >= b.x - 3 && sx <= b.x + MAP_W + 1 && sy >= b.y - 7 && sy <= b.y + MAP_H + 1
        : b.b.wide ? sx >= b.x - SCHLOSS_GAP - 1 && sx <= b.x + 21 && sy >= b.y - 7 && sy <= b.y + 21
          : sx >= b.x - 2 && sx <= b.x + 18 && sy >= b.y - 2 && sy <= b.y + 19) return b;
    }
    return null;
  }

  // Anzeigen oben Mitte (KW11): nach order, mittig, zusammen ≤ PS.LIMITS.hudWidth
  const hudPlaced = [];
  function hudLayout(view) {
    const hudList = sorted('hud', PS.R.ui.hud);
    hudPlaced.length = 0;
    if (vollbild()) return hudPlaced;
    let total = 0;
    for (let i = 0; i < hudList.length; i++) {
      const e = hudList[i];
      if (!(e.w > 0) || total + e.w > PS.LIMITS.hudWidth) continue;   // Vertragstest lehnt > 60 ab
      total += e.w;
      hudPlaced.push(e);
    }
    let x = Math.round((view || V).viewW / 2 - total / 2);
    for (let i = 0; i < hudPlaced.length; i++) { hudPlaced[i].x = x; x += hudPlaced[i].w; }
    return hudPlaced;
  }

  // Ortsleiste (02 §4.12/§4.16, 03 §5.15, Entscheidung 3): ab 2 Orten und nur mit der Eltern-Einstellung
  // kern.ortsleiste (plan/09, Standard aus); Orte mit gleichem group teilen sich einen Knopf. Ohne Blättern: Passen alle
  // Gruppen (bis 7 mit Abstand 20, bis 8 mit Abstand 18), stehen alle da. Sonst höchstens 7 Knöpfe: Zuhause zuerst,
  // dann die zuletzt besuchten Gruppen (feste Plätze, die am längsten nicht besuchte macht Platz), als letzter Knopf
  // die Landkarte (Bildtafel mit allen Orten als große Bilder). Neben jedem Knopf kleine Köpfe, wer dort ist.
  let barSig = '', barGroups = [];
  const wig = {};            // Gruppen-Schlüssel → Restzeit des Wackelns
  const MAP_KEY = 'kern:landkarte', BAR_STEP_TIGHT = 18, BAR_TIGHT_MAX = 8;
  const MAP_GR = { key: MAP_KEY, main: null, locs: [], icon: null, order: 0, dots: [], first: -1, map: true };
  const recent = [];         // Gruppen-Schlüssel in der Leiste (ohne zuhause), feste Plätze
  const lastUse = {};        // Gruppen-Schlüssel → Zähler des letzten Besuchs
  let useN = 0, barMode = 'all';
  function locIds() {
    const list = PS.Loc.list ? PS.Loc.list() : [];
    const out = [];
    for (let i = 0; i < list.length; i++) out.push(typeof list[i] === 'string' ? list[i] : list[i] && list[i].id);
    return out;
  }
  function groups() {
    const ids = locIds();
    const sig = ids.join('|');
    if (sig === barSig) return barGroups;
    barSig = sig;
    const byKey = {};
    const out = [];
    for (let i = 0; i < ids.length; i++) {
      const L = PS.Loc.get(ids[i]);
      if (!L) continue;
      const key = L.group || L.id;
      let gr = byKey[key];
      if (!gr) { gr = byKey[key] = { key, main: null, locs: [], icon: null, order: 0, dots: [], first: i }; out.push(gr); }
      gr.locs.push(L.id);
      if (!gr.main) gr.main = L.id;
    }
    for (const gr of out) {
      if (gr.locs.indexOf(gr.key) >= 0) gr.main = gr.key;
      const M = PS.Loc.get(gr.main);
      gr.icon = M.icon || null;
      gr.order = M.order || 0;
      gr.locs.sort((a, b) => (a === gr.main ? -1 : b === gr.main ? 1 : (PS.Loc.get(a).order || 0) - (PS.Loc.get(b).order || 0)));
    }
    const home = homeKey();   // Zuhause immer zuerst (plan/09)
    out.sort((a, b) => (b.key === home) - (a.key === home) || a.order - b.order || a.first - b.first);
    barGroups = out;
    return out;
  }
  const manyLocs = () => locIds().length >= 2;
  const barOn = () => !!(PS.Settings && PS.Settings.get('kern', 'ortsleiste') === true);
  const barVisible = () => manyLocs() && barOn();
  // Knopf Landkarte: ab 2 Orten, nicht auf dem Startbildschirm (Gründen ist Vollbild: dort zeigt layout ihn nicht)
  const mapShown = () => manyLocs() && !TI();
  function groupKeyOf(loc) {
    const L = loc != null ? PS.Loc.get(loc) : null;
    return L ? L.group || L.id : null;
  }
  const homeKey = () => groupKeyOf(PS.Loc.home) || PS.Loc.home;
  /** Plätze in der Leiste bei gegebener Höhe und Abstand */
  function barRoom(view, step) {
    const H = (view || V).H || PS.H;
    return Math.max(1, Math.floor((H - BAR_END - BAR_Y) / step));
  }
  function barCount(view) { return Math.min(BAR_MAX, barRoom(view, BAR_STEP)); }
  const recentRoom = (view) => Math.max(0, barCount(view) - 2);   // Plätze nach zuhause, vor der Landkarte

  // Besuchte Gruppe merken: steht sie schon in der Leiste, nur Zeit auffrischen; sonst nimmt sie den Platz der am
  // längsten nicht besuchten (nicht zuhause, nicht die angezeigte). Die anderen Knöpfe bleiben, wo sie sind.
  function remember(key, k) {
    if (key == null || key === homeKey() || key === MAP_KEY) return;
    lastUse[key] = ++useN;
    if (recent.indexOf(key) >= 0) return;
    if (k == null || recent.length < k) { recent.push(key); return; }
    const cur = groupKeyOf(V.loc);
    let worst = -1;
    for (let i = 0; i < recent.length; i++) {
      if (recent[i] === cur && recent[i] !== key) continue;
      if (worst < 0 || (lastUse[recent[i]] || 0) < (lastUse[recent[worst]] || 0)) worst = i;
    }
    if (worst >= 0) recent[worst] = key;
  }
  // Leiste füllen: k Plätze nach zuhause; fehlen Einträge, zuerst Gruppen, in denen gerade jemand ist, dann nach order
  function fillRecent(gs, k) {
    const ok = {};
    for (let i = 0; i < gs.length; i++) ok[gs[i].key] = true;
    const home = homeKey();
    for (let i = recent.length - 1; i >= 0; i--) if (!ok[recent[i]] || recent[i] === home) recent.splice(i, 1);
    while (recent.length > k) {
      let worst = 0;
      for (let i = 1; i < recent.length; i++) if ((lastUse[recent[i]] || 0) < (lastUse[recent[worst]] || 0)) worst = i;
      recent.splice(worst, 1);
    }
    const cur = groupKeyOf(V.loc);
    if (cur && recent.indexOf(cur) < 0) remember(cur, k);
    if (recent.length >= k) return;
    const st = S();
    const here = {};
    if (st && st.chars) for (const c of st.chars) { const g = groupKeyOf(locOf(c)); if (g) here[g] = true; }
    for (let pass = 0; pass < 2 && recent.length < k; pass++) {
      for (let i = 0; i < gs.length && recent.length < k; i++) {
        const key = gs[i].key;
        if (key === home || recent.indexOf(key) >= 0 || (pass === 0 && !here[key])) continue;
        recent.push(key);
      }
    }
  }
  // ohne Leiste wackelt der Knopf Landkarte (die Gruppe steckt in der Karte)
  function wiggleLoc(key) {
    wig[key] = 0.5;
    if (!barVisible() || (barMode === 'map' && key !== homeKey() && recent.indexOf(key) < 0)) wig[MAP_KEY] = 0.5;
  }

  // Wer ist wo (plan/09): Figuren mit einem Zuhause (Familie, Großeltern, Nachbarn; keine Gäste, Kita-Kinder) in einer
  // Gruppe, nicht unterwegs, für die kleinen Köpfe; Zahl der Tiere dort
  function headsOf(st, gr, out) {
    out.length = 0;
    for (let k = 0; st && k < st.chars.length; k++) {
      const c = st.chars[k];
      if (c.mode !== 'travel' && PS.Life.homeOf(c) != null && gr.locs.indexOf(locOf(c)) >= 0) out.push(c);
    }
    return out;
  }
  function petsIn(st, gr) {
    const l = st ? PS.Pets.list(st) : [];
    let n = 0;
    for (let k = 0; k < l.length; k++) if (l[k].mode !== 'travel' && gr.locs.indexOf(locOf(l[k])) >= 0) n++;
    return n;
  }
  // Dachfarbe des Spiels (grundhaus: Hausfarbe, plan/06) für das Zuhause auf der Karte; null = wie gemalt
  function roofOf(st) {
    const api = PS.Packs.api('grundhaus');
    const i = api && api.hausfarbe ? api.hausfarbe(st) : 0;
    return (i && api.FARBTON && api.FARBTON[i]) || null;
  }

  // sichtbare Knöpfe der Ortsleiste: [{ gr, x, y, h }]; solange die Bildtafel offen ist, keine (sie läge darüber)
  const barPlaced = [];
  function barLayout(view) {
    barPlaced.length = 0;
    if (pan.spec || !barVisible() || vollbild()) return barPlaced;
    const gs = groups();
    const room = barCount(view), tight = Math.min(BAR_TIGHT_MAX, barRoom(view, BAR_STEP_TIGHT));
    if (gs.length <= room || gs.length <= tight) {
      barMode = 'all';
      const step = gs.length <= room ? BAR_STEP : BAR_STEP_TIGHT;
      for (let i = 0; i < gs.length; i++) barPlaced.push({ gr: gs[i], x: BAR_X, y: BAR_Y + i * step, h: step });
      return barPlaced;
    }
    barMode = 'map';
    const k = recentRoom(view);
    fillRecent(gs, k);
    const home = homeKey();
    const byKey = {};
    for (let i = 0; i < gs.length; i++) byKey[gs[i].key] = gs[i];
    let n = 0;
    const put = (gr) => { barPlaced.push({ gr, x: BAR_X, y: BAR_Y + n * BAR_STEP, h: BAR_STEP }); n++; };
    if (byKey[home]) put(byKey[home]);
    for (let i = 0; i < recent.length && n < room - 1; i++) if (byKey[recent[i]]) put(byKey[recent[i]]);
    put(MAP_GR);
    return barPlaced;
  }
  function hitBar(sx, sy, pad) {
    pad = pad || 0;
    const list = barLayout();
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const y0 = b.h < BAR_STEP ? b.y - 1 : b.y - 2, y1 = b.h < BAR_STEP ? b.y + b.h - 2 : b.y + 19;
      if (sx >= b.x - 2 - pad && sx <= b.x + 20 + pad && sy >= y0 - pad && sy <= y1 + pad) return b;
    }
    return null;
  }

  function tapLoc(gr) {
    sfx('tap');
    if (gr.map) { openMap(); return; }
    const i = gr.locs.indexOf(V.loc);
    if (i < 0 || gr.locs.length > 1) { follow = null; abwaehlen(S()); showLocation(i < 0 ? gr.main : gr.locs[(i + 1) % gr.locs.length]); }
    else wiggleLoc(gr.key);
  }

  // Landkarte: Bildtafel (zwei Reihen) mit allen Ortsgruppen als große Bilder, Zuhause zuerst (mit der Hausfarbe);
  // je Kachel kleine Köpfe, wer dort ist, ein Pfötchen für Tiere, der angezeigte Ort gelb umrandet (plan/09). Antippen
  // zeigt den Ort; steht man schon in der Gruppe: aus einem Unterort zum Hauptort (nach Hause), vom Hauptort reihum in
  // den nächsten Unterort. Wurde eine Figur (oder ein Tier) auf die Karte gezogen, schickt das Antippen sie dorthin.
  // hd-7: Der Familien-Kompass (plan/10) ist kein eigener Knopf mehr, sondern sind weitere Reiter der Landkarte (eine
  // Stelle für „wer ist wo“, nichts links): Familie (Porträt antippen = zu ihr schauen, auch unterwegs), Zusammen reisen
  // (Porträts wählen, Reise-Kachel → Orte im Schick-Modus für alle) und die freiwilligen Ideen und Geschichten (charakter).
  // Im Schick-Modus gibt es nur die Orte.
  const subAt = {};          // Gruppe → zuletzt über die Karte gezeigter Unterort (Index in gr.locs)
  const TAB_FAMILIE = 1;     // Reiter „Familie“ (PS.UI.openCompass öffnet die Landkarte dort)
  const REISE_OPTIONEN = 'kern:reiseoptionen', REISE_GRUPPE = 'kern:reisegruppe';
  const reistauglich = (c) => c && !['carried','travel','held','fall'].includes(c.mode);
  const reiseFigur = (st) => st && st.chars.find(c => c.id === st.selectedId && locOf(c) === V.loc && reistauglich(c));
  const figurName = (c) => c && (c.name || ({mama:'Mama',papa:'Papa',kind:'Kind'})[c.id] || 'Figur');
  function reiseInfo(text, bild) { reiseHinweis = text; reiseBild = bild || null; reiseBis = uiT + 4; }
  // Reisegrund ohne Wörter (kern.beschriftung aus): ein Symbol je Grund (kein ✗, kein Ausrufezeichen, 03 §5)
  const FEHLER_BILD = { voll:'family', gesperrt:'schloss', hier:'check', getragen:'down', unterwegs:'journey', fehlt:'guideHand', aufsicht:'family', baby:'family' };
  function reiseFehler(r) {
    reiseInfo(({voll:'Hier ist kein Platz mehr',gesperrt:'Dieser Ort ist noch gesperrt',hier:'Schon am Ziel',weg:'Kein Weg zum Ziel',getragen:'Erst absetzen',unterwegs:'Schon unterwegs',fehlt:'Bitte eine Figur wählen',aufsicht:'Nicht allein lassen',baby:'Babys werden getragen'})[r] || 'Reise gerade nicht möglich',
      [FEHLER_BILD[r] || (PS.Art && PS.Art.MAP_ICON) || 'journey']);
    return false;
  }
  const reiseOpts = () => ({ fromUser:true, onDenied:reiseFehler });
  function abwaehlen(st) { PS.Sim.Cmd.select(st, null); }
  function reiseStart(st, gr, ids) {
    const alt = follow; follow = Array.isArray(ids) ? ids[0] : ids;
    reiseHinweis = '';
    const e = Array.isArray(ids) ? null : PS.Sim.findChar(st, ids) || PS.Pets.find(st, ids);
    const ok = Array.isArray(ids) ? PS.Loc.travelGroup(st, ids, gr.main, reiseOpts()) : e && sendTo(st, e, gr);
    if (!ok) { follow = alt; if (!reiseHinweis) reiseFehler('fehlt'); return false; }
    abwaehlen(st); remember(gr.key, recentRoom()); return true;
  }
  const reiseKachel = (id, icon, text, tap, sub) => ({id, draw(A,x,y,w,h){ A.reiseKachel(x,y,w,h,icon,text,sub); }, tap});
  function reiseOptionen(st, gr, c) {
    const items = [
      reiseKachel('reisen','journey','HIERHIN',s => reiseFigur(s) === c ? reiseStart(s, gr, c.id) : reiseFehler('unterwegs'),figurName(c)),
      reiseKachel('gruppe','family','GEMEINSAM',s => reiseGruppe(s, gr, c)),
      reiseKachel('anschauen','eye','ANSCHAUEN',s => ortAnsehen(s,gr)),
      reiseKachel('abwaehlen','skip','ABWÄHLEN',s => { abwaehlen(s); return openMap(); })
    ];
    const koffer = PS.Packs.api('reisekoffer');
    if (koffer && gr.main === koffer.flughafen && PS.Regie.isFamily(c,st) &&
        PS.Life.locOf(c) === V.loc && PS.Haushalt.istEigen(st, V.loc)) {
      items.push(reiseKachel('packen', koffer.icon, 'PACKEN', s => koffer.oeffnen(s, c,
        s2 => reiseFigur(s2) === c ? reiseOptionen(s2, gr, c) : openMap())));
    }
    return panel.open({id:REISE_OPTIONEN,rows:1,reiseTitle:PS.Art.ortName(gr.main),reiseOrt:gr.main,send:c.id,tabs:[{icon:'journey',items}]});
  }
  function reiseGruppe(st, gr, c) {
    const people = st.chars.filter(p => p === c || PS.Regie.isFamily(p,st));
    const chosen = new Set([c.id]);
    return panel.open({id:REISE_GRUPPE,rows:2,reiseTitle:PS.Art.ortName(gr.main),reiseOrt:gr.main,tabs:[{icon:'journey',items:tripItems(people,chosen,s => {
      const ids = Array.from(chosen).filter(id => {const p = PS.Sim.findChar(s,id); return p && locOf(p) !== gr.main;});
      if (!ids.length) return reiseFehler(chosen.size?'hier':'fehlt');
      if (ids.some(id => !reistauglich(PS.Sim.findChar(s,id)))) return reiseFehler('unterwegs');
      return reiseStart(s,gr,ids);
    })}]});
  }
  function mapSpec(sendId, tab) {
    const gs = groups();
    const items = [];
    for (let i = 0; i < gs.length; i++) {
      const gr = gs[i];
      const heads = [];
      items.push({
        id: gr.key,
        draw(A, x, y, w, h) {
          const st = S();
          A.mapTile(x, y, w, h, gr.key, gr.icon, PS.Loc.get(gr.main), gr.locs.indexOf(V.loc) >= 0, headsOf(st, gr, heads),
            petsIn(st, gr), gr.key === homeKey() ? roofOf(st) : null);
        },
        tap(st) { return mapPick(st, gr, sendId); },
      });
    }
    const tabs = [{ icon: sendId != null ? 'journey' : (PS.Art && PS.Art.MAP_ICON) || 'house', items }];
    if (sendId == null) {
      familyTabs(S(), tabs);
      for (const id of PS.Packs.active()) {
        const api = PS.Packs.api(id);
        if (!api || typeof api.kartenReiter !== 'function') continue;
        const t = safe(id, api.kartenReiter, api, S());
        if (t && typeof t.icon === 'string' && Array.isArray(t.items)) tabs.push(t);
      }
    }
    return { id: MAP_KEY, rows: 2, send: sendId, tab: tab && tab < tabs.length ? tab : 0, tabs };
  }
  function mapPick(st, gr, sendId) {
    if (Array.isArray(sendId)) {
      const ids = sendId.filter(id => { const c = PS.Sim.findChar(st,id); return c && locOf(c) !== gr.main; });
      if (!ids.length) return reiseFehler('hier');
      if (ids.some(id => !reistauglich(PS.Sim.findChar(st,id)))) return reiseFehler('unterwegs');
      return reiseStart(st,gr,ids);
    }
    if (sendId != null) return reiseStart(st,gr,sendId);
    const c = reiseFigur(st);
    return c ? reiseOptionen(st,gr,c) : ortAnsehen(st,gr);
  }
  function ortAnsehen(st,gr) {
    follow = null; reiseHinweis = ''; abwaehlen(st);
    const i = gr.locs.indexOf(V.loc), n = gr.locs.length;
    if (i !== 0) showLocation(gr.main);
    else if (n > 1) { subAt[gr.key] = (subAt[gr.key] || 0) % (n - 1) + 1; showLocation(gr.locs[subAt[gr.key]]); }
    remember(gr.key, recentRoom());
    return true;
  }
  /**
   * Landkarte öffnen: Bildtafel mit allen Ortsgruppen (zwei Reihen, große Bilder) und den Familien-Reitern. opts.send:
   * Id einer Figur oder eines Tiers (oder eine Liste von Figuren-Ids), die beim Antippen dorthin reisen; opts.tab: Reiter.
   * Ist sie schon offen (ohne send), schließt der Aufruf sie.
   * @returns {boolean} geöffnet
   */
  function openMap(opts) {
    if (!manyLocs()) return false;
    if (panel.isOpen(REISE_OPTIONEN) || panel.isOpen(REISE_GRUPPE)) panel.close();
    const sendId = opts && opts.send != null ? opts.send : null;
    if (pan.spec && pan.spec.id === MAP_KEY && sendId != null) panel.close();
    return panel.open(mapSpec(sendId, opts && opts.tab));
  }

  // Familien-Reiter der Landkarte: große Porträts statt nur farbiger Punkte. Eine Person antippen = zu ihr schauen.
  function findFamily(st, c) {
    if (!c || !st.chars.includes(c)) return false;
    const loc = c.mode === 'travel' && c.travel && PS.Loc.get(c.travel.to) ? c.travel.to : locOf(c);
    if (!PS.Loc.get(loc)) return false;
    PS.Sim.Cmd.select(st, c);
    follow = c.mode === 'travel' ? c.id : null;
    showLocation(loc, { target: c.mode === 'travel' ? null : personTarget(c) });
    panel.close();
    return true;
  }
  function portraitTile(A, c, x, y, w, h, chosen) {
    const m = PS.Sim.metricsOf(c), g = A.g();
    if (chosen) { A.R(x + 1, y + 1, w - 2, h - 2, '#fff3b0'); A.uiIcon('check', x + w - 10, y + 3); }
    g.save(); g.translate(x + Math.round(w / 2 - m.hw), y + 4); g.scale(2, 2);
    A.drawHead(c, 0, 0, m.hw, m.hh, A.faceFor(c, c.mode), c.look); g.restore();
    // wo sie ist: Ortsbild wie auf der Karte (HD ui.ort.<Ort>), Zuhause als Haus, unterwegs ein Koffer
    const L = PS.Loc.get(locOf(c)), daheim = !L || groupKeyOf(L.id) === homeKey();
    const ic = c.mode === 'travel' ? 'journey' : daheim ? A.HOUSE_ICON || 'house'
      : PS.Sprites && PS.Sprites.has && PS.Sprites.has('ui.ort.' + L.id) ? 'ui.ort.' + L.id : L.icon || 'house';
    A.uiIcon(ic, x + Math.round(w / 2) - 4, y + h - 11);
  }
  function tripItems(people, chosen, start) {
    return [reiseKachel('kern:reiseziel','journey','LOS',start), ...people.map(c => ({id:c.id,stay:true,
      dim:()=>!reistauglich(c), draw(A,x,y,w,h){portraitTile(A,c,x,y,w,h,chosen.has(c.id));},
      tap(st){if(!st.chars.includes(c)||!reistauglich(c))return reiseFehler('unterwegs');
        if(chosen.has(c.id))chosen.delete(c.id);else chosen.add(c.id);return true;}
    }))];
  }
  function heimholen(st) {
    let n=0, failed=0; follow=null;
    const heim=[];
    for (const c of st.chars) {
      const home=PS.Life.homeOf(c);
      if(!home||!PS.Regie.isFamily(c,st)||c.mode==='carried'||(c.mode==='travel'?c.travel&&c.travel.to===home:locOf(c)===home))continue;
      if(!n)follow=c.id;
      if(PS.Sim.Cmd.travel(st,c,home,reiseOpts())){n++;heim.push({c});}else{failed++;if(!n)follow=null;}
    }
    abwaehlen(st);
    // Bildzeile: bis zu drei Köpfe → Haus; alle schon daheim: Haus und Haken; geht nicht: nur das Haus
    reiseInfo(n ? n+' auf dem Heimweg'+(failed?' · '+failed+' nicht möglich':'') : failed?'Heimweg gerade nicht möglich':'Alle bereits zu Hause',
      n ? heim.slice(0,3).concat(['next','house']) : failed ? ['house'] : ['house','check']);
    return true;
  }
  function familyTabs(st, tabs) {
    if (!st) return;
    const people = st.chars.filter((c) => !PS.Regie || !PS.Regie.isFamily || PS.Regie.isFamily(c, st));
    if (!people.length) return;
    tabs.push({ icon: 'family', items: people.map((c) => ({ id: c.id,
      draw(A, x, y, w, h) { const cur = S(); portraitTile(A, c, x, y, w, h, !!cur && cur.selectedId === c.id); },
      tap(S2) { return findFamily(S2, c); } })).concat(reiseKachel('kern:heimholen','house','HEIMHOLEN',heimholen)) });
    if (people.length > 1) {
      const chosen = new Set(people.filter((c) => locOf(c) === V.loc && c.mode !== 'travel' && c.mode !== 'carried').map((c) => c.id));
      tabs.push({ icon: 'journey', items: tripItems(people,chosen,()=>chosen.size>0 ? openMap({send:Array.from(chosen)}) : reiseFehler('fehlt')) });
    }
    const api = PS.Packs.api('charakter');
    const c = people.find((p) => p.id === st.selectedId) || people.find((p) => locOf(p) === V.loc) || people[0];
    const ideaTab = c && api && typeof api.ideenReiter === 'function' && safe('charakter', api.ideenReiter, api, st, c);
    if (ideaTab) tabs.push(ideaTab);
    const storyTab = c && api && typeof api.geschichtenReiter === 'function' && safe('charakter', api.geschichtenReiter, api, st, c);
    if (storyTab) tabs.push(storyTab);
  }
  /** Landkarte auf dem Reiter „Familie“ öffnen (früher eigener Knopf Familien-Kompass); offen → zu. @returns {boolean} */
  function openCompass(st) {
    if (panel.isOpen(MAP_KEY)) { panel.close(); return false; }
    st = st || S();
    if (!st || !manyLocs()) return false;
    return panel.open(mapSpec(null, TAB_FAMILIE));
  }

  // Personenleiste (hd-11, Wunsch der Eltern): unten zwischen der linken und der rechten Knopfgruppe große runde Köpfe
  // aller, die da sind: die Familie (auch unterwegs oder bei der Arbeit, dann blass), wer zu Besuch im Zuhause ist und wer
  // verwandt (Großeltern) oder befreundet (Pack freunde) mit der Familie an einem Ort ist; Fremde und Gäste anderswo nicht. Je Kopf ein Kästchen
  // mit dem Tun (schläft, isst, badet, spielt, arbeitet, reist = Koffer; sonst keins) und, wenn sie woanders ist als der
  // gezeigte Ort, eines mit dem Ortsbild. Ausgewählt: gelber Ring. Kein Text. Antippen = auswählen (wie die Figur in der
  // Welt), noch einmal = Ansicht zu ihr (auch an ihren Ort). Mit Auswahl ein Ding antippen oder den Kopf auf ein Ding
  // ziehen = hingehen und benutzen; von einem anderen Ort aus reist sie erst her (Cmd.travel fromUser mit then) und
  // benutzt es bei der Ankunft (Aktion kern:leiste; ist es weg, wackelt ihr Kopf). Kopf auf den Knopf Landkarte = Schick-
  // Modus. Passt nicht alles, blättert ein Pfeil rechts reihum. Plätze 28×27 unter dem Boden (≥ 48 CSS-px auch am Handy quer, scale 1,8).
  // Nicht auf dem Startbildschirm, beim Gründen, mit offener Bildtafel, mit Modus oder Einführung; Eltern: kern.personenleiste.
  const LEISTE_ACT = 'kern:leiste', LS = 28, LH = 27, LA = 27;
  const leiste = { page: 0, sel: undefined, pages: 1, per: 1, arrow: null, items: [], wig: {} };
  const leistePlaced = [];
  const leisteOn = () => !(PS.Settings && PS.Settings.get('kern', 'personenleiste') === false);
  const leisteShown = () => leisteOn() && !TI() && !SA() && !vollbild() && !modes.length && !pan.spec && guideStep < 0 && !V.portrait;
  // Freundin (Pack freunde) zählt wie Verwandte; andere Gäste (Kita-Kinder, Leute im Zoo) nur im Zuhause
  const freund = (st, c) => { const api = PS.Packs.api('freunde'); return !!(api && typeof api.istFreund === 'function' && safe('freunde', api.istFreund, api, st, c)); };
  function verwandt(c, fam) {
    const f = c.fam || {};
    for (const p of fam) {
      const g = p.fam || {};
      if (f.partner === p.id || g.partner === c.id || (Array.isArray(f.parents) && f.parents.indexOf(p.id) >= 0) ||
        (Array.isArray(g.parents) && g.parents.indexOf(c.id) >= 0)) return true;
    }
    return false;
  }
  /** Wer in der Leiste steht: [{ c, away }] (away: Grund, wenn die Figur gerade nicht in der Welt ist, z. B. 'arbeit') */
  function leisteLeute(st) {
    const out = [];
    if (!st || !Array.isArray(st.chars)) return out;
    const isFam = (c) => !!(PS.Regie && PS.Regie.isFamily && PS.Regie.isFamily(c, st));
    const fam = st.chars.filter(isFam);
    const homeG = PS.Life.groupOf(PS.Loc.home);
    const famLocs = {};
    for (const c of fam) if (c.mode !== 'travel') famLocs[locOf(c)] = true;
    for (const c of fam) out.push({ c, away: null });
    for (const c of st.chars) {
      if (isFam(c)) continue;
      const ziel = c.mode === 'travel' && c.travel && c.travel.to ? c.travel.to : locOf(c);
      const daheim = PS.Life.groupOf(ziel) === homeG;
      const mit = c.mode !== 'travel' && famLocs[locOf(c)] && (verwandt(c, fam) || freund(st, c));
      if (daheim || mit) out.push({ c, away: null });
    }
    const weg = PS.Life.away ? PS.Life.away(st) : [];
    for (let i = 0; i < weg.length; i++) {
      const a = weg[i];
      if (a && a.rec && a.rec.id != null && isFam(a.rec)) out.push({ c: a.rec, away: String(a.reason || 'weg') });
    }
    return out;
  }
  // Was sie gerade tut, als Symbol (null = nichts Besonderes)
  const TUN_NEED = { hunger: 'hunger', hygiene: 'hygiene', energy: 'energy', fun: 'fun' };
  const TUN_ARBEIT = /arbeit|beruf|produktion|schule|lernen|kita|buero/;
  function leisteTun(st, it) {
    const c = it.c;
    if (it.away) return /arbeit|schule|kita/.test(it.away) ? 'arbeit' : 'journey';
    if (c.mode === 'travel') return 'journey';
    if (PS.Sim.isSleeping(c)) return 'energy';
    let u = null;
    if (c.mode === 'use' && c.use) { const o = PS.Sim.findObj(st, c.use.objId), t = o && typeOf(o); u = t && t.use; }
    else if (c.mode === 'busy' && c.busy) {
      const ding = PS.Sim._internal.usingItem ? PS.Sim._internal.usingItem(c) : null;
      const a = String(c.busy.action || '');
      if (ding && ding.use) u = ding.use;
      else if (TUN_ARBEIT.test(a)) return 'arbeit';
      else if (/koch|ess|back|trink/.test(a)) return 'hunger';
      else if (/bad|dusch|wasch|zaehne/.test(a)) return 'hygiene';
      else if (/schlaf|nicker/.test(a)) return 'energy';
      else {
        const o = c.busy.data && c.busy.data.obj != null ? PS.Sim.findObj(st, c.busy.data.obj) : null, t = o && typeOf(o);
        if (t && t.use) u = t.use; else return 'fun';
      }
    } else if (c.goal && TUN_ARBEIT.test(String(c.goal.action || ''))) return 'arbeit';
    if (!u) return null;
    const p = PS.Sim.adsOf(u).primary;
    return (p && TUN_NEED[p]) || p || 'fun';
  }
  // Ortsbild (wie im Familien-Reiter): Zuhause als Haus, sonst ui.ort.<Ort> bzw. das Ortssymbol
  function ortBild(A, loc) {
    const L = PS.Loc.get(loc), daheim = !L || groupKeyOf(L.id) === homeKey();
    return daheim ? A.HOUSE_ICON || 'house'
      : PS.Sprites && PS.Sprites.has && PS.Sprites.has('ui.ort.' + L.id) ? 'ui.ort.' + L.id : L.icon || 'house';
  }
  // Ort, wenn sie nicht am gezeigten Ort ist (unterwegs: Ziel), sonst null
  function leisteOrt(it) {
    const c = it.c;
    if (it.away) return c.home != null && PS.Loc.get(c.home) ? c.home : PS.Loc.home;
    const loc = c.mode === 'travel' && c.travel && c.travel.to ? c.travel.to : locOf(c);
    return loc !== V.loc || c.mode === 'travel' ? loc : null;
  }
  /** Plätze der Leiste: [{ it, x, y, w, h }]; leiste.arrow = Blätterpfeil oder null */
  function leisteLayout(st, view) {
    view = view || V;
    leistePlaced.length = 0;
    leiste.arrow = null;
    if (!st || !leisteShown()) { leiste.items = []; return leistePlaced; }
    const W = view.viewW, H = view.H || PS.H;
    let x0 = 4, x1 = W - 4;
    const list = layout(st, view);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.y < H - 30) continue;
      const l = b.x - (b.b.big ? 3 : b.b.wide ? SCHLOSS_GAP + 1 : 2), r = b.x + (b.b.big ? MAP_W + 1 : b.b.wide ? 21 : 18);
      if (b.x < W / 2) x0 = Math.max(x0, r + 2); else x1 = Math.min(x1, l - 2);
    }
    const items = (leiste.items = leisteLeute(st)), n = items.length, room = x1 - x0;
    if (!n || room < LS) return leistePlaced;
    let per = Math.floor(room / LS), pages = 1;
    if (n > per) { per = Math.max(1, Math.floor((room - LA) / LS)); pages = Math.ceil(n / per); }
    leiste.per = per; leiste.pages = pages;
    // neue Auswahl (Welt, Karte): auf ihre Seite blättern
    if (st.selectedId !== leiste.sel) {
      leiste.sel = st.selectedId;
      for (let i = 0; i < n; i++) if (!items[i].away && items[i].c.id === st.selectedId) { leiste.page = Math.floor(i / per); break; }
    }
    leiste.page = ((leiste.page % pages) + pages) % pages;
    const from = leiste.page * per, shown = Math.min(per, n - from);
    let x = x0;   // links bündig: kommt jemand dazu, bleiben die anderen Köpfe stehen (das Kind zielt nicht daneben)
    const y = H - LH;   // unter dem Boden (y 190 bei H 216): Möbel und Füße bleiben antippbar
    for (let i = 0; i < shown; i++) { leistePlaced.push({ it: items[from + i], x, y, w: LS, h: LH }); x += LS; }
    if (pages > 1) leiste.arrow = { x, y, w: LA, h: LH };
    return leistePlaced;
  }
  function hitLeiste(sx, sy) {
    const P = leisteLayout(S());
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (sx >= p.x && sx < p.x + p.w && sy >= p.y && sy <= p.y + p.h) return p;
    }
    const a = leiste.arrow;
    if (a && sx >= a.x && sx < a.x + a.w && sy >= a.y && sy <= a.y + a.h) return { arrow: true };
    return null;
  }
  const leisteWackeln = (id) => { leiste.wig[id] = 0.5; };
  // Antippen: auswählen; die Ausgewählte noch einmal = Ansicht zu ihr (an ihren Ort, unterwegs zum Ziel)
  function leisteTap(st, it) {
    const c = it.c;
    if (it.away || !st.chars.includes(c)) { leisteWackeln(c.id); sfx('tap', { volume: 0.5 }); return; }
    sfx('tap');
    follow = null; reiseHinweis = '';
    if (st.selectedId === c.id) { findFamily(st, c); return; }
    PS.Sim.Cmd.select(st, c);
  }
  // Befehl: c soll o benutzen. Am selben Ort wie bisher (Cmd.use); von einem anderen Ort aus erst herreisen (fromUser,
  // dieselben Regeln wie die Landkarte: Babys werden getragen, Getragene erst absetzen), dann benutzen. @returns {boolean}
  function befehl(st, c, o) {
    const t = typeOf(o), I = PS.Sim._internal;
    if (!t || !t.use || o.held || o.travel || !st.chars.includes(c) || lift(c)) return false;
    if (locOf(c) === locOf(o) && c.mode !== 'travel') {
      if (!PS.Sim.Cmd.use(st, c, o)) return false;
      manualPan = false; V.camV = 0;
      return true;
    }
    if (!I.usable(o) || !I.stageMayUse(c, t.use)) return false;
    if (c.mode === 'carried') return reiseFehler('getragen');
    if (!PS.Sim.metricsOf(c).walk) return reiseFehler('baby');
    const slot = I.freeSlotOf(o), L = PS.Loc.of(o);
    const x = L.clampX(o.level, t.use.slots && t.use.slots.length ? o.x + t.use.slots[slot < 0 ? 0 : slot] : o.x + t.w / 2);
    const then = { level: o.level, x, goal: { type: 'action', action: LEISTE_ACT, objId: o.id, fromUser: true } };
    const alt = follow; follow = c.id; reiseHinweis = '';
    // schon auf dem Weg hierher: nur das Ziel am Ende setzen
    if (c.mode === 'travel' && c.travel && c.travel.to === locOf(o)) { c.travel.then = then; c.travel.fromUser = true; return true; }
    if (PS.Sim.Cmd.travel(st, c, locOf(o), { fromUser: true, onDenied: reiseFehler, then })) return true;
    follow = alt;
    return false;
  }
  // Kopf losgelassen: auf dem Knopf Landkarte (Schick-Modus), einem Ortsknopf oder einem Ding (Befehl); sonst wackelt er
  function leisteDrop(st, c, sx, sy, over) {
    if (!st.chars.includes(c)) return;
    if (over && over.kind === 'loc') {
      sfx('tap');
      if (over.key === MAP_KEY) { openMap({ send: c.id }); return; }
      const gr = groups().find((x) => x.key === over.key);
      if (gr && !reiseStart(st, gr, c.id)) wiggleLoc(gr.key);
      return;
    }
    if (hitUI(st, sx, sy) || worldBlocked()) { leisteWackeln(c.id); return; }
    const p = point(sx, sy);
    const tg = boxWins(hitWorld(p.x, p.y), p);
    if (tg.kind === 'obj') {
      const t = typeOf(tg.e), portal = t && (t.portal || (t.use && t.use.travel));
      if (!portal) {
        if (st.selectedId !== c.id) PS.Sim.Cmd.select(st, c);
        if (befehl(st, c, tg.e)) { sfx('tap'); return; }
      }
    }
    leisteWackeln(c.id);
    sfx('tap', { volume: 0.5 });
  }
  function drawLeiste(g, st, view) {
    const P = leisteLayout(st, view);
    if (!P.length) return;
    const A = PS.Art;
    const zieh = ptr && ptr.target && ptr.target.kind === 'leiste' && ptr.dragging ? ptr.target.it.c : null;
    for (let i = 0; i < P.length; i++) {
      const p = P[i], c = p.it.c, sel = !p.it.away && st.selectedId === c.id;
      const w = leiste.wig[c.id] ? (Math.floor(leiste.wig[c.id] * 8) % 2 ? 1 : -1) : 0;
      const ort = leisteOrt(p.it);
      A.kopfRund(p.x + w, p.y, c, sel, !!p.it.away || c === zieh, leisteTun(st, p.it), ort ? ortBild(A, ort) : null);
    }
    const a = leiste.arrow;
    if (a) A.uiButton(a.x + Math.floor((a.w - 16) / 2), a.y + 5, 'next', false);
    if (zieh) {   // der Kopf hängt am Finger
      const m = PS.Sim.metricsOf(zieh);
      g.save(); g.translate(Math.round(ptr.sx - m.hw), Math.round(ptr.sy - m.hh * 2 - 4)); g.scale(2, 2);
      A.drawHead(zieh, 0, 0, m.hw, m.hh, A.faceFor(zieh, zieh.mode), zieh.look); g.restore();
    }
  }
  // Bei der Ankunft benutzen (Ziel der Reise aus der Leiste); ist das Ding weg oder geht es nicht: Kopf wackelt sanft
  PS.Packs.addTo('kern', { actions: { [LEISTE_ACT]: {
    band: 'wunsch',
    plan() { return null; },
    run() { return false; },
    arrive(st, c, g) {
      const o = g && g.objId != null ? PS.Sim.findObj(st, g.objId) : null;
      if (o && locOf(o) === locOf(c) && PS.Sim.Cmd.use(st, c, o)) return;
      leisteWackeln(c.id);
      PS.Sim.say(c, 'neutral', 2);
    },
  } } });

  // Modus-Stapel (02 §4.16): der oberste bekommt Fingerereignisse zuerst; Zurück-Pfeil erscheint automatisch
  const modes = [];
  const modeDef = (id) => (PS.R.ui.modes && PS.R.ui.modes[id]) || null;

  /** UI-Modus aus PS.R.ui.modes oben auf den Stapel; ruft enter(S), sendet uiModeEnter. @returns {boolean} */
  function pushMode(id) {
    const m = modeDef(id);
    if (!m || modes.indexOf(id) >= 0) return false;
    // Pack-Modi zeichnen eigene Tafeln/Räder in der Übersicht.
    if (!modes.length && zoom() > 1) {
      modeCamera = camera();
      const x = V.camX + worldW() / 2;
      V.zoom = 1; V.zoomTop = 0;
      centerWorld(x, undefined, false);
    }
    modes.push(id);
    const st = S();
    safe(ownerOf('modes', id), m.enter, m, st);
    PS.emit('uiModeEnter', { S: st, id });
    return true;
  }
  /** obersten Modus beenden; ruft exit(S), sendet uiModeLeave. @returns {boolean} */
  function popMode() {
    if (!modes.length) return false;
    const id = modes.pop();
    const m = modeDef(id), st = S();
    if (m) safe(ownerOf('modes', id), m.exit, m, st);
    if (!modes.length && modeCamera) {
      if (modeCamera.loc === V.loc) restoreCamera(modeCamera);
      modeCamera = null;
    }
    if (ptr && ptr.target && ptr.target.kind === 'mode' && ptr.target.id === id) ptr.target = { kind: 'none' };
    PS.emit('uiModeLeave', { S: st, id });
    return true;
  }
  /** id des obersten Modus oder null */
  function mode() { return modes.length ? modes[modes.length - 1] : null; }
  function worldBlocked() {
    for (let i = 0; i < modes.length; i++) { const m = modeDef(modes[i]); if (m && m.blocksWorld) return true; }
    return false;
  }
  /** Vollbild-Ebene auf dem Stapel (ein Modus mit vollbild: true)? Dann bleiben nur Ton und Zahnrad. */
  function vollbild() {
    for (let i = 0; i < modes.length; i++) { const m = modeDef(modes[i]); if (m && m.vollbild) return true; }
    return false;
  }

  // Bildtafel (02 §4.16, 03 §5.5): nur antippen, Wischen blättert, kein Herausziehen
  // Zwei Reihen (Entscheidung 16): spec.rows 1 oder 2; ohne Angabe zwei, sobald ein Reiter mehr Kacheln hat als eine
  // Reihe fasst. Eine Seite fasst cols × rows Kacheln, gefüllt Reihe für Reihe.
  const pan = { spec: null, tab: 0, tabStart: 0, page: 0, scroll: 0, drag: 0, wig: -1, wigT: 0, openT: -1, finger: false, drawn: false };
  let inUp = false;          // gerade wird ein Finger losgelassen (Tafeln, die dabei aufgehen, warten PANEL_CALM)
  const geo = { x: 0, y: 0, w: 0, h: 0, tabY: 0, cols: 1, rows: 1, per: 1, tilesX: 0, tileY: 0, closeX: 0, dotsY: 0 };
  const STEP_X = PANEL_TILE_W + PANEL_GAP, STEP_Y = PANEL_TILE_H + PANEL_GAP;
  function panelRows(spec, cols) {
    if (!spec) return 1;
    if (spec.rows === 1 || spec.rows === 2) return spec.rows;
    for (let i = 0; i < spec.tabs.length; i++) if (spec.tabs[i] && spec.tabs[i].items && spec.tabs[i].items.length > cols) return 2;
    return 1;
  }
  function panelGeo(view) {
    view = view || V;
    const H = view.H || PS.H;
    geo.x = 4;
    geo.w = view.viewW - 8;
    geo.cols = Math.max(1, Math.floor((geo.w - 4 + PANEL_GAP) / STEP_X));
    geo.rows = panelRows(pan.spec, geo.cols);
    geo.per = geo.cols * geo.rows;
    geo.h = PANEL_H + (geo.rows - 1) * STEP_Y;
    geo.y = H - 24 - geo.h;
    geo.tabY = geo.y - 17;
    geo.tilesX = geo.x + Math.round((geo.w - (geo.cols * STEP_X - PANEL_GAP)) / 2);
    geo.tileY = geo.y + 2;
    geo.closeX = geo.x + geo.w - 16;
    geo.dotsY = geo.y + geo.h - 6;
    // Bei schmalen Ansichten oder vielen Reitern: ein sichtbares Reiterfenster mit eigenen Pfeilen.
    const cap = Math.max(3, Math.floor((geo.closeX - geo.x - 2) / 20));
    const n = pan.spec ? pan.spec.tabs.length : 0;
    geo.tabOverflow = n > cap;
    geo.tabSlots = geo.tabOverflow ? cap - 2 : cap;
    pan.tabStart = U.clamp(pan.tabStart, 0, Math.max(0, n - geo.tabSlots));
    geo.tabsX = geo.x + 2 + (geo.tabOverflow ? 20 : 0);
    geo.tabPrevX = geo.x + 2;
    geo.tabNextX = geo.tabsX + geo.tabSlots * 20;
    // Blätterpfeile in der freien unteren Mitte, damit 48x44-Kacheln ihre Größe behalten.
    geo.pagePrevX = Math.floor(view.viewW / 2) - 30;
    geo.pageNextX = Math.floor(view.viewW / 2) + 14;
    geo.pageY = H - 21;
    return geo;
  }
  const tabItems = () => (pan.spec && pan.spec.tabs[pan.tab] && pan.spec.tabs[pan.tab].items) || [];
  const pageCount = () => Math.max(1, Math.ceil(tabItems().length / panelGeo().per));
  function inPanel(sx, sy) {
    const p = panelGeo();
    return (sx >= p.x - 2 && sx <= p.x + p.w + 2 && sy >= p.tabY - 4 && sy <= p.y + p.h + 2) || !!pageControlAt(p, sx, sy);
  }
  const buttonAt = (x, y, sx, sy) => sx >= x - 2 && sx < x + 18 && sy >= y - 2 && sy < y + 20;
  function pageControlAt(p, sx, sy) {
    if (pageCount() < 2) return 0;
    if (buttonAt(p.pagePrevX, p.pageY, sx, sy)) return -1;
    if (buttonAt(p.pageNextX, p.pageY, sx, sy)) return 1;
    return 0;
  }
  function changePage(delta) {
    const target = U.clamp(pan.page + delta, 0, pageCount() - 1);
    if (target === pan.page) return;
    pan.page = target;
    // Vor dem ersten gezeichneten Bild ist kein Übergang nötig; ansonsten sanft blättern.
    if (!pan.drawn) pan.scroll = target;
    sfx('tap', { volume: 0.5 });
  }
  function validSpec(spec) {
    return !!(spec && typeof spec.id === 'string' && Array.isArray(spec.tabs) && spec.tabs.length &&
      spec.tabs.every((t) => t && Array.isArray(t.items)));
  }

  const panel = {
    /**
     * Bildtafel öffnen (untere Bildhälfte, Kacheln 48×44, Reiter, Schließen-Pfeil); dieselbe id noch einmal: zu.
     * items: { id, draw(A, x, y, w, h), tap(S, at) → false = Kachel wackelt, dim?, badge?: Münzen | (A, x, y, w, h) }.
     * at = PS.UI.center(): dort fällt das Gewählte mit sparkle hin; danach geht die Tafel zu (außer spec.stay).
     * @param {{id: string, tabs: Array<{icon: string, items: Array}>, tab?: number, stay?: boolean, pack?: string}} spec
     * @returns {boolean} geöffnet
     */
    open(spec) {
      if (!validSpec(spec)) return false;
      if (pan.spec && pan.spec.id === spec.id) { panel.close(); return false; }
      pan.spec = spec;
      pan.tab = U.clamp(Math.floor(spec.tab || 0), 0, spec.tabs.length - 1);
      pan.tabStart = 0;
      const p = panelGeo();
      if (pan.tab >= p.tabSlots) pan.tabStart = Math.max(0, pan.tab - p.tabSlots + 1);
      pan.page = 0;
      pan.scroll = 0;
      pan.drag = 0;
      pan.wig = -1;
      pan.openT = uiT;
      pan.finger = inUp;
      pan.drawn = false;
      sfx('pop', { volume: 0.6 });
      return true;
    },
    /** Bildtafel schließen. @returns {boolean} war offen */
    close() {
      if (!pan.spec) return false;
      pan.spec = null;
      if (ptr && ptr.target && (ptr.target.kind === 'panel' || ptr.target.kind === 'outside')) ptr.target = { kind: 'none' };
      return true;
    },
    /** offen? (mit id: genau diese Tafel) */
    isOpen(id) { return !!pan.spec && (id == null || pan.spec.id === id); },
    /** Inhalt der offenen Tafel ersetzen (gleiche id), Reiter und Seite bleiben. @returns {boolean} */
    update(spec) {
      if (!pan.spec || !validSpec(spec) || spec.id !== pan.spec.id) return false;
      const oldId = Array.isArray(pan.spec.ids) ? pan.spec.ids[pan.tab] : null;
      const newTab = oldId != null && Array.isArray(spec.ids) ? spec.ids.indexOf(oldId) : -1;
      pan.spec = spec;
      pan.tab = newTab >= 0 ? newTab : Math.min(pan.tab, spec.tabs.length - 1);
      const p = panelGeo();
      if (pan.tab < pan.tabStart) pan.tabStart = pan.tab;
      if (pan.tab >= pan.tabStart + p.tabSlots) pan.tabStart = pan.tab - p.tabSlots + 1;
      pan.page = Math.min(pan.page, pageCount() - 1);
      pan.scroll = U.clamp(pan.scroll, 0, pageCount() - 1);
      return true;
    },
    /** Stand für Tests: { id, tab, page, pages, cols, rows } oder null */
    state() { return pan.spec ? { id: pan.spec.id, tab: pan.tab, page: pan.page, pages: pageCount(), cols: panelGeo().cols, rows: geo.rows } : null; },
  };

  function panelTap(st, sx, sy) {
    const p = panelGeo();
    const nav = pageControlAt(p, sx, sy);
    if (nav) { changePage(nav); return; }
    // Reiter
    if (sy >= p.tabY - 3 && sy < p.y) {
      if (sx >= p.closeX - 2 && sx <= p.closeX + 18) { sfx('tap'); panel.close(); return; }
      const tabs = pan.spec.tabs;
      if (p.tabOverflow) {
        if (buttonAt(p.tabPrevX, p.tabY, sx, sy)) { pan.tabStart = Math.max(0, pan.tabStart - p.tabSlots); sfx('tap'); return; }
        if (buttonAt(p.tabNextX, p.tabY, sx, sy)) { pan.tabStart = Math.min(tabs.length - p.tabSlots, pan.tabStart + p.tabSlots); sfx('tap'); return; }
      }
      for (let i = pan.tabStart; i < Math.min(tabs.length, pan.tabStart + p.tabSlots); i++) {
        const x = p.tabsX + (i - pan.tabStart) * 20;
        if (sx >= x - 2 && sx < x + 18) {
          if (i !== pan.tab) { pan.tab = i; pan.page = 0; pan.scroll = 0; }
          sfx('tap');
          return;
        }
      }
      return;
    }
    // Kacheln (Reihe für Reihe); kurz nach dem Öffnen per Finger zählt ein Tipp nicht (Doppeltipp)
    if (pan.finger && uiT - pan.openT < PANEL_CALM) return;
    // Während die sichtbaren Kacheln gleiten, keine Kachel der (noch unsichtbaren) Zielseite wählen.
    if (Math.abs(pan.scroll - pan.page) > 0.001) return;
    if (sy >= p.tileY && sy < p.tileY + p.rows * STEP_Y - PANEL_GAP) {
      const col = Math.floor((sx - p.tilesX) / STEP_X);
      const inX = sx - p.tilesX - col * STEP_X;
      const row = Math.floor((sy - p.tileY) / STEP_Y);
      const inY = sy - p.tileY - row * STEP_Y;
      if (col < 0 || col >= p.cols || inX > PANEL_TILE_W || row >= p.rows || inY >= PANEL_TILE_H) return;
      const idx = pan.page * p.per + row * p.cols + col;
      const it = tabItems()[idx];
      if (!it) return;
      const at = center();
      const spec = pan.spec;
      // Freiwillige, unabhängige Kachel-Aktion (z. B. Favoritenherz): nie kaufen/öffnen/schließen.
      if (typeof it.cornerTap === 'function' && inX >= PANEL_TILE_W - 18 && inY < 18) {
        const ok = safe(spec.pack || null, it.cornerTap, it, st, at);
        if (ok === false) { pan.wig = idx; pan.wigT = 0.6; }
        sfx('tap', { volume: 0.6 });
        return;
      }
      const r = safe(spec.pack || null, it.tap, it, st, at);
      if (r === false) { pan.wig = idx; pan.wigT = 0.6; sfx('tap', { volume: 0.6 }); return; }
      PS.Sim.puff(st, at.loc, 'sparkle', at.x, at.y, 8, { spread: 8, vy: -14, life: 0.9 });
      sfx('sparkle', { volume: 0.6 });
      if (!spec.stay && !it.stay && pan.spec === spec) panel.close();   // it.stay: Auswahl-Kacheln (Zusammen reisen)
    }
  }

  function panelSwipe(dx) {
    if (dx <= -PANEL_SWIPE) changePage(1);
    else if (dx >= PANEL_SWIPE) changePage(-1);
    pan.drag = 0;
  }

  /** Mitte der Ansicht (Welt): hier landet, was das Kind aus der Bildtafel holt. @returns {{loc, level, x, y}} */
  function center() {
    const L = curL();
    const p = point(V.viewW / 2, (V.H || PS.H) / 2);
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    const land = L.landing ? L.landing(x, y) : null;
    return { loc: L.id, level: land ? land.level : 0, x, y };
  }

  // Zeichenreihenfolge der Möbel (hinten → vorne): Schicht (PS.LAYER), dann Platz in S.objects. Neu gebaut nur,
  // wenn Objekte dazukommen, wegfallen, getragen werden, Typ oder Ort wechseln. Geteilte Liste: nicht verändern.
  let doS = null, doN = -1;
  const doList = [], doSnap = [];
  function orderStale(state) {
    const objs = state.objects;
    if (state !== doS || objs.length !== doN) return true;
    for (let i = 0, k = 0; i < objs.length; i++, k += 4) {
      const o = objs[i];
      if (doSnap[k] !== o || doSnap[k + 1] !== !!o.held || doSnap[k + 2] !== o.type || doSnap[k + 3] !== o.loc) return true;
    }
    return false;
  }
  PS.drawOrder = function (state) {
    if (!orderStale(state)) return doList;
    const T = PS.TYPES, LY = PS.LAYER, objs = state.objects;
    const tmp = objs.map((o, i) => ({ o, i, l: o.held ? LY.HELD : T[o.type] && T[o.type].layer != null ? T[o.type].layer : LY.SMALL }))
      .sort((a, b) => a.l - b.l || a.i - b.i);
    doList.length = 0;
    for (let i = 0; i < tmp.length; i++) doList.push(tmp[i].o);
    doSnap.length = 0;
    for (let i = 0; i < objs.length; i++) { const o = objs[i]; doSnap.push(o, !!o.held, o.type, o.loc); }
    doS = state;
    doN = objs.length;
    return doList;
  };

  // Treffertest in Weltkoordinaten. Z-Reihenfolge wie drawActors (oben gezeichnet = zuerst getroffen).
  function charHit(c, x, y, vloc, pad = 0) {
    if (locOf(c) !== vloc || c.mode === 'travel') return false;
    if (PS.Sim.poseDef(PS.Sim.poseName(c)).hidden) return false;
    const b = PS.Art.charBox(c);
    return x >= b.x0 - pad && x <= b.x1 + pad && y >= b.y0 - pad && y <= b.y1 + pad;
  }
  function hitWorld(x, y) {
    const st = S();
    const vloc = V.loc;
    const wish = PS.Packs.api('charakter');
    if (wish && typeof wish.wunschTreffer === 'function') {
      const e = wish.wunschTreffer(st, vloc, x, y);
      if (e) return { kind: 'wish', e };
    }
    const chars = st.chars, pets = PS.Pets.list(st);
    const onArm = (e) => e.mode === 'carried' && e.carrier && (e.carrier.kind === 'char' || e.carrier.kind === 'pet');
    const behind = (c) => PS.Sim.poseDef(PS.Sim.poseName(c)).behind;
    const petHit = (e, pad = 0) => {
      if (locOf(e) !== vloc || e.mode === 'travel') return false;
      const b = PS.Pets.box(e);
      return b && x >= b.x0 - pad && x <= b.x1 + pad && y >= b.y0 - pad && y <= b.y1 + pad;
    };
    function actorHit(e, kind, pad, depth = 0) {
      if (locOf(e) !== vloc || e.mode === 'travel' || depth > 6) return null;
      // Auf dem Arm werden die Mitfahrer direkt nach dem Halter gezeichnet.
      for (let i = pets.length - 1; i >= 0; i--) {
        const r = pets[i]; if (onArm(r) && r !== e && r.carrier.kind === kind && r.carrier.id === e.id) {
          const h = actorHit(r, 'pet', pad, depth + 1); if (h) return h;
        }
      }
      for (let i = chars.length - 1; i >= 0; i--) {
        const r = chars[i]; if (onArm(r) && r !== e && r.carrier.kind === kind && r.carrier.id === e.id) {
          const h = actorHit(r, 'char', pad, depth + 1); if (h) return h;
        }
      }
      if (kind === 'char' ? charHit(e, x, y, vloc, pad) : petHit(e, pad)) return { kind: kind === 'char' ? 'char' : 'cat', e };
      return null;
    }
    function actors(pad) {
      let h;
      for (let i = pets.length - 1; i >= 0; i--) if (pets[i].mode === 'held' && (h = actorHit(pets[i], 'pet', pad))) return h;
      for (let i = chars.length - 1; i >= 0; i--) if (lift(chars[i]) && (h = actorHit(chars[i], 'char', pad))) return h;
      for (let i = chars.length - 1; i >= 0; i--) if (!lift(chars[i]) && !onArm(chars[i]) && !behind(chars[i]) && (h = actorHit(chars[i], 'char', pad))) return h;
      for (let i = pets.length - 1; i >= 0; i--) if (pets[i].mode !== 'held' && !onArm(pets[i]) && (h = actorHit(pets[i], 'pet', pad))) return h;
      return null;
    }
    const top = actors(0);
    if (top) return top;
    const objs = PS.drawOrder(st);
    let closest = null, best = Infinity;
    for (let i = objs.length - 1; i >= 0; i--) {
      const o = objs[i];
      const t = locOf(o) === vloc && !o.travel && typeOf(o);     // fahrendes Auto (o.travel) ist unsichtbar
      if (!t) continue;
      const r = PS.Loc.of(o).objRect(o);
      if (typeof t.hit === 'function' && !o.held) {          // eigene Trefferfläche (02 §4.2), auch außerhalb von r
        let h = false;
        try { h = !!t.hit(o, x, y, r); } catch (err) { PS.Packs.fail(PS.Packs.owner('types', o.type), err, 'hit'); }
        if (h) return { kind: 'obj', e: o };
        continue;
      }
      // Bei dicht stehenden Dingen hat die tatsächlich getroffene Fläche immer Vorrang vor einem Rand.
      const dx = Math.max(0, r.x - x, x - r.x - r.w), dy = Math.max(0, r.y - y, y - r.y - r.h);
      if (!dx && !dy) return { kind: 'obj', e: o };
      const pad = r.w < 14 || r.h < 10 ? 4 : 2;
      const distance = dx * dx + dy * dy;
      if (dx <= pad && dy <= pad && distance < best) { closest = o; best = distance; }
    }
    for (let i = chars.length - 1; i >= 0; i--) if (behind(chars[i]) && !onArm(chars[i])) {
      const h = actorHit(chars[i], 'char', 0); if (h) return h;
    }
    // Knapp neben einer kleinen Figur/einem Tier: nach echten Treffern eine tolerante Fläche anbieten.
    const pad = V.scale * zoom() < 2 ? 4 : 2;
    for (let d = 1; d <= pad && d * d <= best; d++) {
      const near = actors(d);
      if (near) return near;
    }
    if (closest) return { kind: 'obj', e: closest };
    return { kind: 'bg' };
  }

  // Ein Tipp in das Rechteck einer Spielkiste gilt ihr, auch mit Kleinem davor (plan/07 §1.4); Ziehen fasst das Ding
  function boxWins(tg, p) {
    if (tg.kind !== 'obj' || !PS.Kiste || typeof PS.Kiste.rechteck !== 'function' || !p) return tg;
    const o = tg.e, t = typeOf(o);
    if (!t || t.wall || t.ceiling || t.w > 32 || PS.World.hasTag(o, 'spielkiste')) return tg;
    const st = S();
    for (const b of st.objects) {
      if (b === o || locOf(b) !== V.loc || !PS.World.hasTag(b, 'spielkiste')) continue;
      const r = PS.Kiste.rechteck(st, b);
      if (r && p.x >= r.x - 1 && p.x <= r.x + r.w + 1 && p.y >= r.y - 1 && p.y <= r.y + r.h + 1) return { kind: 'obj', e: b };
    }
    return tg;
  }

  function draggable(tg) {
    if (tg.kind === 'char' || tg.kind === 'cat') return true;
    if (tg.kind === 'obj') { const t = typeOf(tg.e); return !!(t && t.movable) && !gesperrt(S(), tg.e); }
    return false;
  }

  // Möbel-Schloss (Wunsch der Eltern: „Möbel lassen sich zu schnell verschieben“). Je Spiel in S.ext.kern.moebelFrei
  // (03-kern-inhalt.js save.sanitize); fehlt es, ist das Schloss zu (neue Spiele, alte Stände).
  const schlossZu = (st) => !(st && st.ext && st.ext.kern && st.ext.kern.moebelFrei === true);
  function setSchloss(zu, st) {
    st = st || S();
    if (!st) return false;
    if (!st.ext || typeof st.ext !== 'object') st.ext = {};
    const k = st.ext.kern && typeof st.ext.kern === 'object' ? st.ext.kern : (st.ext.kern = {});
    if (zu) { delete k.moebelFrei; if (!Object.keys(k).length) delete st.ext.kern; } else k.moebelFrei = true;
    PS.emit('moebelSchloss', { S: st, zu: !!zu });
    return true;
  }
  // Was die Möbelkiste (einrichten) gerade aufgestellt hat, lässt sich noch eine Weile ziehen (hinstellen wie bisher);
  // jedes Absetzen verlängert die Frist. Id → uiT, bis wann (nur Laufzeit, nicht im Spielstand)
  const frisch = {};
  PS.on('einrichten:aufgestellt', (e) => { if (e && e.o && e.o.id != null) frisch[e.o.id] = uiT + FRISCH; });
  // Kleines (Tag 'ding' oder Kram der Spielzeugkiste, type.kiste) lässt sich immer ziehen
  const lose = (o, t) => (PS.World && PS.World.hasTag ? PS.World.hasTag(o, 'ding') : false) || t.kiste === true;
  /** Lässt das Schloss dieses (bewegliche) Objekt gerade nicht ziehen? */
  function gesperrt(st, o) {
    const t = typeOf(o);
    if (!t || !t.movable || !schlossZu(st) || lose(o, t)) return false;
    return !(frisch[o.id] > uiT);
  }
  // Abgelehnt: das Möbel wackelt, über ihm funkelt kurz ein kleines Schloss (kein Text)
  let schlossFx = null;      // { loc, x, y, t }
  function schlossZeigen(st, o) {
    if (o.state) o.state.wiggle = 1;
    const r = PS.Loc.of(o).objRect(o), loc = locOf(o);
    schlossFx = { loc, x: Math.round(r.x + r.w / 2), y: Math.round(r.y), t: 0 };
    PS.Sim.puff(st, loc, 'sparkle', schlossFx.x, r.y - 6, 5, { spread: 6, vy: -10, life: 0.8 });
    sfx('tap', { volume: 0.6, pitch: 0.7 });
    PS.emit('moebelGesperrt', { S: st, o });
  }

  // Wer steckt in, sitzt oder liegt auf o (benutzt es, fällt gerade hinein, fährt darin mit)? Die Figur, die dem Finger
  // am nächsten ist, sonst ein Tier, das o trägt; null = niemand. Beim Ziehen gewinnt sie gegen das Möbel (mit und ohne
  // Schloss), auch gegen ein Möbel, das im Treffertest über ihrem liegt. Opa im Auto: Pose fahrzeuge:im_auto ist hidden
  // (das Auto malt die Köpfe), charHit fand ihn nie; in der Garage (Schicht SMALL über dem Auto, FURN) traf der Finger
  // die Garage, und die ließ sich ziehen, während Opa sitzen blieb.
  function insasse(st, o, x) {
    const vloc = V.loc, cs = st.chars;
    let best = null, bd = Infinity;
    for (let i = 0; i < cs.length; i++) {
      const c = cs[i];
      if (locOf(c) !== vloc) continue;
      const auf = (c.mode === 'use' && c.use && c.use.objId === o.id) || (c.dropUse && c.dropUse.objId === o.id && lift(c)) ||
        (c.mode === 'carried' && c.carrier && c.carrier.kind === 'obj' && c.carrier.id === o.id);
      if (auf && Math.abs(c.x - x) < bd) { bd = Math.abs(c.x - x); best = c; }
    }
    if (best) return { kind: 'char', e: best };
    const pets = PS.Pets.list(st);
    for (let i = 0; i < pets.length; i++) {
      const p = pets[i];
      if (p.mode === 'carried' && p.carrier && p.carrier.kind === 'obj' && p.carrier.id === o.id && locOf(p) === vloc) return { kind: 'cat', e: p };
    }
    return null;
  }
  // Figur zum Fingerpunkt p (Welt) beim Beginn des Ziehens: zuerst im getroffenen Möbel, dann in jedem Möbel darunter
  function insasseAn(st, tg, p) {
    if (tg.kind === 'obj') { const r = insasse(st, tg.e, p.x); if (r) return r; }
    else if (tg.kind !== 'bg') return null;
    const objs = PS.drawOrder(st);
    for (let i = objs.length - 1; i >= 0; i--) {
      const o = objs[i];
      if (o === tg.e || o.held || o.travel || locOf(o) !== V.loc) continue;
      const r = PS.Loc.of(o).objRect(o);
      if (p.x < r.x - 2 || p.x > r.x + r.w + 2 || p.y < r.y - 2 || p.y > r.y + r.h + 2) continue;
      const who = insasse(st, o, p.x);
      if (who) return who;
    }
    return null;
  }

  // Ein-Schritt-Undo: niemals neu erzeugte/weggeräumte/gegebene Dinge duplizieren oder Zeit rückspulen.
  const placeOf = (o) => ({ loc: locOf(o), level: o.level, x: o.x });
  const samePlace = (a, b) => a && b && a.loc === b.loc && a.level === b.level && a.x === b.x;
  function rememberPlacement(st, carry, origin) {
    if (carry.kind !== 'obj' || !origin) return;
    const o = carry.e, to = placeOf(o), from = { loc: origin.loc || PS.Loc.home, level: origin.level, x: origin.x };
    if (st.objects.includes(o) && !o.held && !o.travel && !samePlace(from, to)) {
      undoMove = { st, o, type: o.type, from, to };
    }
  }
  function canUndo(st) {
    const u = undoMove;
    if (!u) return false;
    if (u.st !== st || !st.objects.includes(u.o) || u.type !== u.o.type || u.o.travel || (!u.o.held && !samePlace(u.to, placeOf(u.o)))) { undoMove = null; return false; }
    // Möbel-Schloss: Was das Schloss gerade festhält, stellt auch der Pfeil nicht zurück (Schloss auf → wieder da)
    if (gesperrt(st, u.o)) return false;
    // Eine inzwischen laufende Aktion am Gegenstand wird nicht abgebrochen, nur weil Undo offen ist.
    return !(ptr && ptr.carry) && !u.o.held && !st.chars.some((c) => (c.use && c.use.objId === u.o.id) ||
      (c.goal && c.goal.objId === u.o.id) || (c.dropUse && c.dropUse.objId === u.o.id));
  }
  function undoPlacement(st) {
    if (!canUndo(st)) return false;
    const u = undoMove; undoMove = null;
    // moveObject erhält den aktuellen Spielzustand des Objekts (Kochzeit, Licht etc.) und prüft das Ziel.
    if (!PS.World.moveObject(st, u.o, Object.assign({ reason: 'rueckgaengig' }, u.from))) return false;
    u.o.fallY = null; u.o.fallV = 0;
    const L = PS.Loc.of(u.o), r = L.objRect(u.o);
    PS.Sim.puff(st, L.id, 'sparkle', r.x + r.w / 2, r.y + r.h / 2, 6, { spread: 5, life: 0.8 });
    sfx('sparkle', { volume: 0.6 });
    if (L.id !== V.loc) showLocation(L.id);
    return true;
  }

  // Treffer auf der Oberfläche: Knöpfe, Anzeigen oben Mitte, Kasten oben links, Ortsleiste
  function hitUI(st, sx, sy) {
    const b = hitButton(st, sx, sy);
    if (b) return { kind: 'button', id: b.id, hold: !!b.b.hold };
    if (st.selectedId && !vollbild() && manyLocs() && buttonAt(3 + selW + 2, 5, sx, sy)) return { kind: 'deselect' };
    const hud = hudLayout();
    for (let i = 0; i < hud.length; i++) {
      const h = hud[i];
      if (sx >= h.x && sx <= h.x + h.w && sy >= 2 && sy <= 26) return { kind: 'hud', id: h.b.id, e: h };
    }
    if (st.selectedId && !vollbild() && sx >= 3 && sx <= 3 + selW && sy >= 3 && sy <= 24) return { kind: 'sel' };
    const lb = hitBar(sx, sy);
    if (lb) return { kind: 'loc', key: lb.gr.key };
    const pl = hitLeiste(sx, sy);
    if (pl) return pl.arrow ? { kind: 'leistePfeil' } : { kind: 'leiste', it: pl.it };
    return null;
  }

  // Ablageziel unter dem Finger beim Tragen (03 §5.2: 4 px daneben, 12 px darüber zählen noch)
  function dropTargetAt(st, sx, sy, carry) {
    const list = layout(st);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.core || typeof b.b.drop !== 'function') continue;
      if (sx >= b.x - 4 && sx <= b.x + 20 && sy >= b.y - 12 && sy <= b.y + 21) return { kind: 'button', pb: b };
    }
    if (carry && (carry.kind === 'char' || carry.kind === 'cat')) {
      // Figur oder Tier auf den Knopf Landkarte: Karte im Schick-Modus (etwas großzügiger als zum Tippen)
      for (let i = 0; i < list.length; i++) if (list[i].b.big && sx <= list[i].x + MAP_W + 6 && sy >= list[i].y - 12) return { kind: 'loc', key: MAP_KEY };
      const lb = hitBar(sx, sy, 3);
      if (lb) return { kind: 'loc', key: lb.gr.key };
    }
    return null;
  }

  // Finger (logische Bildschirmkoordinaten). Liefern true, wenn der Finger angenommen wurde.
  // Rand eingeschlossen: Trefferflächen am Bildrand (Knopf Landkarte unten links) reichen bis an ihn heran
  const inside = (sx, sy) => Number.isFinite(sx) && Number.isFinite(sy) && sx >= 0 && sy >= 0 && sx <= V.viewW && sy <= V.H;
  // Zwei Finger auf der Spielwelt zoomen um ihre Mitte. Ein begonnenes Tragen bleibt ungestört.
  function startPinch(sx, sy, id) {
    if (id == null || id === ptr.id || ptr.carry || ptr.pinch || modes.length || pan.spec || V.fade ||
        !['bg', 'obj', 'char', 'cat'].includes(ptr.target.kind) || hitUI(S(), sx, sy)) return false;
    const d = Math.hypot(sx - ptr.sx, sy - ptr.sy);
    if (d * V.scale < 20) return false;
    const anchor = point((ptr.sx + sx) / 2, (ptr.sy + sy) / 2);
    ptr.pinch = { id, sx, sy, anchor, d, z: zoom() };
    ptr.target = { kind: 'none' };
    V.camV = 0;
    return true;
  }
  function pinchMove(sx, sy, id) {
    const p = ptr.pinch;
    if (id === p.id) { p.sx = sx; p.sy = sy; }
    else { ptr.sx = sx; ptr.sy = sy; }
    const ratio = p.z * Math.hypot(p.sx - ptr.sx, p.sy - ptr.sy) / p.d;
    // Kleine Rückwege am Übergang wechseln die Stufe nicht gleich wieder.
    const z = ratio < (zoom() === 1 ? 1.30 : 1.20) ? 1 :
      ratio > (zoom() === 2 ? 1.70 : 1.80) ? 2 : 1.5;
    if (z !== zoom()) manualZoom = true;
    V.zoom = z;
    V.camX = p.anchor.x - (ptr.sx + p.sx) / (2 * z);
    V.zoomTop = z === 1 ? 0 : p.anchor.y - (ptr.sy + p.sy) / (2 * z);
    clampCam();
    manualPan = true;
    V.lastPanT = uiT;
  }
  function down(sx, sy, id) {
    const st = S();
    if (!st || !inside(sx, sy) || (V.portrait && !TI())) return false;
    if (PS.Eltern && PS.Eltern.isOpen()) return false;
    if (ptr) return startPinch(sx, sy, id);
    const p = point(sx, sy);
    ptr = { id: id == null ? 1 : id, sx0: sx, sy0: sy, sx, sy, p, dragging: false, camStart: V.camX, camTop: V.zoomTop, target: null,
      carry: null, pan: false, over: null };
    if (TI()) { ptr.target = { kind: 'titel' }; TI().input.down(sx, sy); return true; }   // Startbildschirm vor allem
    if (SA()) { ptr.target = { kind: 'spiele' }; return true; }   // Spielauswahl liegt über allem
    if (guideStep >= 0) { ptr.target = { kind: 'guide', action: guideHit(sx, sy) }; return true; }
    const ui = hitUI(st, sx, sy);
    if (ui) {
      ptr.target = ui;
      if (ui.kind === 'button' && ui.hold) gearHold = 0.001;
      return true;
    }
    if (pan.spec) { ptr.target = { kind: inPanel(sx, sy) ? 'panel' : 'outside' }; return true; }
    for (let i = modes.length - 1; i >= 0; i--) {
      const m = modeDef(modes[i]);
      if (m && safe(ownerOf('modes', modes[i]), m.down, m, p) === true) {
        // der Modus kann dabei das Spiel wechseln (Familie gründen abbrechen → PS.Spiele.adopt → reset): Finger verbraucht
        if (ptr) ptr.target = { kind: 'mode', id: modes[i] };
        return true;
      }
    }
    if (worldBlocked()) { ptr.target = { kind: 'blocked' }; return true; }
    ptr.target = hitWorld(p.x, p.y);
    return true;
  }

  function move(sx, sy, id) {
    if (!ptr) return;
    if (ptr.pinch) { pinchMove(sx, sy, id); return; }
    ptr.sx = sx;
    ptr.sy = sy;
    const st = S();
    const tg = ptr.target;
    if (tg.kind === 'titel') { if (TI()) TI().input.move(sx, sy); return; }
    const moved = Math.hypot(sx - ptr.sx0, sy - ptr.sy0) * (V.scale || 1);
    if (tg.kind === 'mode') { const m = modeDef(tg.id); if (m) safe(ownerOf('modes', tg.id), m.move, m, point(sx, sy)); return; }
    if (tg.kind === 'leiste') {   // Kopf aus der Personenleiste ziehen (nur Figuren in der Welt)
      if (!ptr.dragging && moved > DRAG_PX && !tg.it.away && st.chars.includes(tg.it.c)) ptr.dragging = true;
      if (ptr.dragging) {
        const o = dropTargetAt(st, sx, sy, { kind: 'char', e: tg.it.c });
        ptr.over = o && o.kind === 'loc' ? o : null;
      }
      return;
    }
    if (tg.kind === 'button' || tg.kind === 'hud' || tg.kind === 'sel' || tg.kind === 'none' || tg.kind === 'guide' ||
      tg.kind === 'leistePfeil') return;
    if (tg.kind === 'loc' || tg.kind === 'spiele') {   // die Leiste blättert nicht (Entscheidung 3); Wischen ist kein Tippen
      if (!ptr.dragging && moved > DRAG_PX) ptr.dragging = true;
      return;
    }
    if (tg.kind === 'panel') {
      if (!ptr.dragging && moved > DRAG_PX) ptr.dragging = true;
      if (ptr.dragging) pan.drag = sx - ptr.sx0;
      return;
    }
    if (!ptr.dragging && moved > DRAG_PX) {
      ptr.dragging = true;
      // Ziehen an einem Möbel, das jemand benutzt: die Figur (ihr Tun endet sanft), mit und ohne Schloss
      const g = insasseAn(st, tg, ptr.p) || tg;
      if (g.kind !== 'outside' && g.kind !== 'blocked' && g.kind !== 'bg' && draggable(g)) {
        ptr.carry = g;
        ptr.origin = { loc: g.e.loc, level: g.e.level, x: g.e.x, y: g.e.y, fallY: g.e.fallY, fallV: g.e.fallV };
        if (g.kind === 'obj') PS.Sim.Cmd.pickObj(st, g.e);
        else PS.Sim.Cmd.pickUp(st, g.e);
      } else {
        if (g.kind === 'obj' && gesperrt(st, g.e)) schlossZeigen(st, g.e);   // Schloss zu: wackeln, Ansicht schieben
        ptr.pan = true;
      }
    }
    if (ptr.dragging) {
      if (ptr.pan) {
        const before = V.camX;
        V.camX = ptr.camStart - (sx - ptr.sx0) / zoom();
        if (zoom() > 1) V.zoomTop = ptr.camTop - (sy - ptr.sy0) / zoom();
        clampCam();
        V.camV = U.clamp(V.camX - before, -4 / zoom(), 4 / zoom());
        manualPan = true;
        V.lastPanT = uiT;
      } else {
        carryTo(sx, sy);
        ptr.over = dropTargetAt(st, sx, sy, ptr.carry);
      }
    }
  }

  function carryTo(sx, sy) {
    const st = S();
    const p = point(sx, sy);
    ptr.p = p;
    if (ptr.carry.kind === 'obj') PS.Sim.Cmd.holdObj(st, ptr.carry.e, p.x, p.y);
    else PS.Sim.Cmd.hold(st, ptr.carry.e, p.x, p.y);
  }

  // plain: nur landen, ohne Zusammenbringen (nach einem Ablageziel-Knopf; sonst umarmt sich, wer darunter steht)
  const PLAIN = { plain: true };
  function worldDrop(st, carry, p, plain) {
    if (carry.kind === 'obj') PS.Sim.Cmd.dropObj(st, carry.e, p.x, p.y, plain ? PLAIN : undefined);
    else PS.Sim.Cmd.drop(st, carry.e, p.x, p.y, plain ? PLAIN : undefined);
  }

  // Loslassen über einem Ablageziel
  function dropOn(st, target, carry, p) {
    if (target.kind === 'button') {
      const b = target.pb;
      const what = { kind: carry.kind === 'cat' ? 'pet' : carry.kind, e: carry.e };
      if (safe(b.owner, b.b.drop, b.b, st, V, what) === true) {
        // erledigt; hängt es noch am Finger, landet es (nichts geht verloren)
        if (carry.kind === 'obj' ? carry.e.held : carry.e.mode === 'held') worldDrop(st, carry, p, true);
        return;
      }
      worldDrop(st, carry, p, true);
      return;
    }
    // Ortsknopf: Figur oder Tier landet und reist dorthin; die Ansicht folgt bei der Ankunft
    worldDrop(st, carry, p, true);
    if (target.key === MAP_KEY) { sfx('tap'); openMap({ send: carry.e.id }); return; }   // Karte: Ziel antippen
    const gr = groups().find((x) => x.key === target.key);
    if (!gr) return;
    if (reiseStart(st, gr, carry.e.id)) return;
    else wiggleLoc(gr.key);
  }

  // Figur oder Tier zu einer Ortsgruppe schicken: zum Hauptort; steht sie schon in einem Unterort der Gruppe
  // (Baumhaus, Keller …), holt der eigene Knopf sie in den Hauptort (Heimweg, auch wenn das Portal fehlt).
  // Steht sie schon im Hauptort: nichts (der Knopf wackelt). @returns {boolean} Reise begonnen
  function sendTo(st, e, gr) {
    if (locOf(e) === gr.main) return reiseFehler('hier');
    return !!PS.Sim.Cmd.travel(st, e, gr.main, reiseOpts());
  }

  function up(sx, sy) {
    inUp = true;
    try { upNow(sx, sy); } finally { inUp = false; }
  }
  function upNow(sx, sy) {
    if (!ptr) return;
    if (ptr.pinch) { ptr = null; return; }
    if (!inside(sx, sy) || (V.portrait && !TI())) { cancel(); return; }
    const st = S();
    const p = point(sx, sy);
    const tg = ptr.target;
    const dragged = ptr.dragging;
    const cur = ptr;
    ptr = null;
    switch (tg.kind) {
      case 'button': {
        const b = hitButton(st, sx, sy);
        if (b && b.id === tg.id && !b.b.hold) {
          if (b.core) b.b.press(st, V);
          else { sfx('tap'); safe(b.owner, b.b.press, b.b, st, V); }
        }
        gearHold = 0;
        return;
      }
      case 'hud': {
        const h = tg.e;
        if (sx >= h.x && sx <= h.x + h.w && sy >= 2 && sy <= 26) safe(h.owner, h.b.tap, h.b, st, V);
        return;
      }
      case 'sel': {
        const sel = st.selectedId ? PS.Sim.findChar(st, st.selectedId) : null;
        if (sel && !lift(sel)) {
          if (locOf(sel) !== V.loc || sel.mode === 'travel') findFamily(st, sel);
          else { PS.Sim.Cmd.select(st, sel); focusTarget(personTarget(sel)); }
        }
        return;
      }
      case 'deselect':
        if (!dragged && buttonAt(3 + selW + 2, 5, sx, sy)) { abwaehlen(st); follow = null; reiseHinweis = ''; sfx('tap'); }
        return;
      case 'loc': {
        if (!dragged) { const b = hitBar(sx, sy); if (b && b.gr.key === tg.key) tapLoc(b.gr); }
        return;
      }
      case 'leiste': {
        if (dragged) { leisteDrop(st, tg.it.c, sx, sy, cur.over); return; }
        const h = hitLeiste(sx, sy);
        if (h && !h.arrow && h.it.c === tg.it.c) leisteTap(st, tg.it);
        return;
      }
      case 'leistePfeil': {
        const h = !dragged && hitLeiste(sx, sy);
        if (h && h.arrow) { leiste.page++; sfx('tap'); }
        return;
      }
      case 'mode': {
        const m = modeDef(tg.id);
        if (m) safe(ownerOf('modes', tg.id), m.up, m, p);
        return;
      }
      case 'spiele':
        if (!dragged && SA()) SA().tap(sx, sy);
        return;
      case 'titel':
        if (TI()) TI().input.up(sx, sy);
        return;
      case 'guide':
        if (tg.action && tg.action === guideHit(sx, sy)) guideTap(tg.action);
        return;
      case 'panel':
        if (!pan.spec) return;
        if (dragged) panelSwipe(sx - cur.sx0);
        else panelTap(st, sx, sy);
        return;
      case 'outside':
        if (!dragged) { sfx('tap', { volume: 0.5 }); panel.close(); }
        else V.lastPanT = uiT;
        return;
      case 'none':
        return;
      default:
    }
    if (dragged && cur.carry) {
      if (cur.carry.kind === 'obj' && frisch[cur.carry.e.id] != null) frisch[cur.carry.e.id] = uiT + FRISCH;
      const target = dropTargetAt(st, sx, sy, cur.carry);
      if (target) dropOn(st, target, cur.carry, p);
      else { worldDrop(st, cur.carry, p); rememberPlacement(st, cur.carry, cur.origin); }
    } else if (!dragged) {
      if (tg.kind !== 'blocked') tap(boxWins(tg, p), p);
    } else if (cur.pan) {
      V.lastPanT = uiT;   // sanft ausrollen lassen
    }
  }

  // Vom System abgebrochene Geste: kein Drop-Dispatch (der könnte Geschenke/Portale/Aktionen auslösen).
  // Ursprüngliche Position wiederherstellen, unterbrochene Aktivitäten bleiben beendet.
  function cancel() {
    if (!ptr) return;
    const st = S();
    const carry = ptr.carry, origin = ptr.origin;
    if (ptr.dragging && carry && origin && st) {
      const e = carry.e;
      if (carry.kind === 'obj' && st.objects.includes(e) && e.held) {
        e.loc = origin.loc; e.level = origin.level; e.x = origin.x;
        e.held = false; e.heldY = null; e.home = null; e.fallY = origin.fallY; e.fallV = origin.fallV;
      } else if (carry.kind !== 'obj' && e.mode === 'held') {
        e.loc = origin.loc; e.level = origin.level; e.x = origin.x;
        e.y = PS.Loc.of(e).floorY(e.level); e.vy = 0;
        e.mode = 'idle'; e.goal = null; e.route = []; e.dropUse = null; e.dropAct = null; e.dropBed = false;
      }
      V.camX = ptr.camStart; V.zoomTop = ptr.camTop; V.camV = 0; clampCam();
    }
    if (ptr.target && ptr.target.kind === 'panel') pan.drag = 0;
    if (ptr.target && ptr.target.kind === 'titel' && TI()) TI().input.cancel();
    gearHold = 0;
    ptr = null;
  }

  // Antippen in der Welt
  function hotspotAt(L, x, y) {
    const hs = L.hotspots;
    if (!hs) return null;
    for (let i = 0; i < hs.length; i++) {
      const h = hs[i];
      if (x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1) return h;
    }
    return null;
  }

  function tap(tg, p) {
    const st = S();
    const sel = st.selectedId ? PS.Sim.findChar(st, st.selectedId) : null;
    if (tg.kind === 'char') {
      follow = null; reiseHinweis = '';
      if (sel === tg.e) { abwaehlen(st); return; }
      PS.Sim.Cmd.select(st, tg.e);
      if (locOf(tg.e) === V.loc && tg.e.mode !== 'travel') {
        manualPan = false; V.camV = 0;
        if (zoom() > 1 || nahBeiAuswahl(curL())) focusTarget(personTarget(tg.e));
      }
      return;
    }
    if (tg.kind === 'cat') {
      PS.Sim.Cmd.tapPet(st, tg.e);
      return;
    }
    if (tg.kind === 'wish') {
      const api = PS.Packs.api('charakter');
      const h = api && typeof api.wunschHinweis === 'function' && api.wunschHinweis(st, tg.e);
      if (h && PS.Loc.get(h.loc)) {
        showLocation(h.loc, { target: typeof h.x === 'number' ? { x: h.x, y: h.y } : null });
      }
      return;
    }
    const selBusy = sel && lift(sel);
    const selHere = sel && !selBusy && locOf(sel) === V.loc;
    if (tg.kind === 'obj') {
      const t = typeOf(tg.e);
      const portal = t && (t.portal || (t.use && t.use.travel));
      if (selHere && portal && portal.to && !portal.pick) {
        const alt = follow; follow = sel.id;
        if (PS.Sim.Cmd.travel(st, sel, portal.to, { via: tg.e.id, arriveAt: portal.arriveAt, dur: portal.dur, fromUser: true })) {
          abwaehlen(st);
          return;
        }
        follow = alt;
      }
      // Kann die ausgewählte Figur es nicht benutzen (woanders, unterwegs, zu klein, voll), reagiert das Ding wie ohne
      // Auswahl
      if (selHere && t && t.use && PS.Sim.Cmd.use(st, sel, tg.e)) {
        manualPan = false; V.camV = 0;
        return;
      }
      // Personenleiste (hd-11): Ausgewählte woanders oder auf dem Weg: herreisen und dann benutzen
      if (sel && !selBusy && (!selHere || sel.mode === 'travel') && t && t.use && !portal && leisteOn() && befehl(st, sel, tg.e)) return;
      PS.Sim.Cmd.tapObj(st, tg.e, p && p.x, p && p.y);
      return;
    }
    // Hintergrund: Hotspot melden; ausgewählte Figur läuft dorthin, sonst nur ein Funkeln
    const L = curL();
    const worldTap = { S: st, loc: V.loc, x: p.x, y: p.y, handled: false };
    PS.emit('worldTapped', worldTap);
    if (worldTap.handled) return;
    const hs = hotspotAt(L, p.x, p.y);
    if (hs) PS.emit('hotspotTapped', { S: st, loc: L.id, hotspot: hs });
    const target = L.tapTarget(p.x, p.y);
    if (sel && target && !selBusy && locOf(sel) === L.id) {
      manualPan = false; V.camV = 0;
      PS.Sim.Cmd.goto(st, sel, target.level, target.x);
      PS.Sim.puff(st, L.id, 'sparkle', p.x, L.floorY(target.level) - 2, 3, { spread: 3, vy: -8, life: 0.7 });
    } else {
      if (sel && !target) st.selectedId = null;
      PS.Sim.puff(st, L.id, 'sparkle', p.x, p.y, 4, { spread: 3, vy: -10, life: 0.8 });
      sfx('sparkle', { volume: 0.5 });
    }
  }

  function pressButton(id) {
    const st = S();
    sfx('tap');
    if (id === 'sound') {
      if (settings.forced) return; // im Testmodus bleibt es stumm
      settings.muted = !settings.muted;
      applySound();
      if (PS.Save && PS.Save.storeSettings) PS.Save.storeSettings(Object.assign({}, PS.Save.settings ? PS.Save.settings() : {}, { muted: settings.muted }));
    } else if (id === 'day') {
      PS.Sim.Cmd.toggleDay(st);
    } else if (id === 'full') {
      if (PS.Eltern) PS.Eltern.fullscreen();
    }
  }

  // Ton an/aus. Schleifen (Radio …) schalten die Packs über PS.Sim.loop; die Audio-Schicht hält sie über
  // Ton aus/an hinweg (grundhaus stellt das Radio nach dem Laden in loaded(S) her).
  function applySound() {
    if (!PS.audio) return;
    PS.audio.setMuted(settings.muted);
  }

  // ---------------------------------------------------------------------------
  function update(dt) {
    uiT += dt;
    if (PS.Spielauswahl) PS.Spielauswahl.update(dt);
    if (PS.Titel) PS.Titel.update(dt);
    const st = S();
    if (!st) return;
    if (live && !settings.forced && !(PS.Debug && (PS.Debug.smoke || PS.Debug.seed != null)) && guideStep < 0 &&
      PS.Settings && PS.Settings.get('kern', 'einstieg') === true && !(PS.Eltern && PS.Eltern.isOpen())) startGuide();
    st._viewLoc = V.loc;
    // Ortswechsel: abblenden, umschalten, aufblenden
    if (V.fade) {
      V.fade.t += dt;
      if (!V.fade.done && V.fade.t >= FADE / 2) { V.fade.done = true; switchTo(V.fade.to, V.fade.target); }
      if (V.fade.t >= FADE) V.fade = null;
    }
    // Bildtafel: Wackeln abklingen lassen, Blättern weich
    if (pan.wigT > 0) pan.wigT = Math.max(0, pan.wigT - dt);
    pan.scroll = U.approach(pan.scroll, pan.page, dt * 6);
    if (!ptr || ptr.target.kind !== 'panel') pan.drag = U.approach(pan.drag, 0, dt * 400);
    for (const k in wig) { wig[k] -= dt; if (wig[k] <= 0) delete wig[k]; }
    for (const k in leiste.wig) { leiste.wig[k] -= dt; if (leiste.wig[k] <= 0) delete leiste.wig[k]; }
    if (schlossFx && (schlossFx.t += dt) >= SCHLOSS_FX) schlossFx = null;
    // Elternknopf halten
    if (ptr && ptr.target && ptr.target.kind === 'button' && ptr.target.hold) {
      const b = hitButton(st, ptr.sx, ptr.sy);
      if (b && b.b.hold) {
        gearHold += dt;
        if (gearHold >= HOLD_GEAR) { gearHold = 0; ptr = null; openMenu(); }
      } else gearHold = 0;
    }
    // Beim Tragen am Rand die Ansicht mitschieben (nicht über einem Ablageziel wie dem Knopf Landkarte)
    if (ptr && ptr.carry && !ptr.over) {
      const edge = 34;
      let v = 0;
      if (ptr.sx < edge) v = -(edge - ptr.sx) * 4;
      else if (ptr.sx > V.viewW - edge) v = (ptr.sx - (V.viewW - edge)) * 4;
      let vy = 0;
      if (zoom() > 1) {
        if (ptr.sy < edge) vy = -(edge - ptr.sy) * 4;
        else if (ptr.sy > V.H - edge) vy = (ptr.sy - (V.H - edge)) * 4;
      }
      if (v || vy) { V.camX += v * dt / zoom(); V.zoomTop += vy * dt / zoom(); clampCam(); carryTo(ptr.sx, ptr.sy); }
    }
    // Ausrollen nach dem Schieben
    if (!ptr && Math.abs(V.camV) > 0.05) {
      V.camX += V.camV;
      V.camV *= Math.pow(0.02, dt);
      clampCam();
    }
    // Ausgewählter Figur folgen, wenn sie aus dem Bild läuft (nur im angezeigten Ort)
    const sel = st.selectedId ? PS.Sim.findChar(st, st.selectedId) : null;
    if (sel && !manualPan && !ptr && !modes.length && !pan.spec && uiT - V.lastPanT > 2.5 &&
        sel.mode !== 'held' && sel.mode !== 'travel' && locOf(sel) === V.loc) {
      const sx = sel.x - V.camX;
      const m = worldW() * 0.22;
      if (sx < m || sx > worldW() - m) {
        const want = sel.x - worldW() / 2;
        V.camX = U.lerp(V.camX, want, Math.min(1, dt * 2.2));
        clampCam();
      }
      if (zoom() > 1) {
        const y = sel.y - PS.Sim.metricsOf(sel).h / 2;
        if (y < V.zoomTop + worldH() * 0.2 || y > V.zoomTop + worldH() * 0.8) {
          V.zoomTop = U.lerp(V.zoomTop, y - worldH() / 2, Math.min(1, dt * 2.2)); clampCam();
        }
      }
    }
  }

  /** Ist ein Ort außerhalb der Gruppe Zuhause zu sehen? (Haus-Abzeichen am Knopf Landkarte) */
  const away = () => groupKeyOf(V.loc) !== homeKey();

  // Oberfläche zeichnen (logische Bildschirmkoordinaten)
  let needSrc = null, needN = -1, needList = [];
  function needs() {
    const src = PS.R.needs;
    const n = Object.keys(src).length;
    if (src !== needSrc || n !== needN) {
      needSrc = src;
      needN = n;
      needList = Object.keys(src).map((k, i) => ({ k, i, d: src[k] }))
        .sort((a, b) => (a.d.order || 0) - (b.d.order || 0) || a.i - b.i);
    }
    return needList;
  }
  const selHud = () => sorted('selHud', PS.R.ui.selHud);

  let selW = 68;
  function drawSelected(st, sel) {
    const A = PS.Art;
    const stage = PS.Life && PS.Life.stage ? PS.Life.stage(sel) : null;
    const m = PS.Sim.metricsOf(sel);
    const hw = m.hw, hh = m.hh;
    const feel = PS.Feelings ? PS.Feelings.current(st, sel) : null;
    const md = feel && PS.R.moods ? PS.R.moods[feel.art] : null;
    const moodIcon = (feel && feel.icon) || (md && md.icon) || null;
    // Breite: Kopf, Gefühlssymbol, Bedürfnisse, selHud (≤ 100)
    let w = 21 + (moodIcon ? 7 : 0);
    const nl = needs();
    for (let i = 0; i < nl.length; i++) {
      const d = nl[i].d;
      if (sel.needs[nl[i].k] == null || (d.stages && stage && d.stages.indexOf(stage) < 0)) continue;
      if (w + 12 - 1 > SEL_MAX) break;
      w += 12;
    }
    const sh = selHud();
    for (let i = 0; i < sh.length; i++) if (w + sh[i].w <= SEL_MAX) w += sh[i].w + 1;
    selW = w - 1;
    A.R(3, 3, selW, 21, C.ink);
    A.R(4, 4, selW - 2, 19, CREAM);
    A.drawHead(sel, 7, 8, hw, hh, A.faceFor(sel, sel.mode), sel.look);
    let x = 21;
    if (moodIcon) { A.uiIcon(moodIcon, 20, 9); x += 7; }
    for (let i = 0; i < nl.length; i++) {
      const d = nl[i].d;
      if (sel.needs[nl[i].k] == null || (d.stages && stage && d.stages.indexOf(stage) < 0)) continue;
      if (x + 11 > 3 + selW) break;
      A.needMeter(x, 6, nl[i].k, sel.needs[nl[i].k]);
      x += 12;
    }
    for (let i = 0; i < sh.length; i++) {
      const e = sh[i];
      if (x + e.w > 3 + selW) continue;
      safe(e.owner, e.b.draw, e.b, A, st, sel, x, 6);
      x += e.w + 1;
    }
  }

  function drawPanel(g, st, view) {
    const A = PS.Art, p = panelGeo(view), spec = pan.spec;
    // Reiter und Schließen-Pfeil
    pan.drawn = true;
    if (p.tabOverflow) {
      A.uiButton(p.tabPrevX, p.tabY, 'prev', pan.tabStart > 0);
      A.uiButton(p.tabNextX, p.tabY, 'next', pan.tabStart + p.tabSlots < spec.tabs.length);
    }
    for (let i = pan.tabStart; i < Math.min(spec.tabs.length, pan.tabStart + p.tabSlots); i++) A.tabButton(p.tabsX + (i - pan.tabStart) * 20, p.tabY, spec.tabs[i].icon, i === pan.tab);
    // Landkarte im Schick-Modus: wer reist (eine Figur, ein Tier oder mehrere aus dem Reiter „Zusammen reisen“)
    if ((spec.id === MAP_KEY || spec.id === REISE_OPTIONEN) && spec.send != null) {
      const who = (Array.isArray(spec.send) ? spec.send : [spec.send]).map((id) => PS.Sim.findChar(st, id) || id);
      A.sendBadge(p.tabsX + Math.min(spec.tabs.length - pan.tabStart, p.tabSlots) * 20 + 2, p.tabY - 2, who.length > 1 ? who : who[0]);
    }
    const c = spec.id === MAP_KEY && spec.send == null && reiseFigur(st);
    const title = spec.reiseTitle || (c && figurName(c) + ': Wohin?');
    if (title) {
      A.panelBox(p.x, p.tabY - 13, p.w, 12);
      if (A.beschriftung()) A.reiseText(title, p.x + 2, p.tabY - 7, p.w - 4, 8);
      else {   // ohne Wörter: Ziel als Ortsbild (mit der reisenden Figur davor), Landkarte mit Auswahl: Kopf → Karte
        const wer = spec.reiseOrt && spec.send != null && PS.Sim.findChar(st, spec.send);
        A.bildZeile(spec.reiseOrt ? (wer ? [{ c: wer }, 'next'] : []).concat([{ ort: spec.reiseOrt }]) : [{ c }, 'next', A.MAP_ICON],
          p.x + 2, p.tabY - 13, p.w - 4, 12);
      }
    }
    A.uiButton(p.closeX, p.tabY, 'down', false);
    A.panelBox(p.x, p.y, p.w, p.h);
    const items = tabItems();
    const per = p.per, cols = p.cols;
    const pageW = p.w;   // Nachbarseiten liegen ganz außerhalb der Tafel
    const off = Math.round(-(pan.scroll * pageW) + pan.drag);
    g.save();
    g.beginPath();
    g.rect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
    g.clip();
    for (let i = 0; i < items.length; i++) {
      const page = Math.floor(i / per), k = i % per, col = k % cols;
      let x = p.tilesX + page * pageW + col * STEP_X + off;
      if (x + PANEL_TILE_W < p.x || x > p.x + p.w) continue;
      if (i === pan.wig && pan.wigT > 0) x += Math.round(Math.sin(uiT * 30) * 1.5 * Math.min(1, pan.wigT * 2));
      const y = p.tileY + Math.floor(k / cols) * STEP_Y;
      A.tileBox(x, y, PANEL_TILE_W, PANEL_TILE_H);
      const it = items[i];
      const dim = typeof it.dim === 'function' ? safe(spec.pack || null, it.dim, it, st) : it.dim;
      if (dim) g.globalAlpha = 0.45;
      safe(spec.pack || null, it.draw, it, A, x, y, PANEL_TILE_W, PANEL_TILE_H);
      g.globalAlpha = 1;
      if (typeof it.badge === 'function') safe(spec.pack || null, it.badge, it, A, x, y, PANEL_TILE_W, PANEL_TILE_H);
      else if (typeof it.badge === 'number') A.priceBadge(x + PANEL_TILE_W - 2, y + PANEL_TILE_H - 2, it.badge);   // Preis
    }
    g.restore();
    g.globalAlpha = 1;
    A.pageDots(p.x + p.w / 2, p.dotsY + 2, pageCount(), pan.page);
    if (pageCount() > 1) {
      A.uiButton(p.pagePrevX, p.pageY, 'prev', pan.page > 0);
      A.uiButton(p.pageNextX, p.pageY, 'next', pan.page < pageCount() - 1);
    }
  }

  function draw(g, st, view) {
    st = st || S();
    view = view || V;
    const A = PS.Art;
    A.begin(g, view);
    if (TI()) { TI().draw(g, st, view); return; }   // Startbildschirm statt HUD (main.js zeichnet ihn mit PS.Titel.frame)
    // Modi (unten zuerst), darüber die feste Oberfläche
    for (let i = 0; i < modes.length; i++) {
      const m = modeDef(modes[i]);
      if (m && m.draw) { safe(ownerOf('modes', modes[i]), m.draw, m, g, st, view); g.globalAlpha = 1; }
    }
    // Schloss zu: kleines Schloss über dem Möbel, das sich nicht ziehen ließ (wackelt, steigt, verblasst)
    if (schlossFx && schlossFx.loc === V.loc) {
      const k = schlossFx.t / SCHLOSS_FX, w = k < 0.35 ? (Math.floor(k * 20) % 2 ? 1 : -1) : 0;
      g.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
      const z = view.zoom || 1, top = z > 1 ? Math.round(view.zoomTop || 0) : -(view.extra || 0);
      A.uiIcon('schloss', Math.round((schlossFx.x - Math.round(view.camX || 0)) * z) - 3 + w,
        Math.round((schlossFx.y - top) * z) - 10 - Math.round(k * 5));
      g.globalAlpha = 1;
    }
    const list = layout(st, view);
    const over = ptr && ptr.over;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.b.big) {   // Landkarte: gelb, solange sie offen ist oder eine Figur darüber hängt; unterwegs mit Haus-Abzeichen
        const w = wig[MAP_KEY] ? (Math.floor(wig[MAP_KEY] * 8) % 2 ? 1 : -1) : 0;
        A.mapButton(b.x + w, b.y, panel.isOpen(MAP_KEY) || !!(over && over.kind === 'loc' && over.key === MAP_KEY), away(), roofOf(st));
        continue;
      }
      if (b.b === CORE_BUTTONS.zoom) { A.zoomButton(b.x, b.y, zoom()); continue; }
      const name = typeof b.b.icon === 'function' ? (b.core ? b.b.icon(st) : safe(b.owner, b.b.icon, b.b, st, view)) : b.b.icon;
      const hover = !!(over && over.kind === 'button' && over.pb === b);
      const active = b.core ? (b.b.hold && gearHold > 0) ||
        (b.b === CORE_BUTTONS.regie && PS.Regie.active(st)) : hover || safe(b.owner, b.b.active, b.b, st, view) === true;
      A.uiButton(b.x, b.y, name, active);
      if (b.b.hold && gearHold > 0) {
        const w = Math.round((gearHold / HOLD_GEAR) * 16);
        A.R(b.x, b.y - 4, 16, 3, C.ink);
        A.R(b.x + 1, b.y - 3, Math.max(0, w - 2), 1, C.green);
      }
    }
    // Ausgewählte Figur: Kopf, Gefühl, Bedürfnisse
    const sel = st.selectedId && !vollbild() ? PS.Sim.findChar(st, st.selectedId) : null;
    if (sel) {
      drawSelected(st, sel);
      if (manyLocs()) A.uiButton(3 + selW + 2, 5, 'skip', false);
    }
    // Anzeigen oben Mitte
    const hud = hudLayout(view);
    for (let i = 0; i < hud.length; i++) { safe(hud[i].owner, hud[i].b.draw, hud[i].b, A, st, view, hud[i].x, 4); g.globalAlpha = 1; }
    // Ortsleiste
    const bar = barLayout(view);
    for (let i = 0; i < bar.length; i++) {
      const b = bar[i], gr = b.gr;
      const w = wig[gr.key] ? (Math.floor(wig[gr.key] * 8) % 2 ? 1 : -1) : 0;
      const hover = !!(over && over.kind === 'loc' && over.key === gr.key);
      if (gr.map) { A.uiButton(b.x + w, b.y, A.MAP_ICON, hover); continue; }   // Landkarte
      A.locButton(b.x + w, b.y, gr.icon, gr.locs.indexOf(V.loc) >= 0, headsOf(st, gr, gr.dots), hover, b.h < BAR_STEP, gr.main);
    }
    drawLeiste(g, st, view);
    if (pan.spec) drawPanel(g, st, view);
    if (manyLocs()) {
      const e = follow && (PS.Sim.findChar(st, follow) || PS.Pets.find(st, follow));
      const neu = uiT < reiseBis && !!reiseHinweis, unterwegs = e && e.mode === 'travel' && e.travel;
      const msg = neu ? reiseHinweis : unterwegs && figurName(e) + ' \u2192 ' + A.ortName(e.travel.to);
      // ohne Wörter (kern.beschriftung aus, Standard): Kopf → Ortsbild; Ankunft: Kopf, Ortsbild, Haken
      const bild = neu ? reiseBild : unterwegs && [{ c: e }, 'next', { ort: e.travel.to }];
      const text = A.beschriftung();
      const y = pan.spec ? panelGeo(view).tabY - 27 : view.H - 46;
      if ((text ? msg : bild && bild.length) && y >= 27) {
        const w = text ? Math.min(174,view.viewW - 8) : A.bildBreite(bild) + 8, x = Math.round((view.viewW - w) / 2);
        A.panelBox(x,y,w,12);
        if (text) A.reiseText(msg,x+2,y+6,w-4,8); else A.bildZeile(bild,x+4,y,w-8,12);
      }
    }
    // Ortswechsel: abblenden
    if (V.fade) {
      const t = V.fade.t / (FADE / 2);
      g.globalAlpha = FADE_MAX * U.clamp(t <= 1 ? t : 2 - t, 0, 1);
      A.R(0, 0, view.viewW, view.H || PS.H, FADE_COL);
      g.globalAlpha = 1;
    }
    if (SA()) SA().draw(g, st, view);
    if (guideStep >= 0 && !V.portrait) drawGuide(g, st, view);
    // Hochformat: Hinweis zum Drehen
    if (V.portrait) {
      // großes Bild: Gerät dreht sich von hoch nach quer
      g.globalAlpha = 0.6; A.R(0, 0, view.viewW, view.H, FADE_COL); g.globalAlpha = 1;
      const cx = Math.round(view.viewW / 2), cy = 70;
      A.R(cx - 70, cy - 46, 140, 92, C.ink);
      A.R(cx - 68, cy - 44, 136, 88, CREAM);
      const quer = Math.floor(uiT / 1.2) % 2 === 1;
      if (!quer) { A.R(cx - 18, cy - 34, 36, 68, C.ink); A.R(cx - 15, cy - 31, 30, 58, C.glass); A.R(cx - 3, cy + 29, 6, 3, C.greyLight); }
      else { A.R(cx - 34, cy - 18, 68, 36, C.ink); A.R(cx - 31, cy - 15, 58, 30, C.glass); A.R(cx + 29, cy - 3, 3, 6, C.greyLight); }
      // Pfeil
      A.R(cx + 42, cy - 20, 4, 30, C.orange); A.R(cx + 36, cy + 6, 16, 4, C.orange); A.R(cx + 40, cy + 10, 8, 4, C.orange);
    }
  }

  // Elternmenü (61-eltern.js)
  function openMenu() { if (PS.Eltern) PS.Eltern.open(); }
  function closeMenu() { if (PS.Eltern) PS.Eltern.close(); }

  // Browser: Zeigerereignisse in logische Koordinaten umrechnen
  function evXY(ev) { return { sx: (ev.clientX - V.offX) / V.scale, sy: (ev.clientY - V.offY) / V.scale }; }
  function onDown(ev) {
    if (!unlocked && PS.audio) { PS.audio.unlock(); unlocked = true; applySound(); }
    if (PS.Eltern && PS.Eltern.isOpen()) return;
    ev.preventDefault();
    const q = evXY(ev);
    if (!down(q.sx, q.sy, ev.pointerId)) return;
    try { ev.target.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
  }
  const activeFinger = (id) => ptr && (id === ptr.id || (ptr.pinch && id === ptr.pinch.id));
  function onMove(ev) {
    if (!activeFinger(ev.pointerId)) return;
    ev.preventDefault();
    const q = evXY(ev);
    move(q.sx, q.sy, ev.pointerId);
  }
  function onUp(ev) {
    if (!activeFinger(ev.pointerId)) return;
    ev.preventDefault();
    const q = evXY(ev);
    up(q.sx, q.sy);
  }
  function onCancel(ev) {
    if (!activeFinger(ev.pointerId)) return;
    cancel();
  }

  function init(canvas) {
    if (PS.Save && PS.Save.settings) Object.assign(settings, PS.Save.settings());
    // ?stumm in der Adresse: für automatische Tests, damit nichts aus den Lautsprechern kommt
    if (typeof location !== 'undefined' && /[?&]stumm\b/.test(location.search)) {
      settings.muted = true;
      settings.forced = true;
    }
    live = true;
    canvas.addEventListener('pointerdown', onDown, { passive: false });
    canvas.addEventListener('pointermove', onMove, { passive: false });
    canvas.addEventListener('pointerup', onUp, { passive: false });
    canvas.addEventListener('pointercancel', onCancel, { passive: false });
    canvas.addEventListener('lostpointercapture', onCancel, { passive: false });
    if (typeof window !== 'undefined') window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
    if (PS.Eltern) PS.Eltern.init();
  }

  // Beim Einsteigen oder Spielen am Bildrand das benutzte Objekt und die Figur zusammen zeigen.
  // Nur direkte Aufträge dürfen die Kamera versetzen, und nur solange niemand selbst schwenkt.
  PS.on('objectUseStart', ({ S: st, c, o, fromUser }) => {
    if (!fromUser || !c || !o || st !== S() || st.selectedId !== c.id || manualPan || zoom() === 1 ||
        ptr || modes.length || pan.spec || locOf(o) !== V.loc || locOf(c) !== V.loc) return;
    const r = curL().objRect(o);
    const x0 = Math.min(c.x - 8, r.x), x1 = Math.max(c.x + 8, r.x + r.w);
    const y0 = Math.min(c.y - PS.Sim.metricsOf(c).h, r.y), y1 = Math.max(c.y, r.y + r.h);
    if (x0 < V.camX + 8 || x1 > V.camX + worldW() - 8 ||
        y0 < V.zoomTop + 12 || y1 > V.zoomTop + worldH() - 12) {
      focusTarget({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 });
    }
  });

  // Reisen: Ansicht folgt einer vom Kind geschickten Figur; bei autonomen Reisen wackelt der Zielknopf
  PS.on('locationEnter', (e) => {
    if (!e || !e.e || !follow || e.e.id !== follow) return;
    const tr = e.e.travel;
    if (tr && tr.to && e.to && tr.to !== e.to) return;   // nur Zwischenort (Baumhaus → Zuhause → Spielplatz): weiter warten
    follow = null;
    if (!e.to) return;
    reiseInfo('Angekommen: ' + PS.Art.ortName(e.to), [{ c: e.e }, { ort: e.to }, 'check']);
    // Kamera am Ziel auf die angekommene Figur (Mitte des freien Teils rechts der Ortsleiste), nicht auf die alte
    // oder die Standardstelle des Ortes: sonst sieht das Kind einen leeren Ort (QA hd-1)
    showLocation(e.to, { target: { x: e.e.x, y: e.e.y - 8, arrival: true } });
  });
  PS.on('travelStart', (e) => {
    if (!e || !e.e) return;
    if (e.fromUser && e.S === S() && e.S.selectedId === e.e.id) abwaehlen(e.S);
    if (follow && e.e.id === follow) return;
    const L = e.to ? PS.Loc.get(e.to) : null;
    if (L) wiggleLoc(L.group || L.id);
  });

  /** Neuer oder geladener Spielstand: Ansicht, Kamera und Bedienzustand zurücksetzen. */
  function reset() {
    ptr = null;
    gearHold = 0;
    follow = null;
    reiseHinweis = ''; reiseBis = 0;
    guideStep = -1;
    undoMove = null;
    modeCamera = null;
    manualZoom = manualPan = false;
    V.zoom = 1; V.zoomTop = 0;
    while (modes.length) popMode();
    panel.close();
    recent.length = 0;
    leiste.page = 0; leiste.sel = undefined;
    for (const k in leiste.wig) delete leiste.wig[k];
    V.cams = {};
    V.fade = null;
    schlossFx = null;
    for (const k in frisch) delete frisch[k];
    // gespeicherte Ansicht (PS.Save.apply setzt S._viewLoc aus view.loc), sonst zuhause
    const st = S();
    const want = st && st._viewLoc && PS.Loc.get(st._viewLoc) ? st._viewLoc : PS.Loc.home;
    cameras.clear();
    if (V.loc !== want) switchTo(want, null, true);
    focus();
    if (st) st._viewLoc = V.loc;
  }

  // Knopf Landkarte wie angeordnet: { x, y, w, h, hit: { x0, y0, x1, y1 } } oder null
  function karteLayout(st, view) {
    const b = layout(st, view).find((x) => x.b.big);
    return b ? { x: b.x, y: b.y, w: MAP_W, h: MAP_H, hit: { x0: b.x - 3, y0: b.y - 7, x1: b.x + MAP_W + 1, y1: b.y + MAP_H + 1 } } : null;
  }
  // Knopf Möbel-Schloss wie angeordnet: { x, y, w, h, zu, hit } oder null
  function schlossLayout(st, view) {
    const b = layout(st, view).find((x) => x.b.wide);
    return b ? { x: b.x, y: b.y, w: 16, h: 17, zu: schlossZu(st),
      hit: { x0: b.x - SCHLOSS_GAP - 1, y0: b.y - 7, x1: b.x + 21, y1: b.y + 21 } } : null;
  }

  PS.UI = {
    init, update, draw, clampCam, focus, fitW, hitWorld, settings, applySound, openMenu, closeMenu, reset,
    /** Spiel anhalten? (Elternmenü, Spielauswahl oder Startbildschirm offen; main.js fragt je Bild) */
    paused: () => !!(V.portrait || guideStep >= 0 || (PS.Eltern && PS.Eltern.isOpen()) || SA() || TI()),
    _tap: tap, _press: pressButton,
    panel, pushMode, popMode, mode, showLocation, center, centerWorld, openMap, openCompass, vollbild, setZoom, startGuide,
    guideActive: () => guideStep >= 0, stopGuide: finishGuide, undoPlacement: () => undoPlacement(S()),
    /** Finger ohne DOM (Tests): logische Bildschirmkoordinaten */
    input: { down, move, up, cancel },
    /** angezeigter Ort */
    loc: () => V.loc,
    /** Was der Finger gerade trägt ({ kind: 'char' | 'pet' | 'obj', e }) oder null; PS.Render zeichnet es über der Leiste */
    carried: () => (ptr && ptr.dragging && ptr.carry && !ptr.pan ? ptr.carry : null),
    /** Knöpfe, Anzeigen und Ortsleiste wie zuletzt angeordnet (Tests): Kopien */
    layout(st, view) {
      st = st || S();
      return {
        buttons: layout(st, view).map((b) => ({ id: b.id, x: b.x, y: b.y, core: b.core })),
        hud: hudLayout(view).map((h) => ({ id: h.b.id, x: h.x, w: h.w })),
        bar: barLayout(view).map((b) => ({ key: b.gr.key, main: b.gr.main, locs: b.gr.locs.slice(), x: b.x, y: b.y, h: b.h, map: !!b.gr.map })),
        panel: pan.spec ? Object.assign({}, panelGeo(view)) : null,
        karte: karteLayout(st, view),
        schloss: schlossLayout(st, view),
        leiste: leisteLayout(st, view).map((p) => ({ id: p.it.c.id, away: p.it.away, x: p.x, y: p.y, w: p.w, h: p.h })),
        leistePfeil: leiste.arrow ? Object.assign({}, leiste.arrow) : null,
      };
    },
    /**
     * Personenleiste (hd-11, Tests und QA): sichtbar, an, Seite, Seiten und je Kopf Id, Tun-Symbol, Ort (wenn woanders),
     * ausgewählt, nicht in der Welt (away), wackelt. befehl(c, o): wie Antippen von o mit c ausgewählt (notfalls nach Reise).
     */
    leiste(st) {
      st = st || S();
      const P = leisteLayout(st);
      return { shown: P.length > 0, on: leisteOn(), page: leiste.page, pages: leiste.pages,
        people: leiste.items.map((it) => ({ id: it.c.id, tun: leisteTun(st, it), ort: leisteOrt(it), away: it.away,
          sel: !it.away && st.selectedId === it.c.id, wackelt: !!leiste.wig[it.c.id] })),
        visible: P.map((p) => p.it.c.id) };
    },
    befehl: (c, o, st) => befehl(st || S(), c, o),
    /**
     * Möbel-Schloss (Wunsch der Eltern, je Spiel in S.ext.kern): ohne zu → ist es zu (Möbel fest)? Mit zu (true/false)
     * → setzen wie der Knopf (sendet moebelSchloss { S, zu }). Figuren, Tiere und Dinge (Tag 'ding', type.kiste) lassen
     * sich immer ziehen, frisch aus der Möbelkiste Aufgestelltes 60 s lang (jedes Absetzen verlängert).
     * @returns {boolean}
     */
    schloss(zu, st) {
      st = st || S();
      return zu === undefined ? schlossZu(st) : setSchloss(!!zu, st);
    },
    /** Würde das Schloss Objekt o gerade festhalten? (Tests, QA) */
    gesperrt: (o, st) => !!o && gesperrt(st || S(), o),
    /** Landkarte (plan/09, Tests und QA): offen, Schick-Modus (Id), Kacheln mit Gruppe, Hauptort, Köpfen, Tieren, hier */
    karte() {
      const st = S(), open = panel.isOpen(MAP_KEY);
      return { open, send: open && pan.spec.send != null ? pan.spec.send : null, away: away(), bar: barVisible(), wackelt: !!wig[MAP_KEY],
        tiles: manyLocs() ? groups().map((gr) => ({ key: gr.key, main: gr.main, here: gr.locs.indexOf(V.loc) >= 0,
          heads: headsOf(st, gr, []).map((c) => c.id), pets: petsIn(st, gr) })) : [] };
    },
  };
})(globalThis.PS = globalThis.PS || {});
