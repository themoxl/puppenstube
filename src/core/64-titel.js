// Puppenstube – Startbildschirm (plan/06 §2, Spur T1). Spur C: Vollbild-Ebene auf der Spielfläche wie bei großen Spielen.
// Bild: das Zuhause des zuletzt gespielten Spiels, live aus seinem Stand (Tageszeit, Jahreszeit, Wetter wie im Spiel),
// Kamera etwas tiefer (mehr Himmel für das Logo). Sanfte Bewegung ohne Spielzeit: die Zeichen-Uhr S.time läuft nur beim
// Zeichnen weiter (Wolken, Rauch) und wird danach zurückgestellt. Die Familie (bis 6 Bewohner des Hauses) steht wie auf
// einem Familienfoto doppelt groß vor dem Haus hinter den Knöpfen und winkt abwechselnd (Puppen mit Aussehen und
// Lebensstufe der Figuren, gezeichnet mit PS.Art.drawChar wie die Köpfe der Karten 2×; im Haus fehlen sie solange). Vögel ziehen vorbei, Funkelsterne am Logo. Das Spiel
// selbst pausiert (PS.UI.paused).
// Logo „Puppenstube“ als Sprite-Buchstaben ui.titel.logo.<i> (hüpfen nacheinander). Knöpfe (Symbol zuerst, kleiner Text
// für Eltern): Weiterspielen (Abspiel-Knopf + Vorschaubild, Köpfe und Farbband wie seine Karte in der Auswahl), Spiel
// wählen (ab 2 Spielen → PS.Spielauswahl, deren Zurück führt hierher), Neue Familie (→ gruenden; bei 6 Spielen aus),
// ohne Spiel: Neue Familie groß und Gleich losspielen (bekannte Startfamilie). Zahnrad unten rechts 1,5 s halten →
// Elternmenü (wie im Spiel, mit Fortschrittsbalken), Ton an/aus oben rechts. Der erste Tipp schaltet den Ton frei
// (PS.audio.unlock) und startet die Titelmusik des Packs musik-ruhig (api.titel(on)), wenn es sie gibt.
// Doppeltipp-Schutz 0,4 s nach dem Öffnen, Tippziele ≥ 48 CSS-px. Weiterspielen: Logo und Knöpfe blenden aus, die
// Kamera fährt ins Haus (Hebung → 0), dann läuft das Spiel. gruenden({ von }) ist der gemeinsame Weg für „Neue Familie“
// (hier, „+“ in der Auswahl, „Neues Spiel“ im Elternmenü): PS.Spiele.playNew({ gruenden }) und bei Abbruch zurück, woher
// man kam; ist das Familienbuch aus, legt PS.Spiele wie hd-3 ein Spiel mit der Startfamilie an.
// PS.UI leitet Finger (down/move/up/cancel) und Zeit (update) her; main.js zeichnet mit frame() statt PS.Render.frame.
// QA start-1: Beim Hineinfahren schwenkt die Kamera zur Familie (sie stand oft im Garten außerhalb des Bildes). Ein
// Gründen, das mit null endet, führt nur zurück, wenn PS.Spiele es nicht schon getan hat und nicht inzwischen ein anderes
// Spiel läuft. Titelmusik nur, wenn musik-ruhig api.titel hat und sie annimmt (state().musik meldet sonst false); solange
// sie an ist, gibt update(dt) die echte Zeit an api.titelTakt(dt) weiter (das Spiel und damit tick ruhen).
(function (PS) {
  'use strict';
  const C = PS.C;
  const RUHE = 0.4, HOLD = 1.5, LEAVE = 0.9, DRAG = 10;
  const P = 4, NH = 9, GAP = 6, PLAY = 32, BOTTOM = 5;
  const HAUS_OBEN = 12;      // so weit ragt das Haus (Dach, Schornstein) über die Welt (y < 0)
  const LOGO_UNTEN = 44;     // bis hier reicht das Logo (logisch, oben am Bildschirm)
  const N = 11;              // Buchstaben in „Puppenstube“
  const st = { open: false, t: 0, openT: 0, busy: false, leave: -1, hold: 0, ptr: null, wig: null, wigT: 0,
    unlocked: false, musik: false, alpha: 1, cam0: null, cam1: null };

  const ask = (f, d, a, b) => { try { const s = PS.Spiele; return s && typeof s[f] === 'function' ? s[f](a, b) : d; } catch (e) { return d; } };
  const games = () => (ask('list', null) || []).filter((m) => m && !m.unbrauchbar);
  const sfx = (n, v) => { if (PS.hooks && PS.hooks.sfx) PS.hooks.sfx(n, { volume: v || 0.6 }); };
  const has = (n) => { const S = PS.Sprites; return !!(S && S.has(n) && (!S.ready || S.ready())); };
  const spr = (n, x, y, o) => PS.Sprites.draw(PS.Art.g(), n, x, y, o || { anchor: 'oben' });
  const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const leaveP = () => (st.leave < 0 ? 0 : Math.min(1, st.leave / LEAVE));
  /** Spiel für „Weiterspielen“: das aktive, sonst das zuletzt gespielte */
  function letztes() {
    const g = games(), a = ask('activeId', null);
    return g.find((m) => m.id === a) || g[0] || null;
  }
  // Ohne aktives Spiel ist PS.state nur das Bild des Starthauses (nicht gespeichert)
  const vorschau = () => !ask('activeId', null);
  const voll = () => !ask('canCreate', false);

  // Hebung: die Welt rutscht so weit nach unten, dass über dem Dach Himmel für das Logo bleibt (auf niedrigen Bildschirmen
  // höchstens 30 px, dort steht das Logo zum Teil vor dem Dach wie ein Schild)
  function liftOf(view) {
    const H = view.H || PS.H, want = LOGO_UNTEN + HAUS_OBEN - (view.extra || 0);
    return Math.max(0, Math.min(want, H <= PS.H ? 30 : want));
  }

  /**
   * Lage der Knöpfe in logischen Bildschirm-px: { logo: { x, y, w, h }, buttons: [{ id, x, y, w, h, off, m }],
   * gear: { x, y, w, h, bx, by }, ton: { … }, lift }. id: 'weiter' | 'waehlen' | 'neu' | 'gleich'.
   */
  function layout(view) {
    view = view || PS.view;
    const W = view.viewW, H = view.H || PS.H, sc = view.scale || 2, T = Math.max(20, Math.ceil(48 / sc));
    const g = games(), n = g.length, big = H > PS.H + 20, iw = big ? 92 : 84, ih = Math.round(iw * 10 / 16);
    const ch = P + ih + NH + P, list = [];
    if (!n) {
      list.push({ id: 'neu', w: 120, gross: true });
      list.push({ id: 'gleich', w: 76 });
    } else {
      if (n >= 2) list.push({ id: 'waehlen', w: 56 });
      list.push({ id: 'weiter', w: P + PLAY + P + iw + P, m: letztes(), iw, ih });
      list.push({ id: 'neu', w: 56, off: voll() });
    }
    const total = list.reduce((a, b) => a + b.w, 0) + GAP * (list.length - 1);
    let x = Math.round((W - total) / 2);
    const y = H - ch - BOTTOM;
    for (const b of list) { Object.assign(b, { x, y, h: ch }); x += b.w + GAP; }
    // Zahnrad unten rechts und Ton oben rechts wie im Spiel, Trefferfläche ≥ 48 CSS-px um das 16er-Bild
    const knopf = (bx, by) => ({ bx, by, x: Math.max(0, Math.min(W - T, bx + 8 - T / 2)), y: Math.max(0, Math.min(H - T, by + 8 - T / 2)), w: T, h: T });
    const sz = has('ui.titel.logo.0') ? PS.Sprites.size('ui.titel.logo.0') : { w: 362, h: 84 }, k = PS.RES || 2;
    const lw = Math.round(sz.w / k), lh = Math.round(sz.h / k);
    return { buttons: list, gear: knopf(W - 21, H - 21), ton: knopf(W - 21, 4),
      logo: { x: Math.round((W - lw) / 2), y: 2, w: lw, h: lh }, lift: liftOf(view) };
  }

  // ---------------------------------------------------------------------------
  // Öffnen, Schließen, Ton

  function musik(on) {
    const Pk = PS.Packs, api = Pk && Pk.api ? Pk.api('musik-ruhig') : null, da = !!(api && typeof api.titel === 'function');
    // titel(on) liefert false, wenn das Pack nicht spielt (Eltern haben die Musik aus): dann nicht als an melden
    const r = da ? Pk.call('musik-ruhig', api.titel, !!on) : false;
    st.musik = !!on && da && r !== false;
  }
  // Das Spiel ruht, also bekommt die Titelmusik die echte Zeit von hier (wie tick im Spiel; Packs haben keine Zeitgeber)
  function musikTakt(dt) {
    const Pk = PS.Packs, api = Pk && Pk.api ? Pk.api('musik-ruhig') : null;
    if (api && typeof api.titelTakt === 'function') Pk.call('musik-ruhig', api.titelTakt, dt);
  }

  /** Startbildschirm zeigen (das Spiel pausiert dahinter). @returns {boolean} */
  function open() {
    if (!PS.state) return false;
    Object.assign(st, { open: true, openT: 0, busy: false, leave: -1, hold: 0, ptr: null, wig: null, alpha: 1 });
    // das Haus zeigen: Ansicht nach Hause, Kamera aufs Haus (Weiterspielen geht dort hinein)
    if (PS.UI && PS.Loc) {
      if (PS.UI.showLocation) PS.UI.showLocation(PS.Loc.home, { instant: true });
      if (PS.UI.focus) PS.UI.focus();
    }
    if (st.unlocked) musik(true);
    return true;
  }
  /** schließen (ohne Übergang) */
  function close() {
    if (!st.open) return false;
    Object.assign(st, { open: false, busy: false, leave: -1, hold: 0, ptr: null });
    if (st.musik) musik(false);
    return true;
  }

  // Übergang ins Spiel: Knöpfe und Logo blenden aus, die Kamera fährt ins Haus; am Ende blendet das Spiel auf
  function leave() {
    st.busy = true;
    st.leave = 0;
    if (st.musik) musik(false);
    zurFamilie();
    sfx('sparkle', 0.5);
  }
  function done() {
    close();
    if (PS.view && st.cam1 != null) PS.view.camX = st.cam1;
    st.cam0 = st.cam1 = null;
    if (PS.view) PS.view.fade = { t: 0.25, to: PS.view.loc, done: true };
  }
  // Ziel der Kamera beim Hineinfahren: Mitte der Familie zu Hause (wie PS.UI die Kamera stellt, samt Ortsleiste)
  function zurFamilie() {
    const V = PS.view, S = PS.state, home = PS.Loc.home;
    st.cam0 = st.cam1 = null;
    if (!V || !S || !PS.UI || !PS.UI.clampCam || V.loc !== home) return;
    const fam = (S.chars || []).filter((c) => c && c.home === home && (c.loc == null || c.loc === home) && c.mode !== 'travel');
    if (!fam.length) return;
    // Steht die Familie weiter auseinander, als das Bild breit ist: die größte Gruppe, bei Gleichstand die nächste
    const L = PS.Loc.get(home), inset = PS.UI.fitW && L ? Math.max(0, PS.UI.fitW(L) - (L.fitW || PS.FIT_W)) : 0;
    const c0 = V.camX, w = Math.max(40, V.viewW - inset - 48), mitte = c0 + (V.viewW + inset) / 2;
    const xs = fam.map((c) => c.x).sort((a, b) => a - b);
    let cx = xs[0], best = -1;
    for (const a of xs) {
      const in_ = xs.filter((x) => x >= a && x <= a + w), m = (in_[0] + in_[in_.length - 1]) / 2;
      if (in_.length > best || (in_.length === best && Math.abs(m - mitte) < Math.abs(cx - mitte))) { best = in_.length; cx = m; }
    }
    V.camX = Math.round(cx - (V.viewW + inset) / 2);
    PS.UI.clampCam();
    st.cam1 = V.camX;
    V.camX = c0;
    st.cam0 = c0;
  }

  /** Weiterspielen: das letzte Spiel (laden, falls hier nur das Starthaus zu sehen ist), dann hinein */
  function weiter() {
    const m = letztes();
    if (!m) return Promise.resolve(false);
    if (!vorschau() && m.id === ask('activeId', null)) { leave(); return Promise.resolve(true); }
    st.busy = true;
    return Promise.resolve(ask('play', null, m.id)).then((S) => {
      if (!S || !st.open) { st.busy = false; return !!S; }
      st.busy = false;
      leave();
      return true;
    }, () => { st.busy = false; sfx('tap', 0.5); return false; });
  }

  /** Gleich losspielen (ohne Spiel): das gezeigte Starthaus mit der bekannten Startfamilie wird das erste Spiel */
  function gleich() {
    st.busy = true;
    const S = PS.state;
    return Promise.resolve(ask('playNew', null, vorschau() && S ? { S } : undefined)).then((r) => {
      st.busy = false;
      if (r && st.open) leave();
      return !!r;
    }, () => { st.busy = false; sfx('tap', 0.5); return false; });
  }

  /** Gibt es „Familie gründen“ (Spur T2: Familienbuch mit api.gruenden)? */
  function kannGruenden() {
    const api = PS.Packs && PS.Packs.api ? PS.Packs.api('familien-editor') : null;
    return !!(api && typeof api.gruenden === 'function');
  }

  /**
   * Neue Familie: gemeinsamer Weg vom Startbildschirm, aus der Spielauswahl („+“) und dem Elternmenü („Neues Spiel“).
   * o = { von: 'titel'|'auswahl'|'eltern', auswahl: Öffnen-Optionen der Auswahl für den Rückweg }.
   * Startbildschirm zu, PS.Spiele.playNew({ gruenden: true, onCancel, onDone }); bricht das Gründen ab (Ergebnis null
   * oder onCancel), geht es zurück, woher man kam. Ohne Familienbuch (Pack aus) legt PS.Spiele gleich ein Spiel an.
   * @returns {Promise<S|null>}
   */
  function gruenden(o) {
    o = o || {};
    if (voll()) { sfx('tap', 0.5); return Promise.resolve(null); }
    const von = o.von || 'titel', warTitel = st.open || von === 'titel';
    let zurueck = false;
    const back = () => {
      if (zurueck) return;
      zurueck = true;
      if (von === 'auswahl' && PS.Spielauswahl) { if (!PS.Spielauswahl.open(o.auswahl || {}) && warTitel) open(); }
      else if (warTitel) open();
      if (von === 'eltern' && PS.Eltern) PS.Eltern.open();
    };
    close();
    // PS.Spiele entscheidet: mit Familienbuch der Ablauf „Familie gründen“, ohne (Pack aus) gleich ein neues Spiel mit
    // der Startfamilie (dann blendet es hier auf, beim Gründen macht der Einzug das Bild)
    const ablauf = kannGruenden(), vorher = PS.state;
    return Promise.resolve(ask('playNew', null, { gruenden: true, von, onCancel: back, onDone() {} })).then((S) => {
      // null = abgebrochen: zurück (falls onCancel es nicht schon tat), außer es läuft inzwischen ein anderes Spiel
      // (im Elternmenü gewählt) oder ein Gründen läuft noch (QA start-1: Startbildschirm über dem Gründen)
      if (!S) { if (PS.state === vorher && !ask('gruendet', false)) back(); return null; }
      if (!ablauf && PS.view) PS.view.fade = { t: 0.25, to: PS.view.loc, done: true };
      return S;
    }, () => { back(); return null; });
  }

  // ---------------------------------------------------------------------------
  // Finger (logische Bildschirm-px; PS.UI leitet sie her, solange der Startbildschirm offen ist)

  const at = (r, sx, sy, p) => !!r && sx >= r.x - (p || 0) && sx <= r.x + r.w + (p || 0) && sy >= r.y - (p || 0) && sy <= r.y + r.h + (p || 0);
  function unlock() {
    if (st.unlocked) return;
    st.unlocked = true;
    try { if (PS.audio && PS.audio.unlock) PS.audio.unlock(); } catch (e) { /* Ton ist nie wichtiger als das Spiel */ }
    musik(true);
  }
  function down(sx, sy) {
    if (!st.open) return false;
    unlock();
    st.ptr = { sx0: sx, sy0: sy, sx, sy, gear: !st.busy && at(layout().gear, sx, sy) };
    st.hold = st.ptr.gear ? 0.001 : 0;
    return true;
  }
  function move(sx, sy) {
    const p = st.ptr;
    if (!p) return;
    p.sx = sx;
    p.sy = sy;
    if (p.gear && !at(layout().gear, sx, sy)) { p.gear = false; st.hold = 0; }
  }
  function up(sx, sy) {
    const p = st.ptr;
    st.ptr = null;
    st.hold = 0;
    if (!p || p.gear) return;
    if (Math.hypot(sx - p.sx0, sy - p.sy0) * ((PS.view && PS.view.scale) || 1) > DRAG) return;
    tap(sx, sy);
  }
  function cancel() { st.ptr = null; st.hold = 0; }

  /** Antippen. @returns {boolean} angenommen */
  function tap(sx, sy) {
    if (!st.open) return false;
    unlock();
    if (st.busy || st.openT < RUHE) return true;
    const L = layout();
    if (at(L.ton, sx, sy)) { if (PS.UI && PS.UI._press) PS.UI._press('sound'); return true; }
    if (at(L.gear, sx, sy)) return true;            // nur halten öffnet das Elternmenü
    const b = L.buttons.find((k) => at(k, sx, sy, 1));
    if (!b) { sfx('sparkle', 0.4); return true; }
    if (b.off) { st.wig = b.id; st.wigT = 0.5; sfx('tap', 0.5); return true; }
    if (b.id === 'weiter') weiter();
    else if (b.id === 'gleich') { sfx('sparkle'); gleich(); }
    else if (b.id === 'neu') { sfx('pop'); gruenden({ von: 'titel' }); }
    else if (b.id === 'waehlen') {
      sfx('pop');
      close();
      if (!(PS.Spielauswahl && PS.Spielauswahl.open({ titel: true }))) open();
    }
    return true;
  }

  function update(dt) {
    if (!st.open) return;
    st.t += dt;
    st.openT += dt;
    if (st.musik) musikTakt(dt);
    if (st.wigT > 0) st.wigT = Math.max(0, st.wigT - dt);
    if (st.ptr && st.ptr.gear && st.hold > 0) {
      st.hold += dt;
      if (st.hold >= HOLD) {
        st.hold = 0;
        st.ptr = null;
        if (PS.UI && PS.UI.openMenu) PS.UI.openMenu();
        else if (PS.Eltern) PS.Eltern.open();
      }
    }
    if (st.leave >= 0) {
      st.leave += dt;
      if (st.cam1 != null && PS.view) PS.view.camX = Math.round(st.cam0 + (st.cam1 - st.cam0) * ease(leaveP()));
      if (st.leave >= LEAVE) done();
    }
  }

  // ---------------------------------------------------------------------------
  // Zeichnen

  // Familienfoto: Puppen der Figuren (wiederverwendet, wie die Vorschau im Familienbuch), winken abwechselnd
  const PUPPEN = [];
  function puppe(i, c) {
    const p = PUPPEN[i] || (PUPPEN[i] = { id: '_titel' + i, x: 0, y: 0, dir: 1, mode: 'idle', use: null, goal: null, emote: null,
      talkT: 0, bounce: 0, anim: 0, ext: {}, cond: {}, item: null, itemData: null, level: 0, home: null, bubble: null,
      fam: { partner: null, parents: [] } });
    Object.assign(p, { stage: c.stage, look: c.look, voice: c.voice || { pitch: 235 }, needs: c.needs || {}, loc: PS.Loc.home });
    return p;
  }
  function familie(S, row) {
    // wer im Haus wohnt (wie die Köpfe der Karte, PS.Spiele: ohne Oma und Opa mit eigenem Zuhause, Nachbarn, Gäste)
    const alle = (S.chars || []).filter((c) => c && c.look), haus = alle.filter((c) => c.home === PS.Loc.home);
    const list = (haus.length ? haus : alle).slice(0, 6), n = list.length;
    if (!n || !row.length || !PS.Art.drawChar) return;
    const a = row[0], z = row[row.length - 1], cx = Math.round((a.x + z.x + z.w) / 2);
    const step = Math.min(38, Math.floor((z.x + z.w - a.x - 30) / Math.max(1, n - 1))), g = PS.Art.g();
    for (let i = 0; i < n; i++) {
      const p = puppe(i, list[i]), x = Math.round(cx - (step * (n - 1)) / 2 + i * step), ph = (st.t + i * 1.3) % 5;
      Object.assign(p, { x: 0, y: 0, dir: x <= cx ? 1 : -1, anim: (S.time || 0) + st.t, bounce: 0 });
      p.emote = ph < 1.5 ? (Math.floor(ph * 5) % 2 ? null : { kind: 'wave', t: ph, dur: 1.5 })
        : ph > 4.55 ? { kind: 'happy', t: ph - 4.55, dur: 0.45 } : null;
      g.save();
      g.translate(x, a.y + 10);               // Füße hinter den Knöpfen
      g.scale(2, 2);
      try { PS.Art.drawChar(S, p); } catch (e) { /* eine Figur, die nicht will, hält den Startbildschirm nicht auf */ }
      g.restore();
    }
  }

  /** Ein Bild mit Startbildschirm (main.js statt PS.Render.frame): Zuhause gehoben, ohne HUD, darüber die Ebene. */
  function frame(g, S, view) {
    const k = PS.RES || 1, e = ease(leaveP()), lift = Math.round(liftOf(view) * (1 - e));
    const v = { camX: view.camX, viewW: view.viewW, H: view.H, extra: (view.extra || 0) + lift, loc: PS.Loc.home };
    // die Familie steht vorn auf dem Foto; beim Hineingehen sind alle wieder im Haus
    const t0 = S.time, chars = S.chars, foto = st.leave < 0;
    try {
      S.time = t0 + st.t;
      if (foto) S.chars = [];
      PS.Render.frame(g, S, v, { maxZ: PS.Z.BUBBLES });
    } finally {
      S.time = t0;
      S.chars = chars;
    }
    g.setTransform(k, 0, 0, k, 0, 0);
    draw(g, S, view);
  }

  // Bildkarte wie in der Auswahl: Vorschaubild (sonst Platzhalter-Häuschen), Köpfe, Farbband mit Namen
  function karte(b) {
    const A = PS.Art, R = A.R, g = A.g(), SA = PS.Spielauswahl, m = b.m;
    const ix = b.x + P + PLAY + P, iy = b.y + P;
    g.save();
    g.beginPath();
    g.rect(ix, iy, b.iw, b.ih);
    g.clip();
    const img = m && SA && SA.bild ? SA.bild(m) : null;
    if (img) {
      g.imageSmoothingEnabled = true;
      g.drawImage(img, 0, 0, img.width, img.height, ix, iy, b.iw, b.ih);
      g.imageSmoothingEnabled = false;
    } else {
      R(ix, iy, b.iw, b.ih, C.skyDayBot);
      R(ix, iy + b.ih - 10, b.iw, 10, C.grass);
      if (has('ui.spiele.haus')) spr('ui.spiele.haus', ix + Math.round(b.iw / 2 - 14), iy + b.ih - 30);
    }
    if (m && SA && SA.koepfe) SA.koepfe(m.figuren || [], ix, iy + b.ih, b.iw);
    g.restore();
    R(ix, iy + b.ih, b.iw, NH, SA && SA.farbe ? SA.farbe(m) : C.pink);
    if (m && m.name) label(String(m.name), ix + b.iw / 2, iy + b.ih + NH / 2 + 0.5, b.iw - 4);
    // großer Abspiel-Knopf links, sanft pulsierend
    const pulse = st.leave < 0 ? Math.round(Math.abs(Math.sin(st.t * 2.4)) * 1.5) : 0;
    if (has('ui.titel.spielen')) spr('ui.titel.spielen', b.x + P, b.y + Math.round((b.h - PLAY) / 2) - pulse);
    else { R(b.x + P, b.y + 20, PLAY, PLAY, C.green); }
  }

  function label(text, cx, cy, maxW, col) {
    Object.assign(PS.Art.g(), { fillStyle: col || C.ink, font: '600 6px system-ui, sans-serif', textAlign: 'center', textBaseline: 'middle' });
    PS.Art.g().fillText(text, cx, cy, maxW);
  }
  const TEXT = { waehlen: 'Spiel wählen', neu: 'Neue Familie', gleich: 'Gleich losspielen' };
  // Nur im Start-/Gründungsablauf: kurze beschriftete Bildkarten zur Wahl der Spielweise.
  const GRUENDEN_LABEL = { puppenstube: 'Puppenstube', lebensgeschichte: 'Lebensgeschichte', partner: 'Paar', eltern: 'Eltern' };
  function gruendenLabel(key, r) {
    if (!GRUENDEN_LABEL[key] || !r) return;
    const g = PS.Art.g();
    g.save();
    label(GRUENDEN_LABEL[key], r.x + r.w / 2, r.y + r.h - 4, r.w - 6, C.ink);
    g.restore();
  }


  function knopf(b) {
    const A = PS.Art, g = A.g(), wig = st.wig === b.id && st.wigT > 0 ? Math.round(Math.sin(st.t * 40) * 2) : 0;
    const x = b.x + wig, card = b.id === 'weiter' || (b.id === 'neu' && b.gross) ? 'ui.spiele.karte.aktiv' : 'ui.spiele.karte';
    if (has(card)) PS.Sprites.nine(g, card, x, b.y, b.w, b.h);
    else { A.R(x, b.y, b.w, b.h, C.ink); A.R(x + 1, b.y + 1, b.w - 2, b.h - 2, C.white); }
    if (b.id === 'weiter') { karte(b); return; }
    const top = b.y + P, area = b.h - 2 * P - NH, cx = x + b.w / 2;
    if (b.off) g.globalAlpha = 0.4 * st.alpha;
    if (b.id === 'gleich') {
      // kleiner Abspiel-Knopf und die Köpfe der Startfamilie (das gezeigte Starthaus)
      if (has('ui.titel.spielen.klein')) spr('ui.titel.spielen.klein', Math.round(cx - 10), top + 2);
      const f = (PS.state && PS.state.chars ? PS.state.chars : []).slice(0, 3).map((c) => ({ look: c.look, stage: c.stage }));
      if (PS.Spielauswahl && PS.Spielauswahl.koepfe) PS.Spielauswahl.koepfe(f, x + P, top + area - 1, b.w - 2 * P);
    } else {
      const n = b.id === 'waehlen' ? 'ui.titel.waehlen' : b.gross ? 'ui.titel.neu.gross' : 'ui.titel.neu';
      if (has(n)) {
        const s = PS.Sprites.size(n), k = PS.RES || 2, hop = b.gross && st.leave < 0 ? Math.round(Math.abs(Math.sin(st.t * 3)) * 2) : 0;
        spr(n, Math.round(cx - s.w / k / 2), Math.round(top + (area - s.h / k) / 2) - hop);
      }
    }
    g.globalAlpha = st.alpha;
    label(b.off ? 'Höchstens ' + ((PS.LIMITS && PS.LIMITS.spiele) || 6) + ' Spiele' : TEXT[b.id] || '', cx, b.y + b.h - P - NH / 2 + 0.5, b.w - 6, b.off ? C.inkSoft : C.ink);
  }

  // Vögel ziehen am Himmel vorbei (bei Tag), Funkelsterne und Herzchen am Logo
  function himmel(W, S) {
    const day = PS.Sim.daylight(S.clock) > 0.5;
    if (day && has('ui.titel.vogel.0')) {
      for (let i = 0; i < 3; i++) {
        const x = ((st.t * (9 + i * 3) + i * 140) % (W + 60)) - 30, y = 8 + i * 11 + Math.round(Math.sin(st.t * 1.3 + i) * 3);
        spr('ui.titel.vogel.' + (Math.floor(st.t * 5 + i * 2) % 2), Math.round(x), y);
      }
    }
  }

  function logo(L) {
    const k = st.leave >= 0 ? ease(leaveP()) : 0, y0 = L.y - Math.round(k * 50) + Math.round(Math.sin(st.t * 1.6) * 1);
    if (has('ui.titel.logo.0')) {
      for (let i = 0; i < N; i++) {
        // eine Welle läuft alle 3 s durch die Buchstaben
        const ph = (st.t * 1.2 - i * 0.09) % 3.6, hop = ph >= 0 && ph < 0.45 ? Math.round(Math.sin((ph / 0.45) * Math.PI) * 3) : 0;
        spr('ui.titel.logo.' + i, L.x, y0 - hop);
      }
    }
    if (has('ui.titel.herz')) {
      const b = Math.round(Math.abs(Math.sin(st.t * 2)) * 2);
      spr('ui.titel.herz', L.x - 6, y0 + 8 - b);
      spr('ui.titel.herz', L.x + L.w - 2, y0 + 4 - (2 - b));
    }
    if (has('ui.titel.stern.0')) {
      const pts = [[0.18, -1], [0.52, -3], [0.86, 0], [0.3, 0.86], [0.97, 0.7]];
      for (let i = 0; i < pts.length; i++) {
        const on = Math.sin(st.t * 2.6 + i * 1.9) > 0.2;
        spr('ui.titel.stern.' + (on ? 0 : 1), Math.round(L.x + pts[i][0] * L.w - 3), Math.round(y0 + (pts[i][1] < 0 ? pts[i][1] : pts[i][1] * L.h) - 2));
      }
    }
  }

  /** Ebene zeichnen (Bildschirm-px, PS.Art.begin ist gesetzt) */
  function draw(g, S, view) {
    const A = PS.Art;
    A.begin(g, view);
    S = S || PS.state;
    const W = view.viewW, H = view.H || PS.H, L = layout(view), e = ease(leaveP());
    st.alpha = 1 - e;
    if (st.alpha <= 0) return;
    g.globalAlpha = st.alpha;
    himmel(W, S);
    logo(L.logo);
    const dy = Math.round(e * 40);
    g.save();
    g.translate(0, dy);
    familie(S, L.buttons);
    for (const b of L.buttons) knopf(b);
    g.restore();
    // Ton oben rechts und Zahnrad unten rechts wie im Spiel (halten: Balken darüber)
    A.uiButton(L.ton.bx, L.ton.by, PS.UI && PS.UI.settings && PS.UI.settings.muted ? 'mute' : 'sound', false);
    A.uiButton(L.gear.bx, L.gear.by + dy, 'gear', st.hold > 0);
    if (st.hold > 0) {
      const w = Math.round((st.hold / HOLD) * 16);
      A.R(L.gear.bx, L.gear.by - 4, 16, 3, C.ink);
      A.R(L.gear.bx + 1, L.gear.by - 3, Math.max(0, w - 2), 1, C.green);
    }
    g.globalAlpha = 1;
  }

  PS.Titel = {
    open, close, layout, draw, frame, update, tap, weiter, gruenden, kannGruenden, gruendenLabel,
    input: { down, move, up, cancel },
    isOpen: () => st.open,
    /** Zustand für Tests: { open, busy, leaving, hold, vorschau, unlocked, musik, lift } */
    state: () => ({ open: st.open, busy: st.busy, leaving: st.leave >= 0, hold: st.hold, vorschau: vorschau(),
      unlocked: st.unlocked, musik: st.musik, t: st.t }),
  };
})(globalThis.PS = globalThis.PS || {});
