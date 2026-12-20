// Pack „Miteinander“ – Miteinander-Rad & Herzen (01 §3 Block 4, Welle 1a).
//
// Tut: Zwei Figuren zusammenbringen (eine Figur auf eine andere oder auf ein Tier ziehen) öffnet das
//      Miteinander-Rad: bis zu 6 runde Bildknöpfe um den Kopf des Ziels (03 §5.14). Tippen auf einen Knopf
//      startet die Handlung, Tippen daneben schließt. Grundaktionen: umarmen, abklatschen, Witz erzählen,
//      kitzeln, spielen (Fangen), tanzen, vorlesen, Huckepack, trösten, necken (nur Eigenschaft „frech“),
//      versöhnen (immer nach dem Necken). Für Tiere: streicheln und spielen. Babys bekommen die Einträge von
//      `wachsen` (sonst sanftes Umarmen). Herzen 0–5 kommen aus PS.Life.rel (20 Punkte je Herz) und sinken
//      nie. Beim Auswählen einer Figur schweben 2 s lang die Herzreihen über den anderen; ein neues Herz hüpft
//      auf, bei 5 Herzen funkeln beide als beste Freunde. Figuren wählen dieselben Aktionen auch von selbst
//      (Elternschalter), Necken endet immer mit Versöhnen.
// Bietet:
//   - UI-Modus 'miteinander:rad'; Render-Schicht 'miteinander:herzen' (Herzreihen).
//   - Aktionen miteinander:<art> mit `ring` (KW9); andere Packs hängen eigene ring-Einträge an.
//   - Ereignisse 'miteinander:zusammen' { S, a, b, art } nach jeder fertigen Handlung,
//     'miteinander:besteFreunde' { S, a, b } beim 5. Herz (z. B. für das Gemeinschaftsfoto in `album`).
//   - API (PS.Packs.api('miteinander')): herzen, eintraege, radOeffnen, radSchliessen, radOffen, waehlen,
//     starten, besteFreunde, zeigeHerzen, geneckt.
// Nutzt: charDropped/petDropped (übernehmbar, KW2), charSelected, relChanged, charPickedUp, charRemoved,
//   charAway, viewChanged, stateNew/stateLoaded; PS.Sim.Autonomy.runAction, walkTo, busy, attach/detach, puff,
//   sfx, say; PS.Life.hearts/bump/stage, PS.Sim.metricsOf; PS.UI.pushMode/popMode/mode; Dienste PS.Feelings
//   (Anlässe), PS.Skills (Eigenschaft frech, Können lernen). Ohne gefuehle/charakter: neutral, kein Necken.
// Rad (Vorprüfung Teil 2): eigene feste Einträge zuerst, fremde nur mit when und auf höchstens 3 Plätzen,
//   dieselbe Handlung aus mehreren Packs nur einmal (siehe eintraege).
// Offene Kern-Wünsche: keine. Posen-Effekte während busy treibt das Pack selbst (efx, posenFx).
// Stil: Farben aus PS.C bzw. gemischt, Knöpfe als runde Rechteck-Stapel mit Umriss C.ink, kein Text.
// HD (plan/04 H2 Teil 2, Grafik in 36-miteinander/art/miteinander.*): Das Pack hat keine Typen und Orte. Es zeichnet
//   Bilder, sobald sie da und dekodiert sind, sonst wie bisher mit Rechtecken (Rückfall, fällt in H3 weg):
//   - Symbole: icon.miteinander:<k> (A.icon nimmt das Bild selbst; ICONS bleiben als PS.R.icons-Rückfall)
//   - Rad: ui.miteinander:knopf (Pivot oben links), Herzreihen: ui.miteinander:herz.voll|gold|leer
//   - Posen-Overlays: pose.miteinander:vorlesen.over.0|1 (Pivot = Mitte der Hände),
//     pose.miteinander:zuhoeren.over.0–3 (Pivot = (F.x, F.headTop))
//   - Partikel: p.miteinander:lachkringel|kitzel|herzchen, p.miteinander:konfetti.0–3 (nach p.seed)
//   - Gesichter: fig.gesicht.<k8|k9|k10>.miteinander:<kichern|lachen|zunge|schmollen>; die Figuren-Ebenen
//     (hd/figuren) finden sie über den Namen, FACES bleiben Funktionen für den heutigen Figurenpfad.
//   Code bleibt: Abdunkeln der Welt beim Rad, Einblenden/Hüpfen (Versätze, globalAlpha), Klänge.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'miteinander';
  const RAD = ID + ':rad';
  const MAX_KNOEPFE = 6, RADIUS = 22;

  // ---------------------------------------------------------------------------
  // Farben (einmal berechnet)
  const HERZ = '#f25f7a', HERZ_HELL = '#ffd0da', HERZ_LEER = U.mix(C.greyLight, C.white, 0.2);
  const GOLD = C.yellow, GOLD_HELL = U.mix(C.yellow, C.white, 0.6);
  const CREME = C.white, KNOPF_SCHATTEN = '#e0d2c2', KNOPF_DRUCK = '#fff3b0';
  const HAUT = '#e9a77c', MUND = '#a3443f', ZUNGE = U.mix(C.pink, C.red, 0.35);
  const BUCH = C.red, BUCH_D = U.mix(C.red, C.ink, 0.3);
  const BLASE = C.white;

  // ---------------------------------------------------------------------------
  // Symbole 7×7 (ohne Umriss, höchstens 3 Farben, 03 §5.14)
  const ICONS = {
    umarmen: { rows: ['oo...bb', 'oo...bb', '.rr.rr.', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'],
      pal: { o: C.orange, b: C.blue, r: HERZ } },
    hand: { rows: ['.h.h.h.', '.h.h.h.', '.hhhhh.', 'hhhhhh.', '.hhhhh.', '..hhh..', '..bbb..'],
      pal: { h: HAUT, b: C.blue } },
    lachmund: { rows: ['.k...k.', '.k...k.', '.......', 'rrrrrrr', 'rwwwwwr', '.rrrrr.', '..rrr..'],
      pal: { k: C.ink, r: C.red, w: C.white } },
    feder: { rows: ['....ppp', '...pppp', '..pppp.', '.pppp..', '.ppp...', '.k.....', 'k......'],
      pal: { p: C.pink, k: C.inkSoft } },
    ball: { rows: ['..rrr..', '.rrrrr.', 'yyyyyyy', 'rrrrrrr', 'yyyyyyy', '.rrrrr.', '..rrr..'],
      pal: { r: C.red, y: C.yellow } },
    note: { rows: ['...kkk.', '...k.k.', '...k.k.', '...k.k.', '.kkk.k.', 'kkkkkk.', '.kk....'],
      pal: { k: '#6b4a9a' } },
    buch: { rows: ['bb...bb', 'bwbbbwb', 'bwwbwwb', 'bwwbwwb', 'bwwbwwb', 'bbbbbbb', '.......'],
      pal: { b: C.blue, w: C.white } },
    huckepack: { rows: ['..oo...', '..oo.bb', '.oooobb', '...bbbb', '...bbb.', '...b.b.', '...b.b.'],
      pal: { o: C.orange, b: C.blue } },
    trost: { rows: ['.r...r.', 'rrr.rrr', '.rrrrr.', '..rrr..', 'hhhhr..', 'hhhhhhh', '.hhhh..'],
      pal: { r: HERZ, h: HAUT } },
    zunge: { rows: ['.k...k.', '.k...k.', '.......', '.kkkkk.', '...pp..', '...pp..', '.......'],
      pal: { k: C.ink, p: ZUNGE } },
    handschlag: { rows: ['.......', 'bb...gg', 'bbhhhgg', 'bhhhhhg', '..hhh..', '.......', '.......'],
      pal: { b: C.blue, g: C.green, h: HAUT } },
    pfote: { rows: ['.b.b.b.', '.b.b.b.', '.......', '..bbb..', '.bbbbb.', '.bbbbb.', '..b.b..'],
      pal: { b: C.brown } },
  };
  const iconName = (k) => ID + ':' + k;

  // ---------------------------------------------------------------------------
  // Hilfen
  const zeit = (S) => PS.Sim.gameNow(S);
  const ortVon = (e) => PS.Sim.locOf(e);
  const stufe = (c) => PS.Life.stage(c);
  const istTier = (S, e) => PS.Pets.isPet(S, e);
  const istFigur = (S, e) => !!e && !!e.needs;   // Figuren haben Bedürfnisse, Tiere nicht
  const GROSS = ['teen', 'erwachsen', 'senior'];
  const KLEIN = ['kleinkind', 'kind'];
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];

  function hoehe(e) {
    if (e && e.species != null) { const sp = PS.Pets.species(e); return (sp && sp.h) || 10; }
    return (e && PS.Sim.metricsOf(e).h) || 24;
  }

  function findeFigur(S, id) { return PS.Sim.findChar(S, id); }
  function findeZiel(S, id) {
    if (id == null) return null;
    return findeFigur(S, id) || PS.Pets.find(S, id);
  }

  function herzen(S, a, b) {
    return istFigur(S, a) && istFigur(S, b) && a !== b ? U.clamp(PS.Life.hearts(S, a, b), 0, 5) : 0;
  }
  const paar = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const idVon = (x) => (x && typeof x === 'object' ? x.id : x);

  // Steht die Figur gerade so, dass sie mitmachen kann? (nicht getragen, nicht auf Reisen, nicht im Fallen)
  function steht(e) {
    const m = e.mode;
    return m !== 'held' && m !== 'fall' && m !== 'travel' && m !== 'carried';
  }
  // Frei für eine Handlung von selbst (Autonomie): nichts vom Kind Befohlenes, nichts in Benutzung
  const frei = (S, b) => b.mode === 'idle' && !(b.cmdT < 8) && stufe(b) !== 'baby';

  function traurig(S, b) {
    if (!istFigur(S, b)) return false;
    const art = (PS.Feelings.current(S, b) || {}).art;
    return art === 'sad' || art === 'traurig' || art === 'grummelig' || !!geneckt(S, b);
  }

  function spass(S, c, n) {
    if (typeof c.needs.fun === 'number') PS.Sim.setNeed(S, c, 'fun', c.needs.fun + n);
  }
  function gefuehl(S, c, art, staerke) {
    if (art && istFigur(S, c)) PS.Feelings.cause(S, c, art, { staerke: staerke || 2, quelle: ID });
  }
  function freude(c, dur) { c.emote = { kind: 'happy', t: 0, dur: dur || 1 }; }
  function schauen(a, b) {
    const d = Math.sign(b.x - a.x) || 1;
    a.dir = d;
    if (b.needs) b.dir = -d;
  }
  const sichtbar = (S, e) => PS.Sim.isVisible(S, ortVon(e));
  function puff(S, e, kind, x, y, n, opts) {
    if (sichtbar(S, e)) PS.Sim.puff(S, ortVon(e), kind, x, y, n, opts);
  }
  function ton(name, e, opts) {
    const o = { at: e };
    if (opts) { o.pitch = opts.pitch; o.volume = opts.volume; }
    PS.Sim.sfx(name, o);
  }
  const stimme = (c) => (c.voice && c.voice.pitch ? c.voice.pitch / 220 : 1);
  function plappern(S, c, mood, n) {
    if (c && c.voice && sichtbar(S, c)) PS.Sim.say(c, mood, n);
  }
  const clampX = (e, x) => PS.Loc.of(e).clampX(e.level, x);
  function nah(a, b, max) {
    return ortVon(a) === ortVon(b) && a.level === b.level && Math.abs(a.x - b.x) <= (max || 16);
  }
  const phase = (S, ctx) => (ctx && ctx.phase) || PS.Cal.phase(S);
  const dringend = (c) => PS.Sim.Autonomy.urgency(c, 'fun');
  const einstellung = (k) => PS.Settings.get(ID, k) !== false;
  // HD-Bild (plan/04 §5) da und dekodiert? Sonst zeichnet der alte Code (Mischbetrieb, Rückfall bis H3)
  const bild = (name) => !!PS.Sprites && PS.Sprites.drawable(name);

  // ---------------------------------------------------------------------------
  // Pack-Daten S.ext.miteinander (der Kern legt sie über sanitize an)
  const ARTKEYS = [];   // gefüllt unten (Zähler je Art)
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const out = { zaehler: {}, beste: [], necken: {}, dreh: 0 };
    const z = d.zaehler && typeof d.zaehler === 'object' ? d.zaehler : {};
    for (const k of ARTKEYS) {
      const n = Number(z[k]);
      if (isFinite(n) && n > 0) out.zaehler[k] = U.clamp(Math.floor(n), 0, 1e6);
    }
    if (Array.isArray(d.beste)) {
      for (const p of d.beste) {
        if (typeof p === 'string' && /^[\w~.-]{1,40}\|[\w~.-]{1,40}$/.test(p) && out.beste.indexOf(p) < 0) out.beste.push(p);
        if (out.beste.length >= 300) break;
      }
    }
    const nk = d.necken && typeof d.necken === 'object' && !Array.isArray(d.necken) ? d.necken : {};
    let n = 0;
    for (const p of Object.keys(nk)) {
      const e = nk[p];
      if (n >= 24 || !/^[\w~.-]{1,40}\|[\w~.-]{1,40}$/.test(p) || !e || typeof e.von !== 'string') continue;
      const t = Number(e.t);
      out.necken[p] = { von: e.von.slice(0, 40), t: isFinite(t) ? t : 0 };
      n++;
    }
    const dr = Number(d.dreh);
    out.dreh = isFinite(dr) ? U.clamp(Math.floor(dr), 0, 1e6) : 0;
    return out;
  }
  function daten(S) {
    const d = S.ext[ID];
    return d && d.zaehler && d.necken && Array.isArray(d.beste) ? d : (S.ext[ID] = sanitize(d));
  }
  // Laufzeit (nie gespeichert): Herzreihen-Anzeige und Huckepack-Aufsicht
  function lauf(S) {
    let r = S._miteinander;
    if (!r) r = S._miteinander = { anz: [], hucke: [], spaeter: null };
    return r;
  }

  function geneckt(S, b) {
    const d = S.ext && S.ext[ID];
    if (!d || !d.necken) return null;
    for (const p in d.necken) {
      const e = d.necken[p];
      const ids = p.split('|');
      if (e.von !== b.id && (ids[0] === b.id || ids[1] === b.id)) return e;
    }
    return null;
  }
  function neckFlag(S, a, b) {
    const d = S.ext && S.ext[ID];
    return d && d.necken ? d.necken[paar(a.id, b.id)] || null : null;
  }

  // ---------------------------------------------------------------------------
  // Posen (Arme als feste Paare, keine Allokation im Bild). efx: wiederkehrender Effekt während busy; den treibt
  // posenFx an, weil der Kern fx nur an Objekten ausführt (data.obj).
  const ARME = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const arme = (l, r) => ARME[l * 2 + r];
  const P = (k) => ID + ':' + k;

  // Overlay-Bilder (plan/04 §6.2 Ebene 11): Pivot = Bezugspunkt des alten Codes; ohne Bild wie bisher (Rückfall bis H3)
  const OVER_BUCH = [0, 1].map((n) => 'pose.' + P('vorlesen') + '.over.' + n);
  const OVER_BLASE = [0, 1, 2, 3].map((n) => 'pose.' + P('zuhoeren') + '.over.' + n);
  function buchZeichnen(S, c, F) {
    const A = PS.Art;
    if (!F || !F.handL || !F.handR) return;
    const mx = Math.round((F.handL.x + F.handR.x) / 2), my = Math.round(Math.min(F.handL.y, F.handR.y));
    // Bildchen links blau (.0) bei ungeradem Takt, sonst rechts grün (.1), wie der alte Code
    const name = OVER_BUCH[Math.floor(S.time * 0.6) % 2 ? 0 : 1];
    if (bild(name)) { A.spr(name, mx, my); return; }
    const x = mx - 4, y = my - 4;
    A.R(x, y, 9, 6, BUCH_D);
    A.R(x + 1, y + 1, 3, 4, CREME);
    A.R(x + 5, y + 1, 3, 4, CREME);
    if (Math.floor(S.time * 0.6) % 2) A.R(x + 2, y + 2, 1, 2, C.blue);
    else A.R(x + 6, y + 2, 1, 2, C.green);
  }
  // Bilderblase über dem Kopf der zuhörenden Figur: Sonne, Haus, Katze, Baum (je 1,6 s)
  function bildblase(S, c, F) {
    const A = PS.Art;
    if (!F) return;
    const motiv = (Math.floor(S.time / 1.6) + (c.id ? c.id.length : 0)) % 4;
    if (bild(OVER_BLASE[motiv])) { A.spr(OVER_BLASE[motiv], Math.round(F.x), Math.round(F.headTop)); return; }
    const x = Math.round(F.x) + 3, y = Math.round(F.headTop) - 12;
    A.R(x, y, 11, 9, C.ink);
    A.R(x + 1, y + 1, 9, 7, BLASE);
    A.P(x, y + 9, C.ink);
    A.P(x - 1, y + 10, C.ink);
    const bx = x + 2, by = y + 2;
    switch (motiv) {
      case 0: A.R(bx + 2, by + 1, 3, 3, C.yellow); A.P(bx + 3, by, C.orange); A.P(bx + 3, by + 4, C.orange); A.P(bx, by + 2, C.orange); A.P(bx + 6, by + 2, C.orange); break;
      case 1: A.R(bx + 2, by, 3, 1, C.red); A.R(bx + 1, by + 1, 5, 1, C.red); A.R(bx + 1, by + 2, 5, 3, C.wallOut); A.R(bx + 3, by + 3, 1, 2, C.wood); break;
      case 2: A.R(bx + 1, by + 2, 4, 2, C.orange); A.R(bx + 4, by + 1, 2, 2, C.orange); A.P(bx + 4, by, C.orange); A.P(bx, by + 1, C.orange); break;
      default: A.R(bx + 1, by, 5, 3, C.green); A.R(bx + 3, by + 3, 1, 2, C.woodDark); break;
    }
  }

  const POSES = {
    [P('umarmen')]: { arms() { return ARME[3]; }, bob() { return 0; }, face: 'happy',
      efx: { every: 0.9, run(S, c) { puff(S, c, 'heart', c.x + c.dir * 4, c.y - hoehe(c) - 4, 1, { vy: -14, life: 1.3 }); } } },
    [P('abklatschen')]: { arms() { return ARME[1]; }, bob() { return 0; }, face: 'happy' },
    [P('erzaehlen')]: { arms(t) { return arme(Math.floor(t * 3) % 2, 1 - Math.floor(t * 3) % 2); }, bob() { return 0; },
      face(c) { return Math.floor(c.anim * 6) % 2 ? 'open' : 'happy'; } },
    [P('lachen')]: { arms() { return ARME[3]; }, bob(t) { return -Math.round(Math.abs(Math.sin(t * 9)) * 2); }, face: P('lachen'),
      efx: { every: 0.7, run(S, c) { puff(S, c, P('lachkringel'), c.x + 5, c.y - hoehe(c) - 2, 1, { vy: -16, life: 1.1 }); } } },
    [P('kitzeln')]: { arms(t) { const a = Math.floor(t * 4) % 2; return arme(a, 1 - a); }, bob() { return 0; }, face: 'happy',
      efx: { every: 0.6, run(S, c) { puff(S, c, P('kitzel'), c.x + c.dir * 8, c.y - hoehe(c) * 0.6, 2, { spread: 3, vy: -10, life: 0.8 }); } } },
    [P('gekitzelt')]: { arms() { return ARME[3]; }, bob(t) { return Math.round(Math.sin(t * 8)); }, face: P('kichern') },
    [P('fangen')]: { arms(t) { const a = Math.floor(t * 4) % 2; return arme(a, 1 - a); },
      bob(t) { return -Math.round(Math.abs(Math.sin(t * 6)) * 3); }, face: 'happy',
      efx: { every: 1.0, run(S, c) { puff(S, c, 'star', c.x, c.y - hoehe(c) - 2, 1, { vy: -14 }); } } },
    [P('tanzen')]: { arms(t) { const a = Math.floor(t * 3) % 2; return arme(a, 1 - a); }, bob(t) { return Math.round(Math.sin(t * 9)); },
      face: 'happy', efx: { every: 1.0, run(S, c) { puff(S, c, 'note', c.x, c.y - hoehe(c) - 2, 1, { vy: -16 }); } } },
    [P('vorlesen')]: { sitting: true, arms() { return ARME[3]; }, bob() { return 0; },
      face(c) { return Math.floor(c.anim * 4) % 3 ? 'neutral' : 'open'; }, overlay: buchZeichnen,
      efx: { every: 2.4, run(S, c) { ton(P('social_story'), c, { volume: 0.5 }); } } },
    [P('zuhoeren')]: { sitting: true, arms() { return ARME[0]; }, bob() { return 0; }, face: 'happy', overlay: bildblase },
    [P('buecken')]: { arms() { return ARME[0]; }, bob() { return 2; }, face: 'happy' },
    [P('arme_hoch')]: { arms() { return ARME[3]; }, bob() { return 0; }, face: 'wow' },
    [P('hochheben')]: { arms() { return ARME[3]; }, bob() { return 0; }, face: 'happy' },
    [P('hochgehoben')]: { arms() { return ARME[3]; }, bob(t) { return -6 - Math.round(Math.abs(Math.sin(t * 4))); }, face: 'wow' },
    [P('troesten')]: { arms() { return ARME[1]; }, bob() { return 1; }, face: 'happy',
      efx: { every: 1.1, run(S, c) { puff(S, c, 'heart', c.x + c.dir * 7, c.y - hoehe(c), 1, { vy: -10, life: 1.2 }); } } },
    [P('getroestet')]: { arms() { return ARME[0]; }, bob() { return 1; }, face(c) { return Math.floor(c.anim) % 3 ? 'neutral' : 'happy'; } },
    [P('necken')]: { arms() { return ARME[2]; }, bob(t) { return Math.round(Math.sin(t * 6)); }, face: P('zunge') },
    [P('geneckt')]: { arms() { return ARME[0]; }, bob() { return 0; }, face: P('schmollen') },
    [P('versoehnen')]: { arms(t) { return arme(0, Math.floor(t * 4) % 2); }, bob() { return 0; }, face: 'happy',
      efx: { every: 0.7, run(S, c) { puff(S, c, P('herzchen'), c.x + c.dir * 5, c.y - hoehe(c) - 3, 1, { vy: -18, life: 1 }); } } },
    [P('warten')]: { arms(t) { return arme(0, Math.floor(t * 3) % 2); }, bob() { return 0; }, face: 'happy' },
    [P('tier_streicheln')]: { arms(t) { return arme(0, Math.floor(t * 2) % 2); }, bob() { return 1; }, face: 'happy',
      efx: { every: 0.8, run(S, c) { puff(S, c, 'heart', c.x + c.dir * 9, c.y - 12, 1, { vy: -12, life: 1.2 }); } } },
    [P('tier_spielen')]: { arms(t) { const a = Math.floor(t * 4) % 2; return arme(a, 1 - a); },
      bob(t) { return -Math.round(Math.abs(Math.sin(t * 5)) * 2); }, face: 'happy',
      efx: { every: 1.0, run(S, c) { puff(S, c, 'star', c.x + c.dir * 9, c.y - 10, 1, { vy: -14 }); } } },
  };

  // Gesichter (Augen und Mund; keine Brauen, 03 §2.6)
  function augenFroh(A, ex1, ex2, ey) {
    A.P(ex1, ey, C.ink); A.P(ex1 + 1, ey - 1, C.ink); A.P(ex2, ey - 1, C.ink); A.P(ex2 + 1, ey, C.ink);
  }
  const FACES = {
    [P('kichern')](hx, hy, hw, hh, c) {
      const A = PS.Art, l = c && c.dir > 0 ? 1 : 0;
      const ex1 = hx + 2 + l, ex2 = hx + hw - 4 + l, ey = hy + Math.floor(hh / 2) + 1;
      augenFroh(A, ex1, ex2, ey);
      A.R(hx + 1, ey + 1, 2, 1, C.cheek); A.R(hx + hw - 3, ey + 1, 2, 1, C.cheek);
      A.R(hx + Math.floor(hw / 2) - 1 + l, ey + 2, 2, 1, MUND);
    },
    [P('lachen')](hx, hy, hw, hh, c) {
      const A = PS.Art, l = c && c.dir > 0 ? 1 : 0;
      const ex1 = hx + 2 + l, ex2 = hx + hw - 4 + l, ey = hy + Math.floor(hh / 2);
      augenFroh(A, ex1, ex2, ey);
      const mx = hx + Math.floor(hw / 2) - 2 + l, my = ey + 2;
      A.R(mx, my, 4, 2, MUND); A.R(mx + 1, my + 1, 2, 1, ZUNGE);
    },
    [P('zunge')](hx, hy, hw, hh, c) {
      const A = PS.Art, l = c && c.dir > 0 ? 1 : 0;
      const ex1 = hx + 2 + l, ex2 = hx + hw - 4 + l, ey = hy + Math.floor(hh / 2);
      A.R(ex1, ey, 2, 1, C.ink);            // zwinkern
      A.R(ex2 + 1, ey - 1, 1, 2, C.ink);
      const mx = hx + Math.floor(hw / 2) - 1 + l, my = ey + 2;
      A.R(mx, my, 3, 1, C.ink); A.R(mx + 1, my + 1, 2, 2, ZUNGE);
    },
    [P('schmollen')](hx, hy, hw, hh, c) {
      const A = PS.Art, d = c && c.dir > 0 ? 1 : 0;
      const ex1 = hx + 2 + d, ex2 = hx + hw - 4 + d, ey = hy + Math.floor(hh / 2);
      A.R(ex1, ey - 1, 1, 2, C.ink); A.R(ex2 + 1, ey - 1, 1, 2, C.ink);
      const mx = hx + Math.floor(hw / 2) - 1 + d * 2;
      A.R(mx, ey + 2, 2, 1, C.ink);
      A.P(mx - 1, ey + 1, C.cheek); A.P(mx + 2, ey + 1, C.cheek);
    },
  };

  // Partikel (höchstens 3 Zeichenaufrufe). HD (plan/04 §5.7): Bild p.miteinander:<art> auf dem Partikelpunkt
  // (Pivot-Slice, Halbpixel), Konfetti nach p.seed in 4 Farben; ohne Bild bzw. mit eigener Farbe der alte Code.
  const KONFETTI = [C.pink, C.blue, C.yellow, C.green];
  const PB = (k) => 'p.' + P(k);
  const P_KRINGEL = PB('lachkringel'), P_KITZEL = PB('kitzel'), P_HERZCHEN = PB('herzchen');
  const P_KONFETTI = [0, 1, 2, 3].map((n) => PB('konfetti') + '.' + n);
  const pBild = (A, name, p) => bild(name) && A.spr(name, p.x, p.y, false, 'mitte');
  const PARTICLES = {
    [P('lachkringel')](A, p, x, y) {
      if (!p.color && pBild(A, P_KRINGEL, p)) return;
      const col = p.color || C.orange;
      A.P(x - 1, y, col); A.R(x, y - 1, 2, 1, col); A.P(x + 2, y, col);
    },
    [P('kitzel')](A, p, x, y) {
      if (!p.color && pBild(A, P_KITZEL, p)) return;
      A.P(x, y, C.pink); A.P(x + 1, y - 1, p.color || C.pink);
    },
    [P('herzchen')](A, p, x, y) {
      if (!p.color && pBild(A, P_HERZCHEN, p)) return;
      const col = p.color || HERZ;
      A.R(x - 2, y - 1, 2, 2, col); A.R(x + 1, y - 1, 2, 2, col); A.R(x - 1, y, 3, 2, col);
    },
    [P('konfetti')](A, p, x, y) {
      const i = Math.floor(p.seed * 4) % 4;
      if (pBild(A, P_KONFETTI[i], p)) return;
      A.R(x, y, 2, 1, KONFETTI[i]);
    },
  };

  // ---------------------------------------------------------------------------
  // Klänge (03 §4.2: Höhepunkt ≤ 0,20, Aktion ≤ 0,30)
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const SOUNDS = {
    [P('social_hug')](A, c, d, t, p, v) {
      A.VO(c, d, t, { fc: [[0, 250 * p], [0.35, 300 * p]], F: [[0, 420, 950]], q: 3, a: 0.04, h: 0.14, r: 0.24, v: 0.55 * v, lp: 1800 });
      return A.T(c, d, t + 0.14, { f: 784 * p, a: 0.01, r: 0.32, v: 0.12 * v });
    },
    [P('social_highfive')](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'bandpass', f: 1900 * p, q: 1.2, a: 0.002, r: 0.07, v: 0.6 * v });
      return A.T(c, d, t + 0.01, { f: 1180 * p, f2: 1500 * p, gl: 0.05, a: 0.003, r: 0.12, v: 0.12 * v });
    },
    [P('social_joke')](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 4; i++) {
        const f = (430 - i * 22) * p;
        end = A.VO(c, d, t + i * 0.12, { fc: [[0, f], [0.08, f * 0.85]], F: [[0, 700, 1300]], q: 3, a: 0.006, h: 0.03, r: 0.06, v: 0.6 * v, lp: 2600 });
      }
      return end;
    },
    [P('social_tickle')](A, c, d, t, p, v) {
      let end = t;
      const form = [1, 1.14, 1.05, 1.2, 1.1, 1.24];
      for (let i = 0; i < 6; i++) {
        const f = 640 * p * form[i];
        end = A.VO(c, d, t + i * 0.075, { fc: [[0, f], [0.06, f * 0.84]], F: [[0, 520, 2100]], q: 3, a: 0.005, h: 0.012, r: 0.045, v: 0.55 * v, lp: 2800 });
      }
      return end;
    },
    [P('social_makeup')](A, c, d, t, p, v) {
      const n = [523.25, 659.25, 783.99, 1046.5];
      let end = t;
      for (let i = 0; i < 4; i++) end = A.T(c, d, t + i * 0.09, { w: 'triangle', f: n[i] * p, a: 0.006, h: 0.03, r: i === 3 ? 0.4 : 0.14, v: 0.26 * v });
      return end;
    },
    [P('social_heart')](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 1318.5 * p, a: 0.004, r: 0.16, v: 0.14 * v });
      return A.T(c, d, t + 0.1, { f: 1568 * p, a: 0.004, r: 0.3, v: 0.16 * v, vib: [10, 6] });
    },
    [P('social_friends')](A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < PENTA.length; i++) end = A.T(c, d, t + i * 0.085, { w: 'triangle', f: PENTA[i] * p, a: 0.005, h: 0.02, r: i === PENTA.length - 1 ? 0.5 : 0.12, v: 0.24 * v });
      A.T(c, d, t + 0.55, { f: 2093 * p, a: 0.003, r: 0.3, v: 0.08 * v, vib: [12, 8] });
      return end;
    },
    [P('social_story')](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'bandpass', fc: [[0, 1800 * p], [0.12, 3200 * p]], q: 1.4, a: 0.01, h: 0.04, r: 0.1, v: 0.35 * v });
    },
    [P('social_dance')](A, c, d, t, p, v) {
      const m = [0, 2, 4, 3];
      let end = t;
      for (let i = 0; i < m.length; i++) end = A.T(c, d, t + i * 0.15, { w: 'triangle', f: PENTA[m[i]] * p, a: 0.006, h: 0.05, r: 0.12, v: 0.26 * v });
      return end;
    },
    [P('social_tease')](A, c, d, t, p, v) {
      return A.T(c, d, t, { w: 'triangle', f: 300 * p, f2: 360 * p, gl: 0.3, a: 0.01, h: 0.22, r: 0.1, v: 0.22 * v, vib: [24, 45 * p] });
    },
    [P('social_comfort')](A, c, d, t, p, v) {
      A.VO(c, d, t, { fc: [[0, 330 * p], [0.25, 280 * p], [0.5, 320 * p]], F: [[0, 500, 900]], q: 3, a: 0.05, h: 0.2, r: 0.3, v: 0.5 * v, lp: 1600 });
      return A.T(c, d, t + 0.2, { f: 659.25 * p, a: 0.02, r: 0.4, v: 0.1 * v });
    },
    [P('social_chase')](A, c, d, t, p, v) {
      A.T(c, d, t, { w: 'triangle', f: 420 * p, f2: 900 * p, gl: 0.22, a: 0.01, r: 0.18, v: 0.24 * v });
      return A.T(c, d, t + 0.24, { w: 'triangle', f: 520 * p, f2: 1100 * p, gl: 0.2, a: 0.01, r: 0.2, v: 0.22 * v });
    },
  };

  // ---------------------------------------------------------------------------
  // Die Handlungen. Felder: key, on ('char'|'pet'), order (Platz im Rad), icon, min (Herzen), fest (immer im
  // Rad, wenn passend), dur, poseA/poseB, herz (+Freundschaft), spass, gefA/gefB, ton/tonEnde, kannA/kannB,
  // score/band/cooldown (Autonomie), bonus, nach (Folgen).
  const ARTEN = [
    { key: 'umarmen', order: 0, icon: 'umarmen', min: 0, fest: true, dur: 2.6, poseA: P('umarmen'), poseB: P('umarmen'),
      herz: 3, spass: 10, gefA: 'gluecklich', gefB: 'gluecklich', ton: 'social_hug', fx: 'herz', score: 16, cooldown: 50 },
    { key: 'abklatschen', order: 1, icon: 'hand', min: 0, dur: 1.4, poseA: P('abklatschen'), poseB: P('abklatschen'),
      herz: 2, spass: 8, gefA: 'gluecklich', gefB: 'gluecklich', tonEnde: 'social_highfive', fx: 'funkeln', score: 12, cooldown: 40 },
    { key: 'witz', order: 2, icon: 'lachmund', min: 1, dur: 4, poseA: P('erzaehlen'), poseB: P('lachen'),
      herz: 3, spass: 14, gefA: 'gluecklich', gefB: 'gluecklich', tonEnde: 'social_joke', fx: 'lachen', score: 14, cooldown: 70,
      kannA: (S, a) => stufe(a) !== 'kleinkind' },
    { key: 'kitzeln', order: 3, icon: 'feder', min: 2, dur: 3, poseA: P('kitzeln'), poseB: P('gekitzelt'),
      herz: 3, spass: 14, gefA: 'verspielt', gefB: 'verlegen', ton: 'social_tickle', fx: 'kitzeln', score: 13, cooldown: 70 },
    { key: 'spielen', order: 4, icon: 'ball', min: 2, dur: 5, poseA: P('fangen'), poseB: P('fangen'),
      herz: 4, spass: 20, gefA: 'verspielt', gefB: 'verspielt', ton: 'social_chase', fx: 'sterne', score: 12, cooldown: 80,
      bonus: (S, a, b, s) => (KLEIN.indexOf(stufe(a)) >= 0 || KLEIN.indexOf(stufe(b)) >= 0 ? s * 1.6 : s) },
    { key: 'tanzen', order: 5, icon: 'note', min: 3, dur: 6, poseA: P('tanzen'), poseB: P('tanzen'),
      herz: 3, spass: 16, gefA: 'gluecklich', gefB: 'gluecklich', ton: 'social_dance', fx: 'noten', score: 11, cooldown: 90,
      bonus: (S, a, b, s) => (radioAn(S, a) ? s * 1.8 : s) },
    { key: 'vorlesen', order: 6, icon: 'buch', min: 3, dur: 9, poseA: P('vorlesen'), poseB: P('zuhoeren'),
      herz: 4, spass: 12, gefA: 'zufrieden', gefB: 'inspiriert', ton: 'social_story', fx: 'sterne', score: 14, cooldown: 150,
      kannA: (S, a) => GROSS.indexOf(stufe(a)) >= 0 || (stufe(a) === 'kind' && PS.Skills.level(S, a, 'lernen') >= 3),
      kannB: (S, a, b) => KLEIN.indexOf(stufe(b)) >= 0 && !(stufe(a) === 'kind' && stufe(b) !== 'kleinkind'),
      bonus: (S, a, b, s, ph) => (ph === 'abend' ? s * 2.2 : s), abends: true },
    { key: 'huckepack', order: 7, icon: 'huckepack', min: 4, dur: 0.7, spezial: 'huckepack',
      herz: 4, spass: 18, gefA: 'gluecklich', gefB: 'aufgeregt', ton: 'social_chase', fx: 'funkeln', score: 9, cooldown: 150,
      kannA: (S, a) => GROSS.indexOf(stufe(a)) >= 0, kannB: (S, a, b) => KLEIN.indexOf(stufe(b)) >= 0 },
    { key: 'troesten', order: 8, icon: 'trost', min: 0, fest: true, dur: 3.5, poseA: P('troesten'), poseB: P('getroestet'),
      herz: 5, spass: 6, spassB: 14, gefA: 'zufrieden', gefB: 'gluecklich', staerkeB: 3, ton: 'social_comfort', fx: 'herz',
      band: 'routine', score: 45, cooldown: 30, kannB: (S, a, b) => traurig(S, b),
      nach(S, a, b) { const d = daten(S); const p = paar(a.id, b.id); if (d.necken[p]) delete d.necken[p]; } },
    { key: 'necken', order: 9, icon: 'zunge', min: 0, fest: true, dur: 2, poseA: P('necken'), poseB: P('geneckt'),
      herz: 0, spass: 6, spassB: 0, gefA: 'verspielt', gefB: 'grummelig', staerkeB: 1, ton: 'social_tease', fx: 'lachen',
      score: 6, cooldown: 400,
      kannA: (S, a) => einstellung('necken') && PS.Skills.has(S, a, 'frech') === true,
      kannB: (S, a, b) => !neckFlag(S, a, b) && !traurig(S, b),
      nach(S, a, b) { daten(S).necken[paar(a.id, b.id)] = { von: a.id, t: zeit(S) }; } },
    { key: 'versoehnen', order: 10, icon: 'handschlag', min: 0, fest: true, dur: 3, poseA: P('versoehnen'), poseB: P('versoehnen'),
      herz: 4, spass: 8, gefA: 'gluecklich', gefB: 'gluecklich', staerkeB: 3, tonEnde: 'social_makeup', fx: 'herzregen',
      band: 'routine', score: 60, cooldown: 10, kannB: (S, a, b) => !!neckFlag(S, a, b),
      nach(S, a, b) { const d = daten(S); delete d.necken[paar(a.id, b.id)]; } },
    { key: 'tier_streicheln', on: 'pet', order: 0, icon: 'pfote', min: 0, fest: true, dur: 3, poseA: P('tier_streicheln'),
      herz: 0, spass: 12, gefA: 'gluecklich', tierTon: 'tap', fx: 'tierherz', score: 0, cooldown: 60 },
    { key: 'tier_spielen', on: 'pet', order: 1, icon: 'ball', min: 0, dur: 4, poseA: P('tier_spielen'),
      herz: 0, spass: 16, gefA: 'verspielt', tierTon: 'pickup', fx: 'tiersterne', score: 7, cooldown: 120,
      kannA: (S, a) => stufe(a) !== 'senior' },
  ];
  const ART = {};
  for (const a of ARTEN) { a.id = ID + ':' + a.key; ART[a.id] = a; ARTKEYS.push(a.key); }

  function radioAn(S, c) {
    const list = S.objects;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o.state.on && PS.World.hasTag(o, 'radio') && ortVon(o) === ortVon(c) && Math.abs(o.x - c.x) < 160) return true;
    }
    return false;
  }

  function passt(S, art, a, b) {
    if (!a || !b || a === b || !istFigur(S, a)) return false;
    if (stufe(a) === 'baby') return false;
    if (art.on === 'pet' ? !istTier(S, b) : !istFigur(S, b)) return false;
    if (art.kannA && !art.kannA(S, a)) return false;
    if (art.kannB && !art.kannB(S, a, b)) return false;
    return true;
  }

  // ---------------------------------------------------------------------------
  // Ablauf einer Handlung: hingehen (walkTo) → beide in Pose (busy) → Abschluss (Herzen, Spaß, Gefühle, Effekte)
  function neben(a, b) {
    const side = Math.sign(a.x - b.x) || -1;
    return clampX(b, Math.round(b.x + side * 11));
  }

  function los(S, a, id, b, fromUser) {
    const art = ART[id];
    if (!art || !a || !b || !steht(a) || !steht(b)) return false;
    if (ortVon(a) !== ortVon(b)) return false;
    if (nah(a, b, 16)) return beginne(S, a, id, b, fromUser);
    const at = { loc: ortVon(b), level: b.level, x: neben(a, b) };
    if (!PS.Sim.walkTo(S, a, at, { action: id, mit: b.id, fromUser: !!fromUser, phase: 1 })) return false;
    warten(S, b, a, id, fromUser);
    return true;
  }

  // Das Gegenüber wartet winkend, bis die Figur da ist (nur Figuren, die gerade nichts tun)
  function warten(S, b, a, id, fromUser) {
    if (!istFigur(S, b) || stufe(b) === 'baby') return;
    if (b.mode !== 'idle' && !fromUser) return;
    const dur = U.clamp(Math.abs(a.x - b.x) / 28 + 1.5, 2, 8);
    b.dir = Math.sign(a.x - b.x) || 1;
    PS.Sim.busy(S, b, { dur, pose: P('warten'), action: id, data: { mit: a.id, rolle: 'w' } });
  }

  function beginne(S, a, id, b, fromUser) {
    const art = ART[id];
    if (!art) return false;
    schauen(a, b);
    if (art.spezial === 'huckepack') return huckeStart(S, a, b, fromUser);
    if (!PS.Sim.busy(S, a, { dur: art.dur, pose: art.poseA, action: id, data: { mit: b.id, rolle: 'a', fromUser: !!fromUser } })) return false;
    if (art.poseB && istFigur(S, b) && stufe(b) !== 'baby') {
      PS.Sim.busy(S, b, { dur: art.dur, pose: art.poseB, action: id, data: { mit: a.id, rolle: 'b' } });
    }
    startEffekt(S, a, b, art);
    return true;
  }

  function startEffekt(S, a, b, art) {
    if (art.ton) ton(P(art.ton), a);
    if (art.key === 'kitzeln' && istFigur(S, b)) ton('giggle', b, { pitch: stimme(b) });
    if (art.on === 'pet') {
      const sp = PS.Pets.species(b);
      const snd = sp && sp.sounds ? sp.sounds.tap : null;
      if (snd) ton(snd, b, { volume: 0.7 });
    }
    plappern(S, a, art.key === 'troesten' ? 'neutral' : 'happy', 2);
  }

  function endEffekt(S, a, b, art) {
    const ya = a.y - hoehe(a), yb = b.y - hoehe(b), mx = (a.x + b.x) / 2;
    switch (art.fx) {
      case 'herz': puff(S, a, 'heart', mx, Math.min(ya, yb) - 2, 3, { spread: 5, vy: -16 }); break;
      case 'funkeln': puff(S, a, 'sparkle', mx, Math.min(ya, yb) + 4, 6, { spread: 6, color: C.yellow }); break;
      case 'lachen': puff(S, a, P('lachkringel'), mx, Math.min(ya, yb) - 2, 4, { spread: 8, vy: -18, life: 1.2 }); break;
      case 'kitzeln': puff(S, b, P('kitzel'), b.x, yb + 4, 5, { spread: 5, vy: -12, life: 0.9 }); break;
      case 'sterne': puff(S, a, 'star', mx, Math.min(ya, yb) - 2, 3, { spread: 8, vy: -16 }); break;
      case 'noten': puff(S, a, 'note', mx, Math.min(ya, yb) - 2, 3, { spread: 10, vy: -16 }); break;
      case 'herzregen': puff(S, a, P('herzchen'), mx, Math.min(ya, yb) - 10, 10, { spread: 14, vy: -30, g: 45, life: 1.8, floor: Math.max(a.y, b.y) - 1 }); break;
      case 'tierherz': puff(S, b, 'heart', b.x, yb - 2, 3, { spread: 4, vy: -14 }); break;
      case 'tiersterne': puff(S, b, 'star', b.x, yb - 2, 3, { spread: 6, vy: -16 }); break;
      default: break;
    }
    if (art.tonEnde) ton(P(art.tonEnde), a);
    freude(a, 1);
    if (istFigur(S, b) && art.key !== 'necken') freude(b, 1);
    if (art.key === 'witz' && istFigur(S, b)) ton('giggle', b, { pitch: stimme(b), volume: 0.8 });
    if (art.key !== 'necken' && U.chance(0.6)) plappern(S, a, 'happy', 2);
  }

  function abschluss(S, a, b, art, interrupted) {
    if (interrupted || !a || !b) return;
    const d = daten(S);
    d.zaehler[art.key] = Math.min(1e6, (d.zaehler[art.key] || 0) + 1);
    const figur = istFigur(S, b);
    if (figur && art.herz > 0) PS.Life.bump(S, a, b, Math.round(art.herz * TUNE.herzen));
    spass(S, a, art.spass);
    if (figur) spass(S, b, art.spassB != null ? art.spassB : art.spass);
    gefuehl(S, a, art.gefA, 2);
    if (figur) gefuehl(S, b, art.gefB, art.staerkeB || 2);
    if (art.nach) art.nach(S, a, b);
    endEffekt(S, a, b, art);
    PS.emit(ID + ':zusammen', { S, a, b, art: art.key });
  }

  // Huckepack: bücken → Kind sitzt auf (attach) → ein Stück tragen (walkTo) → absetzen.
  // Geht attach nicht (jemand trägt schon etwas): hochheben am Platz.
  function huckeStart(S, a, b, fromUser) {
    const id = ID + ':huckepack';
    ton('pickup', a, { volume: 0.8 });
    if (!PS.Sim.busy(S, a, { dur: 0.7, pose: P('buecken'), action: id, data: { mit: b.id, rolle: 'a', phase: 1, fromUser: !!fromUser } })) return false;
    PS.Sim.busy(S, b, { dur: 0.7, pose: P('arme_hoch'), action: id, data: { mit: a.id, rolle: 'b' } });
    return true;
  }
  function huckeWeiter(S, a, b, fromUser) {
    const id = ID + ':huckepack';
    if (PS.Sim.attach(S, b, a, { dx: -7, dy: -Math.round(hoehe(a) / 2) })) {
      ton(P('social_chase'), a);
      plappern(S, b, 'excited', 3);
      let ziel = clampX(a, Math.round(a.x + 56 * (a.dir || 1)));
      if (Math.abs(ziel - a.x) < 20) ziel = clampX(a, Math.round(a.x - 56 * (a.dir || 1)));
      lauf(S).hucke.push({ a: a.id, b: b.id, bis: zeit(S) + 30 });
      if (PS.Sim.walkTo(S, a, { loc: ortVon(a), level: a.level, x: ziel }, { action: id, mit: b.id, phase: 2, fromUser: !!fromUser })) return;
      return huckeEnde(S, a, b);
    }
    PS.Sim.busy(S, a, { dur: 2.5, pose: P('hochheben'), action: id, data: { mit: b.id, rolle: 'a', phase: 3 } });
    PS.Sim.busy(S, b, { dur: 2.5, pose: P('hochgehoben'), action: id, data: { mit: a.id, rolle: 'b' } });
    ton(P('social_chase'), a);
  }
  function huckeEnde(S, a, b) {
    const r = lauf(S);
    for (let i = r.hucke.length - 1; i >= 0; i--) if (r.hucke[i].b === b.id) r.hucke.splice(i, 1);
    if (b.mode === 'carried') PS.Sim.detach(S, b);
    ton('land', b, { pitch: 1.3, volume: 0.5 });
    abschluss(S, a, b, ART[ID + ':huckepack'], false);
  }

  // Aktionen für PS.R.actions (Autonomie und Rad)
  function partnerFuer(S, c, ctx, art) {
    const list = ctx.chars;
    let best = null, bd = 1e9;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b === c || !frei(S, b)) continue;
      const dist = Math.abs(b.x - c.x) + (b.level !== c.level ? 120 : 0);
      if (dist >= bd || dist >= 260 || !passt(S, art, c, b) || herzen(S, c, b) < art.min) continue;
      bd = dist; best = b;
    }
    return best;
  }

  function aktion(art) {
    const id = art.id;
    return {
      band: art.band || 'wunsch',
      stages: ALLE,
      cooldown: art.cooldown,
      ring: {
        icon: iconName(art.icon), on: art.on || 'char', minHerzen: art.min,
        when(S, a, b) { return passt(S, art, a, b); },
      },
      plan(S, c, ctx) {
        if (!art.score || !einstellung('autonom') || stufe(c) === 'baby') return null;
        const ph = phase(S, ctx);
        if (ph === 'nacht' && art.band !== 'routine') return null;
        const abend = ph === 'abend' && !art.abends && art.band !== 'routine' ? 0.5 : 1;
        if (art.on === 'pet') {
          const pets = ctx.pets;
          for (let i = 0; i < pets.length; i++) {
            const t = pets[i];
            if (ortVon(t) === ortVon(c) && t.mode !== 'held' && t.mode !== 'sleep' && passt(S, art, c, t) && Math.abs(t.x - c.x) < 200) {
              return { score: art.score * abend * (0.6 + dringend(c) / 100) * TUNE.sozial, target: t.id };
            }
          }
          return null;
        }
        if (art.kannA && !art.kannA(S, c)) return null;
        const b = partnerFuer(S, c, ctx, art);
        if (!b) return null;
        // Trösten und Versöhnen (Band routine) zählen immer gleich viel, der Rest je nach Lust auf Spaß
        let s = art.band === 'routine' ? art.score : art.score * abend * (0.6 + dringend(c) / 100);
        if (art.bonus) s = art.bonus(S, c, b, s, ph);
        return { score: s * TUNE.sozial, target: b.id };
      },
      run(S, c, plan) {
        const b = findeZiel(S, plan && plan.target);
        if (!b || !passt(S, art, c, b)) return false;
        return los(S, c, id, b, !!(plan && plan.fromUser));
      },
      arrive(S, c, goal) {
        const b = findeZiel(S, goal && goal.mit);
        if (!b) return;
        if (goal.phase === 2) return huckeEnde(S, c, b);
        if (!steht(b) || !nah(c, b, 26)) { plappern(S, c, 'neutral', 1); return; }   // Ziel ist weg: freundlich lassen
        beginne(S, c, id, b, goal.fromUser);
      },
      done(S, c, data, interrupted) {
        if (!data || data.rolle !== 'a') return;
        const b = findeZiel(S, data.mit);
        if (!b) return;
        if (art.spezial === 'huckepack' && data.phase === 1) {
          if (interrupted) return;
          return huckeWeiter(S, c, b, data.fromUser);
        }
        abschluss(S, c, b, art, interrupted);
      },
    };
  }
  const ACTIONS = {};
  for (const a of ARTEN) ACTIONS[a.id] = aktion(a);

  // ---------------------------------------------------------------------------
  // Rad-Einträge: alle Aktionen mit ring, passend zum Ziel (char/pet/baby), nach minHerzen und when gefiltert.
  // Höchstens 6 Knöpfe, in dieser Reihenfolge belegt (Vorprüfung Teil 2):
  //   1. eigene feste: Umarmen immer, Trösten, Necken und Versöhnen, wenn sie gerade passen
  //   2. fremde mit when (situativ) auf höchstens 3 Plätzen, Vorrang nach minHerzen
  //   3. die übrigen eigenen; sind es zu viele, wechseln sie bei jedem Öffnen durch
  //   4. nur wenn dann noch Platz ist: weitere fremde, zuletzt fremde ohne when
  // Dieselbe Handlung aus mehreren Packs (vorlesen, tanzen, fangen …) erscheint nur einmal: eine fremde
  // situative verdrängt die eigene allgemeine.
  const FREMD_MAX = 3;
  const GLEICH = { spielen: 'fangen', klatschspiel: 'abklatschen', muenze: 'schenken' };
  const ALLGEMEIN = { zusammen: 1, ausflug: 1, hingehen: 1 };
  function gruppe(id) {
    const k = id.slice(id.indexOf(':') + 1);
    return ALLGEMEIN[k] ? id : GLEICH[k] || k;
  }
  function zielArt(S, b) {
    if (istTier(S, b)) return 'pet';
    return stufe(b) === 'baby' ? 'baby' : 'char';
  }
  // n Einträge aus pool nach out; bei mehr Kandidaten wechselt die Auswahl mit dreh durch. Liefert den Rest.
  function nimm(out, pool, n, dreh) {
    if (n <= 0) return pool;
    if (pool.length <= n) { for (const e of pool) out.push(e); return []; }
    const off = ((dreh || 0) * n) % pool.length, rest = [];
    for (let i = 0; i < pool.length; i++) ((i - off + pool.length) % pool.length < n ? out : rest).push(pool[i]);
    return rest;
  }

  function eintraege(S, a, b, dreh) {
    if (!a || !b || a === b || !istFigur(S, a) || stufe(a) === 'baby' || !steht(b)) return [];
    const ziel = zielArt(S, b);
    const h = ziel === 'pet' ? 0 : herzen(S, a, b);
    const liste = [], gruppen = {};
    let fremd = 0;
    for (const id of Object.keys(PS.R.actions)) {
      const act = PS.R.actions[id], r = act.ring;
      if (!r || (r.on || 'char') !== ziel) continue;
      if (r.minHerzen && h < r.minHerzen) continue;
      if (act.stages && act.stages.indexOf(stufe(a)) < 0) continue;
      const own = ART[id], owner = own ? ID : PS.Packs.owner('actions', id);
      if (!own && PS.Packs.blocked(owner)) continue;
      if (r.when && !(own ? r.when(S, a, b) : PS.Packs.call(owner, r.when, S, a, b))) continue;
      // rang: 3 eigene feste, 2 fremde situative, 1 übrige eigene, 0 fremde ohne when
      const e = { id, icon: r.icon, order: own ? own.order : 20 + fremd++, rang: own ? (own.fest ? 3 : 1) : r.when ? 2 : 0,
        prio: r.minHerzen || 0 };
      const g = gruppe(id), alt = gruppen[g];
      if (alt && nachRang(alt, e) <= 0) continue;
      if (alt) liste[liste.indexOf(alt)] = e;
      else liste.push(e);
      gruppen[g] = e;
    }
    // Baby ohne Einträge von wachsen: sanft umarmen
    if (ziel === 'baby' && !liste.length && passt(S, ART[ID + ':umarmen'], a, b)) {
      liste.push({ id: ID + ':umarmen', icon: iconName('umarmen'), order: 0, rang: 3, prio: 0 });
    }
    const stufen = [[], [], [], []];
    for (const e of liste) stufen[e.rang].push(e);
    for (const l of stufen) l.sort(nachRang);
    const out = stufen[3].slice(0, MAX_KNOEPFE);
    const sitRest = nimm(out, stufen[2], Math.min(FREMD_MAX, MAX_KNOEPFE - out.length), dreh);
    nimm(out, stufen[1], MAX_KNOEPFE - out.length, dreh);
    nimm(out, sitRest.concat(stufen[0]), MAX_KNOEPFE - out.length, dreh);
    out.sort(nachOrder);
    return out;
  }
  function nachOrder(x, y) { return x.order - y.order || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0); }
  function nachRang(x, y) { return y.rang - x.rang || y.prio - x.prio || nachOrder(x, y); }

  // Eine Handlung starten (Rad oder andere Packs) über den Kern (runAction → run der Aktion)
  function starten(S, a, id, b, opts) {
    if (!a || !b || !PS.R.actions[id]) return false;
    return !!PS.Sim.Autonomy.runAction(S, a, id, b.id, { fromUser: !opts || opts.fromUser !== false });
  }

  // ---------------------------------------------------------------------------
  // Das Rad (UI-Modus): Laufzeit, nie gespeichert
  let rad = null;        // { S, a, b, list, t0, cx, cy, wx, wy }
  const KNOPF = ID + ':knopf';
  const KNOPF_BILD = 'ui.' + KNOPF;
  // Knopf-Versätze für 1..6 Knöpfe: erster oben, dann im Uhrzeigersinn (gerundet, nichts gedreht)
  const OFF = [[]];
  for (let n = 1; n <= MAX_KNOEPFE; n++) {
    const row = [];
    for (let i = 0; i < n; i++) {
      const w = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      row.push([Math.round(Math.cos(w) * RADIUS), Math.round(Math.sin(w) * RADIUS)]);
    }
    OFF.push(row);
  }

  const ansicht = (V) => V || PS.view;
  // Mittelpunkt in Bildschirmkoordinaten: Kopfmitte des Ziels, ganz im Bild (2 px Rand), nie verkleinert
  function radMitte(V) {
    const S = rad.S, b = findeZiel(S, rad.b);
    const v = ansicht(V);
    if (b) {
      const h = hoehe(b);
      rad.wx = b.x;
      rad.wy = b.y - h + Math.round(h * 0.25);
    }
    const r = RADIUS + 8 + 2;
    rad.cx = Math.round(U.clamp(rad.wx - v.camX, r, Math.max(r, v.viewW - r)));
    rad.cy = Math.round(U.clamp(rad.wy + (v.extra || 0), r, Math.max(r, v.H - r)));
  }

  function radOeffnen(S, a, b) {
    if (!S || !a || !b) return false;
    let akt = a, ziel = b;
    if (istTier(S, a) && istFigur(S, b)) { akt = b; ziel = a; }                       // Tier auf Figur
    else if (istFigur(S, a) && istFigur(S, b) && stufe(a) === 'baby' && stufe(b) !== 'baby') { akt = b; ziel = a; }
    if (!istFigur(S, akt)) return false;
    const d = daten(S);
    const list = eintraege(S, akt, ziel, d.dreh);
    if (!list.length) return false;
    if (rad) radSchliessen(S);
    rad = { S, a: akt.id, b: ziel.id, list, t0: S.time || 0, cx: 0, cy: 0, wx: ziel.x, wy: ziel.y };
    radMitte(null);
    if (!PS.UI.pushMode(RAD)) { rad = null; return false; }
    d.dreh = (d.dreh + 1) % 1e6;
    schauen(akt, ziel);
    ton('pop', ziel, { volume: 0.4 });
    return true;
  }

  function radSchliessen(S) {
    const war = !!rad;
    rad = null;
    if (PS.UI.mode() === RAD) PS.UI.popMode();
    return war;
  }

  function waehlen(S, i) {
    if (!rad || !rad.list[i]) return false;
    const e = rad.list[i];
    S = S || rad.S;
    const a = findeFigur(S, rad.a), b = findeZiel(S, rad.b);
    radSchliessen(S);
    if (!a || !b) return false;
    ton('pop', a);
    if (a.mode === 'fall') {   // noch nicht gelandet: gleich nach dem Aufkommen starten
      lauf(S).spaeter = { a: a.id, b: b.id, id: e.id, bis: (S.time || 0) + 3 };
      return true;
    }
    const ok = starten(S, a, e.id, b, { fromUser: true });
    if (!ok) plappern(S, a, 'happy', 1);   // nie ein „Nein“: die Figur plappert freundlich
    return ok;
  }

  // Welcher Knopf liegt unter dem Finger? (Bildschirmkoordinaten; Treffer 20×20, Knöpfe 22 px auseinander)
  function knopfBei(sx, sy) {
    if (!rad) return -1;
    const off = OFF[rad.list.length];
    for (let i = 0; i < rad.list.length; i++) {
      if (Math.abs(sx - (rad.cx + off[i][0])) <= 10 && Math.abs(sy - (rad.cy + off[i][1])) <= 10) return i;
    }
    return -1;
  }

  function radDown(p) {
    if (!rad || !p) return false;
    radMitte(null);
    const i = knopfBei(p.sx, p.sy);
    if (i >= 0) waehlen(rad.S, i);
    else { const S = rad.S; radSchliessen(S); PS.Sim.sfx('tap', { volume: 0.5 }); }
    return true;
  }

  // Runder Knopf 16×16 aus gestapelten Rechtecken (03 §5.14), einmal als Sprite
  function knopfBild(x, y) {
    const A = PS.Art;
    A.R(x + 5, y, 6, 16, C.ink); A.R(x + 3, y + 1, 10, 14, C.ink); A.R(x + 2, y + 2, 12, 12, C.ink);
    A.R(x + 1, y + 3, 14, 10, C.ink); A.R(x, y + 5, 16, 6, C.ink);
    A.R(x + 6, y + 1, 4, 14, CREME); A.R(x + 4, y + 2, 8, 12, CREME); A.R(x + 3, y + 3, 10, 10, CREME);
    A.R(x + 2, y + 4, 12, 8, CREME); A.R(x + 1, y + 6, 14, 4, CREME);
    A.R(x + 4, y + 13, 8, 1, KNOPF_SCHATTEN); A.R(x + 2, y + 11, 2, 1, KNOPF_SCHATTEN); A.R(x + 12, y + 11, 2, 1, KNOPF_SCHATTEN);
  }


  function radZeichnen(g, S, V) {
    if (!rad) return;
    const A = PS.Art;
    const v = ansicht(V);
    radMitte(V);
    const t = (S && S.time != null ? S.time : rad.t0) - rad.t0;
    // Welt dahinter höchstens 15 % gedämpft, über 0,5 s eingeblendet (03 §3.4)
    const dim = Math.min(1, Math.max(0, t) / 0.5) * 0.13;
    if (dim > 0) { g.globalAlpha = dim; A.R(0, 0, v.viewW, v.H, C.ink); g.globalAlpha = 1; }
    // HD: Knopf ui.miteinander:knopf (Pivot oben links), Symbol icon.<name> über A.icon; sonst der alte Knopf
    const hd = bild(KNOPF_BILD);
    const knopf = hd ? null : A.sprite(KNOPF, 16, 16, knopfBild);
    const off = OFF[rad.list.length];
    for (let i = 0; i < rad.list.length; i++) {
      const k = U.clamp((t - i * 0.03) / 0.15, 0, 1);
      if (k <= 0) continue;
      const e = U.easeOutBack(k);
      const x = rad.cx + Math.round(off[i][0] * e), y = rad.cy + Math.round(off[i][1] * e);
      if (hd) A.spr(KNOPF_BILD, x - 8, y - 8);
      else knopf.draw(x - 8, y - 8);
      A.icon(rad.list[i].icon, x - 3, y - 4);
    }
  }

  // ---------------------------------------------------------------------------
  // Herzreihen: beim Auswählen 2 s über den anderen; neue Herzen hüpfen auf (Render-Schicht)
  function herzBild(x, y, col, hell) {
    const A = PS.Art;
    A.R(x, y, 2, 1, col); A.R(x + 3, y, 2, 1, col); A.R(x, y + 1, 5, 1, col); A.R(x + 1, y + 2, 3, 1, col); A.P(x + 2, y + 3, col);
    if (hell) A.P(x + 1, y + 1, hell);
  }
  // Herz als Zeichner { draw(x, y) } (x, y = linke obere Ecke): HD-Bild ui.miteinander:herz.<art> (Pivot oben
  // links), sonst das alte 5×4-Bild aus Rechtecken. Die Wahl fällt je Bild neu (Bilder können nachladen).
  const HERZ_SPRITES = {}, HERZ_HD = {};
  function herzSprite(art) {
    const name = 'ui.' + ID + ':herz.' + art;
    if (bild(name)) {
      return HERZ_HD[art] || (HERZ_HD[art] = { key: name, w: 5, h: 4, draw(x, y) { PS.Art.spr(name, x, y); } });
    }
    let s = HERZ_SPRITES[art];
    if (!s) {
      const col = art === 'gold' ? GOLD : art === 'leer' ? HERZ_LEER : HERZ;
      const hell = art === 'gold' ? GOLD_HELL : art === 'leer' ? null : HERZ_HELL;
      s = HERZ_SPRITES[art] = PS.Art.sprite(ID + ':herz-' + art, 5, 4, function (x, y) { herzBild(x, y, col, hell); });
    }
    return s;
  }

  function zeigeHerzen(S, c, dauer) {
    if (!c || !istFigur(S, c)) return 0;
    const r = lauf(S);
    r.anz.length = 0;
    let n = 0;
    for (const o of S.chars) {
      if (o === c || ortVon(o) !== ortVon(c) || n >= 12) continue;
      r.anz.push({ id: o.id, n: herzen(S, c, o), t0: S.time, bis: S.time + (dauer || 2), neu: false });
      n++;
    }
    return n;
  }
  function zeigePaar(S, a, b, n) {
    const r = lauf(S);
    for (const c of [a, b]) {
      if (!c) continue;
      for (let i = r.anz.length - 1; i >= 0; i--) if (r.anz[i].id === c.id) r.anz.splice(i, 1);
      if (r.anz.length < 12) r.anz.push({ id: c.id, n, t0: S.time, bis: S.time + 2.4, neu: true });
    }
  }

  function herzenZeichnen(A, S, view) {
    const r = S._miteinander;
    if (!r || !r.anz.length) return;
    const g = A.g();
    const voll = herzSprite('voll'), gold = herzSprite('gold'), leer = herzSprite('leer');
    for (let i = 0; i < r.anz.length; i++) {
      const z = r.anz[i];
      if (S.time > z.bis) continue;
      const c = findeFigur(S, z.id);
      if (!c || (view && view.loc && ortVon(c) !== view.loc) || c.mode === 'travel') continue;
      const n = U.clamp(z.n | 0, 0, 5);
      const breite = Math.max(1, n) * 6 - 1;
      const x0 = Math.round(c.x) - Math.floor(breite / 2), y0 = Math.round(c.y) - hoehe(c) - 9;
      const rest = z.bis - S.time;
      g.globalAlpha = U.clamp(rest / 0.4, 0, 1);
      if (n === 0) leer.draw(x0, y0);
      for (let k = 0; k < n; k++) {
        const hop = z.neu && k === n - 1 ? Math.round(Math.abs(Math.sin(Math.min(1, (S.time - z.t0) / 0.5) * Math.PI)) * 3) : 0;
        (n === 5 ? gold : voll).draw(x0 + k * 6, y0 - hop);
      }
    }
    g.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------
  function besteFreunde(S, a, b) {
    if (!a || !b) return false;
    const d = S.ext && S.ext[ID];
    return !!d && d.beste.indexOf(paar(idVon(a), idVon(b))) >= 0;
  }
  function feiern(S, a, b) {
    const d = daten(S), p = paar(a.id, b.id);
    if (d.beste.indexOf(p) >= 0) return false;
    if (d.beste.length >= 300) d.beste.shift();
    d.beste.push(p);
    for (const c of [a, b]) {
      puff(S, c, 'sparkle', c.x, c.y - hoehe(c) - 2, 10, { spread: 9, color: GOLD });
      puff(S, c, P('konfetti'), c.x, c.y - hoehe(c) - 6, 8, { spread: 10, vy: -30, g: 60, life: 1.6 });
      freude(c, 1.4);
      gefuehl(S, c, 'gluecklich', 3);
      plappern(S, c, 'excited', 3);
    }
    ton(P('social_friends'), a);
    PS.emit(ID + ':besteFreunde', { S, a, b });
    return true;
  }

  // Necken endet immer mit Versöhnen: nach 40 s versöhnt die Figur sich selbst (oder es löst sich mit Herzen)
  function neckenAufraeumen(S) {
    const d = S.ext && S.ext[ID];
    if (!d || !d.necken) return;
    const jetzt = zeit(S);
    for (const p of Object.keys(d.necken)) {
      const e = d.necken[p];
      if (jetzt - e.t < 40 && jetzt >= e.t) continue;
      const ids = p.split('|');
      const a = findeFigur(S, e.von), b = findeFigur(S, ids[0] === e.von ? ids[1] : ids[0]);
      if (a && b && frei(S, a) && steht(b) && ortVon(a) === ortVon(b) && starten(S, a, ID + ':versoehnen', b, { fromUser: false })) continue;
      delete d.necken[p];
      if (a && b) {
        puff(S, b, P('herzchen'), b.x, b.y - hoehe(b) - 4, 4, { spread: 6, vy: -20, life: 1.2 });
        gefuehl(S, b, 'gluecklich', 2);
      }
    }
  }

  // Huckepack-Aufsicht: niemand bleibt aus Versehen getragen
  function huckeAufsicht(S) {
    const r = S._miteinander;
    if (!r || !r.hucke.length) return;
    const jetzt = zeit(S);
    for (let i = r.hucke.length - 1; i >= 0; i--) {
      const h = r.hucke[i];
      const b = findeFigur(S, h.b), a = findeFigur(S, h.a);
      if (!b || b.mode !== 'carried') { r.hucke.splice(i, 1); continue; }
      // Träger geht nicht mehr (hochgehoben, verreist, Weg vorbei ohne Ankunft) oder Zeit um: absetzen
      if (jetzt > h.bis || !a || a.mode !== 'walk') {
        PS.Sim.detach(S, b);
        r.hucke.splice(i, 1);
      }
    }
  }

  // Effekte der eigenen Posen (efx) während busy; b.fxT legt der Kern an und rührt es ohne data.obj nicht an
  function posenFx(S, dt) {
    for (const c of S.chars) {
      const b = c.mode === 'busy' ? c.busy : null, pd = b && POSES[b.pose];
      if (!pd || !pd.efx || (b.fxT -= dt) > 0) continue;
      b.fxT = pd.efx.every;
      pd.efx.run(S, c);
    }
  }

  function radPruefen() {
    if (!rad) return;
    const S = rad.S, a = findeFigur(S, rad.a), b = findeZiel(S, rad.b);
    if (!a || !b || a.mode === 'held' || b.mode === 'held' || a.mode === 'travel' || b.mode === 'travel') radSchliessen(S);
  }

  const TUNE = { sozial: 1, herzen: 1 };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 2, coreApi: 2, title: 'Miteinander-Rad & Herzen', canDisable: true,
    requires: ['grundhaus'],
    optional: ['gefuehle', 'charakter', 'album', 'wachsen', 'haustiere', 'kochen'],

    icons: (function () { const o = {}; for (const k of Object.keys(ICONS)) o[iconName(k)] = ICONS[k]; return o; })(),
    poses: POSES,
    faces: FACES,
    particles: PARTICLES,
    sounds: SOUNDS,
    actions: ACTIONS,

    render: [{ id: ID + ':herzen', z: PS.Z.BUBBLES, loc: null, draw: herzenZeichnen }],

    ui: {
      modes: {
        [RAD]: {
          blocksWorld: true,
          enter() {},
          exit() { rad = null; },
          down: radDown,
          move() {},
          up() {},
          draw: radZeichnen,
        },
      },
      settings: {
        autonom: { label: 'Figuren umarmen, spielen und tanzen auch von selbst', type: 'toggle', default: true },
        necken: { label: 'Mildes Necken (nur Eigenschaft „frech“, danach immer Versöhnen)', type: 'toggle', default: true },
        herzen: { label: 'Herzreihen beim Auswählen einer Figur zeigen', type: 'toggle', default: true },
      },
    },

    on: {
      charDropped(e) {
        if (!e || e.handled || !e.S || !e.c) return;
        const ziel = e.onChar || e.onPet;
        if (ziel && radOeffnen(e.S, e.c, ziel)) e.handled = true;
      },
      petDropped(e) {
        if (!e || e.handled || !e.S || !e.pet || !e.onChar) return;
        if (radOeffnen(e.S, e.onChar, e.pet)) e.handled = true;
      },
      charSelected(e) {
        if (e && e.S && e.c && einstellung('herzen')) zeigeHerzen(e.S, e.c, 2);
      },
      relChanged(e) {
        if (!e || !e.S) return;
        const S = e.S, a = findeFigur(S, idVon(e.a)), b = findeFigur(S, idVon(e.b));
        if (!a || !b) return;
        const f = Number(e.f), prev = Number(e.prev);
        const h = isFinite(f) ? Math.min(5, Math.floor(f / 20)) : 0, hp = isFinite(prev) ? Math.floor(prev / 20) : 0;
        if (h > hp) {
          zeigePaar(S, a, b, h);
          ton(P('social_heart'), a);
          puff(S, a, 'heart', (a.x + b.x) / 2, Math.min(a.y - hoehe(a), b.y - hoehe(b)) - 6, 2, { spread: 4, vy: -14 });
        }
        if (h >= 5) feiern(S, a, b);
      },
      charPickedUp(e) {
        if (rad && e && e.c && (e.c.id === rad.a || e.c.id === rad.b)) radSchliessen(e.S);
      },
      charRemoved(e) {
        if (rad && e && e.c && (e.c.id === rad.a || e.c.id === rad.b)) radSchliessen(e.S);
      },
      viewChanged(e) { if (rad) radSchliessen(e && e.S); },
      stateNew() { rad = null; },
      stateLoaded() { rad = null; },
    },

    tick(S, dt) {
      if (rad) radPruefen();
      posenFx(S, dt);
      const r = S._miteinander;
      if (r && r.spaeter) {
        const w = r.spaeter, a = findeFigur(S, w.a), b = findeZiel(S, w.b);
        if (!a || !b || (S.time || 0) > w.bis || a.mode === 'held') r.spaeter = null;
        else if (a.mode !== 'fall') { r.spaeter = null; starten(S, a, w.id, b, { fromUser: true }); }
      }
    },
    tickSlow(S) {
      neckenAufraeumen(S);
      huckeAufsicht(S);
    },
    loaded(S) { rad = null; lauf(S); },

    save: { sanitize },

    api: {
      /** Herzen 0..5 zwischen zwei Figuren */
      herzen,
      /** Einträge des Rads für a → b: [{ id, icon, order }], höchstens 6, Umarmen zuerst */
      eintraege: (S, a, b) => eintraege(S, a, b, 0),
      radOeffnen, radSchliessen,
      radOffen: () => !!rad,
      /** Knopf i des offenen Rads antippen */
      waehlen,
      /** Handlung direkt starten, z. B. starten(S, a, 'miteinander:umarmen', b) (Einzug: alle umarmen) */
      starten,
      besteFreunde,
      zeigeHerzen,
      /** Wurde die Figur gerade geneckt (und noch nicht versöhnt)? */
      geneckt: (S, c) => !!geneckt(S, c),
      /** nur für Tests: Rad-Zustand, Knopfmitten, Einträge mit Drehung */
      _rad: () => rad,
      _knopfBei: knopfBei,
      _eintraege: eintraege,
    },
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
