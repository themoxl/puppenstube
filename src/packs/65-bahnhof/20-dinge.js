// Pack „Bahnhof“, Teil 3: die Dinge (Zug, Automat, Schaffner, Bank, Uhr, Signal, Anzeigetafel, Laterne,
// Gepäckwagen), Hand-Dinge (Fahrkarte, Kelle), Posen, Schaffnermütze und die Aufstellung am Bahnhof.
// Stil (03): Umriss C.ink über box(), Licht von oben links, höchstens 3 Töne je Fläche, Farben aus PS.C bzw.
// einmal gemischt. Der Zug hat kein Gesicht (03 §2.8), Fahrgäste schauen als Köpfe aus den Fenstern.
// HD (plan/04 §5): Jeder Typ hat sprite (Frames in art/bahnhof.*, Namen siehe art-src/bahnhof.mjs). Code bleibt für
// Bewegtes und Berechnetes: Zug in Fahrt (Versatz, Wippen) über spriteOpts, Köpfe in den Fenstern (umgefärbt
// je Figur), Zielschild-Farbe, Uhrzeiger, Ziel-Symbol der Anzeigetafel (overlay). Die alten draw-Funktionen bleiben
// als Rückfall (fehlt ein Bild, zeichnen sie wie bisher) und gehen in H3.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box, map = A.map;
  const ID = 'bahnhof', ORT = 'bahnhof';
  const API = (PS.Packs.def(ID) || {}).api || {};
  const K = API._ || {};
  const T = API.T, I = API.I, POSE = K.POSE, SND = K.SND, PT = K.PT, TUNE = K.TUNE, ALLE = K.ALLE;
  const PH = API.PHASE;
  const ZUG_W = API.ZUG_W, ZUG_H = API.ZUG_H;
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const puff = K.puff;
  const sh = (c, t) => U.mix(c, C.ink, t == null ? 0.3 : t);
  const li = (c, t) => U.mix(c, C.white, t == null ? 0.35 : t);

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt, nie pro Bild)
  const ZUG = C.red, ZUG_L = li(C.red), ZUG_D = sh(C.red, 0.25);
  const STREIF = C.white, DACH = C.greyLight, DACH_D = sh(C.greyLight, 0.25);
  const GLAS = C.glass, GLANZ = li(C.glass, 0.6), LICHT = C.lightWarm;
  const INNEN = sh(C.greyDark, 0.45), TUER = li(C.red, 0.15);
  const NABE = C.grey, BUEGEL = C.greyDark;
  const NAVY = sh(C.blue, 0.45), NAVY_D = sh(C.blue, 0.6), GOLD = C.yellow;
  const KELLE = C.green;
  const AUTOMAT = C.blue, AUTOMAT_L = li(C.blue), AUTOMAT_D = sh(C.blue, 0.25);
  const MAST = C.greyDark, MAST_D = sh(C.greyDark, 0.3);
  const SIG_KOPF = sh(C.greyDark, 0.35), ROT = '#ff6b5e', ROT_AUS = sh('#e5534b', 0.55), GRUEN = '#7be07a', GRUEN_AUS = sh('#6cc46a', 0.55);
  const TAFEL = sh(C.blue, 0.5), TAFEL_L = sh(C.blue, 0.3);
  const POST = sh(C.green, 0.5), POST_D = sh(C.green, 0.65), LAMPE_AUS = '#e8e4d8', LAMPE_AN = '#fff3b0';
  const BEIN = sh(C.green, 0.45);
  const KOFFER_R = C.red, KOFFER_B = C.blue;
  const SKINS = ['#f6d0b1', '#e2a982', '#c68a5e', '#8d5a3b', '#f2c6a0'];
  const HAARE = ['#3b2a2a', '#8a4b2a', '#f2c14e', '#a3a3ad', '#c0503a', '#6b4a3a'];
  const HAUS = { rows: ['...r...', '..rrr..', '.rrrrr.', '.wwwww.', '.wbwbw.', '.wwbww.', '.wwbww.'],
    pal: { r: C.roof, w: C.wallOut, b: C.woodDark } };

  // Ortsbild und Hauptfarbe eines Ziels (für Tafel, Zugschild, Bildtafel)
  function ortsBild(id) {
    const d = id ? PS.R.locations[id] : null;
    const ic = d && d.icon;
    return ic && Array.isArray(ic.rows) && ic.pal ? ic : HAUS;
  }
  const farbCache = {};
  function zielFarbe(id) {
    if (!id) return C.white;
    let f = farbCache[id];
    if (f) return f;
    const ic = ortsBild(id);
    f = C.yellow;
    for (const k in ic.pal) { if (typeof ic.pal[k] === 'string') { f = ic.pal[k]; break; } }
    farbCache[id] = f;
    return f;
  }
  // Ziel für Tafel und Zugschild: ändert nichts; ist das Ziel-Pack gerade aus, das Ersatzziel (00-pack zielJetzt)
  const zielVon = (S) => (API.zielJetzt ? API.zielJetzt(S) : '');

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5): Hilfen. bild(n): Frame da und dekodiert (sonst zeichnet der alte Code).
  const bild = (n) => !!PS.Sprites && PS.Sprites.drawable(n);
  const OPT_OBEN = { anchor: 'oben', flip: false, pal: null, alpha: null };
  const OPT_PAL = { anchor: null, flip: false, pal: null, alpha: null };
  /** Frame mit Umfärbe-Schlüssel (pal) bzw. gespiegelt zeichnen; Anker nach Frame (Pivot, sonst unten links). */
  function sprPal(name, x, y, pal, flip, anchor) {
    OPT_PAL.pal = pal || null;
    OPT_PAL.flip = !!flip;
    OPT_PAL.anchor = anchor || null;
    return PS.Sprites.draw(A.g(), name, x, y, OPT_PAL);
  }
  // Ziel-Symbol als Bild: das registrierte Symbol, dessen Karte das Ortssymbol ist (icon.<name>, z. B.
  // icon.bahnhof:ort), ohne Ortssymbol das Haus der Ortsleiste (ui.ort.haus). '' = kein Bild (dann Pixelkarte).
  const zielIcons = {};
  function zielIconName(id) {
    if (id && id !== PS.Loc.home && bild('ui.ort.' + id)) return 'ui.ort.' + id;   // HD-Ortssymbol der Landkarte (hd-8)
    const d = id ? PS.R.locations[id] : null;
    const ic = d && d.icon;
    const hit = zielIcons[id];
    if (hit && hit.ic === ic) return hit.name;
    let name = '';
    if (ic && Array.isArray(ic.rows) && ic.pal) {
      const reg = PS.R.icons || {};
      for (const k in reg) if (reg[k] === ic) { name = 'icon.' + k; break; }
    } else name = 'ui.ort.haus';
    zielIcons[id] = { ic, name };
    return name;
  }
  /** Bild des Ziels (7×7 logisch, x, y = links oben): Symbol-Frame, sonst die Pixelkarte wie bisher. */
  function zielBild(A2, x, y, id) {
    const n = zielIconName(id);
    if (n && bild(n)) { PS.Sprites.draw(A2.g ? A2.g() : A.g(), n, x, y, OPT_OBEN); return; }
    const ic = ortsBild(id);
    A2.map(Math.round(x), Math.round(y), ic.rows, ic.pal);
  }

  // ---------------------------------------------------------------------------
  // Der Zug: Lok (vorne links) und zwei Wagen, 150×34. Köpfe in den 4 Wagenfenstern über KOEPFE.
  // Wiederverwendete Plätze statt neuer Objekte je Bild.
  const KOEPFE = [{ an: false, skin: '', hair: '' }, { an: false, skin: '', hair: '' },
    { an: false, skin: '', hair: '' }, { an: false, skin: '', hair: '' }];
  const ZOPTS = { tuer: 0, nacht: false, t: 0, fahrt: false, winken: false, ziel: '', bob: 0 };

  function drehgestell(x, y, hub) {
    R(x, y, 12, 3, C.ink);
    P(x + 2 + hub, y + 1, NABE);
    P(x + 8 + hub, y + 1, NABE);
  }
  function fenster(x, y, nacht, k, winken, t, i) {
    R(x, y, 11, 8, nacht ? LICHT : GLAS);
    if (!k || !k.an) { P(x + 1, y + 1, GLANZ); return; }
    const hx = x + 3 + (i & 1);
    R(hx, y + 3, 4, 5, k.skin);
    R(hx, y + 2, 4, 2, k.hair);
    P(hx + 1, y + 5, C.ink);
    if (winken) {
      const up = Math.floor(t * 4 + i) % 2;
      R(hx + 5, y + 2 + up, 2, 2, k.skin);
    }
  }
  function wagen(bx, y, o) {
    box(bx, y + 5, 50, 25, ZUG);
    R(bx + 1, y + 6, 48, 1, ZUG_L);
    R(bx + 2, y + 3, 46, 2, DACH);
    R(bx + 1, y + 22, 48, 2, STREIF);
  }
  // HD: Zug-Frames. Stehend nach Türstellung (zu/halb/offen, je .nacht), in Fahrt die Animation .fahrt[.nacht]
  // (Räder drehen). Köpfe der Fahrgäste: bahnhof:zug.kopf[.winken.0|1], Pivot = (hx, Fensterunterkante), Haut und
  // Haar aus den Schlüsselrampen RAMPS.skin/RAMPS.hairBrown (tools/pixel) auf die Farben der Figur umgefärbt.
  const ZN = T.zug;
  const ZUG_STAND = [ZN + '.zu', ZN + '.halb', ZN + '.offen'];
  const ZUG_STAND_N = [ZN + '.zu.nacht', ZN + '.halb.nacht', ZN + '.offen.nacht'];
  const KOPF = ZN + '.kopf', KOPF_W = [ZN + '.kopf.winken.0', ZN + '.kopf.winken.1'];
  const KEY_HAUT = ['#a8604f', '#e3a98d', '#f6d0b1', '#fde3cc', '#fff4e8'];
  const KEY_HAAR = ['#4e2828', '#6e3a2c', '#8a4b2a', '#ad6838', '#cf8b52'];
  /** Frame des stehenden Zuges (tuer 0..1 → zu / halb / offen) */
  function zugStand(tuer, nacht) {
    const k = tuer < 0.25 ? 0 : tuer < 0.75 ? 1 : 2;
    return (nacht ? ZUG_STAND_N : ZUG_STAND)[k];
  }
  /** Frame des Zuges zu den Zeichen-Optionen (fahrt: Animation nach opts.t) */
  function zugBild(opts) {
    if (!opts.fahrt) return zugStand(opts.tuer || 0, !!opts.nacht);
    const tag = ZN + (opts.nacht ? '.fahrt.nacht' : '.fahrt');
    return PS.Sprites ? PS.Sprites.anim(tag, opts.t || 0) : tag + '.0';
  }
  // Umfärbe-Schlüssel je (Haut, Haar), höchstens 64 gemerkt (PS.Sprites hält die Varianten selbst, LRU)
  const kopfPals = new Map();
  function kopfPal(skin, hair) {
    const key = skin + '|' + hair;
    if (kopfPals.has(key)) return kopfPals.get(key);
    const Sp = PS.Sprites, map = {};
    if (typeof skin === 'string' && skin.toLowerCase() !== KEY_HAUT[2]) Sp.rampMap(KEY_HAUT, Sp.ramp(skin), map);
    if (typeof hair === 'string' && hair.toLowerCase() !== KEY_HAAR[2]) Sp.rampMap(KEY_HAAR, Sp.ramp(hair), map);
    const pal = Object.keys(map).length ? Sp.recolor(KOPF, map) : null;
    if (kopfPals.size >= 64) kopfPals.clear();
    kopfPals.set(key, pal);
    return pal;
  }
  /** Code-Teile über dem Zug-Bild: Farbe des Zielschilds, Köpfe in den 4 Wagenfenstern. (x, y) = links oben. */
  function zugTeile(x, y, opts, koepfe) {
    A.R2(x + 19, y + 10, 7, 3, zielFarbe(opts.ziel));
    if (!koepfe) return;
    const t = opts.t || 0;
    for (let i = 0; i < 4; i++) {
      const k = koepfe[i];
      if (!k || !k.an) continue;
      const wx = x + 48 + (i >> 1) * 52 + ((i & 1) ? 36 : 3);
      const name = opts.winken ? KOPF_W[Math.floor(t * 4 + i) % 2] : KOPF;
      sprPal(name, wx + 3 + (i & 1), y + 17, kopfPal(k.skin, k.hair));
    }
  }

  /**
   * Zug zeichnen (auch fürs Zwischenspiel und andere Packs). (x, y) = links oben, 150×34.
   * opts: { tuer 0..1, nacht, t, fahrt, winken, ziel, bob }, koepfe: 4 Plätze { an, skin, hair } oder null.
   * HD: Bild + zugTeile, solange die Frames da sind; sonst die alte Zeichnung.
   */
  function zeichneZug(x, y, opts, koepfe) {
    x = Math.round(x); y = Math.round(y + (opts.bob || 0));
    const bildName = zugBild(opts);
    if (bild(bildName)) {
      A.spr(bildName, x, y + ZUG_H);
      zugTeile(x, y, opts, koepfe);
      return;
    }
    const t = opts.t || 0, nacht = !!opts.nacht;
    const hub = opts.fahrt ? Math.floor(t * 8) % 2 : 0;
    // Lok: Nase, Kasten, Dach, Stromabnehmer, Führerstand mit Lokführerin, Zielschild, Lampe
    box(x + 1, y + 13, 6, 17, ZUG);
    box(x + 5, y + 5, 42, 25, ZUG);
    R(x + 6, y + 6, 40, 1, ZUG_L);
    R(x + 7, y + 3, 38, 2, DACH);
    R(x + 22, y, 1, 3, BUEGEL);
    R(x + 17, y, 10, 1, BUEGEL);
    R(x + 7, y + 9, 8, 6, nacht ? LICHT : GLAS);
    R(x + 10, y + 11, 3, 4, SKINS[0]);
    R(x + 10, y + 10, 3, 1, NAVY);
    box(x + 18, y + 9, 9, 5, zielFarbe(opts.ziel));
    R(x + 31, y + 10, 6, 18, ZUG_D);
    R(x + 2, y + 22, 44, 2, STREIF);
    R(x + 1, y + 25, 2, 2, nacht ? LAMPE_AN : C.lightWarm);
    drehgestell(x + 8, y + 29, hub);
    drehgestell(x + 30, y + 29, hub);
    R(x + 46, y + 24, 2, 2, C.ink);
    R(x + 98, y + 24, 2, 2, C.ink);
    // Wagen mit Fenstern, Köpfen und Schiebetür in der Mitte
    const auf = Math.round(U.clamp(opts.tuer || 0, 0, 1) * 5);
    for (let w = 0; w < 2; w++) {
      const bx = x + 48 + w * 52;
      wagen(bx, y);
      fenster(bx + 3, y + 9, nacht, koepfe ? koepfe[w * 2] : null, opts.winken, t, w * 2);
      fenster(bx + 36, y + 9, nacht, koepfe ? koepfe[w * 2 + 1] : null, opts.winken, t, w * 2 + 1);
      R(bx + 19, y + 8, 12, 22, nacht ? sh(LICHT, 0.35) : INNEN);
      R(bx + 19 - auf, y + 8, 6, 22, TUER);
      R(bx + 25 + auf, y + 8, 6, 22, TUER);
      R(bx + 20 - auf, y + 10, 4, 5, nacht ? LICHT : GLAS);
      R(bx + 26 + auf, y + 10, 4, 5, nacht ? LICHT : GLAS);
      drehgestell(bx + 3, y + 29, hub);
      drehgestell(bx + 35, y + 29, hub);
    }
  }

  // Wo steht der Zug gerade (Versatz zur Halteposition)? Einfahrt von rechts, Abfahrt nach links.
  function versatz(s) {
    const ph = s.phase | 0, pt = s.pt || 0;
    if (ph === PH.EIN) { const k = 1 - Math.min(1, pt / (K.einDauer ? K.einDauer(s) : TUNE.einDauer)); return Math.round(k * k * 420); }
    if (ph === PH.AB) { const k = Math.min(1, Math.max(0, pt - 1) / Math.max(0.5, TUNE.abDauer - 1)); return -Math.round(k * k * 460); }
    return 0;
  }
  // Köpfe: zuerst eingestiegene Figuren (im Wagen, auch als Gruppe), dann Fahrgäste nach der Zugnummer
  function koepfeFuellen(S, o) {
    const s = o.state, nr = s.nr | 0;
    let n = 0;
    for (let i = 0; i < 4; i++) KOEPFE[i].an = false;
    const mit = s._mit;
    if (Array.isArray(mit)) {
      for (let i = 0; i < mit.length && n < 4; i++) {
        const c = K.findChar(S, mit[i]);
        if (!K.imZug(c, o) || !c.look) continue;
        KOEPFE[n].an = true; KOEPFE[n].skin = c.look.skin || SKINS[0]; KOEPFE[n].hair = c.look.hair || HAARE[0];
        n++;
      }
    }
    for (let i = n; i < 4; i++) {
      if ((nr * 5 + i * 3) % 7 >= 3) continue;
      KOEPFE[i].an = true;
      KOEPFE[i].skin = SKINS[(nr + i) % SKINS.length];
      KOEPFE[i].hair = HAARE[(nr * 3 + i) % HAARE.length];
    }
    return KOEPFE;
  }
  function zugOpts(s, S, night) {
    const ph = s.phase | 0, t = S.time || 0;
    ZOPTS.tuer = s.tuer || 0;
    ZOPTS.nacht = !!night;
    ZOPTS.t = t;
    ZOPTS.fahrt = ph === PH.EIN || ph === PH.AB;
    ZOPTS.winken = ZOPTS.fahrt || (ph === PH.HALT && (s.pt < 3 || t - (s._gruss || -9) < 2.5));
    ZOPTS.ziel = ph === PH.AB && s._ziel ? s._ziel : zielVon(S);   // beim Wegfahren das Ziel dieser Fahrt
    ZOPTS.bob = ZOPTS.fahrt ? Math.floor(t * 6) % 2 : 0;
    return ZOPTS;
  }
  // Der Kern nimmt das Bild (sprite) und danach overlay (Köpfe, Zielschild): steht der Zug, das Standbild; fährt er
  // ein oder ab, das Fahrbild (Räder drehen), verschoben um Versatz und Wippen über spriteOpts (der Kern verschiebt
  // Bild und overlay gemeinsam). Ist er weg, zeichnet nichts (false). Ohne Bilder zeichnet draw wie bisher.
  function zugSprite(o, S, night) {
    const s = o.state, ph = s.phase | 0;
    if (ph === PH.WEG) return false;
    return ph === PH.HALT ? zugStand(s.tuer || 0, night) : zugBild(zugOpts(s, S, night));
  }
  const ZLAGE = { dx: 0, dy: 0 };
  function zugLage(o, S, night) {
    ZLAGE.dx = versatz(o.state);
    ZLAGE.dy = zugOpts(o.state, S, night).bob || 0;
    return ZLAGE;
  }
  function zugOverlay(x, y, w, h, s, S, o, night) {
    zugTeile(x, y, zugOpts(s, S, night), koepfeFuellen(S, o));
  }
  function drawZug(x, y, w, h, s, S, o, night) {
    if ((s.phase | 0) === PH.WEG) return;
    zeichneZug(x + versatz(s), y, zugOpts(s, S, night), koepfeFuellen(S, o));
  }
  // Hupen bzw. rufen; mit ausgewählter Figur hier dazu die Zieltafel: erst eine Kachel lässt sie einsteigen (zug-9)
  function tapZug(S, o, r) {
    const s = o.state, ph = s.phase | 0;
    if (ph === PH.WEG) {
      API.zugRufen(S, o);
      puff(S, o.loc, 'sparkle', r.cx, r.y + 26, 5, { spread: 12 });
    } else {
      s._gruss = S.time;
      if (S.time - (s._hup == null ? -9 : s._hup) >= 0.5) { s._hup = S.time; sfx(SND.horn, { at: o, volume: 0.8 }); }
      else sfx('tap', { at: o });
      if (ph === PH.HALT) puff(S, o.loc, 'heart', r.x + 60 + versatz(s), r.y + 6, 2, { vy: -14, spread: 30 });
    }
    const sel = S.selectedId ? K.findChar(S, S.selectedId) : null;
    if (!sel || K.locOf(sel) !== K.locOf(o) || !API.zielTafel || K.stufe(sel) === 'baby') return;
    const drin = sel.mode === 'travel' && sel.travel && sel.travel.via === o.id;   // steigt schon ein: nur das Ziel
    if (drin || (sel.mode !== 'travel' && sel.mode !== 'held' && sel.mode !== 'fall' && sel.mode !== 'carried')) {
      if (API.zielTafel(S, { zug: o.id, fahrer: sel.id, beiWahl: !drin }) && !drin) sel.cmdT = 0;   // wartet auf die Wahl
    }
  }
  // Figur auf den Zug gezogen: steigt ein (sonst wird er gerufen), die Zieltafel geht gleich auf (zug-2)
  function receiveZug(S, o, c) {
    if (!API.einsteigen(S, c, { zug: o.id, vomKind: true })) return false;
    if (API.zielTafel) API.zielTafel(S, { zug: o.id, fahrer: c.id });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Fahrkartenautomat 16×28
  function drawAutomat(x, y, w, h, s, S, o, night) {
    box(x, y, 16, 28, AUTOMAT);
    R(x + 1, y + 1, 14, 1, AUTOMAT_L);
    R(x + 1, y + 26, 14, 1, AUTOMAT_D);
    R(x + 3, y + 4, 10, 7, s.open > 0 || night ? LAMPE_AN : GLAS);
    R(x + 5, y + 7, 6, 2, ZUG);
    P(x + 6, y + 6, ZUG);
    R(x + 3, y + 13, 2, 2, C.red);
    R(x + 7, y + 13, 2, 2, C.yellow);
    R(x + 11, y + 13, 2, 2, C.green);
    R(x + 11, y + 17, 2, 3, C.ink);
    R(x + 3, y + 21, 7, 1, C.ink);
    if (s.open > 0) {
      const k = Math.min(4, Math.round((1.6 - Math.min(1.6, s.open)) * 8));
      R(x + 4, y + 21 - k, 5, k + 1, C.white);
      P(x + 5, y + 21 - k, C.red);
    }
  }
  // HD: Bildschirm hell (nachts oder nach dem Drücken) = .nacht, Fahrkarte schiebt sich heraus = .druck.0-3 (k 1..4)
  function automatSprite(o, S, night) {
    const s = o.state;
    if (s.open > 0) {
      const k = Math.min(4, Math.round((1.6 - Math.min(1.6, s.open)) * 8));
      return k > 0 ? T.automat + '.druck.' + (k - 1) : T.automat + '.nacht';
    }
    return night ? T.automat + '.nacht' : T.automat;
  }
  function tapAutomat(S, o, r) {
    o.state.open = 1.6;
    sfx(SND.druck, { at: o });
    puff(S, o.loc, PT.karte, r.x + 6, r.y + 18, 1, { vx: -14, vy: -34, g: 150, life: 1.1, floor: r.y + r.h - 1 });
    puff(S, o.loc, 'sparkle', r.cx, r.y + 6, 3, { spread: 4 });
  }

  // ---------------------------------------------------------------------------
  // Schaffner 12×26: freundlich, Mütze mit rotem Band, Kelle; Antippen: pfeifen, Kelle hoch
  function drawSchaffner(x, y, w, h, s, S, o, night) {
    const skin = SKINS[(s.variant | 0) % SKINS.length];
    const hoch = s.open > 0;
    R(x + 3, y + 20, 2, 6, NAVY_D);
    R(x + 7, y + 20, 2, 6, NAVY_D);
    box(x + 2, y + 12, 8, 9, NAVY);
    P(x + 6, y + 14, GOLD);
    P(x + 6, y + 17, GOLD);
    R(x + 1, y + 13, 1, 6, NAVY);
    if (hoch) {
      R(x + 10, y + 6, 1, 7, NAVY);
      R(x + 10, y + 3, 1, 3, C.woodDark);
      R(x + 9, y, 3, 3, KELLE);
      P(x + 10, y + 1, C.white);
    } else {
      R(x + 10, y + 13, 1, 6, NAVY);
      R(x + 11, y + 16, 1, 4, C.woodDark);
      R(x + 10, y + 19, 3, 3, KELLE);
    }
    box(x + 1, y + 3, 10, 9, skin);
    R(x + 1, y + 1, 10, 2, NAVY);
    R(x + 1, y + 3, 10, 1, C.red);
    R(x, y + 4, 4, 1, NAVY_D);
    P(x + 4, y + 7, C.ink);
    P(x + 7, y + 7, C.ink);
    P(x + 3, y + 9, C.cheek);
    P(x + 8, y + 9, C.cheek);
    if (hoch) R(x + 5, y + 9, 2, 1, C.white);
    else P(x + 5, y + 10, sh(skin, 0.4));
  }
  // HD: Hautton nach s.variant (v0-4), Kelle hoch und Pfeife im Mund = .pfeifen
  function schaffnerSprite(o) {
    const s = o.state;
    return T.schaffner + '.v' + ((s.variant | 0) % SKINS.length) + (s.open > 0 ? '.pfeifen' : '');
  }
  function tapSchaffner(S, o, r) {
    o.state.open = 1.6;
    sfx(SND.pfiff, { at: o });
    puff(S, o.loc, PT.pfiff, r.x + 8, r.y + 9, 3, { vx: 14, vy: -6, spread: 2, life: 0.8 });
    const z = API.zug(S, o.loc || PS.Loc.home);
    if (!z) return;
    const ph = z.state.phase | 0;
    if (ph === PH.WEG) API.zugRufen(S, z);
    else if (ph === PH.HALT) z.state.abIn = z.state.abIn > 0 ? Math.min(z.state.abIn, 1) : 1;
  }
  // Plaudern mit dem Schaffner: die Figur bekommt eine Kelle mit Pfeife
  function kelleGeben(S, c, o) {
    o.state.open = 1.6;
    sfx(SND.pfiff, { at: o, pitch: 1.1, volume: 0.7 });
    const ok = K.handGeben(S, c, I.kelle);
    PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
    puff(S, c.loc, 'sparkle', c.x, c.y - 22, 5, { spread: 6 });
    return ok;
  }

  // ---------------------------------------------------------------------------
  // Bank 26×10
  function drawBank(x, y, w, h) {
    box(x, y, 26, 3, C.wood);
    box(x, y + 4, 26, 3, C.wood);
    R(x + 1, y + 5, 24, 1, C.woodLight);
    R(x + 3, y + 3, 1, 1, BEIN);
    R(x + 22, y + 3, 1, 1, BEIN);
    R(x + 2, y + 7, 2, 3, BEIN);
    R(x + 22, y + 7, 2, 3, BEIN);
  }

  // ---------------------------------------------------------------------------
  // Bahnhofsuhr 12×36: rundes Zifferblatt (gestapelte Rechtecke), Zeiger aus festen Pixel-Tabellen
  const ZM = [], ZH = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6, sx = Math.sin(a), sy = -Math.cos(a);
    const m = [], hh = [];
    const add = (list, k) => {
      const dx = Math.round(sx * k), dy = Math.round(sy * k);
      for (let j = 0; j < list.length; j += 2) if (list[j] === dx && list[j + 1] === dy) return;
      list.push(dx, dy);
    };
    for (let k = 1; k <= 4; k++) add(m, k);
    for (let k = 1; k <= 2.6; k += 0.8) add(hh, k);
    ZM.push(m); ZH.push(hh);
  }
  function drawUhr(x, y, w, h, s, S) {
    R(x + 5, y + 11, 2, 23, MAST);
    R(x + 3, y + 33, 6, 3, MAST_D);
    R(x + 3, y, 5, 11, C.ink);
    R(x + 1, y + 1, 9, 9, C.ink);
    R(x, y + 3, 11, 5, C.ink);
    R(x + 3, y + 1, 5, 9, C.white);
    R(x + 2, y + 2, 7, 7, C.white);
    R(x + 1, y + 3, 9, 5, C.white);
    P(x + 5, y + 1, C.inkSoft); P(x + 9, y + 5, C.inkSoft); P(x + 5, y + 9, C.inkSoft); P(x + 1, y + 5, C.inkSoft);
    const tm = PS.Cal.time(S);
    const mi = Math.floor(tm.m / 5) % 12, hi = Math.round((tm.h % 12) + tm.m / 60) % 12;
    const cx = x + 5, cy = y + 5;
    const m = ZM[mi], hh = ZH[hi];
    for (let j = 0; j < hh.length; j += 2) P(cx + hh[j], cy + hh[j + 1], C.ink);
    for (let j = 0; j < m.length; j += 2) P(cx + m[j], cy + m[j + 1], C.inkSoft);
    P(cx, cy, C.red);
  }
  // HD: Zifferblatt bahnhof:uhr, Zeiger als gleich große Frames darüber (overlay); nachts leuchtet das Zifferblatt
  // (glowSprite bahnhof:uhr.licht), danach kommen die Zeiger noch einmal darüber (glow).
  const ZEIGER_H = [], ZEIGER_M = [];
  for (let i = 0; i < 12; i++) { ZEIGER_H.push(T.uhr + '.zeiger.h.' + i); ZEIGER_M.push(T.uhr + '.zeiger.m.' + i); }
  function uhrZeiger(x, y, S) {
    const tm = PS.Cal.time(S);
    const mi = Math.floor(tm.m / 5) % 12, hi = Math.round((tm.h % 12) + tm.m / 60) % 12;
    A.spr(ZEIGER_H[hi], x, y + 36);
    A.spr(ZEIGER_M[mi], x, y + 36);
  }
  function uhrGlow(x, y, w, h, s, S) {
    if (bild(T.uhr + '.licht')) uhrZeiger(x, y, S);
  }
  function tapUhr(S, o, r) {
    o.state.wiggle = 0.8;
    sfx(SND.uhr, { at: o });
    puff(S, o.loc, 'note', r.x + 6, r.y + 2, 1, { vy: -16 });
  }

  // ---------------------------------------------------------------------------
  // Signal 10×34: oben Rot, darunter Grün (immer nur eins hell, kein Blinken)
  function drawSignal(x, y, w, h, s) {
    R(x + 4, y + 12, 2, 22, MAST);
    R(x + 2, y + 32, 6, 2, MAST_D);
    box(x + 1, y, 8, 13, SIG_KOPF);
    R(x + 3, y + 2, 4, 4, s.on ? ROT_AUS : ROT);
    R(x + 3, y + 7, 4, 4, s.on ? GRUEN : GRUEN_AUS);
    P(x + 3, s.on ? y + 7 : y + 2, C.white);
    R(x + 3, y + 15, 4, 3, C.white);
    R(x + 3, y + 16, 4, 1, C.red);
  }
  function tapSignal(S, o, r) {
    o.state.wiggle = 0.5;
    const z = API.zug(S, o.loc || PS.Loc.home);
    if (z && (z.state.phase | 0) === PH.WEG) API.zugRufen(S, z);
    else sfx(SND.signal, { at: o, pitch: 1.1 });
    puff(S, o.loc, 'sparkle', r.x + 5, r.y + 6, 3, { spread: 3 });
  }

  // ---------------------------------------------------------------------------
  // Anzeigetafel 30×14 (an der Wand des Bahnhofs): kleiner Zug, Pfeil, Bild des Ziels
  function drawAnzeiger(x, y, w, h, s, S) {
    box(x, y, 30, 14, TAFEL);
    R(x + 1, y + 1, 28, 1, TAFEL_L);
    R(x + 3, y + 6, 9, 4, ZUG);
    R(x + 4, y + 7, 2, 2, GLAS);
    R(x + 8, y + 7, 2, 2, GLAS);
    R(x + 3, y + 10, 9, 1, C.white);
    P(x + 14, y + 6, LAMPE_AN);
    R(x + 13, y + 7, 4, 1, LAMPE_AN);
    P(x + 15, y + 8, LAMPE_AN);
    R(x + 19, y + 3, 9, 9, C.white);
    const ic = ortsBild(zielVon(S));
    map(x + 20, y + 4, ic.rows, ic.pal);
  }
  // HD: Tafel als Bild, im weißen Feld das Ziel-Symbol (Code, das Ziel wechselt)
  function anzeigerOverlay(x, y, w, h, s, S) { zielBild(A, x + 20, y + 4, zielVon(S)); }
  // Antippen: Zieltafel (40-tafel); ohne Tafel (ein Ziel): nächstes Ziel
  function tapAnzeiger(S, o, r) {
    o.state.wiggle = 0.4;
    puff(S, o.loc, 'sparkle', r.x + 23, r.y + 6, 4, { spread: 5 });
    const z = API.zug(S, K.locOf(o));
    if (API.zielTafel && API.zielTafel(S, { zug: z ? z.id : null })) return;
    API.zielWeiter(S, true);
    sfx(SND.signal, { at: o, pitch: 1.2 });
  }

  // ---------------------------------------------------------------------------
  // Bahnsteiglampe 10×30
  function drawLaterne(x, y, w, h, s) {
    R(x + 4, y + 3, 2, 26, POST);
    R(x + 3, y + 28, 4, 2, POST_D);
    R(x + 4, y + 3, 5, 1, POST);
    P(x + 4, y + 2, POST_D);
    R(x + 5, y + 4, 5, 1, POST_D);
    R(x + 5, y + 5, 5, 4, s.on ? LAMPE_AN : LAMPE_AUS);
    if (s.on) P(x + 6, y + 6, C.white);
  }

  // ---------------------------------------------------------------------------
  // Gepäckwagen 22×14 mit zwei Koffern
  function drawWagen(x, y, w, h, s) {
    const j = s.open > 0 ? Math.round(Math.abs(Math.sin(s.open * 9)) * 2) : 0;
    const j2 = s.open > 0 ? Math.round(Math.abs(Math.cos(s.open * 9)) * 2) : 0;
    R(x + 20, y + 2, 1, 8, MAST);
    R(x + 19, y + 2, 3, 1, MAST);
    box(x + 1, y + 8, 20, 3, C.wood);
    R(x + 2, y + 11, 18, 1, MAST);
    R(x + 3, y + 11, 3, 3, C.ink);
    R(x + 16, y + 11, 3, 3, C.ink);
    P(x + 4, y + 12, NABE);
    P(x + 17, y + 12, NABE);
    box(x + 2, y + 2 - j, 9, 6, KOFFER_R);
    R(x + 6, y + 3 - j, 1, 4, C.yellow);
    P(x + 6, y + 1 - j, C.ink);
    box(x + 11, y + 4 - j2, 7, 4, KOFFER_B);
    P(x + 13, y + 5 - j2, C.yellow);
  }
  // HD: Koffer hüpfen (s.open > 0): Stellung aus |sin|/|cos| von open·9 wie drawWagen, nächste der 4 Stufen
  // (0/2, 1/1, 2/0, 1/1 = Viertel einer halben Umdrehung)
  function wagenSprite(o) {
    const s = o.state;
    if (!(s.open > 0)) return T.wagen;
    const a = (s.open * 9) % Math.PI;
    return T.wagen + '.huepfen.' + (Math.round(a / (Math.PI / 4)) & 3);
  }
  function tapWagen(S, o, r) {
    o.state.open = 1.2;
    sfx(SND.koffer, { at: o });
    PS.Sim.later(S, 0.35, 'land', { at: o, pitch: 1.3, volume: 0.5 });
    puff(S, o.loc, 'star', r.cx, r.y, 2, { vy: -16, spread: 6 });
  }

  // ---------------------------------------------------------------------------
  // Ausgang 22×34: die Tür des Bahnhofsgebäudes (Kulisse) mit Hausschild; Portal nach Hause
  function drawAusgang(x, y, w, h, s) {
    const j = s.wiggle > 0 ? 1 : 0;
    box(x + 5, y + 14 - j, 13, 11, C.white);
    map(x + 8, y + 16 - j, HAUS.rows, HAUS.pal);
  }
  function tapAusgang(S, o, r) {
    o.state.wiggle = 0.6;
    sfx('tap', { at: o });
    puff(S, o.loc, 'sparkle', r.cx, r.y + 18, 4, { spread: 6 });
  }

  const types = {
    [T.ausgang]: {
      w: 22, h: 34, movable: false, layer: PS.LAYER.BACK, place: 'aussen', tags: ['bahnhof', 'tuer'],
      portal: { to: PS.Loc.home }, draw: drawAusgang, tap: tapAusgang,
      sprite(o) { return o.state.wiggle > 0 ? T.ausgang + '.wackeln' : T.ausgang; },
    },
    [T.zug]: {
      w: ZUG_W, h: ZUG_H, movable: false, layer: PS.LAYER.BACK, place: 'aussen', tags: ['bahnhof', 'zug', 'fahrzeug'],
      state: { phase: PH.HALT, pt: 0, tuer: 1, abIn: -1, ruf: false, nr: 1 },
      persist: ['nr'],
      resetOnLoad: { phase: PH.HALT, pt: 0, tuer: 1, abIn: -1, ruf: false },
      draw: drawZug,
      sprite: zugSprite, spriteOpts: zugLage, overlay: zugOverlay, spriteStates: ['zu', 'halb', 'offen', 'zu.nacht', 'halb.nacht', 'offen.nacht', 'fahrt', 'fahrt.nacht'],
      tap: tapZug,
      tick(S, o, dt) { K.zugTick(S, o, dt); },
      receive: receiveZug,
      // kein use (zug-9): mit ausgewählter Figur ruft der Kern tap, tapZug öffnet die Zieltafel
    },
    [T.automat]: {
      w: 16, h: 28, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['bahnhof', 'automat'],
      draw: drawAutomat, tap: tapAutomat, sprite: automatSprite,
      use: {
        need: 'fun', rate: 5, dur: 2.5, pose: POSE.automat, slots: [-3], stages: ALLE, sfx: SND.druck,
        end(S, c, o, interrupted) { if (!interrupted) { o.state.open = 1.6; API.karteGeben(S, c, o); } },
      },
    },
    [T.schaffner]: {
      w: 12, h: 26, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['bahnhof', 'schaffner'],
      state: { variant: 0 }, persist: ['variant'],
      draw: drawSchaffner, tap: tapSchaffner, sprite: schaffnerSprite,
      use: {
        need: 'fun', rate: 6, dur: 4, pose: POSE.plaudern, slots: [-6, 18], stages: ALLE,
        end(S, c, o, interrupted) { if (!interrupted) kelleGeben(S, c, o); },
      },
    },
    [T.bank]: {
      w: 26, h: 10, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['bahnhof', 'sitz', 'bank'],
      catalog: { group: 'garten', order: 70, price: 3, hidden: true },   // Dublette: Bänke aus einrichten/spielplatz
      draw: drawBank, tap: 'wiggle', sprite: T.bank,
      use: { need: 'energy', rate: 5, dur: 8, pose: POSE.sitzen, slots: [7, 19], sitY: 5 },
    },
    [T.uhr]: {
      w: 12, h: 36, movable: true, layer: PS.LAYER.TALL, place: 'aussen', tags: ['bahnhof', 'uhr'],
      catalog: { group: 'garten', order: 73, price: 5, hidden: true },   // Dublette: Uhren aus uhr
      draw: drawUhr, tap: tapUhr,
      sprite: T.uhr, overlay(x, y, w, h, s, S) { uhrZeiger(x, y, S); }, glowSprite: T.uhr + '.licht', glow: uhrGlow,
    },
    [T.signal]: {
      w: 10, h: 34, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['bahnhof', 'signal'],
      state: { on: false }, resetOnLoad: { on: false },
      draw: drawSignal, tap: tapSignal,
      sprite(o) { return o.state.on ? T.signal + '.an' : T.signal + '.aus'; }, spriteStates: ['aus', 'an'],
      glowSprite(o) { return o.state.on ? T.signal + '.an.licht' : T.signal + '.aus.licht'; },
    },
    [T.anzeiger]: {
      w: 30, h: 14, wall: 10, movable: false, layer: PS.LAYER.WALL, place: 'aussen', tags: ['bahnhof', 'anzeige'],
      draw: drawAnzeiger, tap: tapAnzeiger, sprite: T.anzeiger, overlay: anzeigerOverlay,
    },
    [T.laterne]: {
      w: 10, h: 30, movable: true, layer: PS.LAYER.TALL, place: 'aussen', tags: ['bahnhof', 'licht', 'laterne'],
      catalog: { group: 'garten', order: 71, price: 3, hidden: true },   // Dublette: Laternen aus einrichten/feste
      draw: drawLaterne, tap: 'light',
      sprite(o) { return o.state.on ? T.laterne + '.an' : T.laterne + '.aus'; }, spriteStates: ['aus', 'an'],
      glowSprite(o) { return o.state.on ? T.laterne + '.licht' : null; },
    },
    [T.wagen]: {
      w: 22, h: 14, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['bahnhof', 'spielzeug'],
      catalog: { group: 'garten', order: 72, price: 4 },
      draw: drawWagen, tap: tapWagen, sprite: wagenSprite,
      use: {
        need: 'fun', rate: 11, dur: 6, pose: POSE.koffer, slots: [7], sitY: 9, stages: ['kleinkind', 'kind', 'teen'],
        prefer: ['kind', 'kleinkind'], sfx: SND.koffer,
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Hand-Dinge (an F.handR, höchstens 4 Rechtecke). HD: sprite item.<name> (Pivot = Handpunkt, gespiegelt bei
  // dir < 0); draw nimmt das Bild ebenfalls, solange die Figuren-Ebenen (hd/figuren) es nicht selbst zeichnen.
  function handBild(name, x, y, dir) {
    if (!bild(name)) return false;
    sprPal(name, x, y, null, dir < 0, 'griff');
    return true;
  }
  const items = {
    [I.karte]: {
      sprite: 'item.' + I.karte,
      draw(x, y, dir) {
        if (handBild('item.' + I.karte, x, y, dir)) return;
        x = Math.round(x); y = Math.round(y);
        R(x - 2, y - 3, 5, 3, C.white);
        R(x - 2, y - 2, 5, 1, C.red);
        P(x + 2, y - 3, C.ink);
      },
      use: { need: 'fun', rate: 6, dur: 2, pose: POSE.karte, consume: false },
      stages: ALLE,
    },
    [I.kelle]: {
      sprite: 'item.' + I.kelle,
      draw(x, y, dir) {
        if (handBild('item.' + I.kelle, x, y, dir)) return;
        x = Math.round(x); y = Math.round(y);
        R(x, y - 5, 1, 6, C.woodDark);
        R(x - 1, y - 8, 3, 3, KELLE);
        P(x, y - 7, C.white);
      },
      use: { need: 'fun', rate: 8, dur: 2, pose: POSE.pfeifen, consume: false },
      stages: ALLE,
    },
  };

  // ---------------------------------------------------------------------------
  // Posen
  const frohe = 'happy';
  const poses = {
    [POSE.einsteigen]: { face: frohe, arms(t) { return [0, Math.floor(t * 4) % 2]; } },
    [POSE.winken]: {
      face: frohe,
      arms(t) { const a = Math.floor(t * 4) % 2; return [a, 1 - a]; },
      bob(t) { return -Math.round(Math.abs(Math.sin(t * 6))); },
    },
    [POSE.sitzen]: { sitting: true, face: frohe, arms() { return [0, 0]; } },
    [POSE.automat]: { face: frohe, arms(t) { return [0, Math.floor(t * 3) % 2]; } },
    [POSE.plaudern]: {
      face: frohe,
      arms(t) { return [0, Math.floor(t * 1.5) % 2]; },
      fx: { every: 1.8, run(S, c) { if (PS.Sim.isVisible(S, K.locOf(c))) PS.Sim.say(c, 'happy', 2); } },
    },
    [POSE.pfeifen]: {
      face: frohe,
      arms() { return [0, 1]; },
      fx: { every: 1.4, run(S, c) {
        sfx(SND.pfiff, { at: c, volume: 0.7 });
        puff(S, K.locOf(c), PT.pfiff, c.x + 3, c.y - 18, 2, { vx: 12, vy: -6, life: 0.7 });
      } },
    },
    [POSE.karte]: {
      face: frohe,
      arms() { return [0, 1]; },
      fx: { every: 1.5, run(S, c) { puff(S, K.locOf(c), 'sparkle', c.x + 4, c.y - 22, 2, { spread: 3 }); } },
    },
    [POSE.koffer]: {
      sitting: true, face: frohe,
      arms() { return [1, 1]; },
      bob(t) { return -(Math.floor(t * 4) % 2); },
      fx: { every: 1.3, run(S, c, o) {
        if (o && o.state) o.state.wiggle = 0.5;
        sfx(SND.koffer, { at: c, volume: 0.4, pitch: U.rand(0.92, 1.08) });
      } },
    },
    [POSE.tschu]: {
      face: frohe,
      arms(t) { const a = Math.floor(t * 4) % 2; return [a, 1 - a]; },
      bob(t) { return -(Math.floor(t * 4) % 2); },
    },
  };

  // Schaffnermütze für alle, die die Kelle halten
  const charLayers = [{
    id: ID + ':muetze', z: 'kopf',
    when(c) { return c.item === I.kelle; },
    // HD: fig.kopf.<k8|k9|k10>.bahnhof:muetze, Schirm vorn (Blickrichtung rechts, bei dir < 0 gespiegelt). Die
    // Lage rechnet der Code selbst (Frame-Ecke aus der linken oberen Kopfecke), unabhängig von der Pivot-Regel der
    // Figuren-Ebenen; charLayers.sprite folgt mit hd/figuren.
    draw(S, c, F) {
      const hw = F.hw || 10, x0 = Math.round(F.x - hw / 2), y0 = Math.round(F.headTop);
      const name = 'fig.kopf.k' + hw + '.' + ID + ':muetze';
      if (bild(name)) {
        const flip = c.dir < 0, sw = PS.Sprites.size(name).w;
        sprPal(name, flip ? x0 - (sw - 1 - 2 * hw) / 2 : x0 - 0.5, y0 - 2.5, null, flip, 'oben');
        return;
      }
      R(x0, y0 - 2, hw, 2, NAVY);
      R(x0, y0, hw, 1, C.red);
      R(x0 - 1, y0 + 1, 4, 1, NAVY_D);
    },
  }];

  // ---------------------------------------------------------------------------
  // Aufstellung am Bahnhof (Boden 190): Gebäude links bis x≈150, Gleis über die ganze Breite
  const placements = [
    { id: ID + ':ausgang', type: T.ausgang, loc: ORT, level: 0, x: 12 },
    { id: ID + ':bank1', type: T.bank, loc: ORT, level: 0, x: 40 },
    { id: ID + ':automat', type: T.automat, loc: ORT, level: 0, x: 72 },
    { id: ID + ':anzeiger', type: T.anzeiger, loc: ORT, level: 0, x: 98 },   // unter den Fenstern (y 166–180)
    { id: ID + ':uhr', type: T.uhr, loc: ORT, level: 0, x: 150 },
    { id: ID + ':laterne1', type: T.laterne, loc: ORT, level: 0, x: 170 },
    { id: ID + ':zug', type: T.zug, loc: ORT, level: 0, x: 190 },
    { id: ID + ':schaffner', type: T.schaffner, loc: ORT, level: 0, x: 346 },
    { id: ID + ':laterne2', type: T.laterne, loc: ORT, level: 0, x: 366 },
    { id: ID + ':gepaeckwagen', type: T.wagen, loc: ORT, level: 0, x: 384 },
    { id: ID + ':bank2', type: T.bank, loc: ORT, level: 0, x: 418 },
    { id: ID + ':signal', type: T.signal, loc: ORT, level: 0, x: 488 },
  ];

  Object.assign(API, { zeichneZug, ortsBild });
  Object.assign(K, { koepfeFuellen, versatz, kelleGeben, zielFarbe, zielBild });

  PS.Packs.addTo(ID, { types, items, poses, charLayers, placements });
})(globalThis.PS = globalThis.PS || {});
