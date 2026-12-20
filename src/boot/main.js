// Puppenstube – Start, Spielschleife, Hochskalieren und Anpassen an die Bildschirmgröße. Spur C.
// Lädt als letzte Datei (Erkennungsregel) und greift als einzige beim Laden ins DOM.
// Start: Packs aktivieren (ohne die im Elternmenü abgeschalteten, kern.packsAus), Spielstand laden oder neu,
// Ton verbinden, Bedienung einrichten. Je Bild: Simulation, Bedienung, Zeichnen (PS.Render.frame im kleinen
// Raster, hier nur hochskalieren), Umgebungston je Ort und Tag/Nacht, alle 5 s sichern.
// Spielstände (plan/05): Der Start ist asynchron. Hinter dem Ladebild öffnet PS.Spiele.ready() den Speicher
// (IndexedDB, sonst localStorage; #smoke nur Arbeitsspeicher), lädt das aktive Spiel (Migration des alten Einzel-
// Spielstands und Notfallkopie erledigt ready) oder legt eins an. Ab zwei Spielen zeigt PS.Spielauswahl vor dem
// ersten Bild die Auswahl. Autosave alle 5 s (PS.Spiele.store schreibt nur bei Änderung oder nach 30 s), alle 120 s
// und beim Verlassen mit Vorschaubild; beim Verlassen zuerst synchron die Notfallkopie (storeSync).
// HD (plan/04 §5.2/§5.3, H1-B): Das kleine Raster ist PS.RES-mal (2×) so groß wie die logische Ansicht. Vor dem
// ersten Bild lädt PS.Sprites.load Phase 1 (Kern-Grafik, Atlanten der aktiven Packs, Ortsbild des gespeicherten
// Ortes) hinter dem Ladebild ohne Text (#laden in shell.html, Punkte = Fortschritt); danach blendet es in 0,5 s
// aus. Je Bild bekommt PS.Sprites.tick die Zeit (Einblenden, Phase 2 lädt übrige Ortsbilder nach).
// Startbildschirm (plan/06 §2, T1): Nach dem Ladebild kommt bei jedem Start PS.Titel (nicht mit #smoke/#seed, dort direkt
// ins Spiel; #titel erzwingt ihn für Tests). Er ersetzt die Spielauswahl beim Start (hd-3). Ohne Spiel legt der Start kein
// Spiel an: Der Startbildschirm zeigt das Starthaus (PS.Sim.newState, nicht gespeichert), bis das Kind wählt. Solange er
// offen ist, zeichnet PS.Titel.frame das Bild, das Spiel pausiert und es wird nicht gesichert.
(function (PS) {
  'use strict';
  const U = PS.U;
  const V = PS.view;

  let canvas, ctx, low, lctx, last = 0, saveAt = 0, bildAt = 0, bildId = null, ambientKey = null, fit = PS.FIT_W;
  const canSave = () => !(PS.Debug && PS.Debug.smoke);
  const titelOffen = () => !!(PS.Titel && PS.Titel.isOpen());
  /** Startbildschirm beim Start? Immer, außer mit #smoke oder #seed (Prüfläufe); #titel erzwingt ihn. */
  function wantTitel(loc) {
    if (!PS.Titel) return false;
    const h = String((loc && loc.hash) || '');
    if (/[#&]titel(?=$|[&=])/.test(h)) return true;
    const D = PS.Debug;
    return !(D && (D.smoke || D.seed != null));
  }
  const SAVE_MS = 5000, BILD_MS = 120000;
  // Elternmenü oder Spielauswahl offen (PS.UI.paused)
  const paused = () => (PS.UI.paused ? PS.UI.paused() : !!(PS.Eltern && PS.Eltern.isOpen()));

  // Rastergröße: Höhe 216 px, bei schmalen Seitenverhältnissen höher (mehr Himmel), damit die Breite
  // des angezeigten Ortes (L.fitW, zuhause 352 px) neben der Ortsleiste (PS.UI.fitW) ins Bild passt.
  function resize(keepCam) {
    if (typeof window === 'undefined' || !canvas || !low) return;   // unter Node (Tests, Fuzz): nichts zu tun
    // Nach einer Drehung/Größenänderung gehört die alte Geste nicht mehr zur neuen Treffergeometrie.
    if (PS.UI && PS.UI.input) PS.UI.input.cancel();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    V.dpr = dpr;
    V.cw = window.innerWidth;
    V.ch = window.innerHeight;
    canvas.width = Math.round(V.cw * dpr);
    canvas.height = Math.round(V.ch * dpr);
    canvas.style.width = V.cw + 'px';
    canvas.style.height = V.ch + 'px';
    V.portrait = V.ch > V.cw * 1.05;
    const aspect = V.portrait ? 4 / 3 : V.cw / V.ch;
    const L = PS.Loc.get(V.loc) || PS.Loc.get();
    fit = PS.UI.fitW ? PS.UI.fitW(L) : (L && L.fitW) || PS.FIT_W;   // samt Ortsleiste
    let h = PS.H;
    if (Math.round(h * aspect) < fit) h = Math.min(PS.MAX_H, Math.ceil(fit / aspect));
    V.H = h;
    V.extra = h - PS.H;
    V.viewW = U.clamp(Math.round(h * aspect), PS.MIN_VIEW_W, PS.MAX_VIEW_W);
    V.scale = Math.min(V.cw / V.viewW, V.ch / V.H);
    V.offX = (V.cw - V.viewW * V.scale) / 2;
    V.offY = (V.ch - V.H * V.scale) / 2;
    const k = PS.RES || 1;
    low.width = V.viewW * k;
    low.height = V.H * k;
    lctx.imageSmoothingEnabled = false;
    // nach dem Drehen/Größenwechsel wieder aufs Haus schauen (beim Ortswechsel bleibt die Kamera)
    if (keepCam === true) PS.UI.clampCam();
    else PS.UI.focus();
  }

  function render() {
    // Das Bild selbst entsteht DOM-frei im kleinen Raster (PS.Render.frame), hier nur hochskalieren.
    // PS.Debug kann das Bild ersetzen (Kontaktbogen im Smoke-Test).
    const D = PS.Debug;
    if (D && D.screen) D.screen(lctx, PS.state, V);
    else if (titelOffen()) PS.Titel.frame(lctx, PS.state, V);
    else PS.Render.frame(lctx, PS.state, V);

    // Hochskalieren ohne Glättung
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#2a2440';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(low, 0, 0, low.width, low.height,
      Math.round(V.offX * V.dpr), Math.round(V.offY * V.dpr),
      Math.round(V.viewW * V.scale * V.dpr), Math.round(V.H * V.scale * V.dpr));
  }

  // Umgebungston nach angezeigtem Ort (L.ambient) und Tag oder Nacht
  function ambient(S) {
    if (!PS.audio) return;
    const L = PS.Loc.get(V.loc) || PS.Loc.get();
    const mode = PS.UI.settings.muted ? 'off' : PS.Sim.daylight(S.clock) > 0.5 ? 'day' : 'night';
    // Filter ambient: Packs (natur) dürfen Orte ohne eigene Untermalung (L.ambient leer) belegen
    const name = PS.filter('ambient', (L && L.ambient) || null, { S, loc: L ? L.id : null, mode });
    const key = mode + '|' + name;
    if (key === ambientKey) return;
    ambientKey = key;
    PS.audio.ambient(mode, name);
  }

  function frame(ts) {
    const dt = Math.min(0.1, (ts - last) / 1000 || 0);
    last = ts;
    const S = PS.state;
    const D = PS.Debug;
    if (PS.Sprites) PS.Sprites.tick(ts);
    // Elternmenü oder Spielauswahl offen: das Spiel wartet (keine Spielzeit, niemand bewegt sich dahinter)
    if (!(D && D.paused) && !paused()) PS.Sim.update(S, dt);
    PS.UI.update(dt);
    render();
    if (D && D.active) D.onFrame(ts);
    if (ts - saveAt >= SAVE_MS) { saveAt = ts; autosave(false); }
    ambient(S);
    requestAnimationFrame(frame);
  }

  // Vorschaubild für die Spielauswahl (Spur S2); ohne Auswahl oder bei einem Fehler keins
  function snapshot(S) {
    const A = PS.Spielauswahl;
    try { return A && typeof A.snapshot === 'function' ? A.snapshot(S) || undefined : undefined; } catch (e) { return undefined; }
  }

  // Sichern: alle 5 s (PS.Spiele entscheidet, ob sich etwas geändert hat), Bild alle 120 s, beim Verlassen und
  // gleich nach einem Spielwechsel (neues Spiel hat sonst 2 min lang nur das Platzhalter-Häuschen)
  function autosave(leaving) {
    const S = PS.state, SP = PS.Spiele;
    // Startbildschirm: das Spiel ruht (nichts Neues) bzw. ist nur das Bild des Starthauses (darf kein Spiel werden)
    if (!canSave() || !S || titelOffen()) return;
    const t = Date.now(), id = SP && SP.activeId ? SP.activeId() : null;
    let bild;
    if (leaving || t - bildAt >= BILD_MS || id !== bildId) { bild = snapshot(S); bildAt = t; bildId = id; }
    if (SP && SP.isReady && SP.isReady()) {
      if (leaving) SP.storeSync(S);
      SP.store(S, { bild, sofort: leaving });
    } else PS.Save.store(S);
  }

  /**
   * Spielstand für den Start: Speicher öffnen, aktives (sonst zuletzt gespieltes) Spiel laden, ohne Spiel eins anlegen.
   * opts.titel (Startbildschirm folgt): ohne Spiel keins anlegen, S ist dann nur das Starthaus (vorschau).
   * Wirft nie. @returns {Promise<{ S, titel, vorschau, auswahl }>} auswahl = ab zwei Spielen (hd-3; main.js zeigt sie
   * beim Start nicht mehr, der Startbildschirm führt hin)
   */
  async function prepare(opts) {
    const titel = !!(opts && opts.titel);
    let vorschau = false;
    const SP = PS.Spiele;
    let S = null;
    if (SP) {
      try {
        await SP.ready(canSave() ? undefined : { speicher: 'mem' });
        const first = SP.list()[0];
        const id = SP.activeId() || (first && first.id);
        if (id) S = await SP.load(id);
        if (!S && !titel) S = (await SP.create()).S;
      } catch (e) {
        if (PS.Debug && PS.Debug.errors) PS.Debug.errors.push('Spielstand: ' + String((e && e.message) || e));
        S = null;
      }
    } else if (canSave()) S = PS.Save.load();
    if (!S) { S = PS.Sim.newState(); vorschau = titel; }
    if (PS.testspiel && vorschau) {
      // Nur das erste Starthaus der separaten Probeversion bekommt ein Geschwisterkind.
      PS.Life.spawn(S, { stage: 'kind', home: PS.Loc.home, fam: { parents: ['mama', 'papa'] },
        look: { skin: '#e2a982', hair: '#8a4b2a', hairStyle: 'short', outfit: 2, geschlecht: 'm' } },
        { loc: PS.Loc.home, level: 1, x: 208 });
      const ausbau = PS.Packs.api('ausbau');
      if (ausbau) { ausbau.fertigBauen(S, 1); ausbau.fertigBauen(S, 2); }
    }
    // das Starthaus ist nur das Bild des Startbildschirms: nie speichern, bis „Gleich losspielen“ es zum Spiel macht
    if (vorschau && SP && SP.entwurf) SP.entwurf(S);
    // ganz kaputte Spiele (Meta.unbrauchbar) zeigt die Auswahl nicht, sie zählen hier auch nicht
    const n = SP && SP.isReady() ? SP.list().filter((m) => !m.unbrauchbar).length : 0;
    return { S, titel, vorschau, auswahl: !!(PS.Spielauswahl && typeof PS.Spielauswahl.open === 'function' && n >= 2) };
  }

  function boot() {
    canvas = document.getElementById('spiel');
    ctx = canvas.getContext('2d');
    low = document.createElement('canvas');
    lctx = low.getContext('2d');
    // #smoke, #fps, #seed=N (PS.Debug). Im Smoke-Test bleibt der gespeicherte Spielstand unberührt.
    const D = PS.Debug;
    if (D) D.init(location);
    // Packs prüfen, sortieren und übernehmen (02 §3), ohne die im Elternmenü abgeschalteten.
    // Mit #smoke ist der strikte Modus an (PS.Debug) und alle Packs sind dabei.
    const off = canSave() && PS.Eltern ? PS.Eltern.disabled() : [];
    PS.Packs.activate(off.length ? { exclude: off } : undefined);
    // Jede Sitzung bekommt einen anderen Startwert für den (seedbaren) Spielzufall, außer mit #seed=N.
    U.seed(D && D.seed != null ? D.seed : (Math.random() * 4294967296) >>> 0);
    // Das Ladebild bleibt stehen, bis Spielstand und Bilder da sind
    const titel = wantTitel(location);
    prepare({ titel }).then(start, () => {
      const S = PS.Sim.newState();
      if (titel && PS.Spiele && PS.Spiele.entwurf) PS.Spiele.entwurf(S);
      start({ S, titel, vorschau: titel });
    });
  }

  function start(r) {
    const D = PS.Debug;
    PS.state = r.S;
    if (PS.Eltern) PS.Eltern.applySeason(PS.state);

    if (PS.audio) {
      PS.hooks.sfx = (n, o) => PS.audio.sfx(n, o);
      PS.hooks.babble = (v, m, n) => PS.audio.babble(v, m, n);
      PS.hooks.radio = (on) => PS.audio.radio(on);
    }
    const saved = PS.state._viewLoc;          // Ansicht aus dem Spielstand (view.loc)
    PS.UI.init(canvas);
    if (!r.titel && saved && PS.Loc.get(saved)) PS.UI.showLocation(saved, { instant: true });   // Startbildschirm: Zuhause
    resize();
    PS.state._viewLoc = V.loc;
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => setTimeout(resize, 200));
    document.addEventListener('visibilitychange', () => { if (document.hidden) autosave(true); });
    window.addEventListener('pagehide', () => autosave(true));
    // Dauerhaften Speicher noch einmal nach der ersten Berührung anfordern (manche Browser binden es an eine Geste)
    if (canSave() && PS.Spiele) window.addEventListener('pointerdown', () => PS.Spiele.persist(), { once: true, capture: true });
    // Bilder (Phase 1) hinter dem Ladebild, dann das erste Bild; ein Fehler beim Laden hält das Spiel nie auf
    const go = () => {
      // Startbildschirm (das Spiel wartet dahinter); ein Fehler darin hält das Spiel nie auf
      if (r.titel) {
        try { PS.Titel.open(); } catch (e) { if (D && D.errors) D.errors.push('Startbildschirm: ' + String((e && e.message) || e)); }
      }
      hideLoader();
      requestAnimationFrame((ts) => { last = ts; saveAt = ts; requestAnimationFrame(frame); });
    };
    if (PS.Sprites) {
      PS.Sprites.load({ loc: V.loc, onProgress: showProgress }).then(go, (err) => {
        if (D && D.errors) D.errors.push('Bilder laden: ' + String((err && err.message) || err));
        go();
      });
    } else go();
  }

  // Ladebild (shell.html #laden): 5 Punkte färben sich nacheinander creme, dann 0,5 s Ausblenden
  function showProgress(done, total) {
    const el = document.getElementById('laden');
    if (!el) return;
    const n = total ? Math.round((done / total) * 5) : 5;
    const dots = el.querySelectorAll('.punkt');
    for (let i = 0; i < dots.length; i++) dots[i].classList.toggle('an', i < n);
  }
  function hideLoader() {
    const el = document.getElementById('laden');
    if (!el) return;
    if (typeof performance !== 'undefined' && performance.mark) performance.mark('ps-erster-frame');
    showProgress(1, 1);
    el.classList.add('weg');
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 600);
  }

  PS.Main = { boot, prepare, render, resize, wantTitel, lowContext: () => lctx, fitW: () => fit };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})(globalThis.PS = globalThis.PS || {});
