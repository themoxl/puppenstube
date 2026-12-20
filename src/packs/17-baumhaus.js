// Pack „Baumhaus“ (01 §3 Nr. 32, Welle 3, Größe M). Ein Baumhaus im Gartenbaum mit Strickleiter, Rutsche,
// Seilbahn, Fernrohr, Geheimkiste, Fahne, Lichterkette, Vogelhaus, Windspiel und Kissenecke.
//
// Tut: Am Gartenbaum liegt ein Bausatz (Bretter, Seil, Hammer; auch aus der Möbelkiste). Liegt er am Baum
//      (hingezogen, Antippen oder ein Erwachsener hämmert), baut sich das Baumhaus in 3 s auf: Gerüst, Boden,
//      Wände, Dach, Funkeln. Im Garten stehen dann die Hütte in der Krone und die Strickleiter am Stamm.
//      Über die Strickleiter (oder die Hütte) geht es in den kleinen Ort 'baumhaus' (Unterraum von 'zuhause'):
//      Plattform mit Geländer (niemand fällt herunter), Hütte mit Kissenecke, Geheimkiste, Lichterkette,
//      Windspiel, Fahne auf dem Dach, Fernrohr mit Fernsicht (Vogel, Ballon, Regenbogen, Haus, Berge;
//      nachts Mond und Sterne), Vogelhaus am Ast. Hinunter geht es über die Luke (Strickleiter), die gelbe
//      Rutsche oder die Seilbahn (landet bei der Schaukel). Klettern, Rutschen und Seilbahn sieht man als
//      kleine Fahrt. In der Geheimkiste versteckt eine Figur ihr Hand-Ding und holt es später wieder; sonst
//      findet sie Schätze (Feder, Murmel, Muschel, Schlüssel, Schatzkarte) und manchmal eine Münze (1× je Tag).
// Bietet (PS.Packs.api('baumhaus')): ORT, steht(S), aufbauen(S, baumId?), hinauf(S, c, opts), bauen(S, o).
//   Ereignisse: 'baumhaus:gebaut' {S, o, baum}, 'baumhaus:schatz' {S, c, o, was}.
// Nutzt: PS.Loc (Ort, Portale KW4, Gruppe KW3), PS.Sim.Cmd.travel/travelGroup/walkTo/busy/give/take/puff/sfx/say,
//   PS.World.addObject/removeObject/isFree, PS.Wallet.earn, PS.Feelings.cause ('aufgeregt', 'inspiriert',
//   'verspielt'), PS.Skills (Tag skill:lernen am Fernrohr, Aktion bauen = basteln), PS.Settings, PS.Theme.
//   Ereignisse locationEnter, locationLeave, objectMoved. Grundhaus-Baum: Tag 'baum'.
// Weich (optional): album (registriere/gefunden für Sticker), geld, gefuehle, charakter, miteinander (ring).
// Eigener Schalter 'klettern': das Baumhaus liegt in der Gruppe zuhause, die zentrale Ausflugsregel greift dort nicht.
// Kern-Hinweise: Zeichnen der Reise liest e.travel {phase, t, dur, exit} (Spur D). type.hit der Hütte nimmt nur
//   Dach und Plattform; ein Tipp auf den Stamm darunter trifft den Gartenbaum (Schütteln) oder die Strickleiter.
// HD (plan/04 H2 Teil 2): alle 13 Typen haben sprite (Blatt art/baumhaus.json), Gerüst und verstecktes Hand-Ding
//   als overlay, Hüttenfenster und Lichterkette als glowSprite, der Ort hat backdropSprite 'ort.baumhaus'
//   (art/ort-baumhaus.json), backdropDyn auf Halbpixel (R2) legt nachts das Hüttenfenster mit Sternen darüber.
//   Posen-Overlays, Partikel und Album-Sticker nehmen ihre Frames über A.spr, das Hand-Ding Schatzkarte trägt
//   sprite, das Symbol kommt als icon.baumhaus:ort. Das Dach der Hütte im Garten folgt den Themenfarben (spriteTheme).
//   Die alten draw-Funktionen bleiben bis H3 als Rückfall (fehlendes oder noch ladendes Bild).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'baumhaus', ORT = 'baumhaus';
  const N = (k) => ID + ':' + k;

  // Namen (Typen deutsch, Töne englisch)
  const T = {
    bausatz: N('bausatz'), leiter: N('strickleiter'), huette: N('huette'), luke: N('luke'), rutsche: N('baumrutsche'),
    seilbahn: N('seilbahn'), fernrohr: N('fernrohr'), kiste: N('geheimkiste'), fahne: N('fahne'),
    lichter: N('lichterkette'), vogelhaus: N('vogelhaus'), windspiel: N('windspiel'), kissen: N('kissenecke'),
  };
  const POSE = { schauen: N('schauen'), kramen: N('kramen'), haemmern: N('haemmern'), kuscheln: N('kuscheln') };
  const SND = {
    hammer: N('tree_hammer'), climb: N('tree_climb'), zip: N('tree_zip'), slide: N('tree_slide'),
    chest: N('chest_open'), chime: N('wind_chime'), flag: N('flag_flap'), spy: N('spyglass'),
  };
  const PART = { span: N('span'), korn: N('korn'), glanz: N('glanz') };
  const ICON = { ort: N('ort') };
  const ITEM = { karte: N('schatzkarte') };
  const ACT = { hinauf: N('hinaufklettern'), runter: N('runterrutschen'), heim: N('heimklettern'), bauen: N('bauen'), mitnehmen: N('mitnehmen') };

  // Maße des Ortes 'baumhaus' (logische Pixel)
  const BREITE = 400, BODEN = 168, DECKE = 112, HX0 = 150, HX1 = 270, WEG = [64, 336];
  const BAUZEIT = 3;          // Sekunden bis das Baumhaus steht
  const NAH = 8;              // so weit neben dem Baum zählt der Bausatz noch als „am Baum“
  const SCHAETZE = 5;         // Feder, Murmel, Muschel, Schlüssel, Schatzkarte
  const MOTIVE = 5;           // Fernsicht: Vogel, Ballon, Regenbogen, Haus, Berge (nachts Mond und Sterne)
  const FAHNEN = 5;

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt, nie pro Bild)
  const mix = U.mix;
  const HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_L = C.woodLight;
  const BRETT = mix(C.wood, C.white, 0.3), BRETT_D = mix(BRETT, C.ink, 0.18), BRETT_L = mix(BRETT, C.white, 0.35);
  const SEIL = '#d2ad72', SEIL_D = mix(SEIL, C.ink, 0.3);
  const GELB = C.yellow, GELB_D = mix(C.yellow, C.ink, 0.25), GELB_L = mix(C.yellow, C.white, 0.5);
  const MESSING = '#d9a441', MESSING_L = '#f2d58a', MESSING_D = mix(MESSING, C.ink, 0.35);
  const TRUHE = mix(C.brown, C.wood, 0.3), TRUHE_D = mix(C.brown, C.ink, 0.3), TRUHE_L = mix(C.brown, C.white, 0.3);
  const DACH = '#c9604f', DACH_D = mix(DACH, C.ink, 0.25), DACH_L = mix(DACH, C.white, 0.3);
  const TAPETE = '#f6e2c0', TAPETE2 = '#ecd0a4';
  const DUNKEL = mix(C.woodDark, C.ink, 0.45);
  const LICHT = '#fff3b0', GLAS = C.glass, GLAS_L = mix(C.glass, C.white, 0.6), GLAS_N = C.glassNight;
  const HIMMEL = '#cdeeff', HIMMEL_N = '#3a4380', STERN = '#fff6c8';
  const BIRNE_AN = [C.red, C.yellow, C.blue, C.green, C.pink, C.orange, C.purple].map((c) => mix(c, C.white, 0.35));
  const BIRNE_AUS = [C.red, C.yellow, C.blue, C.green, C.pink, C.orange, C.purple].map((c) => mix(c, C.grey, 0.55));
  const FAHNE_F = [C.red, C.blue, C.purple, C.green, C.orange];
  const KISSEN = [C.pink, C.teal, C.yellow], KISSEN_D = KISSEN.map((c) => mix(c, C.ink, 0.25)), KISSEN_L = KISSEN.map((c) => mix(c, C.white, 0.4));
  const SCHATZ_F = [C.white, C.blue, C.pink, MESSING, '#f3e3b8'];
  const VOGEL = C.orange, VOGEL_D = mix(C.orange, C.ink, 0.3);
  const FERN_GRAS = mix(C.grassLight, C.white, 0.35), FERN_GRAS2 = mix(C.grass, C.white, 0.45);
  const RB = [C.red, C.orange, C.yellow, C.green, C.blue, C.purple];
  const GLUEH = '#fff3a0';

  // ---------------------------------------------------------------------------
  // Hilfen
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const intIn = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? U.clamp(Math.floor(v), a, b) : d);
  const homeLoc = () => PS.Loc.home;
  const locOf = (e) => PS.Sim.locOf(e);
  const now = (S) => PS.Sim.gameNow(S);
  const heute = (S) => PS.Cal.day(S);
  const typeOf = (n) => PS.R.types[n] || null;
  const KLEINE = ['kind', 'teen'], GROSSE = ['teen', 'erwachsen', 'senior'];
  const free = (c) => c.mode !== 'travel' && c.mode !== 'held' && c.mode !== 'fall' && c.mode !== 'carried';

  function blank() { return { besucht: false, gebaut: 0, muenzeTag: -1, funde: 0 }; }
  function sanitize(d) {
    d = isObj(d) ? d : {};
    return {
      besucht: d.besucht === true,
      gebaut: intIn(d.gebaut, 0, 1e6, 0),
      muenzeTag: intIn(d.muenzeTag, -1, 1e9, -1),
      funde: intIn(d.funde, 0, 1e6, 0),
    };
  }
  /** Pack-Daten (der Kern legt sie über save.sanitize an) */
  function dat(S) {
    if (!isObj(S.ext[ID])) S.ext[ID] = blank();
    return S.ext[ID];
  }
  /** Daten je Figur: { seit } (Spielzeit der Ankunft oben) */
  function cd(c) {
    const e = c.ext || (c.ext = {});
    if (!isObj(e.baumhaus)) e.baumhaus = {};
    return e.baumhaus;
  }

  function rectOf(o) {
    const r = PS.Loc.of(o).objRect(o);
    r.cx = r.x + r.w / 2;
    return r;
  }
  const vis = (S, loc) => PS.Sim.isVisible(S, loc);
  function sfx(S, name, at, opts) {
    const loc = typeof at === 'string' ? at : locOf(at);
    if (!vis(S, loc)) return;
    PS.Sim.sfx(name, Object.assign({ at: at || loc }, opts || {}));
  }
  function puff(S, loc, kind, x, y, n, opts) {
    if (!vis(S, loc)) return;
    PS.Sim.puff(S, loc, kind, x, y, n, opts);
  }
  function findObj(S, id) { return id == null ? null : PS.Sim.findObj(S, id) || null; }
  function cause(S, c, art, staerke) { PS.Feelings.cause(S, c, art, { staerke: staerke || 2, quelle: ID }); }

  // Album (optional): Sticker anmelden (beim Start, damit sie grau im Album stehen) und melden
  let stickerDa = false;
  function stickerAnmelden() {
    const a = PS.Packs.api('album');
    if (stickerDa || !a || typeof a.registriere !== 'function') return a;
    stickerDa = true;
    for (const k in STICKER) a.registriere({ id: N(k), draw: stickerZeichner(STICKER[k], N(k)) });
    return a;
  }
  function sticker(S, id) {
    const a = stickerAnmelden();
    if (a && typeof a.gefunden === 'function') a.gefunden(S, id);
  }

  // ---------------------------------------------------------------------------
  // Bauen
  const isTree = (o) => !!o && !o.held && PS.World.hasTag(o, 'baum');
  function treeNear(S, kit) {
    if (locOf(kit) !== homeLoc() || kit.level !== 0) return null;
    const kt = typeOf(kit.type), cx = kit.x + (kt ? kt.w / 2 : 7);
    for (const o of S.objects) {
      if (o === kit || !isTree(o) || locOf(o) !== locOf(kit) || o.level !== kit.level) continue;
      const t = typeOf(o.type);
      if (cx >= o.x - NAH && cx <= o.x + t.w + NAH) return o;
    }
    return null;
  }
  const hutId = (tree) => N('huette@' + tree.id);
  const ladderId = (tree) => N('strickleiter@' + tree.id);
  function hutAt(S, tree) { return findObj(S, hutId(tree)); }

  /** Bausatz am Baum: Bau beginnt (Hämmern, Späne). @returns {boolean} */
  function bauen(S, kit) {
    const s = kit.state;
    if (kit.held || s.bau > 0) return s.bau > 0;
    const tree = treeNear(S, kit);
    if (!tree || hutAt(S, tree)) return false;
    s.bau = 0.001;
    s.baum = tree.id;
    s.bx = tree.x;
    s._h = 0;
    const r = rectOf(kit);
    sfx(S, SND.hammer, kit);
    puff(S, locOf(kit), PART.span, r.cx, r.y, 5, { vy: -40, g: 160, life: 1, floor: r.y + r.h, spread: 6 });
    return true;
  }

  /** Hütte und Strickleiter an einen Baum stellen. @returns {object|null} die Hütte */
  function aufstellen(S, tree) {
    const old = hutAt(S, tree);
    if (old) return old;
    const hut = PS.World.addObject(S, { type: T.huette, loc: locOf(tree), level: tree.level, x: tree.x + 3, id: hutId(tree) });
    if (!hut) return null;
    hut.state.baum = tree.id;
    const lad = PS.World.addObject(S, { type: T.leiter, loc: locOf(tree), level: tree.level, x: tree.x + 4, id: ladderId(tree) });
    if (!lad) { PS.World.removeObject(S, hut.id); return null; }
    lad.state.baum = tree.id;
    dat(S).gebaut++;
    const r = rectOf(hut);
    puff(S, hut.loc, 'sparkle', r.cx, r.y + 20, 12, { spread: 20 });
    sfx(S, 'sparkle', hut);
    sfx(S, SND.chime, hut, { volume: 0.7 });
    for (const c of S.chars) {
      if (locOf(c) !== locOf(hut) || Math.abs(c.x - r.cx) > 120) continue;
      cause(S, c, 'aufgeregt', 2);
      if (free(c)) c.emote = { kind: 'happy', t: 0, dur: 1.2 };
    }
    PS.emit(N('gebaut'), { S, o: hut, baum: tree });
    return hut;
  }

  function fertig(S, kit) {
    const tree = findObj(S, kit.state.baum);
    kit.state.bau = 0;
    if (!tree) return null;
    const hut = aufstellen(S, tree);
    if (hut) PS.World.removeObject(S, kit.id);
    return hut;
  }

  /** Bausatz an den ersten Gartenbaum ohne Baumhaus legen (neues Spiel, Pack neu im Spielstand) */
  function bausatzHinlegen(S) {
    if (PS.Settings.get(ID, 'bausatz') === false) return null;
    for (const o of S.objects) if (o.type === T.bausatz || o.type === T.huette) return null;
    for (const o of S.objects) {
      if (!isTree(o) || locOf(o) !== homeLoc() || o.level !== 0) continue;
      const t = typeOf(o.type);
      const x = Math.round(o.x + t.w / 2 - 7);
      const kit = PS.World.addObject(S, { type: T.bausatz, loc: locOf(o), level: 0, x, id: N('bausatz') });
      if (kit) kit.state.start = kit.x;      // liegt bereit; gebaut wird erst nach Antippen, Hinziehen oder Hämmern
      return kit;
    }
    return null;
  }

  /** Elternmenü und API: Baumhaus sofort an einen Baum stellen (ohne Bausatz) */
  function aufbauenSofort(S, baumId) {
    let tree = baumId ? findObj(S, baumId) : null;
    if (!tree) for (const o of S.objects) if (isTree(o) && locOf(o) === homeLoc() && o.level === 0) { tree = o; break; }
    if (!tree) return null;
    const hut = aufstellen(S, tree);
    if (hut) for (const o of S.objects.slice()) if (o.type === T.bausatz) PS.World.removeObject(S, o.id);
    return hut;
  }

  const steht = (S) => S.objects.some((o) => o.type === T.huette);

  // ---------------------------------------------------------------------------
  // Hinauf und hinunter
  function ortDa() { return !!PS.Loc.get(ORT); }
  /** Figur über die Strickleiter (nächste im Ort) hinaufschicken. @returns {boolean} */
  function hinauf(S, c, opts) {
    if (!ortDa() || locOf(c) === ORT) return false;
    let lad = null, best = 1e9;
    for (const o of S.objects) {
      if (o.type !== T.leiter || o.held || locOf(o) !== locOf(c)) continue;
      const d = Math.abs(o.x - c.x);
      if (d < best) { best = d; lad = o; }
    }
    if (!lad) return false;
    return !!PS.Sim.Cmd.travel(S, c, ORT, { via: lad.id, arriveAt: T.luke, fromUser: !!(opts && opts.fromUser) });
  }

  // ---------------------------------------------------------------------------
  // Geheimkiste
  function kisteBenutzt(S, c, o) {
    const s = o.state, r = rectOf(o), loc = locOf(o), d = dat(S);
    s.open = 1.6;
    if (c.item) {                                // Hand-Ding verstecken
      if (!s.schatz) {
        const t = PS.Sim.take(S, c);
        if (t && t.id) {
          s.schatz = t.id;
          s.sdata = t.data == null ? null : JSON.parse(JSON.stringify(t.data));
          sfx(S, SND.chest, o);
          puff(S, loc, 'sparkle', r.cx, r.y, 6, { spread: 5 });
          cause(S, c, 'verspielt', 2);
          PS.emit(N('schatz'), { S, c, o, was: 'versteckt' });
          return 'versteckt';
        }
      }
    } else if (s.schatz) {                        // Verstecktes wieder herausholen
      if (PS.Sim.give(S, c, s.schatz, { data: s.sdata })) {
        s.schatz = null;
        s.sdata = null;
        sfx(S, SND.chest, o);
        puff(S, loc, 'sparkle', r.cx, r.y - 4, 8, { spread: 6 });
        cause(S, c, 'aufgeregt', 2);
        PS.emit(N('schatz'), { S, c, o, was: 'geholt' });
        return 'geholt';
      }
    }
    // Schatz finden: reihum, manchmal eine Münze (höchstens eine je Spieltag)
    s.fund = (intIn(s.fund, 0, SCHAETZE - 1, 0) + 1) % SCHAETZE;
    d.funde++;
    sfx(S, SND.chest, o);
    puff(S, loc, PART.glanz, r.cx, r.y, 4, { vy: -30, life: 1.4, spread: 4, color: SCHATZ_F[s.fund] });
    puff(S, loc, 'sparkle', r.cx, r.y - 2, 5, { spread: 6 });
    let was = 'schatz';
    if (d.muenzeTag !== heute(S) && U.chance(0.5)) {
      d.muenzeTag = heute(S);
      PS.Wallet.earn(S, 1, { at: o, why: ID });
      was = 'muenze';
    } else if (s.fund === SCHAETZE - 1 && !c.item && PS.R.items[ITEM.karte]) {
      if (PS.Sim.give(S, c, ITEM.karte, { data: null })) was = 'karte';
    }
    cause(S, c, 'aufgeregt', 2);
    sticker(S, N('sticker_schatz'));
    PS.emit(N('schatz'), { S, c, o, was });
    return was;
  }

  // ---------------------------------------------------------------------------
  // Zeichnen: Dinge
  const A = () => PS.Art;

  function drawBausatz(x, y, w, h, s, S) {
    const Ar = A(), R = Ar.R, box = Ar.box;
    // Gerüst wächst am Baum (Bauen: 3 s)
    if (s.bau > 0 && typeof s.bx === 'number') {
      const bx = Math.round(s.bx), gy = y + h, k = s.bau;
      if (k > 0.1) R(bx + 4, gy - 40, 1, Math.round(40 * Math.min(1, (k - 0.1) * 4)), SEIL_D);
      if (k > 0.1) R(bx + 13, gy - 40, 1, Math.round(40 * Math.min(1, (k - 0.1) * 4)), SEIL_D);
      if (k > 0.3) box(bx + 1, gy - 40, Math.round(38 * Math.min(1, (k - 0.3) * 4)), 4, HOLZ);
      if (k > 0.5) { R(bx + 6, gy - 60, 2, 20, HOLZ_D); R(bx + 32, gy - 60, 2, 20, HOLZ_D); }
      if (k > 0.65) for (let j = 0; j < 3; j++) R(bx + 8, gy - 56 + j * 6, 24, 1, BRETT_D);
      if (k > 0.8) { R(bx + 2, gy - 62, 36, 2, DACH); R(bx + 8, gy - 64, 24, 2, DACH_L); }
    }
    // Bretterstapel mit Seil und Hammer
    box(x, y + 6, w, 4, HOLZ);
    R(x + 1, y + 7, w - 2, 1, HOLZ_L);
    box(x + 1, y + 3, w - 2, 4, BRETT);
    R(x + 2, y + 4, w - 4, 1, BRETT_L);
    R(x + 4, y + 3, 1, 7, SEIL_D); R(x + w - 5, y + 3, 1, 7, SEIL_D);
    R(x + w - 4, y + 1, 4, 2, SEIL); R(x + w - 3, y, 2, 1, SEIL_D);       // Seilrolle
    const bob = s.bau > 0 ? Math.floor(S.time * 4) % 2 : 0;
    R(x + 2, y - 1 - bob * 2, 5, 2, C.greyDark); R(x + 4, y + 1 - bob * 2, 1, 3, HOLZ_D);   // Hammer
  }

  function drawLeiter(x, y, w, h, s, S) {
    const R = A().R;
    const sw = s.wiggle > 0 ? Math.sin(S.time * 6) * Math.min(1.5, s.wiggle) * 2 : Math.sin(S.time * 0.8) * 0.4;
    for (let i = 0; i < 8; i++) {
      const dx = Math.round(sw * (i / 7));
      const yy = y + i * 5;
      R(x + 1 + dx, yy, 1, 5, SEIL_D);
      R(x + w - 2 + dx, yy, 1, 5, SEIL_D);
      if (i > 0) { R(x + 1 + dx, yy, w - 2, 1, HOLZ); R(x + 2 + dx, yy, w - 4, 1, HOLZ_L); }
    }
    R(x, y, w, 1, SEIL);                                                   // Knoten oben
  }

  function drawHuette(x, y, w, h, s, S, o, night) {
    const Ar = A(), R = Ar.R, box = Ar.box;
    const py = y + 32;
    const dach = Ar.theme('dach', DACH);
    // Stützen zum Stamm
    R(x + 8, py + 4, 3, 2, HOLZ_D); R(x + 11, py + 6, 3, 2, HOLZ_D);
    R(x + 23, py + 6, 3, 2, HOLZ_D); R(x + 26, py + 4, 3, 2, HOLZ_D);
    // Plattform und Geländer rechts
    box(x - 2, py, w + 4, 4, HOLZ);
    R(x - 1, py + 1, w + 2, 1, HOLZ_L);
    R(x + w, py - 9, 1, 9, HOLZ_D); R(x + w - 4, py - 9, 1, 9, HOLZ_D);
    R(x + w - 5, py - 10, 7, 1, HOLZ_D); R(x + w - 5, py - 5, 7, 1, HOLZ_D);
    // Hütte: Bretterwand, Tür, Fenster
    box(x + 3, y + 12, 26, py - y - 12, BRETT);
    R(x + 4, y + 13, 24, 1, BRETT_L);
    for (let j = 0; j < 4; j++) R(x + 4, y + 17 + j * 4, 24, 1, BRETT_D);
    R(x + 6, py - 12, 7, 12, DUNKEL); R(x + 6, py - 13, 7, 1, HOLZ_D);
    box(x + 18, y + 16, 8, 7, s.on ? LICHT : night ? GLAS_N : GLAS, HOLZ_D);
    R(x + 22, y + 17, 1, 5, HOLZ_D);
    if (!s.on && !night) R(x + 19, y + 17, 2, 1, GLAS_L);
    // Dach
    for (let k = 0; k < 5; k++) R(x - 1 + k * 3, y + 10 - k * 2, w + 2 - k * 6, 2, k % 2 ? DACH_D : dach);
    R(x - 1, y + 11, w + 2, 1, DACH_D);
    // Fahne auf dem Dach
    const f = Math.floor(S.time * 1.5) % 2;
    R(x + 17, y - 6, 1, 9, HOLZ_D);
    R(x + 18, y - 6 + f, 5, 3, C.red); R(x + 18, y - 6 + f, 5, 1, mix(C.red, C.white, 0.35));
  }

  function drawLuke(x, y, w, h, s) {
    const Ar = A(), R = Ar.R, box = Ar.box;
    R(x + 1, y + h - 1, w - 2, 2, DUNKEL);                                 // Öffnung im Boden
    if (s.on) {                                                            // Deckel steht offen
      box(x, y, 3, h - 1, HOLZ);
      R(x + 1, y + 2, 1, 1, MESSING);
    } else {
      box(x - 1, y + h - 3, w + 2, 3, HOLZ);
      R(x, y + h - 2, w, 1, HOLZ_L);
      R(x + 6, y + h - 4, 3, 1, MESSING_D);
    }
    R(x + 3, y + 2, 1, h - 2, SEIL_D); R(x + w - 3, y + 2, 1, h - 2, SEIL_D);   // Leiterhaken
    R(x + 3, y + 1, 2, 1, SEIL); R(x + w - 4, y + 1, 2, 1, SEIL);
  }

  function drawRutsche(x, y, w, h, s, S) {
    const Ar = A(), R = Ar.R, box = Ar.box;
    // Rohr nach unten rechts aus dem Bild (Kulisse unter der Plattform)
    for (let i = 7; i >= 0; i--) {
      const sx = x + 16 + i * 7, sy = y + h - 7 + i * 6;
      R(sx - 1, sy - 1, 10, 9, C.ink);
      R(sx, sy, 8, 7, GELB);
      R(sx, sy, 8, 1, GELB_L);
      R(sx, sy + 6, 8, 1, GELB_D);
    }
    // Einstieg: Bogen mit Haltegriffen
    box(x + 8, y + 6, 18, h - 6, GELB);
    R(x + 9, y + 7, 16, 1, GELB_L);
    R(x + 12, y + 11, 10, h - 11, mix(C.yellow, C.ink, 0.45));
    R(x + 2, y + 4, 1, h - 4, C.greyDark); R(x + 2, y + 4, 6, 1, C.greyDark);
    R(x + w - 2, y + 4, 1, h - 4, C.greyDark);
    // Blatt rutscht (nach Antippen)
    if (s.open > 0) {
      const k = 1 - s.open / 1.6, i = Math.min(7, Math.floor(k * 8));
      R(x + 18 + i * 7, y + h - 6 + i * 6, 3, 2, C.green); R(x + 20 + i * 7, y + h - 7 + i * 6, 1, 1, C.grassDark);
    }
  }

  // Seilbahn: Pfosten mit Griff, Seil schräg nach unten links aus dem Bild
  function drawSeilbahn(x, y, w, h, s, S) {
    const Ar = A(), R = Ar.R, box = Ar.box;
    for (let i = 0; i < 18; i++) R(x - 3 - i * 4, y + 3 + i * 3, 4, 1, SEIL_D);
    box(x + 4, y, 4, h, HOLZ);
    R(x + 5, y + 1, 1, h - 2, HOLZ_L);
    box(x, y + h - 4, w, 4, HOLZ);
    const k = seilK(s, S);
    const gx = Math.round(x - 1 - k * 40), gy = Math.round(y + 2 + k * 30);
    R(gx, gy, 4, 2, C.greyDark);                                           // Rolle
    R(gx + 1, gy + 2, 1, 6, C.greyDark); R(gx - 2, gy + 8, 7, 2, C.red);   // Griff
  }

  // Fernsicht in einer Blase über dem Fernrohr
  function drawFernsicht(x, y, motiv, S, night) {
    const Ar = A(), R = Ar.R, P = Ar.P;
    R(x + 2, y, 18, 1, C.ink); R(x + 1, y + 1, 20, 1, C.ink); R(x, y + 2, 22, 13, C.ink);
    R(x + 1, y + 15, 20, 1, C.ink); R(x + 2, y + 16, 18, 1, C.ink);
    R(x + 2, y + 1, 18, 15, night ? HIMMEL_N : HIMMEL); R(x + 1, y + 2, 20, 13, night ? HIMMEL_N : HIMMEL);
    P(x + 8, y + 18, C.ink); P(x + 9, y + 20, C.ink);
    if (night) {
      R(x + 13, y + 3, 4, 4, STERN); R(x + 12, y + 4, 1, 2, STERN); R(x + 15, y + 4, 2, 2, HIMMEL_N);
      const tw = Math.floor(S.time * 1.5) % 2;
      P(x + 4, y + 4, STERN); P(x + 7, y + 9, tw ? STERN : HIMMEL); P(x + 17, y + 11, STERN); P(x + 10, y + 5, tw ? HIMMEL : STERN);
      return;
    }
    R(x + 1, y + 12, 20, 3, FERN_GRAS); R(x + 2, y + 15, 18, 1, FERN_GRAS2);
    if (motiv === 0) {                     // Vogel
      const f = Math.floor(S.time * 3) % 2;
      R(x + 9, y + 6, 3, 2, VOGEL); P(x + 12, y + 6, C.orange); P(x + 13, y + 7, C.yellow);
      if (f) { R(x + 7, y + 4, 3, 2, VOGEL_D); } else { R(x + 7, y + 8, 3, 1, VOGEL_D); }
    } else if (motiv === 1) {              // Heißluftballon
      R(x + 8, y + 2, 6, 6, C.red); R(x + 10, y + 2, 2, 6, C.yellow); R(x + 9, y + 8, 4, 1, C.red);
      R(x + 9, y + 9, 1, 1, HOLZ_D); R(x + 12, y + 9, 1, 1, HOLZ_D); R(x + 9, y + 10, 4, 2, HOLZ);
    } else if (motiv === 2) {              // Regenbogen
      for (let i = 0; i < 6; i++) { R(x + 3 + i, y + 3 + i, 16 - i * 2, 1, RB[i]); R(x + 3 + i, y + 4 + i, 1, 8 - i, RB[i]); R(x + 18 - i, y + 4 + i, 1, 8 - i, RB[i]); }
    } else if (motiv === 3) {              // das eigene Haus
      R(x + 6, y + 8, 10, 5, C.wallOut); R(x + 5, y + 6, 12, 2, C.roof); R(x + 7, y + 4, 8, 2, C.roof);
      R(x + 8, y + 9, 2, 2, GLAS); R(x + 12, y + 10, 2, 3, C.woodDark);
    } else {                               // Berge mit Sonne
      R(x + 3, y + 8, 7, 4, C.grey); R(x + 5, y + 6, 3, 2, C.grey); R(x + 6, y + 5, 1, 1, C.white);
      R(x + 10, y + 7, 9, 5, C.greyDark); R(x + 13, y + 5, 3, 2, C.greyDark); R(x + 14, y + 4, 1, 1, C.white);
      R(x + 16, y + 2, 3, 3, C.yellow);
    }
  }

  function drawFernrohr(x, y, w, h, s, S, o, night) {
    const R = A().R;
    R(x + 2, y + 5, 1, 5, HOLZ_D); R(x + 5, y + 5, 1, 5, HOLZ_D); R(x + 8, y + 5, 1, 5, HOLZ_D);   // Dreibein
    R(x + 3, y + 4, 5, 2, HOLZ_D);
    R(x, y + 1, 4, 3, MESSING_D); R(x + 1, y + 1, 3, 2, MESSING);
    R(x + 3, y + 2, 4, 3, MESSING_D); R(x + 3, y + 2, 4, 2, MESSING); R(x + 3, y + 2, 3, 1, MESSING_L);
    R(x + 7, y + 3, 3, 2, MESSING_D); R(x + 7, y + 3, 2, 1, MESSING);
    R(x - 1, y, 2, 3, C.ink); R(x, y + 1, 1, 1, night ? GLAS_N : GLAS_L);   // Linse
    if (s.open > 0) drawFernsicht(x - 8, y - 26, intIn(s.motiv, 0, MOTIVE - 1, 0), S, night);
  }

  function drawKiste(x, y, w, h, s, S, o) {
    const Ar = A(), R = Ar.R, box = Ar.box;
    if (s.open > 0) {
      box(x, y - 3, w, 4, TRUHE);                                          // Deckel hochgeklappt
      R(x + 1, y + 1, w - 2, 2, GLUEH);
      if (s.schatz) {
        const it = PS.R.items[s.schatz];
        if (it && typeof it.draw === 'function') it.draw(x + 3, y + 2, 1);
      } else {
        A().P(x + 3, y, SCHATZ_F[intIn(s.fund, 0, SCHAETZE - 1, 0)]); A().P(x + 8, y + 1, C.white);
      }
      box(x, y + 2, w, h - 2, TRUHE);
    } else {
      box(x, y + 2, w, h - 2, TRUHE);
      box(x - 1, y, w + 2, 4, TRUHE_D);
      R(x, y + 1, w, 1, TRUHE_L);
    }
    R(x + 2, y + 3, 1, h - 3, C.greyDark); R(x + w - 3, y + 3, 1, h - 3, C.greyDark);   // Beschläge
    R(x + 4, y + 4, 4, 3, MESSING_D); R(x + 5, y + 4, 2, 2, MESSING); R(x + 5, y + 3, 2, 1, MESSING_D);   // Schloss
    if (s.schatz && s.open <= 0) A().P(x + w - 2, y + 1, Math.floor(S.time * 1.5) % 2 ? GLUEH : TRUHE_L);
  }

  function drawFahne(x, y, w, h, s, S) {
    const Ar = A(), R = Ar.R, P = Ar.P;
    const m = intIn(s.motiv, 0, FAHNEN - 1, 0), col = FAHNE_F[m];
    const wave = s.wiggle > 0 ? Math.floor(S.time * 4) % 2 : Math.floor(S.time * 1.2) % 2;
    R(x + 1, y, 1, h, HOLZ_D); P(x + 1, y - 1, MESSING);
    R(x + 2, y + 1 + wave, 9, 6, col);
    R(x + 2, y + 1 + wave, 9, 1, mix(col, C.white, 0.35));
    R(x + 10, y + 2 + wave, 1, 5 - wave, mix(col, C.ink, 0.2));
    const fx = x + 5, fy = y + 3 + wave;
    if (m === 0) { R(fx, fy, 2, 1, C.white); R(fx + 3, fy, 2, 1, C.white); R(fx, fy + 1, 5, 1, C.white); R(fx + 1, fy + 2, 3, 1, C.white); }
    else if (m === 1) { R(fx + 1, fy, 2, 3, C.yellow); R(fx, fy + 1, 4, 1, C.yellow); }
    else if (m === 2) { R(fx, fy, 3, 3, C.yellow); P(fx + 3, fy + 1, C.yellow); }
    else if (m === 3) { R(fx + 1, fy, 2, 3, C.pink); R(fx, fy + 1, 4, 1, C.pink); P(fx + 1, fy + 1, C.yellow); }
    else { R(x + 2, y + 3 + wave, 9, 1, C.yellow); R(x + 2, y + 5 + wave, 9, 1, C.white); }
  }

  function drawLichter(x, y, w, h, s, S, o, night) {
    const R = A().R;
    const n = 8;
    for (let i = 0; i < n; i++) {
      const bx = x + 2 + i * 7, sag = i === 0 || i === n - 1 ? 0 : i === 1 || i === n - 2 ? 1 : 2;
      R(bx - 3, y + sag, 7, 1, C.greyDark);
      const col = s.on ? BIRNE_AN[i % 7] : BIRNE_AUS[i % 7];
      R(bx, y + 1 + sag, 2, 3, col);
      if (s.on) R(bx, y + 1 + sag, 1, 1, C.white);
    }
  }

  function drawVogelhaus(x, y, w, h, s, S) {
    const Ar = A(), R = Ar.R, box = Ar.box;
    R(x + 5, y - 6, 1, 6, SEIL_D);
    box(x + 1, y + 4, w - 2, h - 6, BRETT);
    R(x + 2, y + 5, w - 4, 1, BRETT_L);
    R(x, y + 2, w, 2, DACH); R(x + 2, y, w - 4, 2, DACH_L);
    R(x + 4, y + 6, 3, 3, DUNKEL);
    R(x + 1, y + h - 2, w - 2, 2, HOLZ_D);                                // Sitzstange
    if (s.open > 0) {                                                      // Vogel schaut heraus
      R(x + 4, y + 6, 3, 3, VOGEL); A().P(x + 4, y + 7, C.ink); A().P(x + 3, y + 8, C.yellow);
    }
  }

  function drawWindspiel(x, y, w, h, s, S) {
    const R = A().R;
    R(x + 4, y, 1, 3, SEIL_D);
    R(x, y + 3, w, 2, HOLZ);
    const sw = s.wiggle > 0 ? Math.sin(S.time * 7) * Math.min(1, s.wiggle) * 2 : 0;
    const L = [7, 10, 8, 6];
    for (let i = 0; i < 4; i++) {
      const dx = Math.round(sw * (i % 2 ? -1 : 1));
      R(x + 1 + i * 2 + dx, y + 5, 1, L[i], i % 2 ? C.greyLight : MESSING_L);
    }
    const dy = Math.round(sw);
    R(x + 3 + dy, y + 13, 3, 3, C.yellow); A().P(x + 4 + dy, y + 12, C.yellow);   // Sternchen
  }

  function drawKissen(x, y, w, h, s) {
    const Ar = A(), R = Ar.R, box = Ar.box;
    box(x, y + 4, 11, 5, KISSEN[0]); R(x + 1, y + 5, 9, 1, KISSEN_L[0]);
    box(x + 9, y + 3, 10, 6, KISSEN[1]); R(x + 10, y + 4, 8, 1, KISSEN_L[1]);
    box(x + 4, y, 8, 5, KISSEN[2]); R(x + 5, y + 1, 6, 1, KISSEN_L[2]); R(x + 7, y + 2, 2, 1, KISSEN_D[2]);
    box(x + w - 5, y + 4, 5, 5, C.blue); R(x + w - 4, y + 5, 3, 1, C.white);   // Heftchen
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5, Blatt art/baumhaus.json, Bestand im Kopf von art-src/baumhaus.mjs): je Typ
  // sprite(o, S, night) → Frame-Name (Zustand, Nacht, Animation über die frameTags des Blatts), Bewegtes als
  // overlay (Gerüst am Baum, verstecktes Hand-Ding in der Kiste), Leuchtbilder als glowSprite. Die draw-Funktionen
  // oben bleiben bis H3 der Rückfall (fehlendes Bild, Bild lädt noch). Kein Zufall, keine Zustandsänderung.
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');
  const MOTIV_N = ['vogel', 'ballon', 'regenbogen', 'haus', 'berge'];
  const SCHATZ_N = ['feder', 'murmel', 'muschel', 'schluessel', 'karte'];   // = SCHATZ_F, Fund s.fund 0..4
  const FAHNE_N = ['herz', 'stern', 'sonne', 'blume', 'streifen'];          // = FAHNE_F, s.motiv 0..4

  function sprBausatz(o, S) { return o.state.bau > 0 ? anim(T.bausatz + '.bau', S.time) : T.bausatz; }
  // Gerüst am Baum (s.bx) in 4 Stufen wie drawBausatz: Seile (0,1), Boden (0,3), Pfosten und Latten (0,5), Dach (0,8)
  const geruestStufe = (k) => (k > 0.8 ? 3 : k > 0.5 ? 2 : k > 0.3 ? 1 : k > 0.1 ? 0 : -1);
  function overBausatz(x, y, w, h, s, S, o) {
    if (!(s.bau > 0) || typeof s.bx !== 'number') return;
    const n = geruestStufe(s.bau);
    if (n < 0) return;
    const Ar = A();
    Ar.spr(T.bausatz + '.geruest.' + n, Math.round(s.bx), y + h);
    Ar.spr(sprBausatz(o, S), x, y + h);                                   // Bretterstapel bleibt vor dem Gerüst
  }
  function sprLeiter(o, S) { return o.state.wiggle > 0 ? anim(T.leiter + '.wackeln', S.time) : T.leiter; }
  function sprHuette(o, S, night) {
    return anim(T.huette + (o.state.on ? '.an' : night ? '.aus.nacht' : '.aus'), S.time);   // Fahne weht (2 Bilder)
  }
  function sprLuke(o) { return T.luke + (o.state.on ? '.offen' : '.zu'); }
  // Blatt rutscht nach Antippen (s.open 1,6 → 0): Stelle i 0..7 wie drawRutsche, Bilder zeigen i = 1, 3, 5, 7
  function sprRutsche(o) {
    const op = o.state.open;
    if (!(op > 0)) return T.rutsche;
    return T.rutsche + '.rutscht.' + (U.clamp(Math.floor((1 - op / 1.6) * 8), 0, 7) >> 1);
  }
  // Griff der Seilbahn nach Antippen (s._z): hin (1 s) und zurück (1 s), k 0..1
  function seilK(s, S) {
    if (s._z == null) return 0;
    const t = S.time - s._z;
    return t >= 0 && t < 2 ? (t < 1 ? t : 2 - t) : 0;
  }
  function sprSeilbahn(o, S) {
    const k = seilK(o.state, S);
    return k < 0.125 ? T.seilbahn : T.seilbahn + '.faehrt.' + U.clamp(Math.round(k * 4) - 1, 0, 3);
  }
  function sprFernrohr(o, S, night) {
    const s = o.state;
    if (!(s.open > 0)) return T.fernrohr + (night ? '.nacht' : '');
    if (night) return anim(T.fernrohr + '.offen.nacht', S.time);              // Mond und funkelnde Sterne
    const m = intIn(s.motiv, 0, MOTIVE - 1, 0);
    return m === 0 ? anim(T.fernrohr + '.offen.vogel', S.time) : T.fernrohr + '.offen.' + MOTIV_N[m];
  }
  function sprKiste(o, S) {
    const s = o.state;
    if (s.open > 0) return T.kiste + '.offen' + (s.schatz ? '' : '.' + SCHATZ_N[intIn(s.fund, 0, SCHAETZE - 1, 0)]);
    return s.schatz ? anim(T.kiste + '.zu.schatz', S.time) : T.kiste + '.zu';
  }
  // Verstecktes Hand-Ding schaut aus der offenen Kiste: Griff bei (gx, gy), nur der Teil über der Vorderwand (cut)
  function schatzZeigen(name, gx, gy, cut) {
    const it = PS.R.items[name], Sp = PS.Sprites;
    if (!it) return;
    const fn = typeof it.sprite === 'string' ? it.sprite : 'item.' + name;
    const f = Sp && Sp.drawable(fn) ? Sp.frame(fn) : null;
    if (f) {
      const k = PS.RES || 2, p = f.grip || [f.px, f.py];
      const left = gx - p[0] / k, top = gy - p[1] / k;
      const hh = Math.min(f.sh, Math.max(0, Math.round((cut - top) * k)));
      if (hh > 0) Sp.part(A().g(), fn, 0, 0, f.sw, hh, left, top, f.sw / k, hh / k);
      return;
    }
    if (typeof it.draw === 'function') it.draw(gx, gy, 1);
  }
  function overKiste(x, y, w, h, s) {
    if (s.open > 0 && s.schatz) schatzZeigen(s.schatz, x + 3, y + 2, y + 2);
  }
  function sprFahne(o, S) {
    const s = o.state;
    return anim(T.fahne + '.' + FAHNE_N[intIn(s.motiv, 0, FAHNEN - 1, 0)], s.wiggle > 0 ? S.time * 2 : S.time);
  }
  function sprLichter(o) { return T.lichter + (o.state.on ? '.an' : '.aus'); }
  function sprVogelhaus(o) { return T.vogelhaus + (o.state.open > 0 ? '.offen' : ''); }
  function sprWindspiel(o, S) { return o.state.wiggle > 0 ? anim(T.windspiel + '.klingt', S.time) : T.windspiel; }
  // Leuchtbilder (nur eingeschaltet): nachts zeichnet sie der Glanz-Durchgang des Kerns, in der Dämmerung glanz()
  const glowHuette = (o) => (o.state.on ? T.huette + '.glanz' : '');
  const glowLichter = (o) => (o.state.on ? T.lichter + '.glanz' : '');

  // ---------------------------------------------------------------------------
  // Antippen
  function tapBausatz(S, o, r) {
    o.state.wiggle = 1;
    sfx(S, SND.hammer, o);
    puff(S, locOf(o), PART.span, r.cx, r.y + 2, 3, { vy: -30, g: 160, life: 0.9, floor: r.y + r.h, spread: 4 });
    bauen(S, o);
  }
  function tapLeiter(S, o, r) {
    o.state.wiggle = 2;
    sfx(S, SND.climb, o);
    puff(S, locOf(o), 'leaf', r.cx, r.y, 2, { spread: 8, vy: 4, g: 10, life: 2.2 });
  }
  function tapHuette(S, o, r) {
    o.state.on = !o.state.on;
    sfx(S, SND.flag, o, { volume: 0.7 });
    sfx(S, 'lamp', o, { volume: 0.6 });
    puff(S, locOf(o), 'sparkle', r.cx + 5, r.y + 18, 4, { spread: 4 });
    puff(S, locOf(o), 'leaf', r.cx, r.y + 6, 3, { spread: 14, vy: 4, g: 10, life: 2.4 });
  }
  function tapLuke(S, o, r) {
    o.state.on = !o.state.on;
    sfx(S, SND.climb, o, { pitch: 1.1 });
    puff(S, locOf(o), 'sparkle', r.cx, r.y + r.h - 2, 3, { spread: 5 });
  }
  function tapRutsche(S, o, r) {
    o.state.open = 1.6;
    sfx(S, SND.slide, o, { volume: 0.7 });
    puff(S, locOf(o), 'leaf', r.x + 20, r.y + r.h - 4, 1, { vx: 40, vy: 18, g: 30, life: 1.6 });
  }
  function tapSeilbahn(S, o) {
    o.state._z = S.time;
    o.state.wiggle = 0.6;
    sfx(S, SND.zip, o, { volume: 0.7 });
  }
  function tapFernrohr(S, o, r) {
    const s = o.state;
    s.motiv = (intIn(s.motiv, 0, MOTIVE - 1, 0) + 1) % MOTIVE;   // Durchwechseln
    s.open = 3;
    sfx(S, SND.spy, o);
    puff(S, locOf(o), 'sparkle', r.x, r.y - 6, 3, { spread: 4 });
  }
  function tapKiste(S, o, r) {
    o.state.open = 1.6;
    sfx(S, SND.chest, o, { volume: 0.8 });
    puff(S, locOf(o), 'sparkle', r.cx, r.y, 5, { spread: 5, color: o.state.schatz ? C.yellow : null });
  }
  function tapFahne(S, o, r) {
    const s = o.state;
    s.motiv = (intIn(s.motiv, 0, FAHNEN - 1, 0) + 1) % FAHNEN;   // Durchwechseln
    s.wiggle = 1.5;
    sfx(S, SND.flag, o);
    puff(S, locOf(o), 'sparkle', r.x + 7, r.y + 3, 3, { spread: 4, color: FAHNE_F[s.motiv] });
  }
  function tapLichter(S, o, r) {
    o.state.on = !o.state.on;
    sfx(S, o.state.on ? 'sparkle' : 'lamp', o);
    if (o.state.on) puff(S, locOf(o), 'sparkle', r.cx, r.y + 3, 6, { spread: 24 });
  }
  function tapVogelhaus(S, o, r) {
    o.state.open = 2;
    o.state.wiggle = 0.8;
    sfx(S, 'bird', o);
    puff(S, locOf(o), PART.korn, r.cx, r.y + r.h, 4, { vy: -6, g: 120, life: 1.4, spread: 3, floor: BODEN });
  }
  function tapWindspiel(S, o, r) {
    o.state.wiggle = 1.6;
    o.state.n = (intIn(o.state.n, 0, 2, 0) + 1) % 3;
    sfx(S, SND.chime, o, { pitch: [1, 1.12, 0.89][o.state.n] });
    puff(S, locOf(o), 'note', r.cx, r.y + 4, 1, { vy: -14 });
  }
  function tapKissen(S, o, r) {
    o.state.wiggle = 1;
    sfx(S, 'pop', o, { pitch: 0.8 });
    puff(S, locOf(o), 'heart', r.cx, r.y, 1, { vy: -14 });
  }

  // ---------------------------------------------------------------------------
  // Typen
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const types = {};
  types[T.bausatz] = {
    w: 14, h: 10, movable: true, place: 'aussen', tags: ['baumhaus', 'bausatz'],
    state: { bau: 0, baum: null, bx: null, start: null }, persist: ['baum', 'start'], resetOnLoad: { bau: 0 },
    catalog: { group: 'garten', order: 70, price: 12 },
    draw: drawBausatz, tap: tapBausatz, sprite: sprBausatz, overlay: overBausatz,
    tick(S, o, dt) {
      const s = o.state;
      if (!(s.bau > 0) || o.held) return;
      s.bau += dt / BAUZEIT;
      s._h = (s._h || 0) + dt;
      if (s._h >= 0.5) {
        s._h = 0;
        sfx(S, SND.hammer, o, { pitch: 0.9 + (Math.floor(s.bau * 6) % 3) * 0.08 });
        if (typeof s.bx === 'number') puff(S, locOf(o), PART.span, s.bx + 20, rectOf(o).y + rectOf(o).h - 40, 2, { vy: -20, g: 140, life: 1, spread: 14 });
      }
      if (s.bau >= 1) { s.bau = 1; S._baumhausFertig = o.id; }   // fertig im Pack-tick (nicht während der Objekt-Schleife)
    },
  };
  types[T.leiter] = {
    w: 10, h: 40, movable: false, place: 'aussen', tags: ['baumhaus', 'klettern', 'leiter'],
    state: { baum: null }, persist: ['baum'],
    draw: drawLeiter, tap: tapLeiter, sprite: sprLeiter,
    portal: { to: ORT, arriveAt: T.luke, dur: 1.5 },
  };
  types[T.huette] = {
    w: 34, h: 72, movable: false, place: 'aussen', tags: ['baumhaus'],
    state: { baum: null }, persist: ['on', 'baum'],
    draw: drawHuette, tap: tapHuette, sprite: sprHuette, glowSprite: glowHuette,
    spriteTheme: true,                    // Dach (RAMPS.roof) folgt der Themenfarbe 'dach' wie im alten draw
    hit(o, x, y, r) { return x >= r.x - 3 && x <= r.x + r.w + 3 && y >= r.y - 8 && y <= r.y + 37; },
    portal: { to: ORT, arriveAt: T.luke, dur: 1.5 },
  };
  types[T.luke] = {
    w: 14, h: 10, movable: false, place: 'aussen', tags: ['baumhaus', 'leiter'],
    state: { on: true }, persist: ['on'],
    draw: drawLuke, tap: tapLuke, sprite: sprLuke,
    portal: { to: 'zuhause', arriveAt: T.leiter, dur: 1.2 },
  };
  types[T.rutsche] = {
    w: 30, h: 24, movable: false, place: 'aussen', tags: ['baumhaus', 'rutsche', 'spielzeug'],
    draw: drawRutsche, tap: tapRutsche, sprite: sprRutsche,
    portal: { to: 'zuhause', arriveAt: T.leiter, dur: 1.0 },
  };
  types[T.seilbahn] = {
    w: 12, h: 34, movable: false, place: 'aussen', tags: ['baumhaus', 'seilbahn', 'spielzeug'],
    draw: drawSeilbahn, tap: tapSeilbahn, sprite: sprSeilbahn,
    portal: { to: 'zuhause', arriveAt: 'schaukel', dur: 1.4 },
  };
  types[T.fernrohr] = {
    w: 10, h: 10, movable: true, place: 'beides', tags: ['baumhaus', 'fernrohr', 'skill:lernen'], skill: 'lernen',
    state: { motiv: 0 }, persist: ['motiv'],
    catalog: { group: 'garten', order: 72, price: 6 },
    draw: drawFernrohr, tap: tapFernrohr, sprite: sprFernrohr,
    use: {
      ads: { fun: 9 }, dur: 6, pose: POSE.schauen, slots: [-4], sfx: SND.spy,
      stages: ['kind', 'teen', 'erwachsen', 'senior'],
      appeal(S) { return PS.Cal.daylight(S) < 0.5 ? 1.6 : 1; },    // nachts: Sterne!
      start(S, c, o) { o.state.open = 6; o.state.motiv = (intIn(o.state.motiv, 0, MOTIVE - 1, 0) + 1) % MOTIVE; },
      end(S, c, o, interrupted) {
        o.state.open = Math.min(o.state.open || 0, 1);
        if (interrupted) return;
        cause(S, c, 'inspiriert', 2);
        if (PS.Cal.daylight(S) < 0.5) sticker(S, N('sticker_sterne'));
      },
    },
  };
  types[T.kiste] = {
    w: 12, h: 10, movable: true, place: 'beides', tags: ['baumhaus', 'kiste'],
    state: { schatz: null, sdata: null, fund: 0 }, persist: ['schatz', 'sdata', 'fund'],
    catalog: { group: 'spielzeug', order: 74, price: 5 },
    draw: drawKiste, tap: tapKiste, sprite: sprKiste, overlay: overKiste,
    use: {
      ads: { fun: 6 }, dur: 3, pose: POSE.kramen, slots: [-5], sfx: SND.chest,
      stages: ALLE,
      appeal(S, c, o) { return o.state.schatz ? 1.3 : 1; },
      start(S, c, o) { o.state.open = 3; },
      end(S, c, o, interrupted) { if (!interrupted) kisteBenutzt(S, c, o); },
    },
  };
  types[T.fahne] = {
    w: 12, h: 22, wall: 72, movable: false, place: 'aussen', tags: ['baumhaus'],
    state: { motiv: 0 }, persist: ['motiv'],
    draw: drawFahne, tap: tapFahne, sprite: sprFahne,
  };
  types[T.lichter] = {
    w: 56, h: 6, wall: 46, movable: false, place: 'beides', tags: ['baumhaus', 'licht'], light: 'room',
    persist: ['on'],
    draw: drawLichter, tap: tapLichter, sprite: sprLichter, glowSprite: glowLichter,
  };
  types[T.vogelhaus] = {
    w: 12, h: 14, wall: 30, movable: false, place: 'aussen', tags: ['baumhaus', 'vogel'],
    draw: drawVogelhaus, tap: tapVogelhaus, sprite: sprVogelhaus,
  };
  types[T.windspiel] = {
    w: 10, h: 16, wall: 40, movable: false, place: 'beides', tags: ['baumhaus', 'musik'],
    state: { n: 0 },
    draw: drawWindspiel, tap: tapWindspiel, sprite: sprWindspiel,
  };
  types[T.kissen] = {
    w: 24, h: 9, movable: true, place: 'innen', tags: ['baumhaus', 'sitz', 'kissen'],
    catalog: { group: 'wohnen', order: 76, price: 4 },
    draw: drawKissen, tap: tapKissen, sprite: T.kissen,
    use: {
      ads: { fun: 6, energy: 4 }, dur: 8, pose: POSE.kuscheln, slots: [6, 17], sitY: 3,
      stages: ALLE,
      end(S, c, o, interrupted) { if (!interrupted) cause(S, c, 'verspielt', 1); },
    },
  };

  // ---------------------------------------------------------------------------
  // Posen
  const poses = {};
  poses[POSE.schauen] = {
    face: 'happy',
    arms() { return [1, 1]; },
    bob(t) { return Math.floor(t * 1.5) % 2; },
    // HD: Frame pose.baumhaus:schauen.over (Pivot = vordere Hand unten), nach links gespiegelt; sonst Rechteck
    overlay(S, c, F) {
      if (!F || !F.handR || !F.handL) return;
      const Ar = A(), d = c.dir >= 0 ? 1 : -1, hx = Math.min(F.handL.x, F.handR.x);
      if (Ar.spr('pose.' + POSE.schauen + '.over', hx + (d < 0 ? 2 : 0), F.handR.y, d < 0)) return;
      Ar.R(hx - (d < 0 ? 3 : 0), F.handR.y - 2, 5, 2, MESSING);
    },
    fx: { every: 2.4, run(S, c) { puff(S, locOf(c), 'sparkle', c.x + (c.dir >= 0 ? 6 : -6), c.y - 24, 2, { spread: 3 }); } },
  };
  poses[POSE.kramen] = {
    face: 'happy',
    arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; },
    bob(t) { return Math.floor(t * 3) % 2; },
    fx: { every: 0.9, run(S, c) { puff(S, locOf(c), 'sparkle', c.x + (c.dir >= 0 ? 8 : -8), c.y - 8, 1, { spread: 2 }); } },
  };
  poses[POSE.haemmern] = {
    face: 'happy',
    arms(t) { return [0, Math.floor(t * 4) % 2]; },
    // HD: Frame pose.baumhaus:haemmern.over (Pivot = Griff in F.handR), nach links gespiegelt; sonst Rechtecke
    overlay(S, c, F) {
      if (!F || !F.handR) return;
      const Ar = A();
      if (Ar.spr('pose.' + POSE.haemmern + '.over', F.handR.x, F.handR.y, c.dir < 0)) return;
      Ar.R(F.handR.x - 1, F.handR.y - 3, 4, 2, C.greyDark); Ar.R(F.handR.x, F.handR.y - 1, 1, 3, HOLZ_D);
    },
    fx: { every: 0.5, run(S, c) { sfx(S, SND.hammer, c, { volume: 0.6 }); puff(S, locOf(c), PART.span, c.x + (c.dir >= 0 ? 8 : -8), c.y - 10, 2, { vy: -30, g: 160, life: 0.8, spread: 3 }); } },
  };
  poses[POSE.kuscheln] = {
    sitting: true, face: 'happy',
    arms(t) { return [0, Math.floor(t * 0.5) % 2]; },
    fx: { every: 4, run(S, c) { if (U.chance(0.3)) puff(S, locOf(c), 'heart', c.x, c.y - 22, 1, { vy: -12 }); } },
  };

  // ---------------------------------------------------------------------------
  // Partikel, Symbole, Hand-Dinge
  // HD: Frames p.baumhaus:<name>[.<n>] (Farbvariante nach p.seed bzw. p.color = Schatzfarbe), ein drawImage;
  // fehlt das Bild, zeichnet der alte Code. span.1/korn.0 sind die hellen Fassungen (art-src/baumhaus.mjs).
  const particles = {};
  particles[PART.span] = (Ar, p, x, y) => {
    if (!Ar.spr('p.' + PART.span + (p.seed > 0.5 ? '.1' : '.0'), x, y)) Ar.R(x, y, 2, 1, p.seed > 0.5 ? HOLZ_L : HOLZ);
  };
  particles[PART.korn] = (Ar, p, x, y) => {
    if (!Ar.spr('p.' + PART.korn + (p.seed > 0.5 ? '.0' : '.1'), x, y)) Ar.P(x, y, p.seed > 0.5 ? '#c9a24a' : '#8a6a3a');
  };
  particles[PART.glanz] = (Ar, p, x, y) => {
    const i = p.color ? SCHATZ_F.indexOf(p.color) : -1;
    if ((!p.color || i >= 0) && Ar.spr('p.' + PART.glanz + (i >= 0 ? '.' + SCHATZ_N[i] : ''), x, y)) return;
    const col = p.color || C.yellow; Ar.R(x - 1, y, 3, 1, col); Ar.R(x, y - 1, 1, 3, col); Ar.P(x, y, C.white);
  };

  const icons = {};
  icons[ICON.ort] = {
    rows: ['..ggg..', '.gGgGg.', 'ggrrrgg', '.gwlwg.', '..wbw..', '..wbw..', '...b...'],
    pal: { g: C.grassDark, G: C.grassLight, r: DACH, w: BRETT, l: LICHT, b: HOLZ_D },
  };

  const items = {};
  items[ITEM.karte] = {
    sprite: 'item.' + ITEM.karte,           // HD (Griff = Pivot); in der Hand zeichnet es der Figuren-Kern (hd/figuren)
    draw(x, y) {
      const R = A().R;
      R(x - 2, y - 2, 6, 5, C.ink); R(x - 1, y - 1, 4, 3, '#f3e3b8');
      R(x - 1, y, 2, 1, C.green); A().P(x + 2, y - 1, C.red);
    },
    use: { ads: { fun: 8 }, dur: 3, pose: 'read', consume: false },
    wert: 1,
    stages: ALLE,
  };

  // Sticker fürs Album (12×12 mittig im 16er-Feld): Rechtecke [x, y, w, h, Farbe]. Vertrag des Albums:
  // draw(x, y, grau), gezeichnet über PS.Art; grau = noch nicht gefunden (Umriss in den Grautönen des Albums).
  // HD: bunt als Frame sticker.<id> (24×24, linke obere Ecke bei x + 2, y + 2); grau und ohne Bild die Rechtecke.
  const STICKER = {
    sticker_baumhaus: [1, 1, 10, 6, C.grassDark, 3, 3, 6, 5, BRETT, 2, 2, 8, 2, DACH, 5, 8, 2, 4, HOLZ_D, 5, 4, 2, 2, LICHT],
    sticker_schatz: [1, 4, 10, 7, TRUHE, 1, 2, 10, 3, TRUHE_D, 5, 5, 2, 3, MESSING, 3, 1, 1, 1, C.yellow, 9, 0, 1, 1, C.white],
    sticker_sterne: [0, 0, 12, 12, HIMMEL_N, 7, 2, 3, 3, STERN, 2, 3, 1, 1, STERN, 4, 8, 1, 1, STERN, 9, 9, 1, 1, STERN],
  };
  const ST_PAPIER = C.white, ST_GRAU = '#ddd8e6', ST_GRAU_RAND = '#a9a3b8';
  const stickerZeichner = (rs, id) => (x, y, grau) => {
    x = Math.round(x) + 2; y = Math.round(y) + 2;
    if (!grau && A().spr('sticker.' + id, x, y, false, 'oben')) return;
    const R = A().R;
    for (let i = 0; i < rs.length; i += 5) R(x + rs[i] - 1, y + rs[i + 1] - 1, rs[i + 2] + 2, rs[i + 3] + 2, grau ? ST_GRAU_RAND : ST_PAPIER);
    for (let i = 0; i < rs.length; i += 5) R(x + rs[i], y + rs[i + 1], rs[i + 2], rs[i + 3], grau ? ST_GRAU : rs[i + 4]);
  };

  // ---------------------------------------------------------------------------
  // Töne (03 §4: weich, kurz; Aktion ≤ 0,30, Höhepunkt ≤ 0,20, Umgebung ≤ 0,15)
  const sounds = {};
  sounds[SND.hammer] = (Au, c, d, t, p, v) => {        // Holz-Klopfen
    Au.N(c, d, t, { ft: 'bandpass', f: 950 * p, q: 3, a: 0.003, r: 0.07, v: 0.24 * v });
    return Au.T(c, d, t, { w: 'triangle', f: 240 * p, f2: 190 * p, gl: 0.06, a: 0.003, r: 0.09, v: 0.16 * v });
  };
  sounds[SND.climb] = (Au, c, d, t, p, v) => {         // Seil knarzt
    Au.N(c, d, t, { ft: 'bandpass', f: 640 * p, f2: 430 * p, gl: 0.18, q: 6, a: 0.03, h: 0.04, r: 0.12, v: 0.18 * v });
    return Au.N(c, d, t + 0.22, { ft: 'bandpass', f: 560 * p, f2: 400 * p, gl: 0.15, q: 6, a: 0.03, h: 0.03, r: 0.12, v: 0.14 * v });
  };
  sounds[SND.zip] = (Au, c, d, t, p, v) => {           // Seilbahn surrt
    Au.N(c, d, t, { ft: 'bandpass', f: 1100 * p, f2: 2000 * p, gl: 0.7, q: 4, a: 0.06, h: 0.45, r: 0.3, v: 0.12 * v });
    return Au.T(c, d, t, { f: 420 * p, f2: 760 * p, gl: 0.8, a: 0.05, h: 0.4, r: 0.3, v: 0.06 * v });
  };
  sounds[SND.slide] = (Au, c, d, t, p, v) => {         // Rutschen: weiches Wusch
    Au.N(c, d, t, { ft: 'bandpass', f: 900 * p, f2: 320 * p, gl: 0.6, q: 1.2, a: 0.04, h: 0.25, r: 0.3, v: 0.2 * v });
    return Au.T(c, d, t + 0.05, { f: 660 * p, f2: 330 * p, gl: 0.55, a: 0.02, r: 0.25, v: 0.05 * v });
  };
  sounds[SND.chest] = (Au, c, d, t, p, v) => {         // Deckel knarzt, dann Glitzern
    Au.T(c, d, t, { w: 'triangle', f: 300 * p, f2: 420 * p, gl: 0.12, a: 0.01, r: 0.1, v: 0.14 * v });
    Au.T(c, d, t + 0.14, { f: 1320 * p, a: 0.004, r: 0.18, v: 0.07 * v });
    return Au.T(c, d, t + 0.24, { f: 1760 * p, a: 0.004, r: 0.25, v: 0.06 * v });
  };
  sounds[SND.chime] = (Au, c, d, t, p, v) => {         // Windspiel: C-Dur-Pentatonik
    Au.T(c, d, t, { w: 'triangle', f: 1047 * p, a: 0.003, r: 0.6, v: 0.09 * v });
    Au.T(c, d, t + 0.13, { w: 'triangle', f: 1319 * p, a: 0.003, r: 0.6, v: 0.08 * v });
    return Au.T(c, d, t + 0.27, { w: 'triangle', f: 1568 * p, a: 0.003, r: 0.7, v: 0.08 * v });
  };
  sounds[SND.flag] = (Au, c, d, t, p, v) => {          // Fahne flattert
    Au.N(c, d, t, { ft: 'highpass', f: 1600 * p, a: 0.01, r: 0.09, v: 0.1 * v });
    return Au.N(c, d, t + 0.12, { ft: 'highpass', f: 1400 * p, a: 0.01, r: 0.1, v: 0.08 * v });
  };
  sounds[SND.spy] = (Au, c, d, t, p, v) => {           // Fernrohr ausziehen, kleines Glöckchen
    Au.T(c, d, t, { f: 700 * p, f2: 1050 * p, gl: 0.15, a: 0.01, r: 0.12, v: 0.08 * v });
    return Au.T(c, d, t + 0.18, { w: 'triangle', f: 1568 * p, a: 0.004, r: 0.35, v: 0.08 * v });
  };
  const ambients = {};
  ambients[N('wipfel')] = { day: [['bird', 3], ['leaves', 2]], night: [['cricket', 1]], gap: [4, 10] };

  // ---------------------------------------------------------------------------
  // Der Ort 'baumhaus'
  function hintergrund(Ar, S) {
    const R = Ar.R, P = Ar.P, box = Ar.box;
    const laub = Ar.theme('laub', C.green), laubD = Ar.theme('laubDunkel', C.grassDark), laubH = Ar.theme('laubHell', C.grassLight);
    const fernL = mix(laubD, C.white, 0.35), gras = Ar.theme('gras', C.grass), dach = Ar.theme('dach', DACH);
    // weit unten: Garten
    R(0, 204, BREITE, 20, mix(gras, C.white, 0.35)); R(0, 204, BREITE, 1, mix(gras, C.white, 0.15));
    // Krone hinten (hell, ohne Umriss)
    R(0, 20, 90, 110, fernL); R(20, 0, 120, 40, fernL); R(300, 10, 100, 120, fernL); R(260, -10, 120, 40, fernL);
    R(0, 130, 46, 40, fernL); R(360, 130, 40, 50, fernL);
    R(0, BODEN, BREITE, 204 - BODEN, fernL);                               // Krone unter der Plattform (der Himmel endet am Boden)
    // Äste und Stamm
    R(186, BODEN + 6, 28, 40, HOLZ_D); R(190, BODEN + 6, 4, 40, HOLZ); R(205, BODEN + 14, 2, 10, DUNKEL);
    R(0, 118, 80, 5, HOLZ_D); R(0, 118, 80, 1, HOLZ); R(80, 121, 20, 3, HOLZ_D);
    R(340, 104, 60, 5, HOLZ_D); R(340, 104, 60, 1, HOLZ);
    for (let i = 0; i < 6; i++) { R(160 - i * 14, BODEN + 7 + i * 4, 16, 3, HOLZ_D); R(226 + i * 14, BODEN + 7 + i * 4, 16, 3, HOLZ_D); }
    // Laubbüschel vorne an den Rändern
    const busch = (x, y, w, h) => {
      R(x + 4, y + 2, w - 8, h - 2, laubD); R(x, y + 6, w, h - 10, laubD); R(x + 2, y + 4, w - 4, h - 6, laubD);
      R(x + 5, y, w - 10, h - 6, laub); R(x + 2, y + 4, w - 6, h - 10, laub);
      R(x + 7, y + 1, Math.max(2, w - 18), 3, laubH); R(x + 4, y + 5, 4, 2, laubH);
      for (let i = x + 6; i < x + w - 6; i += 9) R(i, y + h - 1, 4, 2, laubD);
    };
    busch(-6, 60, 50, 30); busch(24, 24, 56, 30); busch(-4, 132, 40, 24); busch(330, 50, 76, 32);
    busch(356, 132, 50, 26); busch(300, 6, 70, 26); busch(60, -4, 70, 22); busch(362, 92, 40, 20);
    busch(-8, 184, 56, 24); busch(354, 182, 54, 26);                       // Laub unten am Rand
    // Strickleiter unter der Luke
    for (let i = 0; i < 7; i++) { R(97, BODEN + 5 + i * 6, 1, 6, SEIL_D); R(108, BODEN + 5 + i * 6, 1, 6, SEIL_D); R(97, BODEN + 10 + i * 6, 12, 1, HOLZ); }
    // Plattform
    box(52, BODEN, 298, 6, HOLZ);
    R(53, BODEN + 1, 296, 1, HOLZ_L);
    for (let x = 64; x < 348; x += 14) R(x, BODEN + 2, 1, 3, HOLZ_D);
    R(56, BODEN + 6, 290, 2, DUNKEL);
    // Geländer links und rechts (niemand fällt herunter)
    for (let x = 52; x <= 60; x += 4) R(x, BODEN - 18, 2, 18, HOLZ_D);
    R(50, BODEN - 19, 14, 2, HOLZ); R(50, BODEN - 10, 14, 1, HOLZ_D);
    for (let x = 340; x <= 348; x += 4) R(x, BODEN - 18, 2, 18, HOLZ_D);
    R(338, BODEN - 19, 14, 2, HOLZ); R(338, BODEN - 10, 14, 1, HOLZ_D);
    // Hütte: Rückwand aus Brettern, Seitenwände über den Türöffnungen, Fenster
    R(HX0, DECKE, HX1 - HX0, BODEN - DECKE, TAPETE);
    for (let y = DECKE + 6; y < BODEN - 2; y += 7) R(HX0, y, HX1 - HX0, 1, TAPETE2);
    for (let x = HX0 + 23; x < HX1; x += 31) R(x, DECKE, 1, BODEN - DECKE, TAPETE2);
    R(HX0 - 4, DECKE - 2, 4, BODEN - 32 - DECKE + 2, BRETT_D); R(HX1, DECKE - 2, 4, BODEN - 32 - DECKE + 2, BRETT_D);
    R(HX0 - 4, BODEN - 33, 4, 1, HOLZ_D); R(HX1, BODEN - 33, 4, 1, HOLZ_D);
    box(203, 124, 16, 13, GLAS, HOLZ_D); R(210, 125, 1, 11, HOLZ_D); R(204, 130, 14, 1, HOLZ_D); R(205, 126, 3, 1, GLAS_L);
    R(201, 137, 20, 2, HOLZ);                                              // Fensterbrett
    // Dach
    for (let k = 0; k < 8; k++) R(HX0 - 12 + k * 7, DECKE - 3 - k * 2, HX1 - HX0 + 24 - k * 14, 2, k % 2 ? DACH_D : dach);
    R(HX0 - 12, DECKE - 1, HX1 - HX0 + 24, 1, DACH_D);
    P(HX0 + 4, DECKE - 6, DACH_L);
    // Bild an der Wand: gemalte Sonne
    box(166, 128, 12, 10, C.white, HOLZ_D); R(169, 130, 4, 4, C.yellow); R(168, 135, 8, 2, C.green);
  }

  // Dachlinie für Schnee
  function dachY(x) {
    const mid = (HX0 + HX1) / 2, half = (HX1 - HX0) / 2 + 12;
    const d = Math.abs(x - mid);
    if (d > half) return null;
    return Math.round(DECKE - 3 - Math.min(7, Math.floor((half - d) / 7)) * 2);
  }

  // Hüttenfenster nachts: Dunkelblau mit Sternen statt Taghimmel (wie die Hausfenster). Das Ortsbild zeigt den Tag;
  // darüber das Bild ort.baumhaus.fenster.nacht (Fenster samt Brett, linke obere Ecke (200, 122), Themenfarben wie
  // das Ortsbild), in der Dämmerung (Tageslicht 0,6 → 0,4) eingeblendet. Ohne Bild Rechtecke über dem alten Fenster.
  const FENSTER_NACHT = 'ort.' + ORT + '.fenster.nacht';
  function nachtfenster(Ar, dl) {
    const a = U.clamp((0.6 - dl) / 0.2, 0, 1);
    if (!(a > 0)) return;
    const g = Ar.g();
    g.globalAlpha = a;
    const pal = PS.Render && PS.Render.themePal ? PS.Render.themePal(FENSTER_NACHT) : null;
    if (!Ar.spr(FENSTER_NACHT, 200, 122, false, 'oben', pal)) {
      const R = Ar.R;
      R(204, 125, 14, 11, GLAS_N); R(204, 125, 14, 1, HIMMEL_N);
      R(210, 125, 1, 11, HOLZ_D); R(204, 130, 14, 1, HOLZ_D);
      R(206, 127, 1, 1, STERN); R(215, 126, 1, 1, STERN); R(213, 133, 1, 1, STERN);
    }
    g.globalAlpha = 1;
  }

  // Bewegter Hintergrund: Blätter wiegen sich, nachts Glühwürmchen (langsam, kein Blinken > 2 Hz).
  // HD: Halbpixel (R2, 1 Sprite-px), damit Blätter und Glühwürmchen gleitend statt in ganzen Schritten wandern.
  const BLATT = [[12, 92], [70, 30], [44, 160], [320, 84], [372, 150], [350, 30]];
  function bewegt(Ar, S) {
    const R2 = Ar.R2, g = Ar.g();
    const dl = PS.Sim.daylight(S.clock);
    nachtfenster(Ar, dl);
    const laubH = Ar.theme('laubHell', C.grassLight);
    const sw = Math.sin(S.time * 0.8) * 1.2;
    for (let i = 0; i < BLATT.length; i++) { R2(BLATT[i][0] + sw, BLATT[i][1], 3, 2, laubH); R2(BLATT[i][0] + 2 + sw, BLATT[i][1] + 2, 2, 1, laubH); }
    if (dl >= 0.5) return;
    for (let i = 0; i < 5; i++) {
      const x = 60 + i * 70 + Math.sin(S.time * 0.5 + i * 1.7) * 18;
      const y = 70 + (i % 3) * 30 + Math.cos(S.time * 0.4 + i) * 10;
      g.globalAlpha = 0.55 + 0.4 * Math.abs(Math.sin(S.time * 1.2 + i));
      R2(x - 0.5, y, 2, 1, GLUEH); R2(x, y - 0.5, 1, 2, GLUEH);          // weicher Leuchtpunkt (Kreuz)
      g.globalAlpha = 1;
    }
  }

  const ort = {
    id: ORT, group: 'zuhause', order: 6, icon: icons[ICON.ort],
    width: BREITE, fitW: 300,
    levels: [{ floorY: BODEN, ceilY: null, walk: WEG }],
    stairs: [],
    rooms: [{ id: N('huette'), level: 0, x0: HX0, x1: HX1, y0: DECKE, y1: BODEN, paper: TAPETE, paper2: TAPETE2, pattern: 'planks', floor: 'wood' }],
    entry: { level: 0, x: 103 },
    hotspots: [],
    outdoor: true, sky: true,
    isOutdoor(x, y) { return !(x >= HX0 - 4 && x <= HX1 + 4 && y >= DECKE - 18 && y <= BODEN); },
    // Das Geländer fängt alles auf: Losgelassenes landet immer auf der Plattform
    landing(x) { return { level: 0, x: U.clamp(x, WEG[0], WEG[1]) }; },
    tapTarget(x, y) { return y >= 80 && y <= BODEN + 12 && x >= 40 && x <= 360 ? { level: 0, x: U.clamp(x, WEG[0], WEG[1]) } : null; },
    dropRange(level, w) { return [WEG[0] - 8, WEG[1] + 8 - w]; },
    ground() { return BODEN; },
    roofLine: dachY,
    backdropSprite: 'ort.' + ORT,          // HD-Ortsbild (art/ort-baumhaus.json, 800×528); Themenfarben färbt der Kern um
    backdrop: hintergrund,                // Rückfall, bis das Bild dekodiert ist (bis H3)
    backdropDyn: bewegt,
    ambient: N('wipfel'),
  };

  // Platzierungen im Baumhaus (der Ort gehört nur diesem Pack)
  const at = (name, type, x) => ({ id: N(name), type, loc: ORT, level: 0, x });
  const placements = [
    at('luke', T.luke, 96), at('seilbahn', T.seilbahn, 64), at('fernrohr', T.fernrohr, 120),
    at('kissenecke', T.kissen, 156), at('geheimkiste', T.kiste, 248), at('rutsche', T.rutsche, 306),
    at('fahne', T.fahne, 206), at('lichterkette', T.lichter, 182), at('vogelhaus', T.vogelhaus, 30),
    at('windspiel', T.windspiel, 274),
  ];

  // ---------------------------------------------------------------------------
  // Glanz bei Nacht (zwischen NIGHT und HELD): Hüttenfenster und Lichterkette leuchten warm.
  // HD: Den warmen Schimmer zeichnet weiter der Code. Das helle Fenster bzw. die Birnen sind Leuchtbilder
  // (glowSprite): nachts (view.night) zeichnet sie der Glanz-Durchgang des Kerns, in der Dämmerung blendet sie
  // dieser Haken ein; ohne Bild der alte Code.
  const hier = (view) => view.loc === ORT || view.loc === homeLoc();
  function leuchtbild(Ar, view, name, x, y) {
    if (!PS.Sprites || !PS.Sprites.drawable(name)) return false;
    if (view.night) return true;                                           // zeichnet der Kern (PS.Render.glow)
    const g = Ar.g();
    g.globalAlpha = U.clamp((0.95 - view.dl) / 0.45, 0, 1);
    Ar.spr(name, x, y);
    g.globalAlpha = 1;
    return true;
  }
  function glanz(Ar, S, view) {
    if (view.dl >= 0.95 || !hier(view)) return;
    const loc = view.loc, L = view.L;
    const R = Ar.R, g = Ar.g(), dark = 1 - view.dl, objs = S.objects;
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if (o.held || !o.state.on || locOf(o) !== loc) continue;
      if (o.type === T.huette) {
        const r = L.objRect(o);
        g.globalAlpha = 0.16 * dark;
        R(r.x + 12, r.y + 12, 22, 16, C.lightWarm);
        g.globalAlpha = 1;
        if (!leuchtbild(Ar, view, glowHuette(o), r.x, r.y + r.h)) R(r.x + 19, r.y + 17, 6, 5, LICHT);
      } else if (o.type === T.lichter) {
        const r = L.objRect(o);
        g.globalAlpha = 0.14 * dark;
        R(r.x - 4, r.y - 2, r.w + 8, 14, C.lightWarm);
        g.globalAlpha = 1;
        if (leuchtbild(Ar, view, glowLichter(o), r.x, r.y + r.h)) continue;
        for (let k = 0; k < 8; k++) R(r.x + 2 + k * 7, r.y + 2 + (k === 0 || k === 7 ? 0 : k === 1 || k === 6 ? 1 : 2), 2, 2, BIRNE_AN[k % 7]);
      }
    }
    g.globalAlpha = 1;
  }

  // Klettern, Rutschen und Seilbahn sichtbar machen: Figur im unsichtbaren Teil der Reise (phase 'away')
  // kurz entlang des Weges zeichnen. Liest den Reisezustand der Spur D (e.travel) nur, wenn vorhanden.
  function reiseBild(Ar, S, view) {
    if (!hier(view)) return;
    const loc = view.loc, L = view.L;
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i], tr = c.travel;
      if (c.mode !== 'travel' || !tr || tr.phase !== 'away' || !(tr.dur > 0) || locOf(c) !== loc) continue;
      const k = tr.t / tr.dur;
      if (!(k >= 0 && k < 1)) continue;
      const o = tr.exit ? findObj(S, tr.exit) : null;
      if (!o) continue;
      const r = L.objRect(o);
      let x, y;
      if (o.type === T.leiter) { x = r.x + 5; y = r.y + r.h - k * r.h; }
      else if (o.type === T.huette) { x = r.x + 6; y = r.y + r.h - k * (r.h - 32); }
      else if (o.type === T.luke) { x = r.x + 7; y = r.y + r.h + k * 30; }
      else if (o.type === T.rutsche) { x = r.x + 20 + k * 56; y = r.y + r.h - 2 + k * 48; }
      else if (o.type === T.seilbahn) { x = r.x - 4 - k * 70; y = r.y + 30 + k * 52; }
      else continue;
      const ox = c.x, oy = c.y, od = c.dir;
      c.x = Math.round(x);
      c.y = Math.round(y);
      if (o.type === T.seilbahn || o.type === T.luke) c.dir = -1;
      else if (o.type === T.rutsche) c.dir = 1;
      try { Ar.drawChar(S, c); } finally { c.x = ox; c.y = oy; c.dir = od; }
    }
  }

  // ---------------------------------------------------------------------------
  // Aktionen
  function nearestOfType(S, c, type) {
    let best = null, bd = 1e9;
    for (const o of S.objects) {
      if (o.type !== type || o.held || locOf(o) !== locOf(c) || o.level !== c.level) continue;
      const d = Math.abs(o.x - c.x);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  const actions = {};
  actions[ACT.hinauf] = {             // Kinder (manchmal auch Große) klettern ins Baumhaus
    band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 240,
    plan(S, c, ctx) {
      if (PS.Settings.get(ID, 'klettern') === false || !ortDa() || locOf(c) === ORT || ctx.dl < 0.6) return null;
      if (!PS.Loc.canEnter(S, c, ORT)) return null;
      const lad = ctx.nearest(c, (o) => o.type === T.leiter, { free: false });
      if (!lad) return null;
      const st = PS.Life.stage(c);
      const base = KLEINE.indexOf(st) >= 0 ? 30 : 10;
      return { score: base + ctx.urgency(c, 'fun') * 0.25, target: lad.id };
    },
    run(S, c, plan) {
      return !!PS.Sim.Cmd.travel(S, c, ORT, { via: plan.target, arriveAt: T.luke, fromUser: !!plan.fromUser });
    },
  };
  actions[ACT.runter] = {             // oben gewesen: Rutsche oder Seilbahn hinunter (Spaß!)
    band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 90,
    plan(S, c, ctx) {
      if (locOf(c) !== ORT) return null;
      const seit = c.ext && isObj(c.ext.baumhaus) && typeof c.ext.baumhaus.seit === 'number' ? c.ext.baumhaus.seit : null;
      const lang = seit == null ? 60 : now(S) - seit;
      if (lang < 40) return null;
      const way = (Math.floor(now(S) / 30) + (c.id.length || 0)) % 2 ? T.rutsche : T.seilbahn;
      const o = nearestOfType(S, c, way) || nearestOfType(S, c, T.rutsche) || nearestOfType(S, c, T.luke);
      if (!o) return null;
      return { score: 20 + Math.min(30, (lang - 40) / 6), target: o.id };
    },
    run(S, c, plan) {
      const o = findObj(S, plan.target);
      if (!o) return false;
      const p = typeOf(o.type).portal;
      return !!PS.Sim.Cmd.travel(S, c, p.to, { via: o.id, arriveAt: p.arriveAt, dur: p.dur, fromUser: !!plan.fromUser });
    },
  };
  actions[ACT.heim] = {               // Hunger, Müdigkeit oder Nacht: oben gibt es kein Essen und kein Bett
    band: 'routine', cooldown: 20,
    plan(S, c, ctx) {
      if (locOf(c) !== ORT) return null;
      let low = ctx.dl < 0.5;
      for (const n in c.needs) if (c.needs[n] < 30) low = true;
      if (!low) return null;
      const o = nearestOfType(S, c, T.luke) || nearestOfType(S, c, T.rutsche) || nearestOfType(S, c, T.seilbahn);
      return o ? { score: 60, target: o.id } : null;
    },
    run(S, c, plan) { return actions[ACT.runter].run(S, c, plan); },
  };
  actions[ACT.bauen] = {              // Große hämmern einen Bausatz am Baum zum Baumhaus
    band: 'routine', stages: GROSSE, cooldown: 120, skill: 'basteln',
    plan(S, c, ctx) {
      if (ctx.dl < 0.6) return null;
      const kit = ctx.nearest(c, (o) => o.type === T.bausatz && !(o.state.bau > 0) && !!treeNear(S, o), { free: false });
      return kit ? { score: 28, target: kit.id } : null;
    },
    run(S, c, plan) {
      const kit = findObj(S, plan.target);
      return !!kit && !!PS.Sim.walkTo(S, c, kit, { action: ACT.bauen, obj: kit.id });
    },
    arrive(S, c, goal) {
      const kit = findObj(S, goal.obj);
      if (!kit || !bauen(S, kit)) return;
      PS.Sim.busy(S, c, { dur: BAUZEIT, pose: POSE.haemmern, action: ACT.bauen, data: { obj: kit.id } });
    },
    done(S, c, data, interrupted) {
      if (!interrupted) cause(S, c, 'stolz', 2);
    },
  };
  actions[ACT.mitnehmen] = {          // Miteinander-Rad: „Komm mit ins Baumhaus!“ (nur über das Rad)
    band: 'wunsch', cooldown: 30,
    ring: {
      icon: ICON.ort, on: 'char', minHerzen: 0,
      when(S, a, b) {   // eng: beide stehen nah an der Strickleiter
        const lad = ortDa() && locOf(a) === locOf(b) ? nearestOfType(S, a, T.leiter) : null;
        return !!lad && Math.abs(a.x - lad.x) < 60 && Math.abs(b.x - lad.x) < 60 && b.level === lad.level;
      },
    },
    plan() { return null; },
    run(S, a, plan) {
      const b = plan && plan.target ? PS.Sim.findChar(S, plan.target) : null;
      const lad = nearestOfType(S, a, T.leiter);
      if (!lad) return false;
      if (!b || b === a) return !!PS.Sim.Cmd.travel(S, a, ORT, { via: lad.id, arriveAt: T.luke, fromUser: !!plan.fromUser });
      return !!PS.Sim.travelGroup(S, [a.id, b.id], ORT, { via: lad.id, arriveAt: T.luke, fromUser: !!plan.fromUser });
    },
  };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Baumhaus', canDisable: true,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['sticker.baumhaus:*'],
    requires: ['grundhaus'],
    optional: ['album', 'geld', 'gefuehle', 'charakter', 'miteinander', 'einrichten', 'wetter'],

    types, poses, particles, icons, items, sounds, ambients, actions,
    locations: [ort], placements,
    render: [
      { id: N('glanz'), z: 75, loc: null, draw: glanz },
      { id: N('reise'), z: 52, loc: null, draw: reiseBild },
    ],

    filters: {
      // Ins Baumhaus erst, wenn es steht (vorher winkt die Figur freundlich und bleibt)
      travelAllowed(v, e) { return v && !(e && e.to === ORT && e.S && !steht(e.S)); },
    },

    on: {
      activated() { stickerAnmelden(); },
      // Bausatz an den Baum gezogen: sofort losbauen
      objectMoved(e) {
        const o = e.o;
        if (e.S && o && o.type === T.bausatz && !o.held) bauen(e.S, o);
      },
      locationLeave(e) {
        const S = e.S, c = e.e;
        if (!S || !c || S.chars.indexOf(c) < 0 || !e.via) return;
        const o = findObj(S, e.via);
        if (!o) return;
        if (o.type === T.rutsche) { sfx(S, SND.slide, o); PS.Sim.say(c, 'excited', 2); }
        else if (o.type === T.seilbahn) { sfx(S, SND.zip, o); PS.Sim.say(c, 'excited', 2); }
        else if (o.type === T.leiter || o.type === T.huette || o.type === T.luke) sfx(S, SND.climb, o);
      },
      locationEnter(e) {
        const S = e.S, c = e.e;
        if (!S || !c || S.chars.indexOf(c) < 0) return;
        if (e.to === ORT) {
          cd(c).seit = now(S);
          const d = dat(S);
          cause(S, c, 'aufgeregt', d.besucht ? 1 : 3);
          if (!d.besucht) {
            d.besucht = true;
            sfx(S, SND.chime, ORT);
            puff(S, ORT, 'sparkle', c.x, c.y - 20, 10, { spread: 12 });
            sticker(S, N('sticker_baumhaus'));
          }
        } else if (e.from === ORT) {
          if (isObj(c.ext && c.ext.baumhaus)) delete c.ext.baumhaus.seit;
          const o = e.via ? findObj(S, e.via) : null;
          if (o && (o.type === T.rutsche || o.type === T.seilbahn)) {
            sfx(S, 'whee', c, { pitch: c.voice && c.voice.pitch ? c.voice.pitch / 220 : 1 });
            puff(S, locOf(c), 'leaf', c.x, c.y - 14, 4, { spread: 8, vy: -10, g: 30, life: 1.8 });
            cause(S, c, 'verspielt', 2);
          }
        }
      },
    },

    tick(S) {
      if (!S._baumhausFertig) return;
      const kit = findObj(S, S._baumhausFertig);
      S._baumhausFertig = null;
      if (kit && kit.state.bau >= 1) fertig(S, kit);
    },
    tickSlow(S) {
      // Bausatz am Baum: losbauen; weggetragen: Gerüst verschwindet wieder
      for (const o of S.objects) {
        if (o.type !== T.bausatz || o.held) continue;
        if (o.state.bau > 0) { if (!treeNear(S, o)) o.state.bau = 0; }
        else if ((o.state.baum || o.state.start == null || Math.round(o.x) !== o.state.start) && treeNear(S, o)) bauen(S, o);
      }
    },
    newGame(S) { dat(S); bausatzHinlegen(S); },
    added(S) { dat(S); bausatzHinlegen(S); },
    loaded(S) { dat(S); },

    ui: {
      settings: {
        bausatz: { label: 'Baumhaus-Bausatz liegt am Gartenbaum bereit', type: 'toggle', default: true },
        klettern: { label: 'Figuren klettern allein ins Baumhaus', type: 'toggle', default: true },
      },
      parentMenu: [{
        id: N('aufbauen'), label: 'Baumhaus sofort aufbauen', order: 60,
        run(S) { return aufbauenSofort(S) ? 'Das Baumhaus steht.' : 'Kein freier Baum im Garten gefunden.'; },
      }],
    },

    save: { sanitize },

    api: {
      ORT, T,
      /** Steht irgendwo ein Baumhaus? */
      steht,
      /** Baumhaus sofort an einen Baum stellen (ohne Bausatz); liefert die Hütte oder null */
      aufbauen: aufbauenSofort,
      /** Figur über die nächste Strickleiter hinaufschicken */
      hinauf,
      /** Bausatz am Baum: Bau beginnen */
      bauen,
      // intern für Tests
      _b: { dat, sanitize, treeNear, aufstellen, fertig, bausatzHinlegen, kisteBenutzt, dachY, BAUZEIT, SCHAETZE, MOTIVE,
        sticker: { baumhaus: stickerZeichner(STICKER.sticker_baumhaus, N('sticker_baumhaus')),
          schatz: stickerZeichner(STICKER.sticker_schatz, N('sticker_schatz')),
          sterne: stickerZeichner(STICKER.sticker_sterne, N('sticker_sterne')) } },
    },
  });
})(globalThis.PS = globalThis.PS || {});
