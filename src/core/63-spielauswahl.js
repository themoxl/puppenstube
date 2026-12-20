// Puppenstube – Spielauswahl (plan/05 §2, §5, Zweig S2). Spur C: Vollbild-Ebene mit einer Bildkarte je Spiel (Vorschaubild,
// Köpfe der Familie, Name klein für Eltern), „+“-Karte (Häuschen hüpft, Haken → PS.Spiele.playNew, dann Familienbuch;
// woanders → zurück), Zurück-Knopf außer im Startmodus. Karten nach erstellt (feste Plätze), die zuletzt gespielte
// gold. PS.UI leitet Finger (tap) und Zeichnen her. snapshot(S): Zuhause bei Tag ohne HUD, 240×150.
// hd-3 (QA): Farbband je Spiel (Meta.farbe) unter dem Bild; Doppeltipp-Schutz: 0,4 s nach dem Öffnen und nach dem
// ersten Tipp auf „+“ zählt kein Tipp; Zurück und Haken ≥ 48 CSS-px; nach dem Wechsel blendet das Spiel auf.
// Startbildschirm (plan/06 §2): open({ titel: true }) vom Startbildschirm, dann führt Zurück dorthin; der Haken am „+“
// führt über PS.Titel.gruenden in „Familie gründen“ (Abbruch öffnet die Auswahl wieder); ist das Familienbuch aus, legt
// er wie hd-3 gleich ein Spiel mit der Startfamilie an.
(function (PS) {
  'use strict';
  const C = PS.C, TW = 240, TH = 150, P = 4, NH = 9, GAP = 8, TOP = 30, M = 8, RUHE = 0.4;
  const FARBEN = ['#ff8fa3', '#6cc46a', '#5b9bd5', '#f29b4a', '#a27ad8', '#4fc0b5'];
  const st = { open: false, start: false, titel: false, list: [], plus: false, arm: false, busy: false, t: 0, armT: 0, openT: 0 };
  const fresh = {}, imgs = {}, surf = {};
  let factory = null;

  const ask = (f, d, a, b) => { try { const s = PS.Spiele; return s ? s[f](a, b) : d; } catch (e) { return d; } };
  // ganz kaputte Spiele (Meta.unbrauchbar) sieht nur das Elternmenü; eine Karte, die nichts tut, verwirrt das Kind
  const games = () => (ask('list', null) || []).filter((m) => m && !m.unbrauchbar);
  const sfx = (n, v) => PS.hooks.sfx(n, { volume: v || 0.6 });
  const has = (n) => { const S = PS.Sprites; return !!(S && S.has(n) && (!S.ready || S.ready())); };
  const spr = (n, x, y) => PS.Sprites.draw(PS.Art.g(), n, x, y, { anchor: 'oben' });
  function sprK(n, x, y, k) {   // k-fach (ganzzahlig) über die Transformation
    if (!has(n)) return;
    const g = PS.Art.g();
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    spr(n, 0, 0);
    g.restore();
  }

  function refresh() {
    st.list = games().slice(0, PS.LIMITS.spiele || 6).sort((a, b) => (a.erstellt || 0) - (b.erstellt || 0));
    st.plus = !!ask('canCreate', false);
  }
  if (PS.on) PS.on('spieleChanged', () => { if (st.open) refresh(); });

  /** { cards: [{ id, kind: 'spiel'|'neu', m, x, y, w, h, iy, iw, ih }], back, check } in logischen Bildschirm-px */
  function layout(view) {
    view = view || PS.view;
    const W = view.viewW, H = view.H || PS.H, n = st.list.length + (st.plus ? 1 : 0), B = Math.max(24, Math.ceil(48 / (view.scale || 2)));
    const rows = n > 3 ? 2 : 1, cols = Math.max(1, Math.ceil(n / rows)), ah = H - TOP - M - (rows - 1) * GAP;
    const iw = Math.min(130, Math.floor((W - 2 * M - (cols - 1) * GAP) / cols) - 2 * P, Math.floor((ah / rows - 2 * P - NH) * TW / TH));
    const ih = Math.round(iw * TH / TW), w = iw + 2 * P, h = ih + 2 * P + NH, cards = [];
    for (let i = 0; i < n; i++) {
      const r = i < cols ? 0 : 1, k = r ? n - cols : Math.min(cols, n), m = st.list[i] || null;
      const x = Math.round((W - k * w - (k - 1) * GAP) / 2) + (r ? i - cols : i) * (w + GAP);
      const y = TOP + Math.round((ah - rows * h) / 2) + r * (h + GAP);
      cards.push({ id: m ? m.id : null, kind: m ? 'spiel' : 'neu', m, x, y, w, h, iy: y + P, iw, ih });
    }
    const z = cards[n - 1];
    return {
      cards,
      back: st.start ? null : { x: 6, y: 3, w: B, h: B },
      check: st.arm && z && !z.m ? { x: Math.min(W - B - 2, z.x + w - B + 8), y: Math.min(H - B - 2, z.y + h - B + 4), w: B, h: B } : null,
    };
  }

  /** öffnen; start: ohne Zurück (nur eine Karte führt weiter); titel: Zurück führt zum Startbildschirm. @returns {boolean} */
  function open(o) {
    refresh();
    if (!st.list.length) return false;
    Object.assign(st, { open: true, start: !!(o && o.start), titel: !!(o && o.titel), arm: false, busy: false, openT: 0 });
    // frisches Bild des laufenden Spiels für seine Karte und den Speicher (ohne Bild bliebe das alte); ein Entwurf
    // (Gründen, Starthaus) ist nicht das aktive Spiel und liefert kein Bild (QA start-1: rotes Entwurfsdach auf der Karte)
    const id = ask('activeId', null), S0 = PS.state, b = !st.start && S0 && id != null && !ask('istEntwurf', false, S0) ? snapshot(S0) : null;
    for (const k in fresh) delete fresh[k];   // ältere frische Bilder sind inzwischen im Speicher (Meta.bild)
    if (b) { fresh[id] = b; const p = ask('store', null, PS.state, { bild: b }); if (p && p.catch) p.catch(() => {}); }
    sfx('pop');
    return true;
  }
  /** schließen (im Startmodus nur mit force). @returns {boolean} */
  function close(force) {
    if (!st.open || st.busy || (st.start && !force)) return false;
    st.open = st.arm = st.start = st.titel = false;
    return true;
  }

  // Spiel wählen (null = neues); das laufende nur schließen. Fehler: Auswahl bleibt offen.
  function go(id) {
    sfx('sparkle');
    if (id != null && id === ask('activeId', null) && PS.state) return close(true);
    const T = PS.Titel;
    if (id == null && T && T.kannGruenden()) {   // neues Spiel = Familie gründen (plan/06 §3): Abbruch → wieder hierher
      const o = { start: st.start, titel: st.titel };
      close(true);
      return T.gruenden({ von: 'auswahl', auswahl: o });
    }
    st.busy = true;
    st.arm = false;
    const no = () => { st.busy = false; sfx('tap', 0.5); };
    return Promise.resolve(ask(id == null ? 'playNew' : 'play', null, id)).then((S) => {
      if (!S) return no();
      st.busy = false;
      close(true);
      // aus der Auswahl ins andere Haus aufblenden (zweite Hälfte der Ortswechsel-Blende in PS.UI, 0,25 s)
      if (PS.view) PS.view.fade = { t: 0.25, to: PS.view.loc, done: true };
    }, no);
  }

  // Kinder tippen doppelt: kurz nach dem Öffnen (Häuser-Knopf) und nach dem ersten Tipp auf „+“ zählt kein Tipp, sonst
  // träfe der zweite eine Karte bzw. den Haken. Bei scharfem „+“ wirken Zurück und Karten gleich (und entschärfen).
  /** Antippen (logische Bildschirm-px). @returns {boolean} angenommen */
  function tap(sx, sy) {
    if (!st.open || st.busy) return false;
    if (st.openT < RUHE) return true;
    const L = layout(), at = (r, p) => !!r && sx >= r.x - p && sx <= r.x + r.w + p && sy >= r.y - p && sy <= r.y + r.h + p;
    const c = L.cards.find((k) => at(k, 1)), was = st.arm;
    if (at(L.check, 4)) { if (st.armT >= RUHE) go(null); return true; }
    if (c && !c.m) { if (!was) { st.arm = true; st.armT = 0; sfx('pop'); } return true; }
    st.arm = false;
    if (at(L.back, 4)) { sfx('tap'); const t = st.titel; if (close() && t && PS.Titel) PS.Titel.open(); }
    else if (c) go(c.id);
    else if (was) sfx('tap', 0.5);
    return true;
  }
  /** Farbe des Bandes einer Karte (Meta.farbe, sonst nach Platz) */
  const farbe = (m) => FARBEN[((m && Number.isInteger(m.farbe) ? m.farbe : Math.max(0, st.list.indexOf(m))) % FARBEN.length)];
  // Farbton (0–360°) einer Farbe '#rrggbb', null bei Grau
  function hue(hex) {
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || ''));
    if (!m) return null;
    const [r, g, b] = [m[1], m[2], m[3]].map((x) => parseInt(x, 16) / 255), hi = Math.max(r, g, b), d = hi - Math.min(r, g, b);
    if (d < 0.08) return null;
    const h = hi === r ? ((g - b) / d) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  }
  /** Bandfarbe (Index für Meta.farbe) mit dem nächsten Farbton zu hex, z. B. zur Hausfarbe; null bei Grau */
  function farbeZu(hex) {
    const z = hue(hex);
    if (z == null) return null;
    let best = null, bd = 1e9;
    FARBEN.forEach((f, i) => { const d = Math.abs(((hue(f) - z + 540) % 360) - 180); if (d < bd) { bd = d; best = i; } });
    return best;
  }

  // Vorschaubild als Bild (Browser), bis dekodiert null (dann Platzhalter)
  function thumb(m) {
    const src = fresh[m.id] || m.bild;
    if (!src || typeof Image === 'undefined') return null;
    let e = imgs[m.id];
    if (!e || e.src !== src) { e = imgs[m.id] = { src, img: new Image() }; const E = e; E.img.onload = () => { E.ok = 1; }; E.img.src = src; }
    return e.ok ? e.img : null;
  }

  // Köpfe der Familie (bis 6) doppelt groß und fröhlich am Bildrand unten, die Hälften schauen sich an
  const fig = { id: 'spielauswahl', dir: 1, look: null, stage: null, mode: 'idle' };
  function heads(f, x0, y1, w) {
    const A = PS.Art, g = A.g(), n = Math.min(6, f.length), step = n > 1 ? Math.min(22, Math.floor((w - 24) / (n - 1))) : 0;
    for (let i = 0; i < n; i++) {
      if (!f[i] || !f[i].look) continue;
      Object.assign(fig, { look: f[i].look, stage: f[i].stage || null, dir: i < n / 2 ? 1 : -1 });
      const m = PS.Sim.metricsOf(fig);
      g.save();
      g.translate(x0 + Math.round((w - step * (n - 1) - 20) / 2) + i * step + 10 - m.hw, y1 - 2 - 2 * m.hh);
      g.scale(2, 2);
      A.drawHead(fig, 0, 0, m.hw, m.hh, 'happy', fig.look);
      g.restore();
    }
  }

  function draw(g, S, view) {
    const A = PS.Art, R = A.R, W = view.viewW, H = view.H || PS.H, L = layout(view), hi = ask('activeId', null) || (games()[0] || {}).id;
    R(0, 0, W, H, '#2a2440');
    for (let i = 0; i < 28; i++) if ((st.t * 0.7 + i * 0.29) % 3 < 2.7) R((i * 97 + 13) % W, (i * 53 + 5) % (H - 12), 1, 1, i % 3 ? '#4a5296' : C.white);
    if (has('ui.spiele.haeuser')) A.bigIcon('ui.spiele.haeuser', Math.round(W / 2 - 10.5), 4, 3);
    for (const k of L.cards) {
      const n = k.id != null && k.id === hi ? 'ui.spiele.karte.aktiv' : 'ui.spiele.karte', ix = k.x + P, iy = k.iy, z = k.ih >= 56 ? 2 : 1;
      if (has(n)) PS.Sprites.nine(g, n, k.x, k.y, k.w, k.h);
      else { R(k.x, k.y, k.w, k.h, C.ink); R(k.x + 1, k.y + 1, k.w - 2, k.h - 2, C.white); }
      g.save();
      g.beginPath();
      g.rect(ix, iy, k.iw, k.ih);
      g.clip();
      const img = k.m && thumb(k.m);
      if (!k.m) {
        R(ix, iy, k.iw, k.ih, '#cdbfe8');
        sprK('ui.spiele.plus', ix + k.iw / 2 - 16 * z, iy + k.ih / 2 - 14 * z - (st.arm ? Math.round(Math.abs(Math.sin(st.armT * 7)) * 5) : 0), z);
      } else if (img) {
        g.imageSmoothingEnabled = true;
        g.drawImage(img, 0, 0, img.width, img.height, ix, iy, k.iw, k.ih);
        g.imageSmoothingEnabled = false;
      } else {
        R(ix, iy, k.iw, k.ih, C.skyDayBot);
        R(ix, iy + k.ih - 10, k.iw, 10, C.grass);
        sprK('ui.spiele.haus', ix + k.iw / 2 - 14 * z, iy + k.ih - 6 - 24 * z, z);
      }
      if (k.m) heads(k.m.figuren || [], ix, iy + k.ih, k.iw);
      g.restore();
      if (k.m) R(ix, iy + k.ih, k.iw, NH, farbe(k.m));   // Farbband: so erkennt das Kind sein Spiel ohne Lesen
      if (k.m && k.m.name) {
        Object.assign(g, { fillStyle: C.ink, font: '600 6px system-ui, sans-serif', textAlign: 'center', textBaseline: 'middle' });
        g.fillText(String(k.m.name), k.x + k.w / 2, k.y + k.h - P - NH / 2 + 0.5, k.w - 10);
      }
    }
    // Bilder 24×24 in der Mitte ihrer (am Handy größeren) Tippfläche
    const mid = (n, r) => { if (r && has(n)) spr(n, r.x + Math.round((r.w - 24) / 2), r.y + Math.round((r.h - 24) / 2)); };
    mid('ui.spiele.haken', L.check);
    mid('ui.spiele.zurueck', L.back);
  }

  // Offscreen-Fläche (Tests: setFactory(fn(w, h) → Canvas))
  function surface(key, w, h) {
    const s = surf[key];
    if (s && s.c.width === w && s.c.height === h) return s;
    const D = typeof document !== 'undefined' && document;
    const c = factory ? factory(w, h) : D && Object.assign(D.createElement('canvas'), { width: w, height: h });
    const x = c && c.getContext && c.getContext('2d');
    return x ? (surf[key] = { c, x }) : null;
  }

  /** Vorschaubild vom Zuhause bei Tag ohne HUD, 240×150, dataURL (WebP, sonst PNG); null ohne Zeichenfläche. */
  function snapshot(S) {
    S = S || PS.state;
    const L = S && PS.Loc.get(PS.Loc.home), k = PS.RES || 1;
    if (!L) return null;
    const w = L.fitW || PS.FIT_W, h = PS.U.clamp(Math.round(w * TH / TW), PS.H, PS.MAX_H);
    const big = surface('b', w * k, h * k), sm = surface('s', TW, TH), A = PS.Art, g0 = A.g(), v0 = A.view(), clock = S.clock;
    if (!big || !sm) return null;
    try {
      if (PS.Sim.daylight(clock) < 1) S.clock = 0.3;
      PS.Render.frame(big.x, S, { camX: Math.round((L.focusX != null ? L.focusX : L.width / 2) - w / 2), viewW: w, H: h, extra: h - PS.H, loc: L.id }, { maxZ: PS.Z.GLOW });
    } catch (e) {
      return null;
    } finally {
      S.clock = clock;
      A.begin(g0, v0);
    }
    Object.assign(sm.x, { imageSmoothingEnabled: true, imageSmoothingQuality: 'high' });
    sm.x.drawImage(big.c, 0, 0, w * k, h * k, 0, 0, TW, TH);
    const url = sm.c.toDataURL('image/webp', 0.85);
    return /^data:image\/webp/.test(url) ? url : sm.c.toDataURL('image/png');
  }

  PS.Spielauswahl = {
    open, close, tap, draw, layout, snapshot, farbe, farbeZu,
    /** Vorschaubild eines Spiels als Bild (bis dekodiert null) und Köpfe der Familie (für den Startbildschirm) */
    bild: thumb, koepfe: heads,
    update(dt) { st.t += dt; st.armT += dt; st.openT += dt; },
    isOpen: () => st.open,
    /** HUD-Knopf „Häuser“ zeigen? (PS.Spiele mit mindestens einem Spiel) */
    available: () => games().length > 0,
    setFactory(fn) { factory = fn || null; for (const k in surf) delete surf[k]; },
    state: () => ({ open: st.open, start: st.start, titel: st.titel, arm: st.arm, busy: st.busy, n: st.list.length, plus: st.plus }),
  };
})(globalThis.PS = globalThis.PS || {});
