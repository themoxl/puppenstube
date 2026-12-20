// Pack „Das Haus nebenan“ (01 Block 18, Welle 2, Ordner-Pack). Datei 00: Registrierung, Spielstand, Ablauf,
// Aktionen, Ereignisse, Einstellungen und öffentliche API. 10-ort.js: Ort 'nachbarn' (Geometrie, Hintergrund,
// Platzierungen, Laternenschein). 20-dinge.js: Dinge, Posen, Partikel, Symbole, Klänge.
//
// Tut: Nebenan steht ein zweites Puppenhaus (blaues Dach, Holzfassade, 2 Geschosse mit je 3 Zimmern, Garten mit
//   Zaun und Pforte, in der Kulisse das eigene Haus). Beim ersten Hinsehen wählt das Kind per Bild (Bildtafel,
//   ersatzweise zwei Bildschilder im Garten):
//   (a) „Familie wohnt schon da“: 2–4 gewürfelte Figuren in einem möblierten Haus, mit Hamster.
//   (b) „Leeres Haus“: weiße Tapeten und Umzugskartons. Auspacken (Antippen-Figur oder Figur auf den Karton)
//       stellt ein Möbelstück auf und macht das Zimmer bunt. Ab 3 Kartons (spätestens am übernächsten Morgen)
//       kommt der Umzugswagen; Antippen lässt die Familie einziehen (gewürfelt, eine Figur aus der Ablage),
//       eine Figur auf den Wagen ziehen lässt genau sie einziehen („selbst gemacht“ geht so auch).
//   Erlebnis: hinübergehen über die Pforte (Portal) oder allein (Aktion besuchen), Erwachsene plaudern am Zaun
//   (Aktion mit Miteinander-Ring), Nachbarskinder klingeln, und die Kind-Figur übernachtet abends nebenan.
//   Die Nachbarn leben von allein (Möbel mit use.ads, kern:schlafen/heimweh über c.home = 'nachbarn').
//   Einrichten des leeren Hauses kostet nichts (Kartons sind ein Geschenk der Straße, kein catalog.price).
// Ort: 'nachbarn' (01 nennt ihn 'nachbarhaus'; die Registry verlangt die Pack-Id). Nachbarn haben home: 'nachbarn'.
// Bietet (PS.Packs.api('nachbarn')): ORT, GEO, waehlen(S, 'familie'|'leer'), auspacken(S, o), umzugswagen(S),
//   einziehen(S), zieheEin(S, c), bewohner(S), bewohnt(S), wahl(S), phase(S).
//   Ereignisse: 'nachbarn:gewaehlt' {S, wahl}, 'nachbarn:eingezogen' {S, chars}, 'nachbarn:ausgepackt' {S, o, typ}.
// Nutzt: PS.Loc (Ort, Reisen, Portale KW4), PS.Life (spawn, setHome, recall, away, bump; KW5/KW7), PS.World
//   (addObject/removeObject), PS.Sim (walkTo, busy, puff, sfx, say, Cmd.use), PS.Cal (phase), PS.UI.panel
//   (Bildtafel), PS.Feelings (aufgeregt, gluecklich), PS.Settings. Ereignisse: viewChanged, dayStart,
//   hotspotTapped, homeChanged. Filter: travelAllowed („Häuser in der Straße: 1“). Kern-Schalter
//   kern.ausfluege („Figuren machen allein Ausflüge“, Entscheidung 15) statt eines eigenen Besuchsschalters.
//   Weich (optional, mit Rückfall): familien-editor (zufallsFigur), besuch, einrichten, berufe, miteinander (ring).
// Kern-Wünsche: keine offen. Tapeten liegen im Hintergrund-Zwischenspeicher, PS.Render.invalidate bei Änderung.
// HD (plan/04, H2 Teil 2): Bilder der Dinge in 20-dinge.js (sprite), Ortsbild und Tapeten-Teile in 10-ort.js
//   (backdropSprite, backdropDyn), Bildtafel hier (ui.nachbarn:wahl_*). Der wegfahrende Umzugswagen ist ein Bild mit
//   Versatz (sprite → { name, dx }); das Ortssymbol 'ui.ort.nachbarn' nimmt der Kern in locButton/mapTile von selbst
//   (die icon-Zeilen des Ortes bleiben Rückfall ohne Bild).
(function (PS) {
  'use strict';
  const U = PS.U;
  // Der Ort heißt wie das Pack: Die Registry verlangt für Orte '<packId>' oder '<packId>:<name>' (01 sagt 'nachbarhaus').
  const ID = 'nachbarn', ORT = ID, HEIM = 'zuhause';
  const T = (n) => ID + ':' + n;

  // ---------------------------------------------------------------------------
  // Geometrie des Nachbarhauses (logische Pixel; Maßstab wie das eigene Haus: Geschoss 64 px, Tür 32 px)
  const GEO = {
    WIDTH: 448,
    HOUSE_L: 76, HOUSE_R: 380,
    FLOOR_Y: [190, 120], CEIL_Y: [126, 56],
    ROOF_BASE: 50, ROOF_TOP: 10, GROUND_Y: 190,
    WALK: [[6, 442], [84, 372]],
    COLS: [[80, 176], [180, 276], [280, 376]],
    WALLS: [[76, 80], [176, 180], [276, 280], [376, 380]],
    STAIR: { bottomX: 186, topX: 230 },
    DOOR_H: 32,
    ZAUN: [0, 72],          // Zaun im linken Garten (Pforte bei PFORTE_X)
    PFORTE_X: 26,
    WAGEN_X: 383, BLUMEN_X: 432,     // Wagen vor der Gartentür, Blumen rechts daneben
    LATERNE_X: 4,
    // Zimmer: Index 0–2 unten, 3–5 oben; Tapete bunt (paper/paper2) oder weiß (leeres Haus)
    ROOMS: [
      { id: T('kueche'), level: 0, col: 0, paper: '#ffe1c2', paper2: '#ffd09f', pattern: 'karo', floor: 'tile' },
      { id: T('wohnen'), level: 0, col: 1, paper: '#f8e6a6', paper2: '#f1d77e', pattern: 'dots', floor: 'wood' },
      { id: T('spielen'), level: 0, col: 2, paper: '#cfe2f6', paper2: '#b5d2ef', pattern: 'stripes', floor: 'wood' },
      { id: T('eltern'), level: 1, col: 0, paper: '#f6d3da', paper2: '#efbcc7', pattern: 'diamonds', floor: 'wood' },
      { id: T('kinder'), level: 1, col: 1, paper: '#e2d8f5', paper2: '#cdbff0', pattern: 'stars', floor: 'wood' },
      { id: T('bad'), level: 1, col: 2, paper: '#c9f0e4', paper2: '#aee5d4', pattern: 'tiles', floor: 'tile' },
    ],
  };
  for (const r of GEO.ROOMS) {
    r.x0 = GEO.COLS[r.col][0];
    r.x1 = GEO.COLS[r.col][1];
    r.y0 = GEO.CEIL_Y[r.level];
    r.y1 = GEO.FLOOR_Y[r.level];
  }
  const ALLE_BUNT = (1 << GEO.ROOMS.length) - 1;

  // Möbel des Nachbarhauses: Grundhaus-Typen mit eigenen Plätzen [name, typ, ebene, x, zimmer]
  const MOEBEL = [
    ['kuehlschrank', 'fridge', 0, 82, 0], ['herd', 'stove', 0, 100, 0], ['tisch', 'table', 0, 124, 0],
    ['sofa', 'sofa', 0, 236, 1],
    ['fernseher', 'tv', 0, 282, 2], ['spielkiste', 'toybox', 0, 306, 2], ['schaukelpferd', 'rockinghorse', 0, 350, 2],
    ['doppelbett', 'bed_double', 1, 82, 3], ['kleiderschrank', 'wardrobe', 1, 134, 3], ['pflanze', 'plant', 1, 162, 3],
    ['kinderbett', 'bed_kid', 1, 242, 4],
    ['badewanne', 'tub', 1, 282, 5], ['toilette', 'toilet', 1, 324, 5], ['waschbecken', 'sink', 1, 344, 5],
  ];
  // Je Zimmer: Fenster (x) und Deckenlampe (x, im Wohnzimmer über dem Sofa statt über der Treppe); im Bad ein Spiegel
  const FENSTER = [140, 244, 318, 96, 196, 346];
  const LAMPE = [123, 249, 323, 123, 223, 323];
  // Kartons im leeren Haus: [Möbel-Index, x des Kartons]
  const KARTONS = [[0, 90], [2, 136], [3, 246], [5, 300], [7, 100], [10, 250], [11, 292], [12, 340]];
  // Bildschilder vor der Wahl (linker Garten, vor dem Zaun)
  const SCHILDER = [['schild_familie', 40], ['schild_leer', 58]];
  const HAMSTER_X = 328;

  // ---------------------------------------------------------------------------
  // Helfer
  const isFn = (f) => typeof f === 'function';
  const data = (S) => S.ext[ID];
  const stage = (c) => PS.Life.stage(c);
  const locOf = (e) => (e && e.loc) || HEIM;
  const findObj = (S, id) => PS.Sim.findObj(S, id);
  const findChar = (S, id) => PS.Sim.findChar(S, id);
  // Zuhause-Gruppe einer Figur ('zuhause' für alte Figuren ohne home, null für Gäste)
  function heim(c) {
    const h = c.home === undefined ? HEIM : c.home;
    if (h == null) return null;
    const L = PS.Loc.get(h);
    return L && L.group ? L.group : h;
  }
  const ortGruppe = (loc) => { const L = PS.Loc.get(loc); return L && L.group ? L.group : loc; };
  const ortDa = () => !!PS.Loc.get(ORT);
  const strasseAn = () => String(PS.Settings.get(ID, 'haeuser')) !== '1';
  const sichtbar = (S, loc) => PS.Sim.isVisible(S, loc);
  // Autonome Wege in die andere Ortsgruppe nur mit dem Kern-Schalter (bis der Kern ihn selbst durchsetzt)
  const ausfluege = () => PS.Settings.get('kern', 'ausfluege') !== false;
  function sfx(S, name, opts) { if (sichtbar(S, ORT)) PS.Sim.sfx(name, opts); }
  function funkeln(S, loc, x, y, n) { PS.Sim.puff(S, loc, 'sparkle', x, y, n || 6, { spread: 8 }); }
  const rect = (o) => PS.Loc.of(o).objRect(o);
  const neuZeichnen = () => PS.Render.invalidate('backdrop:' + ORT);   // Tapeten liegen im Hintergrund

  // Bewohner: Figuren mit Zuhause nebenan, dazu wer nur kurz weg ist (Arbeit, Kita, Ausflug)
  function bewohner(S) {
    const out = [];
    for (const c of S.chars) if (heim(c) === ORT) out.push(c);
    return out;
  }
  function bewohnt(S) {
    if (bewohner(S).length) return true;
    for (const a of PS.Life.away(S)) {
      if (a && a.rec && a.rec.home === ORT && ['arbeit', 'kita', 'ausflug'].indexOf(a.reason) >= 0) return true;
    }
    return false;
  }

  function addObj(S, spec) {
    const o = PS.World.addObject(S, spec);
    return o || null;
  }
  function removeObj(S, o) { return !!o && PS.World.removeObject(S, o.id); }
  function objsOf(S, type) {
    const out = [];
    for (const o of S.objects) if (o.type === type) out.push(o);
    return out;
  }

  // ---------------------------------------------------------------------------
  // Einrichten
  function zimmerBunt(S, i) {
    const d = data(S);
    const bit = 1 << i;
    if (d.bunt & bit) return false;
    d.bunt |= bit;
    neuZeichnen();
    const r = GEO.ROOMS[i];
    const deko = i === 5 ? 'mirror' : 'window';
    addObj(S, { type: deko, loc: ORT, level: r.level, x: FENSTER[i], id: T('fenster_' + i) });
    const lampe = addObj(S, { type: 'ceilinglamp', loc: ORT, level: r.level, x: LAMPE[i], id: T('lampe_' + i) });
    if (lampe) lampe.room = r.id;
    return true;
  }

  function moebelStellen(S, i) {
    const m = MOEBEL[i];
    if (!m) return null;
    const id = T(m[0]);
    if (findObj(S, id)) return findObj(S, id);
    return addObj(S, { type: m[1], loc: ORT, level: m[2], x: m[3], id });
  }

  function hamsterStellen(S) {
    if (findObj(S, T('hamster'))) return null;
    return addObj(S, { type: T('hamsterkaefig'), loc: ORT, level: 0, x: HAMSTER_X, id: T('hamster') });
  }

  // Ein zweites Kinderbett und bei Bedarf obere Kojen. Nur die unveränderte
  // Grundausstattung ergänzen, nie selbst umgestellte Betten zurücksetzen.
  function kinderbettErgaenzen(S) {
    const d = data(S);
    if (!d || d.phase !== 'bewohnt') return;
    // Frühere Nachbarn bleiben als Erinnerung in der Ablage. Nur wer
    // tatsächlich wiederkommt, braucht weiter ein Bett in diesem Haus.
    const familie = bewohner(S);
    for (const a of PS.Life.away(S)) {
      if (a.rec && heim(a.rec) === ORT && (a.returnAt != null || ['arbeit', 'kita', 'ausflug'].includes(a.reason))) familie.push(a.rec);
    }
    const kinder = familie.filter(c => ['kleinkind', 'kind', 'teen'].includes(stage(c))).length;
    const bettbedarf = familie.filter(c => stage(c) !== 'baby').length;
    if (bettbedarf < familie.length && PS.R.types['wachsen:wiege'] &&
        !S.objects.some(o => o.loc === ORT && o.type === 'wachsen:wiege')) {
      const wachsen = PS.Packs.api('wachsen');
      if (wachsen && wachsen.wiegeHolen) PS.Packs.call('wachsen', wachsen.wiegeHolen, S, ORT);
    }
    if (kinder < 2 && familie.length < 4) return;
    const amPlatz = (name, x, type) => {
      const o = findObj(S, T(name));
      return o && o.type === type && locOf(o) === ORT && o.level === 1 && o.x === x && !o.held;
    };
    let plaetze = 0, kleine = 0;
    for (const o of S.objects) {
      if (locOf(o) !== ORT || !istBett(o)) continue;
      const use = PS.R.types[o.type].use;
      const n = use && use.slots ? use.slots.length : 1;
      plaetze += n;
      if (PS.World.hasTag(o, 'kinderbett')) kleine += n;
    }
    const extra = T('kinderbett2');
    if (findObj(S, extra)) d.bettGeprueft = true;
    if (!d.bettGeprueft && kleine < 2 && plaetze < Math.max(4, bettbedarf) &&
        amPlatz('kinderbett', 242, 'bed_kid') && PS.World.isFree(ORT, 1, 184, 30, S, null, 'bed_kid')) {
      if (addObj(S, { id: extra, type: 'bed_kid', loc: ORT, level: 1, x: 184 })) {
        d.bettGeprueft = true; plaetze++;
      }
    }
    const ziel = Math.min(PS.LIMITS.charsPerLoc, bettbedarf);
    if (ziel <= 4 || plaetze >= ziel) return;
    for (const [bett, x, art, zimmer] of [
      ['kinderbett', 242, 'bed_kid', 4], ['kinderbett2', 184, 'bed_kid', 4], ['doppelbett', 82, 'bed_double', 3],
    ]) {
      if (plaetze >= ziel) break;
      const id = T(bett + '-oben'), type = T(art === 'bed_double' ? 'doppelkoje' : 'koje'), t = PS.R.types[type];
      if (!amPlatz(bett, x, art) || findObj(S, id) || !PS.World.isFree(ORT, 1, x, t.w, S, T('fenster_' + zimmer), type)) continue;
      if (addObj(S, { id, type, loc: ORT, level: 1, x })) plaetze += t.use.slots.length;
    }
  }

  function schilderWeg(S) {
    for (const t of [T('schild_familie'), T('schild_leer')]) {
      for (const o of objsOf(S, t)) {
        const r = rect(o);
        funkeln(S, locOf(o), r.x + r.w / 2, r.y + 4, 5);
        removeObj(S, o);
      }
    }
  }

  /**
   * Das Kind wählt per Bild, wie es nebenan aussieht. Nur einmal (bis zum Neubeginn im Elternmenü).
   * @param {'familie'|'leer'} art
   * @returns {boolean} gewählt
   */
  function waehlen(S, art) {
    const d = data(S);
    if (!d || d.wahl || (art !== 'familie' && art !== 'leer')) return false;
    d.wahl = art;
    d.seit = S.day || 0;
    schilderWeg(S);
    if (art === 'familie') {
      for (let i = 0; i < GEO.ROOMS.length; i++) zimmerBunt(S, i);
      for (let i = 0; i < MOEBEL.length; i++) moebelStellen(S, i);
      hamsterStellen(S);
      addObj(S, { type: 'flowers', loc: ORT, level: 0, x: 48, id: T('blumen') });
      addObj(S, { type: 'flowers', loc: ORT, level: 0, x: GEO.BLUMEN_X, id: T('blumen2') });
      d.phase = 'umzug';
      if (!einziehen(S, { still: true })) umzugswagen(S);   // kein Platz für Figuren: dann kommt der Wagen
    } else {
      d.phase = 'einrichten';
      for (let k = 0; k < KARTONS.length; k++) {
        const m = MOEBEL[KARTONS[k][0]];
        const o = addObj(S, { type: T('umzugskarton'), loc: ORT, level: m[2], x: KARTONS[k][1], id: T('karton_' + k) });
        if (o) { o.state.inhalt = KARTONS[k][0]; o.state.raum = m[4]; }
      }
    }
    sfx(S, T('neighbor_box'));
    PS.Sim.puff(S, ORT, 'sparkle', (GEO.HOUSE_L + GEO.HOUSE_R) / 2, 100, 12, { spread: 60 });
    PS.emit(T('gewaehlt'), { S, wahl: art });
    return true;
  }

  /**
   * Karton auspacken: Möbelstück erscheint an seinem Platz, das Zimmer wird bunt (Fenster und Lampe kommen dazu).
   * @returns {object|null} das neue Möbelstück (oder null, wenn der Kern noch kein addObject kann)
   */
  function auspacken(S, o) {
    if (!o || o.type !== T('umzugskarton')) return null;
    const d = data(S);
    const r = rect(o);
    const i = U.clamp(Math.floor(Number(o.state.inhalt) || 0), 0, MOEBEL.length - 1);
    const raum = MOEBEL[i][4];
    const loc = locOf(o);
    removeObj(S, o);
    const neu = loc === ORT ? moebelStellen(S, i) : addObj(S, { type: MOEBEL[i][1], loc, level: o.level, x: o.x });
    if (loc === ORT) zimmerBunt(S, raum);
    if (loc === ORT && i === 10) kinderbettErgaenzen(S);
    d.ausgepackt++;
    sfx(S, T('neighbor_box'), { pitch: U.rand(0.9, 1.1) });
    PS.Sim.sfx('sparkle', { at: loc });
    funkeln(S, loc, r.x + r.w / 2, r.y, 8);
    PS.Sim.puff(S, loc, T('span'), r.x + r.w / 2, r.y + 2, 6, { vy: -40, g: 140, life: 1.2, floor: r.y + r.h, spread: 6 });
    PS.emit(T('ausgepackt'), { S, o: neu, typ: MOEBEL[i][1] });
    if (d.phase === 'einrichten' && d.ausgepackt >= 3) umzugswagen(S);
    return neu;
  }

  /** Der Umzugswagen fährt vor (rechter Garten). @returns {boolean} da */
  function umzugswagen(S) {
    const d = data(S);
    if (d.phase === 'bewohnt' && bewohnt(S)) return false;
    d.phase = 'umzug';
    d.umzugTag = S.day || 0;
    const da = findObj(S, T('wagen'));
    if (da) { da.state.weg = 0; return true; }
    const o = addObj(S, { type: T('umzugswagen'), loc: ORT, level: 0, x: GEO.WAGEN_X, id: T('wagen') });
    if (o) {
      o.state.weg = 0;
      o.state.open = 0;
    }
    sfx(S, T('neighbor_truck'));
    return true;
  }

  // ---------------------------------------------------------------------------
  // Figuren: würfeln, einziehen
  const SKINS = ['#fbe3cf', '#f6d0b1', '#e2a982', '#c68a5c', '#9c6440', '#6e4430'];
  const HAIRS = ['#3b2a2a', '#2e2326', '#8a4b2a', '#c8642e', '#f2c14e', '#f7e3a1'];
  const GREY_HAIRS = ['#b8b2bf', '#eeeae4'];
  const STYLES = ['short', 'long', 'pigtails'];
  const PITCH = { kleinkind: 360, kind: 320, teen: 270, erwachsen: 190, senior: 170 };

  function pickList(list, fallback) { return Array.isArray(list) && list.length ? U.pick(list) : fallback; }
  function farbe(v) { return typeof v === 'string' ? v : v && typeof v.col === 'string' ? v.col : v && typeof v.color === 'string' ? v.color : null; }

  /**
   * Aussehen würfeln: zuerst familien-editor (zufallsFigur(S, { stage, geschlecht? }), Alterstabelle ALTER), sonst
   * (kein Familienbuch, Fehler, Unsinn) aus PS.R.looks bzw. den eigenen Listen, passend zum Alter (graue Haare und
   * Oma-Dutt nur für Senioren, Dutt ab Teen, Bart nur für Große und nie bei 'w'). gs: 'w' | 'm' | sonst offen.
   */
  function wuerfeln(S, st, gs) {
    gs = gs === 'w' || gs === 'm' ? gs : null;
    const fe = PS.Packs.api('familien-editor');
    if (fe && isFn(fe.zufallsFigur)) {
      let sp = null;
      try { sp = fe.zufallsFigur(S, gs ? { stage: st, geschlecht: gs } : { stage: st }); } catch (err) { sp = null; }
      if (sp && sp.look && typeof sp.look === 'object' && typeof sp.look.skin === 'string') return Object.assign({}, sp, { stage: st, home: ORT });
    }
    const looks = PS.R.looks;
    const passt = (f) => (f === 'grosseltern:dutt' ? st === 'senior' : /(^|:)dutt$/.test(f) ? ['teen', 'erwachsen', 'senior'].indexOf(st) >= 0 : true);
    const styles = (looks.hairStyle && typeof looks.hairStyle === 'object' ? Object.keys(looks.hairStyle) : []).filter(passt);
    const outfits = PS.Sim.outfits().length;
    const old = st === 'senior';
    const bunt = (Array.isArray(looks.hair) ? looks.hair : []).map(farbe).filter((h) => h && GREY_HAIRS.indexOf(h) < 0 && !grauLook(h));
    const look = {
      skin: farbe(pickList(looks.skin, null)) || U.pick(SKINS),
      hair: old ? U.pick(GREY_HAIRS) : pickList(bunt, null) || U.pick(HAIRS),
      hairStyle: styles.length && U.chance(0.4) ? U.pick(styles) : U.pick(STYLES),
      outfit: U.randi(0, Math.max(0, outfits - 1)),
      accessories: [],
    };
    if (gs) look.geschlecht = gs;
    if (gs !== 'w' && (st === 'erwachsen' || st === 'senior') && U.chance(0.3)) look.beard = true;
    return { stage: st, look, voice: { pitch: Math.round((PITCH[st] || 200) * U.rand(0.9, 1.1)) }, home: ORT };
  }
  // grau/weiß wie im Familienbuch: fast ohne Farbe und hell (für den Rückfall ohne familien-editor)
  function grauLook(col) {
    const v = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(col)), r = v ? [1, 2, 3].map((i) => parseInt(v[i], 16)) : [0, 99];
    return Math.max(...r) >= 120 && Math.max(...r) - Math.min(...r) <= 28;
  }

  function familieWuerfeln() {
    const out = ['erwachsen'];
    out.push(U.chance(0.25) ? 'senior' : 'erwachsen');
    const kinder = U.randi(0, 2);
    for (let i = 0; i < kinder; i++) out.push(U.pick(['kind', 'kind', 'teen', 'kleinkind']));
    if (U.chance(0.2)) out.splice(1, 1);        // manchmal allein mit Kindern (2–4 Figuren)
    if (out.length < 2) out.push('kind');
    return out;
  }

  function nachEinzug(S, neu, still) {
    const d = data(S);
    if (!neu.length) return false;
    d.phase = 'bewohnt';
    d.familien++;
    kinderbettErgaenzen(S);
    for (const c of S.chars) {
      const h = heim(c);
      if (neu.indexOf(c) >= 0 || h === ORT || h === HEIM) PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 2, quelle: ID });
    }
    for (const c of neu) {
      PS.Sim.say(c, 'excited', 2);
      c.emote = { kind: 'wave', t: 0, dur: 1.0 };
      funkeln(S, locOf(c), c.x, (c.y || GEO.GROUND_Y) - 20, 5);
    }
    if (!still) { PS.Sim.sfx('happy'); }
    const w = findObj(S, T('wagen'));
    if (w) w.state.weg = Math.max(w.state.weg || 0, 0.01);   // Wagen fährt winkend davon
    PS.emit(T('eingezogen'), { S, chars: neu });
    return true;
  }

  /**
   * Eine Familie zieht ein: höchstens eine Figur aus der Ablage (zuletzt ausgezogen), sonst gewürfelt.
   * @param {{still?: boolean}} [opts]
   * @returns {boolean} mindestens eine Figur ist eingezogen
   */
  function einziehen(S, opts) {
    const d = data(S);
    if (!d || !d.wahl) return false;
    const w = findObj(S, T('wagen'));
    // Beim Einzug stehen die Leute an verschiedenen Stationen. Am Wagen
    // bleiben alle auf der begehbaren Wiese vor der Tür.
    const plaetze = w ? [w.x - 6, w.x + 10, w.x + 26, w.x + 42] : [110, 228, 337, 153];
    const platz = i => U.clamp(plaetze[i], GEO.WALK[0][0], GEO.WALK[0][1]);
    const neu = [];
    // aus der Ablage: wer zuletzt ausgezogen ist (gelöscht wird nie, 02 §4.10)
    const away = PS.Life.away(S);
    for (let i = away.length - 1; i >= 0 && !neu.length; i--) {
      const a = away[i];
      if (!a || !a.rec || a.reason !== 'auszug') continue;     // auch wer bei uns ausgezogen ist, zieht gern nebenan ein
      const c = PS.Life.recall(S, a.rec.id, { loc: ORT, level: 0, x: platz(0) });
      if (c) { PS.Life.setHome(S, c, ORT); neu.push(c); }
    }
    const plan = familieWuerfeln();
    for (let i = neu.length; i < plan.length; i++) {
      const c = PS.Life.spawn(S, wuerfeln(S, plan[i]), { loc: ORT, level: 0, x: platz(i) });
      if (c) { if (c.home !== ORT) PS.Life.setHome(S, c, ORT); neu.push(c); }
    }
    if (neu.length) hamsterStellen(S);
    return nachEinzug(S, neu, opts && opts.still);
  }

  /** Genau diese Figur zieht nebenan ein (Figur auf den Umzugswagen gezogen). @returns {boolean} */
  function zieheEin(S, c) {
    if (!c || heim(c) === ORT) return false;
    if (PS.Life.setHome(S, c, ORT) === false && c.home !== ORT) return false;
    if (locOf(c) !== ORT) PS.Sim.walkTo(S, c, { loc: ORT, level: 0, x: GEO.HOUSE_L + 24 }, { action: T('besuchen'), loc: ORT });
    hamsterStellen(S);
    return nachEinzug(S, [c], false);
  }

  // ---------------------------------------------------------------------------
  // Bildtafel beim ersten Hinsehen (UI; unter Node gibt es keine Tafel, dann bleiben die Schilder)
  // HD (plan/04 §8): Kachelbild 'ui.nachbarn:wahl_familie' / '..._leer' (96×88 = Kachel 48×44), oben links
  // angelegt und mittig in der Kachel; ohne Bild (oder zu kleine Kachel) die Rechtecke wie bisher.
  const TAFEL_W = 48, TAFEL_H = 44;
  function tafelBild(A, x, y, w, h, leer) {
    const bild = 'ui.' + T(leer ? 'wahl_leer' : 'wahl_familie');
    if (A.spr && w >= TAFEL_W && h >= TAFEL_H && PS.Sprites && PS.Sprites.drawable(bild) &&
        A.spr(bild, x + Math.floor((w - TAFEL_W) / 2), y + Math.floor((h - TAFEL_H) / 2), false, 'oben')) return;
    const C = PS.C;
    const cx = x + Math.floor(w / 2);
    A.R(x + 2, y + h - 8, w - 4, 6, C.grass);
    for (let i = 0; i < 9; i++) A.R(cx - 1 - i * 2, y + 6 + i, 2 + i * 4, 1, i % 3 ? '#5b8fd5' : '#4a77b8');
    A.box(cx - 15, y + 15, 30, 22, leer ? '#fffaf2' : '#c98b55');
    A.R(cx - 14, y + 26, 28, 1, C.ink);
    if (leer) {
      A.box(cx - 12, y + 29, 8, 7, '#d9a86a'); A.R(cx - 11, y + 31, 6, 1, '#f3d9a0');
      A.box(cx + 3, y + 29, 8, 7, '#d9a86a'); A.R(cx + 4, y + 31, 6, 1, '#f3d9a0');
      A.box(cx - 6, y + 18, 8, 7, '#d9a86a'); A.R(cx - 5, y + 20, 6, 1, '#f3d9a0');
    } else {
      const heads = ['#f6d0b1', '#9c6440', '#e2a982'];
      for (let i = 0; i < 3; i++) {
        A.R(cx - 11 + i * 8, y + 28 - (i === 2 ? -2 : 0), 5, 5, heads[i]);
        A.R(cx - 11 + i * 8, y + 27 - (i === 2 ? -2 : 0), 5, 2, i === 1 ? '#2e2326' : '#8a4b2a');
      }
      A.R(cx - 10, y + 18, 6, 5, C.glass); A.R(cx + 4, y + 18, 6, 5, C.glass);
      A.R(cx + 10, y + 33, 4, 3, '#f2c79a'); A.P(cx + 13, y + 33, C.ink);
    }
  }

  function tafelOeffnen(S) {
    const P = PS.UI.panel;
    if (P.isOpen()) return false;
    const pick = (art) => (S2) => { waehlen(S2 || S, art); };   // die Tafel geht danach von selbst zu
    return P.open({
      id: T('wahl'), pack: ID,
      tabs: [{ icon: T('haus'), items: [
        { id: T('wahl_familie'), draw(A, x, y, w, h) { tafelBild(A, x, y, w, h, false); }, tap: pick('familie') },
        { id: T('wahl_leer'), draw(A, x, y, w, h) { tafelBild(A, x, y, w, h, true); }, tap: pick('leer') },
      ] }],
    });
  }

  // ---------------------------------------------------------------------------
  // Aktionen (02 §4.7)
  const GROSS = ['teen', 'erwachsen', 'senior'];
  const LAEUFT = ['kind', 'teen', 'erwachsen', 'senior'];
  const anderesHaus = (c) => { const h = heim(c); return h === HEIM ? ORT : h === ORT ? HEIM : null; };
  const frei = (c) => c.mode === 'idle';

  const ACTIONS = {
    // Hinübergehen zu den anderen (beide Richtungen), tagsüber, wenn nebenan jemand wohnt
    [T('besuchen')]: {
      band: 'wunsch', stages: LAEUFT, cooldown: 300,
      plan(S, c, ctx) {
        const d = data(S);
        if (!d || d.phase !== 'bewohnt' || !strasseAn() || !ausfluege()) return null;
        if (ctx && ctx.phase && ctx.phase !== 'tag') return null;
        const ziel = anderesHaus(c);
        if (!ziel || ortGruppe(locOf(c)) !== heim(c) || !PS.Loc.get(ziel)) return null;
        if (ziel === HEIM && !S.chars.some((x) => heim(x) === HEIM)) return null;
        const fun = ctx && isFn(ctx.urgency) ? ctx.urgency(c, 'fun') : 30;
        return { score: 14 + fun * 0.25, target: ziel };
      },
      run(S, c, plan) {
        const L = PS.Loc.get(plan.target);
        if (!L) return false;
        const e = L.entry || { level: 0, x: 20 };
        const x = plan.target === ORT ? GEO.HOUSE_L + U.randi(-30, 40) : e.x + U.randi(-24, 12);
        return !!PS.Sim.walkTo(S, c, { loc: plan.target, level: 0, x }, { action: T('besuchen'), loc: plan.target });
      },
      arrive(S, c, goal) {
        const d = data(S);
        d.besuche++;
        PS.Sim.say(c, 'happy', 2);
        PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID });
        PS.Sim.busy(S, c, { dur: 1.2, pose: T('winken'), action: T('besuchen'), data: {} });
      },
    },

    // Erwachsene plaudern am Zaun (oder wo sie sich treffen); Eintrag im Miteinander-Rad
    [T('plaudern')]: {
      band: 'wunsch', stages: GROSS, cooldown: 200,
      ring: { icon: T('zaun'), on: 'char', minHerzen: 0, when(S, a, b) { const ha = heim(a), hb = heim(b); return ha !== hb && (ha === ORT || hb === ORT); } },
      plan(S, c, ctx) {
        const d = data(S);
        if (!d || d.phase !== 'bewohnt') return null;
        const loc = locOf(c);
        if (loc !== ORT && loc !== HEIM) return null;
        const hc = heim(c);
        for (const b of S.chars) {
          if (b === c || locOf(b) !== loc || !frei(b) || GROSS.indexOf(stage(b)) < 0) continue;
          const hb = heim(b);
          if (hb !== hc && (hb === ORT || hc === ORT)) return { score: 18, target: b.id };
        }
        return null;
      },
      run(S, c, plan) {
        const b = findChar(S, plan.target);
        if (!b || b === c) return false;
        const loc = locOf(b);
        const x = loc === ORT ? GEO.ZAUN[1] - 14 : PS.Loc.get(loc).clampX(b.level, b.x + (b.x > c.x ? -12 : 12));
        const ok = PS.Sim.walkTo(S, c, { loc, level: loc === ORT ? 0 : b.level, x }, { action: T('plaudern'), partner: b.id, fuehrt: true });
        if (ok && frei(b)) PS.Sim.walkTo(S, b, { loc, level: loc === ORT ? 0 : b.level, x: x + 12 }, { action: T('plaudern'), partner: c.id });
        return !!ok;
      },
      arrive(S, c, goal) {
        PS.Sim.say(c, 'happy', 3);
        PS.Sim.busy(S, c, { dur: 6, pose: T('plaudern'), action: T('plaudern'), data: { partner: goal.partner, fuehrt: !!goal.fuehrt } });
      },
      done(S, c, dat, interrupted) {
        if (interrupted || !dat || !dat.fuehrt) return;
        const b = findChar(S, dat.partner);
        if (!b) return;
        PS.Life.bump(S, c, b, 2);
        PS.Sim.puff(S, locOf(c), 'heart', (c.x + b.x) / 2, (c.y || GEO.GROUND_Y) - 28, 2, { spread: 6 });
        PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID });
        PS.Feelings.cause(S, b, 'gluecklich', { staerke: 1, quelle: ID });
      },
    },

    // Ein Nachbarskind klingelt nachmittags bei uns: unsere Kinder sind für heute Abend eingeladen
    [T('klingeln')]: {
      band: 'wunsch', stages: ['kind', 'teen'], cooldown: 480,
      plan(S, c, ctx) {
        const d = data(S);
        if (!d || d.phase !== 'bewohnt' || heim(c) !== ORT || !strasseAn() || !ausfluege() || !PS.Settings.get(ID, 'uebernachten')) return null;
        if (d.einladung === (S.day || 0) || (ctx && ctx.phase && ctx.phase !== 'tag') || (S.clock || 0) < 0.35) return null;
        if (!S.chars.some((x) => heim(x) === HEIM && (stage(x) === 'kind' || stage(x) === 'teen'))) return null;
        return { score: 16, target: HEIM };
      },
      run(S, c) {
        const L = PS.Loc.get(HEIM);
        const e = (L && L.entry) || { level: 0, x: 384 };
        return !!PS.Sim.walkTo(S, c, { loc: HEIM, level: e.level || 0, x: e.x - 4 }, { action: T('klingeln') });
      },
      arrive(S, c) {
        klingeln(S, HEIM, c);
        PS.Sim.busy(S, c, { dur: 2, pose: T('winken'), action: T('klingeln'), data: {} });
      },
    },

    // Eingeladen: abends geht die Kind-Figur nebenan ins Bett (übernachten)
    [T('uebernachten')]: {
      band: 'routine', stages: ['kind', 'teen'], cooldown: 400,
      plan(S, c, ctx) {
        const d = data(S);
        if (!d || d.einladung !== (S.day || 0) || heim(c) !== HEIM || !PS.Settings.get(ID, 'uebernachten')) return null;
        if (locOf(c) !== ORT && !ausfluege()) return null;
        const ph = ctx && ctx.phase ? ctx.phase : PS.Cal.phase(S);
        if (ph !== 'abend' && ph !== 'nacht') return null;
        const bett = freiesBett(S);
        return bett ? { score: 70, target: bett.id } : null;
      },
      run(S, c, plan) {
        const bett = findObj(S, plan.target);
        if (!bett) return false;
        if (locOf(c) === ORT) return !!PS.Sim.Cmd.use(S, c, bett);
        return !!PS.Sim.walkTo(S, c, { loc: ORT, level: 0, x: GEO.HOUSE_L + 20 }, { action: T('uebernachten'), bett: bett.id });
      },
      arrive(S, c, goal) {
        const bett = findObj(S, goal.bett) || freiesBett(S);
        PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 2, quelle: ID });
        if (bett) PS.Sim.Cmd.use(S, c, bett);
      },
    },
  };

  const istBett = (o) => PS.World.hasTag(o, 'bett');
  function freiesBett(S) {
    let best = null;
    for (const o of S.objects) {
      if (locOf(o) !== ORT || o.held || !istBett(o)) continue;
      const occ = o.occ || [];
      if (occ.length && occ.every(Boolean)) continue;
      if (!best || PS.World.hasTag(o, 'kinderbett')) best = o;
    }
    return best;
  }

  // Klingel an einer Haustür: ding-dong, jemand drinnen winkt
  function klingeln(S, loc, wer) {
    const d = data(S);
    PS.Sim.sfx(T('neighbor_bell'), { at: loc });
    if (loc === HEIM && wer) {
      d.einladung = S.day || 0;
      for (const c of S.chars) {
        if (heim(c) !== HEIM || locOf(c) !== HEIM) continue;
        const st = stage(c);
        if (st === 'kind' || st === 'teen') {
          c.emote = { kind: 'wave', t: 0, dur: 1.0 };
          PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 2, quelle: ID });
        }
      }
      if (wer) { wer.emote = { kind: 'wave', t: 0, dur: 1.0 }; PS.Sim.say(wer, 'excited', 2); }
      return;
    }
    for (const c of S.chars) {
      if (locOf(c) === loc && heim(c) === ORT && frei(c)) {
        c.emote = { kind: 'wave', t: 0, dur: 1.0 };
        PS.Sim.say(c, 'happy', 2);
        break;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Spielstand
  function sanitize(raw) {
    const d = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const int = (v, lo, hi, def) => { const n = Number(v); return isFinite(n) ? U.clamp(Math.floor(n), lo, hi) : def; };
    const dayOrNull = (v) => (v == null || !isFinite(Number(v)) ? null : int(v, -1e6, 1e6, null));
    const wahl = d.wahl === 'familie' || d.wahl === 'leer' ? d.wahl : null;
    let phase = ['wahl', 'einrichten', 'umzug', 'bewohnt'].indexOf(d.phase) >= 0 ? d.phase : 'wahl';
    if (!wahl) phase = 'wahl';
    else if (phase === 'wahl') phase = wahl === 'leer' ? 'einrichten' : 'bewohnt';
    return {
      wahl, phase, ...(d.bettGeprueft === true ? { bettGeprueft: true } : {}),
      bunt: int(d.bunt, 0, ALLE_BUNT, wahl === 'familie' ? ALLE_BUNT : 0),
      ausgepackt: int(d.ausgepackt, 0, 1000, 0),
      familien: int(d.familien, 0, 1e6, 0),
      besuche: int(d.besuche, 0, 1e9, 0),
      seit: dayOrNull(d.seit),
      umzugTag: dayOrNull(d.umzugTag),
      einladung: dayOrNull(d.einladung),
    };
  }

  // Neubeginn (Elternmenü): Bewohner ziehen winkend in die Ablage, Möbel des Hauses verschwinden, Bildwahl neu
  function neuBeginnen(S) {
    for (const c of bewohner(S).slice()) PS.Life.remove(S, c.id, 'auszug');
    for (const o of S.objects.slice()) {
      if (locOf(o) !== ORT || o.id.indexOf(ID + ':') !== 0) continue;
      if (o.id === T('pforte_heim') || o.id === T('laterne')) continue;
      removeObj(S, o);
    }
    S.ext[ID] = sanitize(undefined);
    neuZeichnen();
    for (const sch of SCHILDER) {
      if (!objsOf(S, T(sch[0])).length) addObj(S, { type: T(sch[0]), loc: ORT, level: 0, x: sch[1], id: T(sch[0]) });
    }
  }

  // Aufräumen je Spielsekunde: Kartons nach dem Auspacken, abgefahrener Wagen, Schilder nach der Wahl,
  // Laternen für den Lichtschein (Laufzeitfeld S._nachbarnLicht)
  function tickSlow(S) {
    const d = data(S);
    if (!d) return;
    const licht = S._nachbarnLicht || (S._nachbarnLicht = []);
    licht.length = 0;
    // Noch nicht gewählt: die Bildschilder funkeln alle 4 s ein wenig (nur wenn man hinsieht)
    const hinweis = !d.wahl && sichtbar(S, ORT) && (S._nachbarnT = ((S._nachbarnT || 0) + 1) % 4) === 0;
    for (let i = S.objects.length - 1; i >= 0; i--) {
      const o = S.objects[i];
      if (!o) continue;
      if (o.type === T('umzugskarton') && o.state.auspacken) auspacken(S, o);
      else if (o.type === T('umzugswagen') && o.state.weg >= 1) removeObj(S, o);
      else if (o.type === T('schild_familie') || o.type === T('schild_leer')) {
        if (d.wahl) removeObj(S, o);
        else if (hinweis) { const r = rect(o); PS.Sim.puff(S, ORT, 'sparkle', r.x + r.w / 2, r.y + 2, 2, { spread: 6 }); }
      }
      else if (o.type === T('laterne')) licht.push(o);
    }
  }

  // ---------------------------------------------------------------------------
  const API = {
    ORT, GEO, MOEBEL, KARTONS, SCHILDER,
    waehlen, auspacken, umzugswagen, einziehen, zieheEin, bewohner, bewohnt, klingeln, tafelOeffnen, neuBeginnen,
    wuerfeln, heim, sanitize,
    wahl: (S) => (data(S) ? data(S).wahl : null),
    phase: (S) => (data(S) ? data(S).phase : 'wahl'),
  };

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Das Haus nebenan', canDisable: true,
    requires: ['grundhaus'], optional: ['familien-editor', 'besuch', 'einrichten', 'berufe', 'miteinander', 'gefuehle', 'geld'],

    actions: ACTIONS,

    on: {
      charSpawned({ S, c }) { if (heim(c) === ORT) kinderbettErgaenzen(S); },
      charStageChanged({ S, c }) { if (heim(c) === ORT) kinderbettErgaenzen(S); },
      viewChanged(e) {
        const d = e.S && data(e.S);
        if (d && e.loc === ORT && !d.wahl) tafelOeffnen(e.S);
      },
      dayStart(e) {
        const S = e.S, d = data(S);
        if (!d || !d.wahl) return;
        const day = S.day || 0;
        if (d.phase === 'einrichten' && (d.ausgepackt >= 1 || day - (d.seit || 0) >= 2)) umzugswagen(S);
        else if (d.phase === 'umzug' && d.umzugTag != null && day > d.umzugTag) einziehen(S, { still: true });
        else if (d.phase === 'bewohnt' && !bewohnt(S)) umzugswagen(S);     // Haus leer: neue Nachbarn kommen
      },
      hotspotTapped(e) {
        const h = e.hotspot;
        if (e.loc !== ORT || !h || (h.id !== 'haustuer' && (!h.tags || h.tags.indexOf('haustuer') < 0))) return;
        klingeln(e.S, ORT, null);
      },
      homeChanged(e) {
        const d = e.S && data(e.S);
        if (!d || e.to !== ORT) return;
        if (!d.wahl) { d.wahl = 'familie'; schilderWeg(e.S); }
        if (d.phase !== 'bewohnt') { d.phase = 'bewohnt'; d.familien++; }
        kinderbettErgaenzen(e.S);
      },
    },

    filters: {
      // „Häuser in der Straße: 1“: nur Bewohner gehen noch hinüber (nach Hause)
      travelAllowed(v, e) {
        if (!v || !e || e.to !== ORT || strasseAn()) return v;
        return !!(e.e && heim(e.e) === ORT);
      },
    },

    tickSlow,
    loaded(S) { S._nachbarnLicht = []; kinderbettErgaenzen(S); },

    ui: {
      settings: {
        haeuser: { label: 'Häuser in der Straße', type: 'choice', choices: [['2', '2 (mit Nachbarhaus)'], ['1', '1 (nur unser Haus)']], default: '2' },
        uebernachten: { label: 'Nachbarskinder klingeln, Übernachten nebenan', type: 'toggle', default: true },
      },
      parentMenu: [{
        id: T('neu'), label: 'Nachbarhaus neu beginnen (Bewohner ziehen in die Ablage)', order: 60, danger: true,
        confirm: 'Wirklich? Noch einmal tippen', run(S) { neuBeginnen(S); return 'Erledigt.'; },
      }],
    },

    save: { sanitize },
    api: API,
  });
})(globalThis.PS = globalThis.PS || {});
