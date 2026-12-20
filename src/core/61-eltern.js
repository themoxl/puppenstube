// Puppenstube – Elternmenü (02 §4.16, 03 §5.7), aus Registry-Einträgen erzeugt. Spur C. Zahnrad 1,5 s halten; die
// einzige Stelle mit Text. shell.html hat nur den leeren Container #eltern, den Inhalt baut open() neu.
// Aufbau: 1. Einträge des Kerns nach order, 2. „Spiele“ (plan/05 §3, über PS.Spiele), 3. „Allgemein“ (Kern-
// Einstellungen), 4. je Pack ein Abschnitt mit dem Pack-Titel: seine Einträge (ui.parentMenu, gefährliche zuletzt)
// und Einstellungen (ui.settings), 5. Inhalte an/aus (canDisable, nach Neustart), 6. Info-Zeile. danger oder
// confirm: zwei Tipps, dazwischen steht confirm im Knopf (Kernpflege K10, Entscheidung 11).
// model() liefert das als Daten; act/set/setPack/spiel wirken auch ohne DOM (Tests).
// Startbildschirm (plan/06, T1): Das Menü öffnet sich auch dort (Zahnrad halten), ohne laufendes Spiel. Der erste Eintrag
// heißt dann „Zurück zum Startbildschirm“; „Spielen“ startet das Spiel hinter dem Startbildschirm; „Neues Spiel“ führt
// wie „Neue Familie“ über PS.Titel.gruenden (mit Familie gründen schließt das Menü, Abbruch öffnet es wieder).
// QA start-1: Ist PS.state nur ein Entwurf (Starthaus ohne Spiel, Familie gründen), fehlen „Möbel zurück“ und die
// Einträge der Packs (sie wirkten auf das ungespeicherte Haus bzw. zögen ungefragt mit ein). Während des Gründens heißt
// das vorige Spiel „Zuletzt gespielt“, „Spielen“ bricht das Gründen ab und führt hinein, „Neues Spiel“ ist aus, und ein
// Platz bleibt für den Einzug frei (PS.Spiele.canCreate).
(function (PS) {
  'use strict';

  const OFF_KEY = 'packsAus';
  const TOGGLE = 'toggle', CHOICE = 'choice';
  const CONFIRM = 'Wirklich? Noch einmal tippen';
  // Aussehen des Abschnitts „Spiele“ (der Rest steht in shell.html)
  const CSS = '#eltern .spiel{display:flex;gap:10px;align-items:center;margin-top:14px}' +
    '#eltern .spiel.an{background:#fff3b0;border-radius:10px}' +
    '#eltern .spiel img{flex:none;width:96px;height:60px;border:2px solid;border-radius:6px;background:#e3d3bf;image-rendering:pixelated}' +
    '#eltern .stand{margin:6px 0 0 16px;font-size:14px}#eltern .stand img{width:64px;height:40px}' +
    '#eltern .k{display:flex;flex-wrap:wrap;gap:0 6px}' +
    '#eltern .k button{width:auto;flex:1 1 auto;margin:6px 0;padding:10px 12px;font-size:16px}' +
    '#eltern button:disabled{opacity:.5}#eltern p.z{margin:4px 0}' +
    '#eltern .k input{flex:1 1 10em;min-width:0;font:inherit;padding:10px;border:2px solid;border-radius:10px;user-select:text;-webkit-user-select:text}' +
    '#eltern a.kofi{display:inline-block;margin:6px 0;padding:10px 14px;border-radius:10px;background:#ff5e5b;color:#fff;font-weight:700;text-decoration:none}';
  // „Über die Puppenstube“: nur hier, hinter dem Halten des Zahnrads – nie im Kinderbereich, kein Hinweis im Spiel
  const KOFI = 'https://ko-fi.com/maximiliankaiser', QUELLE = 'https://github.com/themoxl/puppenstube';
  // Kern-Einstellungen stehen nur noch im Pack kern (03-kern-inhalt.js, ui.settings); Kernpflege K4 hat die Dublette
  // von hier entfernt. Der leere Rückfall bleibt für Aufrufer, die ihn lesen.
  const CORE_SETTINGS = {};

  let armed = null;          // id des Eintrags, der auf den zweiten Tipp wartet
  let bound = false;
  let infoAt = 'kern';       // Abschnitt, in dem die Rückmeldung steht (dort, wo zuletzt getippt wurde)
  let suche = '';
  const offen = new Set(['allgemein']);

  const hasDom = () => typeof document !== 'undefined' && !!document.getElementById;
  const root = () => (hasDom() ? document.getElementById('eltern') : null);

  // Einstellungen
  function defs(packId) {
    const reg = (PS.R.ui.settings && PS.R.ui.settings[packId]) || {};
    return packId === 'kern' ? Object.assign({}, CORE_SETTINGS, reg) : reg;
  }

  /** Wert einer Einstellung: gespeichert (PS.Settings), sonst default (auch für Kern-Einstellungen). */
  // Möbel-Schloss: kein Geräte-Wert, sondern der Zustand des laufenden Spiels (wie der Knopf unten links)
  const SCHLOSS = (packId, key) => packId === 'kern' && key === 'moebelSchloss';
  function setting(packId, key) {
    if (SCHLOSS(packId, key)) return !(PS.UI && PS.UI.schloss && PS.state) || PS.UI.schloss(undefined, PS.state);
    const v = PS.Settings ? PS.Settings.get(packId, key) : undefined;
    if (v !== undefined) return v;
    const d = defs(packId)[key];
    return d ? d.default : undefined;
  }

  function choiceLabel(d, v) {
    for (const c of d.choices || []) if (c[0] === v) return c[1];
    return String(v);
  }

  /**
   * Einstellung setzen (Elternmenü). Prüft gegen die Definition.
   * @returns {string|null} Rückmeldung oder null (unbekannt / ungültig)
   */
  function set(packId, key, value) {
    const d = defs(packId)[key];
    if (!d) return null;
    if (d.type === TOGGLE) value = !!value;
    else if (d.type === CHOICE && !(d.choices || []).some((c) => c[0] === value)) return null;
    if (SCHLOSS(packId, key)) {
      if (!PS.UI || !PS.UI.schloss || !PS.state || entwurf()) return null;
      PS.UI.schloss(value, PS.state);
    } else if (packId === 'kern' && key === 'regie' && PS.Regie && PS.state) PS.Regie.set(PS.state, value);
    else PS.Settings.set(packId, key, value);
    if (packId === 'kern' && key === 'jahreszeiten' && PS.state) applySeason(PS.state);
    if (packId === 'kern' && key === 'sparmodus' && PS.Render) PS.Render.invalidate();
    if (packId === 'kern' && key === 'ortsleiste' && PS.Main) PS.Main.resize();   // Leiste an/aus: Breite und Kamera neu
    if (packId === 'kern' && ['tonMusik', 'tonUmgebung', 'tonAktionen'].includes(key) && PS.audio && PS.audio.applyVolumes) PS.audio.applyVolumes();
    return d.label + ': ' + (d.type === TOGGLE ? (value ? 'an' : 'aus') : choiceLabel(d, value)) + '.';
  }

  // Spielweisen ändern nur die hier genannten Einstellungen, nie Pakete, Figuren oder Spielstände.
  // Fehlende/abgeschaltete Packs werden übersprungen (auch die Web-Bauten mit nur wenigen Packs).
  const PROFILE = [
    { id: 'ruhig', title: 'Ruhige Puppenstube', text: 'Regie, keine Termine, seltene Überraschungen, alles gratis.', values: [
      ['kern', 'regie', true], ['kern', 'ausfluege', false], ['berufe', 'arbeit', 'aus'], ['kita', 'tage', 'aus'],
      ['geld', 'modus', 'aus'], ['besuch', 'besuch', 'aus'], ['freunde', 'kommen', 'aus'], ['grosseltern', 'besuche', false],
      ['eiswagen', 'kommt', 'selten'], ['feste', 'automatisch', false], ['besuch', 'pakete', 'selten']] },
    { id: 'alltag', title: 'Familienalltag', text: 'Zeit, Arbeit, Kita, sanftes Geld und gelegentlicher Besuch.', values: [
      ['kern', 'regie', false], ['kern', 'ausfluege', true], ['berufe', 'arbeit', 'werktags'], ['kita', 'tage', 'werktags'],
      ['geld', 'modus', 'sanft'], ['besuch', 'besuch', 'manchmal'], ['freunde', 'kommen', 'selten'], ['grosseltern', 'besuche', true],
      ['eiswagen', 'kommt', 'oft'], ['feste', 'automatisch', true], ['besuch', 'pakete', 'taeglich']] },
    { id: 'entdecken', title: 'Viel entdecken', text: 'Viele Besuche, Feste und Ausflüge, Möbel gratis.', values: [
      ['kern', 'regie', false], ['kern', 'ausfluege', true], ['berufe', 'arbeit', 'aus'], ['kita', 'tage', 'aus'],
      ['geld', 'modus', 'aus'], ['besuch', 'besuch', 'oft'], ['freunde', 'kommen', 'oft'], ['grosseltern', 'besuche', true],
      ['eiswagen', 'kommt', 'oft'], ['feste', 'automatisch', true], ['besuch', 'pakete', 'taeglich']] },
  ];
  const bekannteWerte = (p) => p.values.filter(([id, key, v]) => {
    const d = defs(id)[key];
    return !!d && (d.type === TOGGLE ? typeof v === 'boolean' : d.type === CHOICE && (d.choices || []).some((c) => c[0] === v));
  });
  function profile() {
    return PROFILE.map((p) => ({ id: p.id, title: p.title, text: p.text,
      aktiv: bekannteWerte(p).length > 0 && bekannteWerte(p).every(([id, key, v]) => setting(id, key) === v) }));
  }
  function preset(id) {
    const p = PROFILE.find((x) => x.id === id);
    if (!p) return null;
    armed = null;
    for (const [pack, key, v] of bekannteWerte(p)) set(pack, key, v);
    return p.title + ' eingestellt. Spiele und alle Inhalte bleiben erhalten.';
  }

  /** Abgeschaltete Packs (Ids): PS.Settings.disabled() (Gerätespeicher, Spur B) */
  function disabled() {
    return PS.Settings && PS.Settings.disabled ? PS.Settings.disabled() : [];
  }

  /**
   * Pack an- oder abschalten (nur canDisable). Wirkt nach dem nächsten Start.
   * @returns {string|null} Rückmeldung oder null (nicht abschaltbar)
   */
  function setPack(id, on) {
    const def = PS.Packs.def(id);
    if (!def || !def.canDisable || PS.Packs.isCore(id)) return null;
    if (!PS.Settings.setEnabled(id, !!on)) return null;
    return (def.title || id) + (on ? ' wird' : ' wird nicht') + ' beim nächsten Start geladen.';
  }

  // „wie draußen“: S.seasonOffset so wählen, dass die Jahreszeit zum Gerätedatum passt (Kalender rechnet es aus)
  function applySeason(S, date) {
    if (setting('kern', 'jahreszeiten') !== 'draussen' || !PS.Cal || !PS.Cal.seasonOffsetFor) return false;
    S.seasonOffset = PS.Cal.seasonOffsetFor(S, (date || new Date()).getMonth());
    return true;
  }

  // Einträge des Kerns
  function fsSupported() {
    if (!hasDom()) return false;
    const d = document;
    return !!(d.fullscreenEnabled || d.webkitFullscreenEnabled);
  }
  function fullscreen() {
    if (!fsSupported()) return '';
    const d = document, el = d.documentElement;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    } catch (e) { return 'Vollbild geht in diesem Browser nicht.'; }
    return '';
  }

  // „Möbel zurück an ihren Platz“: Platzierungen aller aktiven Packs (PS.R.placements)
  function aufraeumen(S) {
    const places = {};
    for (const pl of PS.R.placements) if (pl.id && pl.type && pl.loc) places[pl.id] = pl;
    let n = 0;
    for (const o of S.objects) {
      const f = places[o.id];
      if (!f) continue;
      PS.Sim.Cmd.pickObj(S, o, true);
      o.held = false;
      o.home = null;
      o.level = f.level;
      o.x = f.x;
      o.fallY = null;
      if (f.loc && o.loc !== undefined) o.loc = f.loc;
      n++;
    }
    // ohne aktives Spiel (Startbildschirm zeigt nur das Starthaus) wird nichts angelegt
    if (PS.Save && !(PS.Spiele && PS.Spiele.isReady && PS.Spiele.isReady() && !PS.Spiele.activeId())) PS.Save.store(S);
    return n ? 'Alle Möbel stehen wieder an ihrem Platz.' : 'Es gibt nichts aufzuräumen.';
  }

  // „Kram in die Spielzeugkiste“: Kiste (alles Kram), Reste weg, lose Postkarten ins Album
  function kramWeg(S) {
    if (!S) return 'Es liegt nichts herum.';
    const r = PS.Kiste.tidy(S, 'eltern');
    const post = PS.Packs && typeof PS.Packs.api === 'function' ? PS.Packs.api('post') : null;
    let karten = 0;
    if (post && typeof post.aufraeumen === 'function') {
      try { karten = post.aufraeumen(S, { alle: true }) | 0; } catch (err) { PS.Packs.fail('post', err, 'aufraeumen'); }
    }
    const teile = [];
    if (r.kiste) teile.push((r.kiste === 1 ? '1 Ding' : r.kiste + ' Dinge') + ' in die Spielzeugkiste geräumt');
    if (karten) teile.push((karten === 1 ? '1 Postkarte' : karten + ' Postkarten') + ' ins Album gelegt');
    if (!teile.length) return r.weg ? 'Jetzt liegt nichts mehr herum.' : 'Es liegt nichts herum.';
    return teile.join(', ') + '.';
  }

  const CORE_ITEMS = [
    { id: 'kern:weiter', order: -1, primary: true, run() { close(); return ''; },
      get label() { return PS.Titel && PS.Titel.isOpen() ? 'Zurück zum Startbildschirm' : gruendet() ? 'Zurück zur neuen Familie' : 'Weiterspielen'; } },
    { id: 'kern:aufraeumen', label: 'Möbel zurück an ihren Platz', order: 10, run: aufraeumen },
    // Spielzeugkiste (plan/07 §1.3 Nr. 4): räumt sofort alles Kram ein (52-kiste.js), lose Postkarten kommen ins
    // Album (weich über post.aufraeumen mit alle: true); die Antwort sagt, was diesmal geräumt wurde
    { id: 'kern:kiste', label: 'Kram in die Spielzeugkiste', order: 11, when: () => !!PS.Kiste, run: kramWeg },
    { id: 'kern:spielweise', order: 30, when: () => !!PS.Haushalt && !!PS.state && !entwurf() && !gruendet(),
      get label() { return PS.Haushalt.erweitert(PS.state) ? 'Lebensgeschichte → Puppenstube' : 'Puppenstube → Lebensgeschichte'; },
      confirm: 'Spielweise wechseln? Figuren, Haus und Beziehungen bleiben erhalten. Noch einmal tippen.',
      run(S) {
        const m = PS.Haushalt.erweitert(S) ? 'puppenstube' : 'lebensgeschichte';
        PS.Haushalt.setModus(S, m);
        if (PS.Save) PS.Save.store(S);
        return m === 'puppenstube' ? 'Puppenstube: einfach spielen.' : 'Lebensgeschichte: Beziehungen und eigene Lebenswege entdecken.';
      } },
    { id: 'kern:vollbild', label: 'Vollbild an/aus', order: 40, run: fullscreen, when: fsSupported },
  ];   // Neues Spiel, Sichern und Laden stehen im Abschnitt „Spiele“

  // Abschnitt „Spiele“ (plan/05 §3) über PS.Spiele (§4.5); Papierkorb, ältere Stände, Speicherstatus holt refresh().
  // Knopf = { a: 'aktion|spielId|gen', label, primary?, danger?, armed, off? }; spiel(a) führt ihn aus, ASK nach 2 Tipps.
  const sp = { trash: [], gens: [], gensId: null, edit: null, st: {} };
  const ASK = { loeschen: 'Wirklich löschen? Noch einmal tippen', weg: 'Endgültig löschen? Noch einmal tippen',
    stand: 'Diesen Stand wiederherstellen? Noch einmal tippen' };
  // Rückmeldung nach dem ersten Tipp (die Frage selbst steht im Knopf)
  const HINT = { loeschen: 'Es kommt 30 Tage in den Papierkorb und lässt sich von dort zurückholen.',
    weg: 'Danach lässt es sich nicht mehr zurückholen.', stand: 'Der jetzige Stand bleibt als älterer Stand erhalten.' };
  const BACKEND = { idb: 'Browser-Datenbank', ls: 'einfacher Browser-Speicher (wenig Platz)', mem: 'keiner (Test)' };
  const MAX = () => (PS.LIMITS && PS.LIMITS.spiele) || 6;
  const gruendet = () => !!(PS.Spiele && PS.Spiele.gruendet && PS.Spiele.gruendet());
  const VOLL = () => 'Mehr als ' + MAX() + ' Spiele gehen nicht. ' + (gruendet()
    ? 'Ein Platz ist für die Familie frei gehalten, die gerade gegründet wird.' : 'Erst ein Spiel löschen.');
  const zahl = (n, eins, mehr) => (n === 1 ? eins : n + ' ' + mehr);
  const then = (v, f) => Promise.resolve(v).then(f);
  const daysAgo = (t) => Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5);
  const tage = (t) => { const n = daysAgo(t); return n < 1 ? 'heute' : n === 1 ? 'gestern' : 'vor ' + n + ' Tagen'; };
  function wann(t) {
    if (!t) return 'noch nie';
    const d = new Date(t), n = daysAgo(t);
    return (n > 1 ? d.toLocaleDateString('de-DE') : tage(t)) + ', ' + d.toTimeString().slice(0, 5) + ' Uhr';
  }
  const gr = (n) => (n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : (n / 1e6).toFixed(1) + ' MB').replace('.', ',');
  const nameOf = (id) => '„' + ((PS.Spiele.list().concat(sp.trash).find((g) => g.id === id) || {}).name || '?') + '“';

  function spieleModel() {
    const P = PS.Spiele;
    if (!P) return null;
    const btn = (a, label, x) => {
      const on = armed === 'sp:' + a;
      return Object.assign({ a, label: on ? ASK[a.split('|')[0]] : label, armed: on }, x);
    };
    const akt = P.activeId(), st = sp.st, ex = P.lastExport(), h = P.health ? P.health() : {}, A = PS.Spielauswahl, grd = gruendet();
    const lauf = (g) => (g.id !== akt ? '' : grd ? 'Zuletzt gespielt (gerade wird eine neue Familie gegründet; Spielen bricht das ab) · '
      : 'Läuft gerade (löschen erst, wenn ein anderes läuft) · ');
    return {
      // ganz kaputt (unbrauchbar): nur Ältere Stände und Löschen; das laufende lässt sich nicht löschen (Knopf aus)
      games: P.list().map((g) => ({ id: g.id, name: g.name, bild: g.bild || null, aktiv: g.id === akt,
        farbe: A && A.farbe ? A.farbe(g) : null,
        edit: sp.edit === g.id, text: lauf(g) +
          (g.unbrauchbar ? 'Kein brauchbarer Stand mehr. Es belegt einen Platz, Löschen gibt ihn frei · ' : '') +
          'Spieltag ' + g.tag + ' · ' + zahl(g.anzahl, 'eine Figur', 'Figuren') + ' · zuletzt gespielt ' + wann(g.gespielt),
        buttons: (g.unbrauchbar ? [] : [btn('spielen|' + g.id, g.id === akt && !grd ? 'Weiterspielen' : 'Spielen', { primary: true }),
          btn('name|' + g.id, 'Umbenennen'), btn('kopie|' + g.id, 'Kopieren')]).concat([btn('staende|' + g.id, 'Ältere Stände'),
          btn('loeschen|' + g.id, 'Löschen', g.id === akt ? { danger: true, off: 'läuft' } : { danger: true })]),
        gens: sp.gensId !== g.id ? null : sp.gens.filter((s) => s.gen !== 'jetzt').map((s) => ({ gen: s.gen,
          bild: s.bild || null, text: wann(s.t) + ' · Spieltag ' + s.tag,
          buttons: [btn('stand|' + g.id + '|' + s.gen, 'Wiederherstellen')] })) })),
      neu: btn('neu', 'Neues Spiel', grd ? { off: 'Gerade wird schon eine neue Familie gegründet.' } : P.canCreate() ? null : { off: VOLL() }),
      trash: sp.trash.map((g) => ({ id: g.id, name: g.name, text: 'gelöscht ' + wann(g.geloescht) +
        ', nach 30 Tagen ist es ganz weg', buttons: [btn('holen|' + g.id, 'Zurückholen'),
        btn('weg|' + g.id, 'Endgültig löschen', { danger: true })] })),
      datei: [btn('export', 'Alle Spiele als Datei sichern'), btn('import', 'Aus Datei laden')],
      status: ['Dauerhaft gespeichert: ' + (st.persisted ? 'ja' : (st.persisted === false ? 'nein' : 'unbekannt') +
        '. Für sicheres Speichern die Puppenstube zum Home-Bildschirm hinzufügen.'),
      'Belegt: ' + (st.est ? gr(st.est.usage) + ' von ' + gr(st.est.quota) : 'unbekannt') + ' · Speicher: ' +
        (BACKEND[P.backend()] || P.backend()), 'Letzte Sicherung als Datei: ' + (ex ? tage(ex) : 'noch nie')],
      erinnern: !ex || daysAgo(ex) > 14 ? 'Tipp: Ab und zu alle Spiele als Datei sichern und woanders aufheben.' : null,
      warnung: [h.ok === false ? 'Speichern klappt gerade nicht (seit ' + wann(h.seit) + '), wahrscheinlich ist der Speicher voll. ' +
        'Bitte alle Spiele als Datei sichern und nicht mehr gebrauchte Spiele löschen.' : null,
      h.blockiert ? 'Dieses Spiel ist noch in einem anderen Fenster offen. Hier wird erst wieder gespeichert, wenn das andere zu ist.' : null]
        .filter(Boolean),
    };
  }

  // Papierkorb, ältere Stände und Speicherstatus nachladen, dann neu zeichnen (falls offen)
  function refresh() {
    const P = PS.Spiele;
    if (!P) return Promise.resolve();
    const get = (f) => Promise.resolve().then(f).catch(() => null);
    return Promise.all([get(() => P.trash()), get(() => P.persisted()), get(() => P.estimate()),
      sp.gensId && get(() => P.generations(sp.gensId))]).then((r) => {
      sp.trash = r[0] || [];
      sp.st = { persisted: r[1], est: r[2] };
      sp.gens = r[3] || [];
      if (isOpen()) render();
    });
  }

  /** Knopf im Abschnitt „Spiele“ ausführen; text = neuer Name. @returns {Promise<string|null>} null = unbekannt */
  function spiel(a, text) {
    const P = PS.Spiele;
    if (!P) return Promise.resolve(null);
    const [k, id, gen] = String(a).split('|'), n = id ? nameOf(id) : '', voll = !P.canCreate();
    infoAt = 'spiele:' + (id || k);
    if (ASK[k] && armed !== 'sp:' + a) {
      armed = k === 'loeschen' && id === P.activeId() ? null : 'sp:' + a;
      return Promise.resolve(armed ? HINT[k] : 'Das laufende Spiel lässt sich nicht löschen. Erst ein anderes spielen.');
    }
    armed = null;
    const run = {
      spielen: () => (id === P.activeId() && !gruendet() ? '' : then(P.play(id), (S) => (S ? '' : 'Von diesem Spiel gibt es keinen brauchbaren Stand mehr.'))),
      name() { sp.edit = sp.edit === id ? null : id; },
      nennen() {
        const t = String(text || '').trim().slice(0, 40);
        return t ? then(P.rename(id, t), () => { sp.edit = null; return 'Umbenannt in „' + t + '“.'; }) : 'Bitte einen Namen eingeben.';
      },
      kopie: () => (voll ? VOLL() : then(P.duplicate(id), (c) => 'Kopie angelegt: ' + nameOf(c) + '.')),
      loeschen: () => then(P.remove(id), () => n + ' liegt jetzt 30 Tage im Papierkorb.'),
      staende() { sp.gensId = sp.gensId === id ? null : id; },
      stand: () => then(P.restore(id, gen), (S) => {
        if (S && id === P.activeId()) P.adopt(S);
        return 'Wiederhergestellt. Der Stand davor steht jetzt auch bei den älteren Ständen.';
      }),
      neu: () => (gruendet() ? 'Gerade wird schon eine neue Familie gegründet.' : voll ? VOLL() : neuesSpiel()),
      holen: () => (voll ? VOLL() : then(P.restoreTrash(id), () => n + ' ist wieder da.')),
      weg: () => then(P.purge(id), () => n + ' ist endgültig gelöscht.'),
      export: () => then(P.exportAll(), (t) => {
        const d = new Date(), f = 'puppenstube-spiele-' + new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) + '.json';
        if (!PS.Eltern.saveFile(f, t)) return 'Sichern geht nur im Browser.';
        P.markExported();
        return 'Sicherung übergeben: ' + f + '. Bitte nachsehen, ob sie bei den Downloads bzw. in „Dateien“ angekommen ist.';
      }),
      import: () => (hasDom() ? pickFile() : 'Laden geht nur im Browser.'),
    }[k];
    if (!run) return Promise.resolve(null);
    return then(null, run).then((r) => {
      // Spielen vom Startbildschirm aus: Menü zu, das Spiel dahinter startet (Kamera fährt ins Haus)
      if (k === 'spielen' && !r) { close(); if (PS.Titel && PS.Titel.isOpen()) PS.Titel.weiter(); }
      return typeof r === 'string' ? r : '';
    },
      (e) => 'Das hat nicht geklappt: ' + ((e && e.message) || e)).then((r) => refresh().then(() => r));
  }

  // Neues Spiel = Neue Familie (plan/06 §3): mit dem Familienbuch Menü zu und gründen (Abbruch öffnet es wieder), ist das
  // Pack aus, wie hd-3 ein neues Spiel mit Startfamilie (das Menü bleibt offen und meldet es)
  function neuesSpiel() {
    const T = PS.Titel;
    if (T && T.kannGruenden()) { close(); T.gruenden({ von: 'eltern' }); return ''; }
    return then(T ? T.gruenden({ von: 'eltern' }) : PS.Spiele.playNew(), (S) => (S ? 'Neues Spiel angelegt, es läuft jetzt.' : 'Das hat nicht geklappt.'));
  }

  /** Dateiinhalt (alter Einzelstand oder Sammlung) als neue Spiele anlegen. @returns {Promise<string>} Rückmeldung */
  function importText(text) {
    const P = PS.Spiele;
    infoAt = 'spiele:import';
    return then(null, () => P.importText(text)).then((r) => {
      // voll: Namen der Spiele, die nicht passten (ohne Liste wie früher: abgelehnt bei vollem Platz = passte nicht)
      const neu = r.neu || [], voll = r.voll || (P.canCreate() ? [] : Array(r.abgelehnt || 0).fill(null));
      const ab = (r.abgelehnt || 0) - voll.length, dd = r.doppelt || 0, q = (n) => '„' + n + '“';
      return (neu.length ? zahl(neu.length, 'Ein Spiel', 'Spiele') + ' aus der Datei angelegt: ' + neu.map(nameOf).join(', ') +
        '.' : 'Aus der Datei wurde kein Spiel angelegt.') +
        (dd ? ' ' + zahl(dd, 'Ein Spiel war', 'Spiele waren') + ' schon da und wurde' + (dd > 1 ? 'n' : '') + ' übersprungen.' : '') +
        (ab > 0 ? ' ' + zahl(ab, 'Ein Spiel war', 'Spiele waren') + ' unbrauchbar.' : '') +
        (!voll.length ? '' : ' ' + zahl(voll.length, 'Ein Spiel passte', 'Spiele passten') + ' nicht mehr hinein (höchstens ' + MAX() +
          ')' + (voll[0] ? ': ' + voll.map(q).join(', ') : '') + '. Erst Spiele löschen, dann noch einmal laden (schon geladene werden übersprungen).');
    }, (e) => 'Die Datei ließ sich nicht laden: ' + ((e && e.message) || e)).then((r) => refresh().then(() => r));
  }

  let fileInput = null;
  function pickFile() {
    if (!fileInput) {
      fileInput = el('input', null, null, null, document.body);
      fileInput.type = 'file';
      fileInput.accept = '.json,application/json';
      fileInput.hidden = true;
      fileInput.addEventListener('change', () => {
        const f = fileInput.files && fileInput.files[0], rd = new FileReader();
        if (!f) return;
        rd.onload = () => { fileInput.value = ''; importText(String(rd.result)).then(show); };
        rd.readAsText(f);
      });
    }
    fileInput.click();
  }

  // Text als Datei in die Downloads (PS.Save.download). @returns {boolean} ob es ging (ohne DOM nicht)
  function saveFile(name, text) {
    return hasDom() && !!(PS.Save && PS.Save.download && PS.Save.download(name, text));
  }

  // Reihenfolge der Abschnitte: kern, dann die Packs in Aktivierungsreihenfolge
  function packOrder() {
    const act = PS.Packs.active ? PS.Packs.active() : [];
    return ['kern'].concat(act.filter((id) => id !== 'kern'));
  }
  function packTitle(id) {
    if (id === 'kern') return 'Allgemein';
    const def = PS.Packs.def(id);
    return (def && def.title) || id;
  }
  const twoTaps = (e) => !!e.danger || (typeof e.confirm === 'string' && e.confirm.length > 0);

  // Einträge nach Abschnitt (Pack), darin gefährliche zuletzt, sonst nach order
  // PS.state ist nur ein Entwurf (Starthaus ohne Spiel, Familie gründen): Spielhilfen wirkten auf ein ungespeichertes Haus
  const entwurf = () => !!(PS.Spiele && PS.Spiele.istEntwurf && PS.state && PS.Spiele.istEntwurf(PS.state));
  const SPIELHILFE = { 'kern:aufraeumen': true, 'kern:kiste': true };   // Kiste: räumte das ungespeicherte Haus auf
  function items() {
    const out = [], ohne = entwurf();
    for (const it of CORE_ITEMS) if ((!it.when || it.when()) && !(ohne && SPIELHILFE[it.id])) out.push({ e: it, owner: null, pack: 'kern' });
    for (const it of ohne ? [] : PS.R.ui.parentMenu || []) {
      const owner = PS.Packs.owner('parentMenu', it.id);
      out.push({ e: it, owner, pack: owner || 'kern' });
    }
    const rank = {};
    packOrder().forEach((id, i) => { rank[id] = i; });
    const r = (x) => (rank[x.pack] != null ? rank[x.pack] : 1e6);
    return out.map((x, i) => Object.assign(x, { i })).sort((a, b) => r(a) - r(b) ||
      (a.pack === 'kern' ? 0 : (twoTaps(a.e) ? 1 : 0) - (twoTaps(b.e) ? 1 : 0)) ||
      (a.e.order || 0) - (b.e.order || 0) || a.i - b.i);
  }

  /**
   * Eintrag ausführen. Gefährliches (danger) oder mit confirm beim ersten Tipp nur scharf machen.
   * @returns {string|null} Rückmeldung ('' = keine), null = unbekannt
   */
  function act(id) {
    const it = items().find((x) => x.e.id === id);
    if (!it) return null;
    infoAt = it.pack;
    if (twoTaps(it.e) && armed !== id) { armed = id; return it.e.confirm || CONFIRM; }
    armed = null;
    const S = PS.state;
    if (!it.owner) return String(it.e.run(S) || '');
    if (PS.Packs.blocked(it.owner)) return 'Dieser Teil ist gerade abgeschaltet (Fehler).';
    try {
      const r = it.e.run(S);
      return typeof r === 'string' ? r : 'Erledigt.';
    } catch (err) {
      PS.Packs.fail(it.owner, err, 'ui.parentMenu.' + id);
      return 'Das hat nicht geklappt.';
    }
  }

  // Modell (für DOM und Tests)
  function infoLine() {
    const list = PS.Packs.list();
    const on = list.filter((p) => p.active).map((p) => p.id + ' ' + p.version + (p.quarantined ? ' (Quarantäne)' : ''));
    const off = list.filter((p) => !p.active).map((p) => p.id + (p.error ? ': ' + p.error : ''));
    let s = 'Puppenstube ' + PS.VERSION + ' · Inhalte: ' + on.join(', ');
    if (off.length) s += ' · aus: ' + off.join('; ');
    const errs = PS.Packs.errors();
    if (errs.length) s += ' · Fehler: ' + errs.slice(-3).map((e) => (e.id || '?') + ' ' + e.msg).join('; ');
    // Ablage voll (02 §4.10): nur noch Auszüge möglich; Gäste werden verdrängt
    if (PS.state && PS.Life && PS.Life.awayFull && PS.Life.awayFull(PS.state)) s += ' · Ablage voll: nur Auszüge';
    return s;
  }

  /**
   * Das Menü als Daten: { items, settings, sections, packs, info }.
   *   items:    [{ id, label, danger, primary, armed, pack, packTitle }]  (nach Abschnitt geordnet)
   *   settings: [{ pack, packTitle, key, label, type, choices, value }]
   *   sections: [{ pack, title, items, settings }]  kern zuerst („Allgemein“), dann je Pack mit Einträgen/Einstellungen
   *   spiele:   null ohne PS.Spiele, sonst { games: [{ id, name, bild, farbe, aktiv, edit, text, buttons, gens }], neu,
   *             trash: [{ id, name, text, buttons }], datei, status: [Zeilen], erinnern, warnung: [Zeilen, rot] }
   *   packs:    [{ id, title, version, on, active, quarantined? }]  (nur canDisable; quarantined: Fehler, ruht)
   */
  function model() {
    const its = items().map((x) => ({ id: x.e.id, label: armed === x.e.id ? x.e.confirm || CONFIRM : x.e.label,
      danger: !!x.e.danger, primary: !!x.e.primary, armed: armed === x.e.id, pack: x.pack, packTitle: packTitle(x.pack) }));
    const sets = [];
    const packIds = packOrder();
    for (const id of packIds) {
      const d = defs(id);
      for (const key of Object.keys(d)) {
        if (key === OFF_KEY) continue;
        if (SCHLOSS(id, key) && (!PS.state || entwurf())) continue;   // ohne Spiel (Startbildschirm, Gründen) kein Schloss
        const s = d[key];
        if (!s || typeof s.label !== 'string' || (s.type !== TOGGLE && s.type !== CHOICE)) continue;
        const def = PS.Packs.def(id);
        sets.push({ pack: id, packTitle: (def && def.title) || id, key, label: s.label, type: s.type,
          choices: s.choices || null, value: setting(id, key) });
      }
    }
    const sections = [];
    const byPack = {};
    const sec = (id) => byPack[id] || (byPack[id] = { pack: id, title: packTitle(id), items: [], settings: [] });
    sec('kern');
    for (const it of its) sec(it.pack).items.push(it);
    for (const st of sets) sec(st.pack).settings.push(st);
    for (const id of packIds) if (byPack[id] && (id === 'kern' || byPack[id].items.length || byPack[id].settings.length)) sections.push(byPack[id]);
    for (const id of Object.keys(byPack)) if (sections.indexOf(byPack[id]) < 0 && (byPack[id].items.length || byPack[id].settings.length)) sections.push(byPack[id]);
    const off = disabled();
    const packs = PS.Packs.list().filter((p) => { const d = PS.Packs.def(p.id); return d && d.canDisable && !p.core; })
      .map((p) => Object.assign({ id: p.id, title: p.title, version: p.version, on: off.indexOf(p.id) < 0, active: p.active },
        p.quarantined ? { quarantined: true } : null));
    return { items: its, settings: sets, sections, spiele: spieleModel(), packs, info: infoLine() };
  }

  // Themen statt 54 flacher Pack-Abschnitte. Neues/zusätzliches Pack landet automatisch in „Weitere Inhalte“.
  const THEMEN = [
    ['allgemein', 'Spielweise & Zeit', 'kern uhr geld'],
    ['komfort', 'Ton, Grafik & Komfort', 'musik-ruhig natur'],
    ['familie', 'Familie, Gefühle & Besuch', 'familien-editor wachsen kleinkind gefuehle miteinander charakter freunde grosseltern besuch berufe kita nachbarn post album traeume schnupfen'],
    ['zuhause', 'Haus, Garten & Einrichten', 'grundhaus katze einrichten wohnstile ausbau kochen haushalt haustiere garten wetter krabbeltiere baumhaus'],
    ['spielen', 'Spielen, Basteln & Feste', 'musik verkleiden basteln wasserspass sternenhimmel kegeln zauber spielzeug sport party feste buehne eiswagen'],
    ['ausflug', 'Reisen & Ausflugsziele', 'ausflug wald fahrzeuge spielplatz stadt strand bauernhof zoo jahrmarkt buecherei schwimmbad baustelle bahnhof schloss freizeitorte'],
    ['weitere', 'Weitere Inhalte', ''],
  ];
  const THEMA_VON = {};
  for (const [id, , ids] of THEMEN) for (const p of ids.split(' ').filter(Boolean)) THEMA_VON[p] = id;
  const normal = (s) => String(s || '').toLocaleLowerCase('de-DE').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
  function themen(m, q) {
    const groups = THEMEN.map(([id, title]) => ({ id, title, sections: [], packs: [] }));
    const find = (p) => groups.find((g) => g.id === (THEMA_VON[p] || 'weitere'));
    const terms = normal(q).trim().split(/\s+/).filter(Boolean);
    const match = (...values) => terms.every((t) => normal(values.join(' ')).includes(t));
    const einordnen = (sec, g) => {
      const all = match(g.title, sec.title, sec.pack);
      const its = sec.items.filter((it) => !it.primary && it.pack !== 'kern' && (all || match(it.label, sec.title, sec.pack)));
      const sets = sec.settings.filter((s) => all || match(sec.title, s.label, sec.pack, s.key, (s.choices || []).map((c) => c[1]).join(' ')));
      if (its.length || sets.length) g.sections.push(Object.assign({}, sec, { items: its, settings: sets }));
    };
    for (const sec of m.sections) {
      if (sec.pack !== 'kern') { einordnen(sec, find(sec.pack)); continue; }
      const komfort = (s) => /^(ton|sparmodus|reduziert|bewegung|kontrast|lautstaerke|ruhi|beschriftung)/i.test(s.key);
      einordnen(Object.assign({}, sec, { settings: sec.settings.filter((s) => !komfort(s)) }), find('kern'));
      einordnen(Object.assign({}, sec, { settings: sec.settings.filter(komfort) }), groups.find((g) => g.id === 'komfort'));
    }
    for (const p of m.packs) {
      const g = find(p.id);
      if (match(g.title, p.title, p.id, 'Inhalte')) g.packs.push(p);
    }
    return groups.filter((g) => g.sections.length || g.packs.length);
  }

  // DOM (nur im Browser)
  // Element mit Klasse, Text und data-Feldern
  function el(tag, cls, text, data, parent) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    for (const k in data || {}) e.dataset[k] = data[k];
    if (tag === 'button') e.type = 'button';
    if (parent) parent.appendChild(e);
    return e;
  }
  function check(parent, label, on, data) {
    const lab = el('label', 'schalter', null, null, parent);
    const cb = el('input', null, null, data, lab);
    cb.type = 'checkbox';
    cb.checked = !!on;
    el('span', null, label, null, lab);
  }

  let infoText = '';
  function info(text) {
    infoText = text || '';
    const e = hasDom() ? document.getElementById('eltern-info') : null;
    if (e) e.textContent = infoText;
    // Außerhalb der scrollbaren Liste: Rückmeldung bleibt sichtbar, ohne den gerade benutzten Schalter zu verschieben.
  }
  const show = (r) => { if (isOpen()) { render(); info(r); } };

  // Abschnitt „Spiele“: Zeile = Bild (falls g.bild da ist, auch null), Name, Text, Knöpfe (darunter oder daneben)
  function knoepfe(p, list) {
    const k = el('div', 'k', null, null, p);
    for (const b of list) {
      el('button', (b.primary ? 'zu' : b.danger ? 'gefahr' : '') + (b.armed ? ' scharf' : ''), b.label, { spiel: b.a }, k)
        .disabled = !!b.off;
    }
  }
  function zeile(card, g, cls, innen) {
    const box = el('div', cls, null, null, card);
    if ('bild' in g) {
      const i = el('img', null, null, null, box);
      i.alt = '';
      if (g.bild) i.src = g.bild;
      if (g.farbe) i.style.borderColor = g.farbe;   // Farbe wie das Band auf der Karte des Kindes
    }
    const t = el('div', null, null, null, box);
    if (g.name) el('b', null, g.name, null, t);
    el('div', null, g.text, null, t);
    knoepfe(innen ? t : card, g.buttons);
  }
  function renderSpiele(card, m, infoHere) {
    for (const g of m.games) {
      zeile(card, g, g.aktiv ? 'spiel an' : 'spiel');
      if (g.edit) {
        const r = el('div', 'k', null, null, card);
        Object.assign(el('input', null, null, { name: g.id }, r), { value: g.name, maxLength: 40 });
        el('button', 'zu', 'Name speichern', { spiel: 'nennen|' + g.id }, r);
      }
      if (g.gens && !g.gens.length) el('p', 'stand', 'Noch keine älteren Stände. Sie entstehen beim Spielen.', null, card);
      for (const s of g.gens || []) zeile(card, s, 'spiel stand', true);
      infoHere('spiele:' + g.id);
    }
    knoepfe(card, [m.neu]);
    if (m.neu.off) el('p', null, m.neu.off, null, card);
    infoHere('spiele:neu');
    el('h4', null, 'Papierkorb', null, card);
    if (!m.trash.length) el('p', 'z', 'Leer.', null, card);
    for (const g of m.trash) { zeile(card, g, 'spiel'); infoHere('spiele:' + g.id); }
    el('h4', null, 'Sicherung und Speicher', null, card);
    knoepfe(card, m.datei);
    infoHere('spiele:export');
    infoHere('spiele:import');
    for (const z of m.status) el('p', 'z', z, null, card);
    if (m.erinnern) el('p', 'gefahr', m.erinnern, null, card);
    if (!infoAt.indexOf('spiele:')) infoHere(infoAt);
  }

  function render() {
    const r = root();
    if (!r) return;
    let card = r.querySelector('.karte');
    if (!card) {
      card = el('div', 'karte', null, null, r);
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-label', 'Eltern-Menü');
      card.setAttribute('aria-modal', 'true');
    }
    const m = model();
    let inhalt = card.querySelector('.eltern-inhalt');
    const oldScroll = inhalt ? inhalt.scrollTop : 0;
    const focus = document.activeElement, wasSuche = focus && focus.dataset && focus.dataset.suche != null;
    const wasName = focus && focus.dataset && focus.dataset.name;
    const selection = wasSuche || wasName ? [focus.selectionStart, focus.selectionEnd] : null;
    const nameText = wasName ? focus.value : null;
    let kopf = card.querySelector('.eltern-kopf'), input = card.querySelector('.eltern-suche'), status = card.querySelector('#eltern-info');
    if (!kopf || !input || !inhalt || !status) {
      card.textContent = '';
      kopf = el('div', 'eltern-kopf', null, null, card);
      input = el('input', 'eltern-suche', null, { suche: '1' }, card);
      Object.assign(input, { type: 'search', placeholder: 'Einstellung oder Inhalt suchen …', maxLength: 100 });
      input.setAttribute('aria-label', 'Einstellungen und Inhalte suchen');
      inhalt = el('div', 'eltern-inhalt', null, null, card);
      status = el('div', null, infoText, null, card);
      status.id = 'eltern-info';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
    }
    kopf.textContent = '';
    inhalt.textContent = '';
    el('h2', null, 'Eltern-Menü', null, kopf);
    const weiter = m.items.find((i) => i.primary);
    if (weiter) el('button', 'zu', weiter.label, { act: weiter.id }, kopf);
    // Suchfeld bleibt im DOM – dadurch bleibt auf Tablets die Bildschirmtastatur beim Tippen geöffnet.
    if (input.value !== suche) input.value = suche;
    const query = normal(suche).trim();
    const matches = (s) => query.split(/\s+/).every((t) => normal(s).includes(t));
    const button = (p, it) => el('button', it.danger ? 'gefahr' : null, it.label, { act: it.id }, p);
    const row = (p, s) => {
      const z = el('div', 'zeile', null, null, p);
      if (s.type === TOGGLE) { check(z, s.label, s.value, { set: s.pack + '|' + s.key }); return; }
      el('span', 'name', s.label, null, z);
      const grp = el('div', 'wahl', null, null, z);
      for (const c of s.choices || []) el('button', c[0] === s.value ? 'an' : null, c[1], { choice: s.pack + '|' + s.key, value: c[0] }, grp);
    };
    let n = 0;
    const abschnitt = (id, titel, zeichne) => {
      n++;
      const on = !!query || offen.has(id);
      const box = el('section', 'eltern-gruppe', null, null, inhalt);
      const b = el('button', 'eltern-gruppeknopf', (on ? '▾ ' : '▸ ') + titel, { expand: id }, box);
      b.setAttribute('aria-expanded', String(on));
      b.disabled = !!query;      // Suchtreffer bleiben aufgeklappt
      const innen = el('div', 'eltern-gruppeninhalt', null, null, box);
      innen.hidden = !on;
      zeichne(innen);
    };
    const schnell = m.items.filter((i) => i.pack === 'kern' && !i.primary && matches(i.label + ' schnellzugriff'));
    const p = profile().filter((p) => matches('Spielweise ' + p.title + ' ' + p.text));
    if (schnell.length || p.length) {
      n++;
      if (p.length) {
        el('h3', 'eltern-ueberschrift', 'Spielweise', null, inhalt);
        el('p', null, 'Ändert ausgewählte Einstellungen für dieses Gerät. Spiele und Pakete bleiben erhalten.', null, inhalt);
        const k = el('div', 'eltern-profile', null, null, inhalt);
        for (const pr of p) {
          const b = el('button', pr.aktiv ? 'an' : null, null, { preset: pr.id }, k);
          b.setAttribute('aria-pressed', String(pr.aktiv));
          el('b', null, pr.title + (pr.aktiv ? ' ✓' : ''), null, b);
          el('small', null, pr.text, null, b);
        }
      }
      if (schnell.length) {
        el('h3', 'eltern-ueberschrift', 'Schnellzugriff', null, inhalt);
        const k = el('div', 'k', null, null, inhalt);
        for (const it of schnell) button(k, it);
      }
    }
    if (m.spiele) for (const z of m.spiele.warnung || []) el('p', 'gefahr', z, null, inhalt);
    if (m.spiele && matches('Spiele Spielstand Speicher Dateisicherung export import laden umbenennen löschen Papierkorb ' + m.spiele.games.map((g) => g.name).join(' '))) {
      abschnitt('spiele', 'Spiele & Sicherung', (p) => renderSpiele(p, m.spiele, () => {}));
    }
    for (const g of themen(m, suche)) abschnitt(g.id, g.title, (p) => {
      for (const sec of g.sections) {
        if (sec.pack !== 'kern') el('h4', null, sec.title, null, p);
        for (const it of sec.items) button(p, it);
        for (const s of sec.settings) row(p, s);
      }
      if (g.packs.length) {
        el('h4', null, 'Inhalte an/aus', null, p);
        el('p', null, 'Wirkt ab dem nächsten Start. Daten bleiben im Spielstand.', null, p);
        for (const pk of g.packs) check(p, pk.title + (pk.quarantined ? ' (Fehler, ruht bis zum Neustart)' : pk.on !== pk.active ? ' (nach Neustart)' : ''), pk.on, { pack: pk.id });
      }
    });
    if (!query || matches('Über die Puppenstube unterstützen Ko-fi Spende Lizenz Quellcode GitHub')) abschnitt('ueber', 'Über die Puppenstube', (p) => {
      el('p', null, 'Die Puppenstube ist kostenlos, ohne Werbung, ohne Käufe und ohne Konto. Spielstände bleiben auf diesem Gerät.', null, p);
      el('p', null, 'Wer die Arbeit daran unterstützen möchte, kann das freiwillig auf Ko-fi tun (öffnet den Browser).', null, p);
      const a = el('a', 'kofi', 'Unterstützen auf Ko-fi ☕', null, p);
      Object.assign(a, { href: KOFI, target: '_blank', rel: 'noopener noreferrer' });
      const q = el('p', 'klein', 'Quellcode und Lizenz (PolyForm Noncommercial 1.0.0): ', null, p);
      const g = el('a', null, 'github.com/themoxl/puppenstube', null, q);
      Object.assign(g, { href: QUELLE, target: '_blank', rel: 'noopener noreferrer' });
    });
    if (!query || matches('Technische Informationen Version Fehler Inhalte')) abschnitt('technik', 'Technische Informationen', (p) => el('p', 'klein', m.info, null, p));
    if (!n) el('p', null, 'Keine passende Einstellung oder kein passender Inhalt gefunden.', null, inhalt);
    if (status.textContent !== infoText) status.textContent = infoText;
    inhalt.scrollTop = oldScroll;
    const wieder = wasSuche ? input : wasName ? card.querySelector('[data-name]') : null;
    if (wieder && (wasSuche || wieder.dataset.name === wasName)) {
      if (wasName) wieder.value = nameText;
      try { wieder.focus({ preventScroll: true }); if (selection) wieder.setSelectionRange(...selection); } catch (err) { /* älterer Browser */ }
    } else if (focus && focus.dataset) {
      // Auch Tastatur-Navigation bleibt beim Schalter oder der Gruppe, deren Zustand sich geändert hat.
      const keys = ['act', 'spiel', 'choice', 'value', 'set', 'pack', 'expand', 'preset'].filter((k) => focus.dataset[k] != null);
      if (keys.length && typeof card.querySelectorAll === 'function') {
        const neu = Array.from(card.querySelectorAll('button,input')).find((e) => keys.every((k) => e.dataset[k] === focus.dataset[k]));
        if (neu && !neu.disabled) try { neu.focus({ preventScroll: true }); } catch (err) { /* älterer Browser */ }
      }
    }
  }

  // Klick (Einträge, Auswahl) und Änderung (Schalter): ausführen, neu zeichnen, kurzer Satz
  function onInput(ev) {
    const t = ev.target, d = (t.closest && t.closest('[data-act],[data-choice],[data-set],[data-pack],[data-spiel],[data-expand],[data-preset]') || t).dataset || {};
    const change = ev.type !== 'click';
    let r;
    if (!change && d.expand) {
      if (offen.has(d.expand)) offen.delete(d.expand); else offen.add(d.expand);
      armed = null;
      render();
      return;
    }
    if (!change && d.preset) { r = preset(d.preset); render(); info(r); return; }
    if (!change && d.spiel) {
      const i = root().querySelector('[data-name]');
      spiel(d.spiel, i && i.value).then((x) => {
        show(x);
        const j = sp.edit && root().querySelector('[data-name]');
        if (j && !d.spiel.indexOf('name|')) j.focus();
      });
      return;
    }
    if (!change && d.act) { r = act(d.act); if (!isOpen()) return; }
    else if (!change && d.choice) { armed = null; infoAt = d.choice.split('|')[0]; r = set(infoAt, d.choice.split('|')[1], d.value); }
    else if (change && d.set) { armed = null; infoAt = d.set.split('|')[0]; r = set(infoAt, d.set.split('|')[1], t.checked); }
    else if (change && d.pack) { armed = null; r = setPack(d.pack, t.checked); }
    else return;
    render();
    info(r || '');
  }

  function init() {
    const r = root();
    if (!r || bound) return;
    bound = true;
    r.addEventListener('click', onInput);
    r.addEventListener('change', onInput);
    r.addEventListener('input', (ev) => {
      if (!ev.target.dataset || ev.target.dataset.suche == null) return;
      suche = ev.target.value.slice(0, 100);
      armed = null;
      render();
    });
    r.addEventListener('keydown', (ev) => {      // Umbenennen: Eingabetaste speichert
      if (ev.key === 'Escape') { close(); return; }
      const n = ev.target.dataset && ev.target.dataset.name;
      if (ev.key === 'Enter' && n) spiel('nennen|' + n, ev.target.value).then(show);
    });
    el('style', null, CSS, null, document.head || document.body);
  }

  function isOpen() { const r = root(); return !!r && !r.hidden; }
  function open() {
    const r = root();
    if (!r) return false;
    init();
    armed = null;
    infoAt = 'kern';
    infoText = '';
    suche = '';
    sp.edit = sp.gensId = null;
    render();
    r.hidden = false;
    const inhalt = r.querySelector('.eltern-inhalt');
    if (inhalt) inhalt.scrollTop = 0;
    refresh();
    return true;
  }
  function close() {
    armed = null;
    const r = root();
    if (r) r.hidden = true;
  }

  PS.Eltern = {
    CORE_SETTINGS, OFF_KEY,
    init, open, close, isOpen, model, act, set, setting, setPack, disabled, applySeason, fullscreen, render,
    spiel, refresh, importText, profile, preset, themen,
    /** Datei in die Downloads; Tests ersetzen es. @returns {boolean} */
    saveFile,
    /** Für Tests: zweiten Tipp vergessen */
    disarm() { armed = null; },
  };
})(globalThis.PS = globalThis.PS || {});
