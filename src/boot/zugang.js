// Puppenstube – optionale Tastatur- und Lesehilfe für die reale Spielbedienung (plan/10). Spur C.
// Modell und Aktionen bleiben DOM-frei; der kleine DOM-Bereich ist standardmäßig geschlossen.
(function (PS) {
  'use strict';
  const where = (e) => PS.Loc.locId(e);
  const word = (s) => String(s || '').split(':').pop().replace(/[_-]+/g, ' ')
    .replace(/ae/g, 'ä').replace(/oe/g, 'ö').replace(/([bcdfghjklmnpqrstvwxyz])ue/g, '$1ü')
    .replace(/(^|\s)[a-zäöü]/g, (c) => c.toUpperCase());
  const place = (id) => ({ zuhause: 'Zuhause', 'grosseltern:omahaus': 'Bei den Großeltern' }[id] || word(id));
  const person = (c) => c.name || word(c.id);
  const objName = (o) => {
    const type = PS.TYPES[o.type], l = PS.Loc.get(where(o)), r = l.roomAt(o.level, o.x);
    const room = r && ({ wohnen: 'Wohnzimmer', eltern: 'Elternzimmer', kinder: 'Kinderzimmer',
      treppe0: 'Treppe unten', treppe1: 'Treppe oben' }[r.id] || word(r.id));
    const label = o.name || (typeof type.label === 'string' && type.label) || word((type.tags || [])[0] || o.type);
    return label + (room ? ' · ' + room : '');
  };
  const figures = (s) => s.chars.filter((c) => !PS.Regie || PS.Regie.isFamily(c));
  const available = (c) => !['travel', 'held', 'fall', 'carried'].includes(c.mode)
    && !PS.Sim.poseDef(PS.Sim.poseName(c)).hidden;
  const things = (s) => s.objects.filter((o) => where(o) === PS.view.loc && PS.TYPES[o.type] && !o.held && !o.carrier);
  const pets = (s) => PS.Pets.list(s).filter((e) => where(e) === PS.view.loc && available(e));
  const choice = (id, label, off) => ({ id, label, off: !!off });
  const named = (items) => {
    const count = new Map(), index = new Map();
    for (const x of items) count.set(x.label, (count.get(x.label) || 0) + 1);
    return items.map((x) => {
      if (count.get(x.label) === 1) return x;
      const i = (index.get(x.label) || 0) + 1;
      index.set(x.label, i);
      return Object.assign({}, x, { label: x.label + ' ' + i });
    });
  };
  const titleNames = { weiter: 'Weiterspielen', gleich: 'Gleich losspielen', waehlen: 'Spiel auswählen', neu: 'Neue Familie (Bild-Editor)' };
  function model() {
    const s = PS.state, u = PS.UI, v = PS.view;
    if (!s || !u || !v) return { scene: 'loading' };
    if (PS.Eltern && PS.Eltern.isOpen()) return { scene: 'parents' };
    if (v.portrait) return { scene: 'portrait' };
    if (PS.Spielauswahl && PS.Spielauswahl.isOpen()) {
      const a = PS.Spielauswahl, l = a.layout(), busy = a.state().busy;
      const buttons = l.cards.map((c, i) => choice(c.id == null ? 'new' : 'game:' + c.id,
        c.m ? 'Spiel ' + (c.m.name || (i + 1)) + (c.id === PS.Spiele.activeId() ? ' (aktiv)' : '') : 'Neues Spiel', busy));
      if (l.back) buttons.push(choice('back', 'Zurück', busy));
      if (l.check) buttons.push(choice('confirm', 'Neues Spiel bestätigen', busy));
      return { scene: 'games', buttons };
    }
    if (PS.Titel && PS.Titel.isOpen()) {
      const busy = PS.Titel.state().busy || PS.Titel.state().leaving;
      return { scene: 'title', buttons: PS.Titel.layout().buttons.map((b) => choice(b.id, titleNames[b.id], busy || b.off)) };
    }
    if (u.guideActive && u.guideActive()) return { scene: 'guide' };
    if (u.paused() || v.fade || u.carried()) return { scene: 'wait' };
    if (u.mode()) return { scene: 'mode' };  // Bild-Editor etc. nicht umgehen
    if (u.panel.isOpen()) return { scene: 'panel' };
    return {
      scene: 'game', loc: v.loc, selected: s.selectedId, zoom: v.zoom > 1, zoomLevel: v.zoom || 1, regie: PS.Regie.active(s),
      locations: PS.Loc.list().map((id) => choice(id, place(id))),
      chars: figures(s).map((c) => choice(c.id, person(c) + ' · ' + place(where(c)) + (available(c) ? '' : ' (gerade nicht verfügbar)'), !available(c))),
      objects: named(things(s).map((o) => choice(o.id, objName(o)))),
      pets: pets(s).map((e) => choice(e.id, e.name || word(e.id))),
    };
  }
  const failure = (message) => ({ ok: false, message });
  const done = (message) => ({ ok: true, message });
  const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  function perform(action, id) {
    const m = model(), u = PS.UI, s = PS.state, v = PS.view;
    if (m.scene === 'guide' && action === 'skip-guide' && u.stopGuide()) return done('Bildeinstieg geschlossen.');
    if (m.scene === 'panel' && action === 'close-panel') { u.panel.close(); return done('Bildtafel geschlossen.'); }
    if ((m.scene === 'title' || m.scene === 'games') && action === 'screen') {
      const b = m.buttons.find((x) => x.id === id && !x.off);
      if (!b) return failure('Diese Auswahl steht gerade nicht zur Verfügung.');
      const a = m.scene === 'title' ? PS.Titel : PS.Spielauswahl, l = a.layout();
      const r = m.scene === 'title' ? l.buttons.find((x) => x.id === id)
        : id === 'back' ? l.back : id === 'confirm' ? l.check
        : l.cards.find((c) => id === (c.id == null ? 'new' : 'game:' + c.id));
      if (r) { const p = mid(r); if (a.tap(p.x, p.y)) return done(b.label + ' angetippt.'); }
      return failure('Bitte erneut versuchen.');
    }
    if (m.scene !== 'game') return failure('Das Spiel ist gerade nicht frei bedienbar.');
    if (action === 'loc' && m.locations.some((x) => x.id === id)) {
      u.showLocation(id, { instant: true }); return done('Ansicht: ' + place(id) + '.');
    }
    if (action === 'char') {
      const c = figures(s).find((x) => x.id === id && available(x));
      if (c) {
        u.showLocation(where(c), { instant: true }); u.centerWorld(c.x, c.y - 8);
        u._tap({ kind: 'char', e: c }, { x: c.x, y: c.y });
        return done(person(c) + (s.selectedId === c.id ? ' ausgewählt.' : ' angetippt.'));
      }
    }
    if (action === 'object') {
      const o = things(s).find((x) => x.id === id);
      if (o) {
        const p = mid(PS.Loc.of(o).objRect(o)), label = objName(o);
        u.centerWorld(p.x, p.y); u._tap({ kind: 'obj', e: o }, p);
        return done(label + ' angetippt.');
      }
    }
    if (action === 'pet') {
      const e = pets(s).find((x) => x.id === id);
      if (e) { u.centerWorld(e.x, e.y); u._tap({ kind: 'cat', e }, { x: e.x, y: e.y }); return done((e.name || word(e.id)) + ' angetippt.'); }
    }
    if (action === 'none') { s.selectedId = null; return done('Figurenauswahl aufgehoben.'); }
    if (action === 'zoom') {
      const z = m.zoomLevel === 2 ? 1 : m.zoomLevel + 0.5;
      u.setZoom(z);
      return done(z === 1 ? 'Übersicht.' : z === 1.5 ? 'Anderthalbfache Größe.' : 'Doppelte Größe.');
    }
    if (action === 'regie') {
      if (PS.Regie.set(s, !m.regie)) return done(m.regie ? 'Familie spielt selbstständig.' : 'Regiemodus aktiv.');
      return failure('Regiemodus konnte nicht umgestellt werden.');
    }
    if (action === 'center') { u.focus(); return done('Ansicht zentriert.'); }
    if (action === 'pan' && ['left', 'right', 'up', 'down'].includes(id)) {
      const p = u.center(), dx = v.viewW / (v.zoom || 1) / 3, dy = v.H / (v.zoom || 1) / 3;
      u.centerWorld(p.x + (id === 'left' ? -dx : id === 'right' ? dx : 0), p.y + (id === 'up' ? -dy : id === 'down' ? dy : 0), true);
      return done('Ansicht verschoben.');
    }
    if (action === 'day') { u._press('day'); return done('Tag/Nacht umgestellt.'); }
    return failure('Nicht mehr verfügbar. Bitte eine andere Auswahl treffen.');
  }

  function mount() {
    if (document.getElementById('ps-zugang')) return;
    const el = (tag, value) => { const e = document.createElement(tag); if (value) e.textContent = value; return e; };
    const style = el('style');
    // Der Knopf ist wie ein Sprunglink nur mit der Tastatur sichtbar (Tab, :focus-visible) und für Vorlesen immer da;
    // auf dem Tablet sieht das Kind ihn nicht, er deckt nichts zu (hd-7: lag über dem Namen auf „Weiterspielen“)
    style.textContent = `
      #ps-zugang {position:fixed; z-index:4; left:50%; bottom: max(8px, env(safe-area-inset-bottom)); transform:translateX(-50%);
        font: 16px/1.35 system-ui,sans-serif; color:#34283a; touch-action:manipulation;}
      #ps-zugang [hidden] {display:none!important}
      body:has(#eltern:not([hidden])) #ps-zugang {display:none}
      #ps-zugang button, #ps-zugang select {font:inherit; min-height:44px; color:#34283a; background:#fff8e4;
        border:2px solid #78637a; border-radius:9px; padding:6px 10px; cursor:pointer;}
      #ps-zugang button:disabled {opacity:.55;cursor:default}
      #ps-zugang button:focus-visible, #ps-zugang select:focus-visible {outline:3px solid #8050b0;outline-offset:2px}
      #ps-zugang .ps-a11y-toggle {display:block; min-width:44px; background:#f7ecd9; box-shadow:0 2px 6px #352a40aa}
      #ps-zugang .ps-a11y-toggle:not(:focus-visible):not([aria-expanded="true"]) {position:absolute; width:1px; height:1px;
        min-width:0; min-height:0; padding:0; border:0; overflow:hidden; clip-path:inset(50%); white-space:nowrap; box-shadow:none}
      #ps-zugang section {position:fixed; left:50%; bottom:52px; transform:translateX(-50%);
        width:min(340px,calc(100vw - 28px)); max-height:calc(100dvh - 76px); overflow:auto; overscroll-behavior:contain;
        box-sizing:border-box; background:#fff4df; border:2px solid #78637a; border-radius:14px; padding:12px;
        box-shadow:0 4px 16px #352a4066; touch-action:pan-y}
      #ps-zugang h2 {font-size:18px;margin:0 0 8px}
      #ps-zugang p {margin:8px 0}
      #ps-zugang .ps-a11y-controls {display:grid; gap:8px;}
      #ps-zugang .ps-a11y-row {display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;}
      #ps-zugang label {display:block;font-weight:600}
      #ps-zugang select {flex:1; min-width:0; max-width:100%;}
      #ps-zugang .ps-a11y-status {font-size:14px;min-height:1.35em}
    `;
    document.head.appendChild(style);
    const root = el('div'); root.id = 'ps-zugang'; root.hidden = true;
    const toggle = el('button', '⌨'); toggle.className = 'ps-a11y-toggle'; toggle.type = 'button';
    toggle.title = 'Tastatur- und Lesehilfe';
    toggle.setAttribute('aria-label', toggle.title); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-controls', 'ps-zugang-panel');
    const pane = el('section'); pane.id = 'ps-zugang-panel'; pane.hidden = true; pane.setAttribute('aria-labelledby', 'ps-zugang-title');
    const heading = el('h2', 'Tastatur- und Lesehilfe'); heading.id = 'ps-zugang-title';
    const close = el('button', 'Schließen'); close.type = 'button';
    const controls = el('div'); controls.className = 'ps-a11y-controls';
    const status = el('p'); status.className = 'ps-a11y-status'; status.setAttribute('role', 'status');
    pane.append(heading, close, controls, status); root.append(toggle, pane); document.body.appendChild(root);
    let open = false, previous = '', previousScene = '', timer;
    function show(on) {
      open = on; pane.hidden = !on; toggle.setAttribute('aria-expanded', String(on));
      if (on) { previous = ''; refresh(); close.focus(); }
      else { status.textContent = ''; toggle.focus(); }
    }
    toggle.addEventListener('click', () => show(!open)); close.addEventListener('click', () => show(false));
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); show(false); } });
    function run(action, id) {
      // Ein wirklicher DOM-Klick ist auch eine normale Ton-Freigabe-Geste. Die Ton-Aus-Einstellung bleibt erhalten.
      if (PS.audio && PS.audio.unlock) PS.audio.unlock();
      const result = perform(action, id);
      status.textContent = result.message;
      refresh();
    }
    function button(parent, label, action, id, off) {
      const b = el('button', label); b.type = 'button'; b.disabled = !!off;
      b.dataset.zugangKey = action + ':' + (id || '');
      b.addEventListener('click', () => run(action, id)); parent.appendChild(b); return b;
    }
    function selectGroup(labelText, list, selected, action, buttonText) {
      if (!list.length) return;
      const box = el('div'), label = el('label', labelText), row = el('div'); row.className = 'ps-a11y-row';
      const sel = el('select'); sel.id = 'ps-zugang-' + action; label.htmlFor = sel.id;
      list.forEach((v) => { const o = el('option', v.label); o.value = v.id; o.disabled = v.off; sel.appendChild(o); });
      if (list.some((x) => x.id === selected && !x.off)) sel.value = selected;
      const b = el('button', buttonText); b.type = 'button';
      b.dataset.zugangKey = action;
      b.disabled = !list.some((x) => !x.off);
      b.addEventListener('click', () => run(action, sel.value));
      row.append(sel, b); box.append(label, row); controls.appendChild(box);
    }
    function refresh() {
      root.hidden = !PS.state || !!(PS.Eltern && PS.Eltern.isOpen()) || !!document.getElementById('laden');
      if (!open || root.hidden) return;
      const m = model();
      const key = JSON.stringify(m);
      if (key === previous) return;
      // Eine gerade mit der Tastatur geöffnete Liste nicht unter dem Fokus neu erstellen.
      if (previousScene === m.scene && controls.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;
      const hadFocus = controls.contains(document.activeElement);
      const focusKey = hadFocus && document.activeElement.dataset.zugangKey;
      const keep = {};
      if (previousScene === m.scene) controls.querySelectorAll('select').forEach((q) => { keep[q.id] = q.value; });
      previous = key; previousScene = m.scene;
      controls.replaceChildren();
      if (m.buttons) m.buttons.forEach((b) => button(controls, b.label, 'screen', b.id, b.off));
      else if (m.scene === 'guide') {
        controls.appendChild(el('p', 'Der Bildeinstieg erklärt das Spiel mit Bildern.'));
        button(controls, 'Bildeinstieg überspringen', 'skip-guide');
      } else if (m.scene === 'panel') {
        controls.appendChild(el('p', 'Eine Bildtafel ist geöffnet.'));
        button(controls, 'Bildtafel schließen', 'close-panel');
      } else if (m.scene === 'mode') controls.appendChild(el('p', 'Dieses Bildmenü benötigt Maus oder Touch. Zurück im Haus stehen die Spielaktionen wieder zur Verfügung.'));
      else if (m.scene === 'portrait') controls.appendChild(el('p', 'Bitte das Gerät ins Querformat drehen.'));
      else if (m.scene === 'wait') controls.appendChild(el('p', 'Bitte kurz warten.'));
      else if (m.scene === 'game') {
        controls.appendChild(el('p', place(m.loc) + (m.selected ? ' · ' + (m.chars.find((c) => c.id === m.selected) || { label: word(m.selected) }).label : ' · Keine Figur gewählt')));
        selectGroup('Ort', m.locations, keep['ps-zugang-loc'] || m.loc, 'loc', 'Ansehen');
        selectGroup('Familie', m.chars, keep['ps-zugang-char'] || m.selected, 'char', 'Wählen');
        if (m.selected) button(controls, 'Figur abwählen', 'none');
        controls.appendChild(el('p', m.selected ? 'Die gewählte Figur kann Gegenstände benutzen.' : 'Ohne Figur reagiert der Gegenstand direkt.'));
        selectGroup('Gegenstände an diesem Ort', m.objects, keep['ps-zugang-object'], 'object', 'Antippen');
        selectGroup('Tiere an diesem Ort', m.pets, keep['ps-zugang-pet'], 'pet', 'Antippen');
        const row = el('div'); row.className = 'ps-a11y-row';
        button(row, '← Links', 'pan', 'left'); button(row, 'Rechts →', 'pan', 'right');
        if (m.zoom) { button(row, '↑ Hoch', 'pan', 'up'); button(row, 'Runter ↓', 'pan', 'down'); }
        button(row, 'Mitte', 'center');
        button(row, m.zoomLevel === 2 ? 'Übersicht' : m.zoom ? 'Doppelte Größe' : 'Anderthalbfache Größe', 'zoom');
        button(row, m.regie ? 'Regie: an (ausschalten)' : 'Regie: aus (einschalten)', 'regie');
        button(row, 'Tag / Nacht', 'day'); controls.appendChild(row);
      }
      if (hadFocus) {
        const same = Array.from(controls.querySelectorAll('button:not(:disabled)')).find((b) => b.dataset.zugangKey === focusKey);
        const b = same || controls.querySelector('button:not(:disabled), select:not(:disabled)');
        (b || close).focus();
      }
    }
    // Nur sichtbare, aktive Bedienhilfe aktualisieren; keine laufende Statusansage.
    refresh();
    timer = setInterval(refresh, 700);
    window.addEventListener('pagehide', () => clearInterval(timer));
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) { clearInterval(timer); refresh(); timer = setInterval(refresh, 700); }
    });
  }
  PS.Zugang = { model, perform };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
    else mount();
  }
})(globalThis.PS = globalThis.PS || {});
