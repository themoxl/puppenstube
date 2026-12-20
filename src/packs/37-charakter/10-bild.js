// Pack charakter, Teil 2: Bild. Symbole 7×7 (10 Eigenschaften, 7 Fähigkeiten, Wünsche), Plaketten und
// Können-Zeilen (03 §5.13, auch für das Familienbuch), Wunsch-Sticker 16×16 für album, Wunschblasen und Stern-Anzeige über dem Kopf
// (Render-Hook), Eigenschaften oben links (ui.selHud), Sternenglas (sammelt Wunschsterne, leuchtet nachts),
// Turnmatte (übt Sport, ab 3 Sternen mit Salto-Hopser), Posen und Partikel.
// Zeichnen ruft nie den Zufall auf und legt keine Daten an (nur lesen über intern.peek).
// HD (plan/04 §5, H2 Teil 2): Bilder aus art/charakter.json. Sternenglas und Turnmatte haben sprite (Füllstand
// wenig/halb/voll × Tag/Nacht, Funkeln als frameTag; Matte eingedrückt), das Funkeln nach dem Antippen ist ein
// overlay (charakter:sternenglas.funkeln), der Nachtschein ein glowSprite (charakter:sternenglas.schein.<stufe>)
// mit dem weichen Schein als Code (glow, globalAlpha). Symbole icon.charakter:<name> über A.icon, Plakette, Kachel,
// Sterne und Wunschblase als ui.charakter:*, Partikel p.charakter:*. Ohne Bild (Bau ohne Grafik, Seite lädt noch)
// zeichnet überall der alte Code (Mischbetrieb, fällt in H3 weg).
(function (PS) {
  'use strict';
  const C = PS.C, U = PS.U;
  const ID = 'charakter';
  const def = PS.Packs.def(ID);
  if (!def || !def.api || !def.api.intern) return;
  const K = def.api.intern;
  const PRE = ID + ':', STERN = ID + ':stern', MATTE_TON = ID + ':mat_bounce', GLAS_TYP = ID + ':sternenglas';

  // ---------------------------------------------------------------------------
  // Symbole 7×7 (höchstens 3 Farben, ohne Umriss; lesbar auf Creme und Nachtblau)
  const ICONS = {
    // Eigenschaften
    herz: { rows: ['.rr.rr.', 'rrrrrrr', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], pal: { r: '#f25f7a', w: '#ffd0da' } },
    buch: { rows: ['.......', 'bbb.bbb', 'bwwbwwb', 'bwwbwwb', 'bwwbwwb', 'bbbbbbb', '...b...'], pal: { b: C.blue, w: C.white } },
    ball: { rows: ['..ooo..', '.owooo.', 'ooookoo', 'okkkkko', 'ooookoo', '.ooooo.', '..ooo..'], pal: { o: C.orange, w: '#ffd9a8', k: '#b8692e' } },
    pinsel: { rows: ['......w', '.....w.', '....w..', '...w...', '..gg...', '.pp....', 'pp.....'], pal: { w: C.woodDark, g: C.greyDark, p: C.pink } },
    kreisel: { rows: ['...k...', '..ppp..', '.pyyyp.', 'pyyyyyp', '.ppppp.', '..ppp..', '...p...'], pal: { k: C.inkSoft, p: C.purple, y: C.yellow } },
    besen: { rows: ['...w...', '...w...', '...w...', '...w...', '..yyy..', '.yyyyy.', 'y.y.y.y'], pal: { w: C.woodDark, y: '#e0b445' } },
    zunge: { rows: ['.yyyyy.', 'yykykyy', 'yyyyyyy', 'ykkkkky', 'yyyrryy', '.yyrry.', '...rr..'], pal: { y: C.yellow, k: C.ink, r: '#f25f7a' } },
    teddy: { rows: ['bb...bb', 'bbbbbbb', '.bkbkb.', '.bbtbb.', '..bbb..', '.bbbbb.', '.bb.bb.'], pal: { b: C.brown, k: C.ink, t: '#e0b48a' } },
    pfote: { rows: ['..p.p..', '.pp.pp.', 'p.....p', '..ppp..', '.ppppp.', '.ppppp.', '..ppp..'], pal: { p: C.brown } },
    note: { rows: ['..kkkkk', '..k...k', '..k...k', '..k...k', 'kkk.kkk', 'kkk.kkk', '.......'], pal: { k: '#6b4a9a' } },
    // Fähigkeiten
    topf: { rows: ['.s...s.', '..s.s..', 'kkkkkkk', '.rrrrr.', 'krrrrrk', '.rrrrr.', '..rrr..'], pal: { s: C.greyLight, k: C.ink, r: C.red } },
    palette: { rows: ['..www..', '.wrwww.', 'wwwwbww', 'ww..www', 'www.wrw', '.wwwwb.', '..www..'], pal: { w: C.woodLight, r: C.red, b: C.blue } },
    trommel: { rows: ['k.....k', '.k...k.', '..www..', 'rrrrrrr', 'rwrwrwr', 'rrrrrrr', '.rrrrr.'], pal: { k: C.woodDark, w: '#f3e3cf', r: C.red } },
    schuh: { rows: ['.......', '.bb....', '.bwb...', '.bbbbb.', 'bbbbbbb', 'ggggggg', '.......'], pal: { b: C.blue, w: C.white, g: C.greyDark } },
    lupe: { rows: ['.kkk...', 'kgggk..', 'kgwgk..', 'kgggk..', '.kkkk..', '....kk.', '.....kk'], pal: { k: C.inkSoft, g: C.glass, w: C.white } },
    giesskanne: { rows: ['....ggg', '....g.g', 'b.ggggg', '.bggggg', '..ggggg', '..ggggg', '.......'], pal: { g: C.green, b: C.blue } },
    flieger: { rows: ['......b', '....bb.', '..bbbb.', 'bbbbkb.', '..bkbb.', '...kb..', '...k...'], pal: { b: '#9fd0f0', k: C.blue } },
    // Wünsche
    pfannkuchen: { rows: ['...y...', '.ooooo.', 'ooooooo', 'kkkkkkk', 'ooooooo', 'kkkkkkk', '.......'], pal: { y: C.yellow, o: '#e8b66a', k: '#b77a3e' } },
    ente: { rows: ['...yy..', '..yyky.', '..yyyoo', 'yyyyyy.', 'yyyyyy.', '.yyyy..', '.......'], pal: { y: C.yellow, k: C.ink, o: C.orange } },
    freund: { rows: ['.s...s.', 'sss.sss', 'sss.sss', '.s...s.', 'rrr.bbb', 'rrr.bbb', 'rrr.bbb'], pal: { s: '#e2a982', r: C.red, b: C.blue } },
    schneemann: { rows: ['..kkk..', '..www..', '..wow..', '.wwwww.', 'wwwkwww', 'wwwwwww', '.wwwww.'], pal: { k: C.ink, w: '#cfe6f5', o: C.orange } },
    muschel: { rows: ['...p...', '..ppp..', '.pkpkp.', 'pkpkpkp', 'ppppppp', '.ppppp.', '..p.p..'], pal: { p: '#f7b3a3', k: '#e07a6a' } },
    rutsche: { rows: ['k......', 'kk.....', 'k.r....', 'kk.r...', 'k...r..', 'kk...rr', 'k.....r'], pal: { k: C.greyDark, r: C.red } },
    geschenk: { rows: ['..r.r..', '...r...', 'bbbrbbb', 'bbbrbbb', 'rrrrrrr', 'bbbrbbb', 'bbbrbbb'], pal: { b: C.blue, r: C.red } },
    torte: { rows: ['...y...', '...p...', '.ppppp.', 'ppppppp', 'bbbbbbb', 'ppppppp', 'bbbbbbb'], pal: { y: C.yellow, p: '#f49ac1', b: '#d9a066' } },
    wunschstern: { rows: ['...y...', '..yyy..', 'yyywyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...y.'], pal: { y: C.yellow, w: C.white } },
  };
  const EIG_ICON = { lieb: 'herz', schlau: 'buch', sportlich: 'ball', kreativ: 'pinsel', verspielt: 'kreisel', ordentlich: 'besen',
    frech: 'zunge', verschmust: 'teddy', tierlieb: 'pfote', musikalisch: 'note' };
  const F_ICON = { kochen: 'topf', malen: 'palette', musik: 'trommel', sport: 'schuh', lernen: 'lupe', gaertnern: 'giesskanne', basteln: 'flieger' };

  const icons = {};
  for (const k of Object.keys(ICONS)) icons[ID + ':' + k] = ICONS[k];

  // Farben (einmal berechnet, nicht pro Bild)
  const GELB = C.yellow, GLANZ = '#fff3b0';
  const STERN_LEER = C.greyLight;
  const GLAS = U.mix(C.glass, C.white, 0.45), GLAS_LICHT = '#f2fbff';
  const DECKEL = C.red, DECKEL_LICHT = U.mix(C.red, C.white, 0.35);
  const MATTE = C.blue, MATTE_LICHT = U.mix(C.blue, C.white, 0.35), MATTE_DUNKEL = U.mix(C.blue, C.ink, 0.3);
  const SCHEIN = C.lightWarm;
  const BUNT = [C.yellow, C.pink, C.teal, GLANZ];
  // Sternplätze im Glas (dx, dy ab der linken oberen Ecke), unten zuerst
  const GLAS_STERNE = [[2, 11], [5, 11], [7, 10], [3, 9], [6, 9], [2, 8], [4, 7], [7, 7], [5, 6], [3, 6], [6, 5], [2, 5]];

  // ---------------------------------------------------------------------------
  // HD-Bilder (Frame-Namen aus art/charakter.json, plan/04 §2.3)
  const SPR = {
    glas: GLAS_TYP, glasNacht: GLAS_TYP + '.nacht', funkeln: GLAS_TYP + '.funkeln',
    matte: ID + ':turnmatte', matteGedrueckt: ID + ':turnmatte.gedrueckt',
    plakette: 'ui.' + ID + ':plakette', kachel: 'ui.' + ID + ':kachel',
    sternVoll: 'ui.' + ID + ':stern.voll', sternLeer: 'ui.' + ID + ':stern.leer',
    blase: 'ui.' + ID + ':wunschblase', blaseFunkeln: 'ui.' + ID + ':wunschblase.funkeln',
    pStern: 'p.' + ID + ':stern', pWunsch: ['gelb', 'rosa', 'tuerkis', 'glanz'].map((f) => 'p.' + ID + ':wunschstern.' + f),
  };
  // Füllstand des Glases (0–12 Sterne) → Stufe (plan/04 §2.3: höchstens 4 Stufen): 0 leer, 1–4, 5–8, 9–12
  const STUFEN = ['wenig', 'halb', 'voll'];
  const glasStufe = (n) => (n <= 0 ? -1 : n <= 4 ? 0 : n <= 8 ? 1 : 2);
  // frameTags (3 Funkel-Frames je Stufe, 667 ms) und Schein-Frames, einmal gebildet
  const GLAS_TAG = STUFEN.map((s) => GLAS_TYP + '.' + s), GLAS_TAG_NACHT = STUFEN.map((s) => GLAS_TYP + '.' + s + '.nacht');
  const GLAS_SCHEIN = STUFEN.map((s) => GLAS_TYP + '.schein.' + s);
  const sternImGlas = (S) => { const g = S && S.ext && S.ext[ID]; return g ? Math.min(12, g.glas) : 0; };
  // Bild da und dekodiert? Sonst zeichnet der alte Code (Mischbetrieb).
  const bild = (name) => !!PS.Sprites && PS.Sprites.drawable(name);
  const hasOwn = Object.prototype.hasOwnProperty;

  // ---------------------------------------------------------------------------
  // Zeichen-Helfer (auch für das Familienbuch über die API)
  /**
   * Symbol zeichnen: kurzer Name ('herz') oder registrierter Name ('charakter:herz', 'party:torte').
   * A.icon nimmt das Bild icon.<name> (14×14), sonst die 7×7-Karte aus PS.R.icons.
   */
  function symbol(name, x, y) {
    if (!name) return;
    PS.Art.icon(typeof name === 'string' && hasOwn.call(ICONS, name) ? PRE + name : name, x, y);
  }

  /** Eigenschaft als runde Plakette 11×11 (03 §5.13) */
  function zeichnePlakette(eig, x, y) {
    const A = PS.Art, R = A.R;
    x = Math.round(x); y = Math.round(y);
    if (bild(SPR.plakette)) A.spr(SPR.plakette, x, y, false, 'oben');
    else {
      R(x + 3, y, 5, 11, C.ink); R(x + 2, y + 1, 7, 9, C.ink); R(x + 1, y + 2, 9, 7, C.ink); R(x, y + 3, 11, 5, C.ink);
      R(x + 3, y + 1, 5, 9, C.white); R(x + 2, y + 2, 7, 7, C.white); R(x + 1, y + 3, 9, 5, C.white);
    }
    if (EIG_ICON[eig]) symbol(EIG_ICON[eig], x + 2, y + 2);
  }

  /** Fähigkeit als eckige Kachel 11×11 */
  function zeichneKachel(f, x, y) {
    x = Math.round(x); y = Math.round(y);
    if (bild(SPR.kachel)) PS.Art.spr(SPR.kachel, x, y, false, 'oben');
    else PS.Art.box(x, y, 11, 11, C.white);
    if (F_ICON[f]) symbol(F_ICON[f], x + 2, y + 2);
  }

  /** Stern 5×5: gefüllt gelb mit Glanz, leer als heller Umriss */
  function zeichneStern(x, y, voll) {
    const R = PS.Art.R, P = PS.Art.P;
    x = Math.round(x); y = Math.round(y);
    const name = voll ? SPR.sternVoll : SPR.sternLeer;
    if (bild(name)) { PS.Art.spr(name, x, y, false, 'oben'); return; }
    const col = voll ? GELB : STERN_LEER;
    P(x + 2, y, col); R(x + 1, y + 1, 3, 1, col); R(x, y + 2, 5, 1, col); R(x + 1, y + 3, 3, 1, col);
    P(x + 1, y + 4, col); P(x + 3, y + 4, col);
    if (voll) P(x + 2, y + 1, GLANZ);
    else { P(x + 2, y + 2, C.white); P(x + 2, y + 1, C.white); }
  }

  /** 5 Sterne nebeneinander (Abstand 1 px), n gefüllt */
  function zeichneSterne(n, x, y) { for (let i = 0; i < 5; i++) zeichneStern(x + i * 6, y, i < n); }

  /** Können-Zeile: Kachel + 5 Sterne (42×11) */
  function zeichneKoennen(f, n, x, y) { zeichneKachel(f, x, y); zeichneSterne(n, x + 13, y + 3); }

  /** Familienbuch-Seite einer Figur ohne Kopf: 2 Plaketten, darunter 7 Können-Zeilen (42×98) */
  function zeichneSeite(S, c, x, y) {
    const d = K.peek(c);
    const eig = d ? d.eig : PS.Packs.api(ID).eigenschaften(S, c);
    zeichnePlakette(eig[0], x + 8, y);
    zeichnePlakette(eig[1], x + 22, y);
    const F = PS.Packs.def(ID).api.FAEHIGKEITEN;
    for (let i = 0; i < F.length; i++) zeichneKoennen(F[i], d && d.st[F[i]] ? d.st[F[i]] : 0, x, y + 14 + i * 12);
  }

  // Wunschbild eines Wunsches (eigener Wunsch: registriertes Symbol eines anderen Packs)
  function wunschBild(w) {
    const def = K.WUENSCHE[w.id];
    return def ? def.icon : w.icon;
  }

  // Sticker im Album (Vertrag von album: draw(x, y, grau) in einem Feld 16×16): das Wunschbild doppelt so groß
  // (14×14) mit weißem Stanzrand wie die Sticker von album; grau, solange er noch nicht gefunden ist.
  const ST_RAND = C.white, ST_GRAU = '#ddd8e6', ST_GRAU_RAND = '#a9a3b8';   // Farben wie album
  function stickerBild(name) {
    const ic = ICONS[name] || (typeof name === 'string' && name.indexOf(PRE) === 0 ? ICONS[name.slice(PRE.length)] : null) ||
      (typeof name === 'string' ? PS.R.icons[name] : null);
    return ic && ic.rows && ic.pal ? ic : ICONS.wunschstern;
  }
  /** Zeichner für den Sticker eines Wunsches: function (x, y, grau) */
  function stickerZeichner(wid) {
    const def = K.WUENSCHE[wid];
    const ic = stickerBild(def ? def.icon : 'wunschstern');
    return function (x, y, grau) {
      const R = PS.Art.R;
      x = Math.round(x); y = Math.round(y);
      const rows = ic.rows, pal = ic.pal;
      // Stanzrand: je Zeile ein Streifen von der ersten bis zur letzten Farbe, 1 px größer als das Bild
      for (let j = 0; j < rows.length && j < 7; j++) {
        let a = -1, b = -1;
        for (let i = 0; i < rows[j].length && i < 7; i++) if (pal[rows[j][i]]) { if (a < 0) a = i; b = i; }
        if (a >= 0) R(x + a * 2, y + j * 2, (b - a) * 2 + 4, 4, grau ? ST_GRAU_RAND : ST_RAND);
      }
      // Bild 2×: gleiche Farben einer Zeile zu einem Rechteck zusammengefasst
      for (let j = 0; j < rows.length && j < 7; j++) {
        const row = rows[j];
        let i = 0;
        while (i < row.length && i < 7) {
          const col = pal[row[i]];
          let n = 1;
          while (i + n < row.length && i + n < 7 && row[i + n] === row[i]) n++;
          if (col) R(x + 1 + i * 2, y + 1 + j * 2, n * 2, 2, grau ? ST_GRAU : col);
          i += n;
        }
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Über dem Kopf: Wunschblase (wie die Gedankenblase des Kerns) und Stern-Anzeige
  // unterwegs, schlafend (die Blase stünde hoch über dem liegenden Kopf) oder versteckt: nichts über dem Kopf
  function versteckt(c) {
    return c.mode === 'travel' || PS.Sim.isSleeping(c) || !!PS.Sim.poseDef(PS.Sim.poseName(c)).hidden;
  }

  // Sichtbar, wenn ausgewählt; sonst am Anfang 5 s und danach alle 12 s für 3,5 s (Spielzeit)
  function zeigen(S, c, w) {
    if (S.selectedId === c.id) return true;
    const t = K.now(S) - w.seit;
    return t >= 0 && (t < 5 || t % 12 < 3.5);
  }

  // Dieselbe Position und Sichtbarkeit wie die gezeichnete Blase; etwas groessere Tippflaeche.
  function wunschTreffer(S, loc, x, y) {
    for (const c of S.chars) {
      const d = K.peek(c);
      if (PS.Sim.locOf(c) !== loc || versteckt(c) || c.bubble || !d || !d.w || !zeigen(S, c, d.w)) continue;
      const bx = Math.round(c.x + 8), by = Math.round(c.y - K.hoehe(c) - 18) - (Math.floor(S.time * 1.2) % 2);
      if (x >= bx - 4 && x <= bx + 15 && y >= by - 4 && y <= by + 13) return c;
    }
    return null;
  }

  function blase(S, c, w) {
    const R = PS.Art.R, P = PS.Art.P;
    const x = Math.round(c.x + 8), y = Math.round(c.y - K.hoehe(c) - 18) - (Math.floor(S.time * 1.2) % 2);
    const funkeln = Math.floor(S.time * 2) % 2 === 0;
    const name = funkeln ? SPR.blaseFunkeln : SPR.blase;
    if (bild(name)) {                                            // Pivot {8, 4} = Innenecke (x, y)
      PS.Art.spr(name, x, y);
      symbol(wunschBild(w), x + 2, y + 1);
      return;
    }
    R(x - 1, y - 1, 13, 12, C.ink);
    R(x, y, 11, 10, C.white);
    P(x - 2, y + 11, C.ink); P(x - 1, y + 10, C.white);
    P(x - 4, y + 13, C.ink);
    symbol(wunschBild(w), x + 2, y + 1);
    // Wunsch-Funkeln oben rechts (1 px, 1 Hz): unterscheidet die Wunschblase von der Bedürfnisblase
    if (funkeln) { P(x + 11, y - 2, GELB); P(x + 12, y - 1, GELB); }
  }

  function sternAnzeige(S, c, st) {
    const age = (S.time || 0) - st.t;
    if (!(age >= 0 && age < 2.6)) return;
    const rise = Math.round(Math.min(age, 1) * 6);
    const x = Math.round(c.x - 18), y = Math.round(c.y - K.hoehe(c) - 16) - rise;
    zeichneKachel(st.f, x, y);
    zeichneStern(x - 6, y + 3, true);
  }

  const hier = (e, view) => PS.Sim.locOf(e) === view.loc;

  const render = [
    { id: ID + ':blasen', z: PS.Z.BUBBLES, loc: null,
      draw(A, S, view) {
        for (let i = 0; i < S.chars.length; i++) {
          const c = S.chars[i];
          if (!hier(c, view) || versteckt(c)) continue;
          const d = K.peek(c);
          if (d && d.w && !c.bubble && zeigen(S, c, d.w)) blase(S, c, d.w);
          if (c._charakterStern) sternAnzeige(S, c, c._charakterStern);
        }
      } },
  ];

  // Sternenglas leuchtet nachts sanft (Glanz-Durchgang des Kerns nach der Nacht, PS.Z.GLOW, 03 §1.8): helle Sterne
  // und Glanzkante als glowSprite (charakter:sternenglas.schein.<stufe>), der weiche Schein bleibt Code (glow).
  // Früher ein eigener Render-Hook auf NIGHT + 2; der Kern-Durchgang ersetzt die eigene Leucht-Schleife.
  function glasSchein(o, S) {
    const st = glasStufe(sternImGlas(S));
    return st < 0 ? '' : GLAS_SCHEIN[st];
  }
  function glasGlow(x, y, w, h, s, S) {
    const n = sternImGlas(S);
    if (!(n > 0)) return;
    const A = PS.Art, g = A.g();
    g.globalAlpha = 0.16;                                       // sanfter, runder Schein ums Glas
    A.R(x - 2, y + 4, 14, 8, SCHEIN);
    A.R(x, y + 2, 10, 12, SCHEIN);
    g.globalAlpha = 1;
    if (bild(GLAS_SCHEIN[glasStufe(n)])) return;                 // Sterne und Glanzkante kommen aus glowSprite
    g.globalAlpha = 0.5;                                        // ohne Bild: Glanzkante und Sterne wie bisher
    A.R(x + 2, y + 6, 1, 3, GLAS_LICHT);
    g.globalAlpha = 1;
    for (let j = 0; j < n; j++) A.P(x + GLAS_STERNE[j][0], y + GLAS_STERNE[j][1], GLANZ);
  }

  // ---------------------------------------------------------------------------
  // Möbel (tap bekommt vom Kern r = Rechteck mit Mitte cx)

  const types = {
    [ID + ':sternenglas']: {
      w: 10, h: 13, movable: true, layer: PS.LAYER.SMALL, place: 'innen',
      tags: ['deko', 'sterne'],
      catalog: { group: 'deko', order: 60 },          // gratis: hier landen die Wunschsterne
      // HD: leer (Tag/Nacht) oder Stufe wenig/halb/voll als Funkel-Animation (frameTag, 3 × 667 ms)
      sprite(o, S, night) {
        const st = glasStufe(sternImGlas(S));
        if (st < 0) return night ? SPR.glasNacht : SPR.glas;
        const tag = night ? GLAS_TAG_NACHT[st] : GLAS_TAG[st];
        return PS.Sprites ? PS.Sprites.anim(tag, S ? S.time : 0) : tag + '.0';
      },
      spriteStates: ['nacht', 'wenig', 'halb', 'voll', 'wenig.nacht', 'halb.nacht', 'voll.nacht',
        'schein.wenig', 'schein.halb', 'schein.voll', 'funkeln'],
      // nach dem Antippen drei Funkel-Punkte über dem Deckel (Pivot {2, 34} = unten links des Glases)
      overlay(x, y, w, h, s) {
        if (s.wiggle > 0) PS.Art.spr(SPR.funkeln, x, y + h);
      },
      glowSprite: glasSchein,
      glow: glasGlow,
      draw(x, y, w, h, s, S, o, night) {
        const A = PS.Art, R = A.R, P = A.P;
        x = Math.round(x); y = Math.round(y);
        R(x + 1, y, 8, 3, C.ink); R(x + 2, y + 1, 6, 1, DECKEL); P(x + 2, y + 1, DECKEL_LICHT);   // Deckel
        R(x + 2, y + 3, 6, 1, C.ink);                                                           // Hals
        R(x, y + 4, 10, 9, C.ink); R(x + 1, y + 5, 8, 7, night ? C.glassNight : GLAS);          // Glas
        R(x + 2, y + 6, 1, 3, night ? '#4a5590' : GLAS_LICHT);                                  // Glanz oben links
        const g = S && S.ext && S.ext[ID];
        const n = g ? Math.min(12, g.glas) : 0;
        const tw = Math.floor((S ? S.time : 0) * 1.5);
        for (let i = 0; i < n; i++) {
          const p = GLAS_STERNE[i];
          P(x + p[0], y + p[1], (tw + i) % 5 === 0 ? GLANZ : GELB);
        }
        if (s.wiggle > 0) { P(x + 5, y - 2, GELB); P(x + 1, y - 1, GELB); P(x + 9, y - 1, GELB); }
      },
      tap(S, o, r) {
        o.state.wiggle = 1;
        const g = K.packDaten(S);
        PS.Sim.puff(S, o.loc || null, ID + ':wunschstern', r.cx, r.y + 2, Math.min(8, 2 + Math.floor(g.glas / 2)), { spread: 4, vy: -30, life: 1.3 });
        PS.Sim.sfx(ID + ':jar_twinkle');
      },
      use: {
        ads: { fun: 5 }, dur: 4, pose: ID + ':staunen', slots: [5], sfx: ID + ':jar_twinkle',
        stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
        end(S, c, o, interrupted) {
          if (!interrupted && K.packDaten(S).glas > 0) PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID });
        },
      },
    },
    [ID + ':turnmatte']: {
      w: 26, h: 5, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      skill: 'sport', tags: ['sport', 'spielzeug'],
      catalog: { group: 'spielen', order: 50, price: 3, hidden: true },   // Dublette: die Matte von sport bleibt im Katalog
      sprite(o) { return o.state.wiggle > 0.3 ? SPR.matteGedrueckt : SPR.matte; },   // HD: beim Antippen eingedrückt
      spriteStates: ['gedrueckt'],
      draw(x, y, w, h, s) {
        const R = PS.Art.R;
        x = Math.round(x); y = Math.round(y);
        const t = s.wiggle > 0.3 ? 1 : 0;                           // eingedrückt beim Antippen
        R(x, y + 1 + t, w, h - 1 - t, C.ink);
        R(x + 1, y + 2 + t, w - 2, h - 3 - t, MATTE);
        R(x + 1, y + 2 + t, w - 2, 1, MATTE_LICHT);
        for (let i = x + 6; i < x + w - 3; i += 7) R(i, y + 3 + t, 1, h - 4 - t, MATTE_DUNKEL);   // Nähte
      },
      tap(S, o, r) {
        o.state.wiggle = 1;
        PS.Sim.sfx(ID + ':mat_bounce');
        PS.Sim.puff(S, o.loc || null, 'star', r.cx, r.y - 2, 2, { spread: 6, vy: -20 });
      },
      use: { ads: { fun: 11 }, dur: 6, pose: ID + ':turnen', slots: [8, 18], sfx: ID + ':mat_bounce',
        stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'] },
    },
  };

  // Keine festen Plätze (Belegungsplan Zuhause): Sternenglas und Turnmatte gibt es über die Kiste.

  // ---------------------------------------------------------------------------
  // Posen (1–4 Hz, Ausschläge 1–3 px; Salto ohne Drehen: hoher Hopser mit Armen oben)
  const salto = (c) => { const d = K.peek(c); return !!(d && d.st.sport >= 3); };
  const kopf = (c) => c.y - K.hoehe(c);
  const poses = {
    [ID + ':jubel']: { face: 'happy', arms() { return [1, 1]; }, bob(t) { return -Math.round(Math.abs(Math.sin(t * 5)) * 3); } },
    [ID + ':huepfen']: { face: 'happy', arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; },
      bob(t) { return -Math.round(Math.abs(Math.sin(t * 4)) * 3); } },
    [ID + ':summen']: { face: 'happy', arms(t) { return [0, Math.floor(t * 2) % 2]; }, bob(t) { return -(Math.floor(t * 2) % 2); },
      fx: { every: 0.9, run(S, c) { if (PS.Sim.isVisible(S, c.loc)) PS.Sim.puff(S, c.loc || null, 'note', c.x + 3, kopf(c) - 2, 1, { vy: -14 }); } } },
    [ID + ':kichern']: { face: 'happy', arms() { return [1, 1]; }, bob(t) { return -(Math.floor(t * 6) % 2); } },
    [ID + ':staunen']: { face: 'happy', arms(t) { return Math.floor(t * 1.5) % 2 ? [1, 1] : [1, 0]; }, bob() { return 0; },
      fx: { every: 1.3, run(S, c) { if (PS.Sim.isVisible(S, c.loc)) PS.Sim.puff(S, c.loc || null, 'sparkle', c.x, kopf(c) - 3, 2, { spread: 5, color: GELB }); } } },
    [ID + ':turnen']: { face: 'happy',
      arms(t, c) { if (salto(c)) return [1, 1]; const a = Math.floor(t * 2) % 2; return [a, a]; },
      bob(t, c) { return -Math.round(Math.abs(Math.sin(t * 3.4)) * (salto(c) ? 6 : 2)); },
      fx: { every: 1.2, run(S, c) {
        if (!PS.Sim.isVisible(S, c.loc)) return;
        PS.Sim.puff(S, c.loc || null, salto(c) ? STERN : 'star', c.x, kopf(c) - 2, 1, { vy: -18 });
        PS.Sim.sfx(MATTE_TON, { at: c, volume: 0.5 });
      } } },
  };

  // ---------------------------------------------------------------------------
  // Partikel (höchstens 3 Rechtecke). HD: Bild p.charakter:stern bzw. p.charakter:wunschstern.<farbe> (BUNT nach
  // seed: gelb, rosa, tuerkis, glanz – Farbnamen, damit die Varianten nicht wie eine Animation aussehen), mittig
  // (Pivot {3, 3}) im Halbpixel-Raster; ohne Bild die alten Rechtecke. Als Funktion statt Bildname (plan/04 §5.7),
  // damit der Rückfall bleibt, solange der Bau keine Grafik einbettet.
  const partikelBild = (A, name, p, x, y) => {
    if (!bild(name)) return false;
    A.spr(name, typeof p.x === 'number' ? p.x : x, typeof p.y === 'number' ? p.y : y, false, 'mitte');
    return true;
  };
  const particles = {
    [ID + ':stern'](A, p, x, y) {
      if (partikelBild(A, SPR.pStern, p, x, y)) return;
      x = Math.round(x); y = Math.round(y);
      A.R(x - 2, y, 5, 1, GELB); A.R(x, y - 2, 1, 5, GELB); A.P(x, y, GLANZ);
    },
    [ID + ':wunschstern'](A, p, x, y) {
      const k = Math.floor((p.seed || 0) * 4) % 4;
      if (partikelBild(A, SPR.pWunsch[k], p, x, y)) return;
      x = Math.round(x); y = Math.round(y);
      const col = BUNT[k];
      A.R(x - 1, y, 3, 1, col); A.R(x, y - 1, 1, 3, col); A.P(x, y, C.white);
    },
  };

  // ---------------------------------------------------------------------------
  // Oben links neben den Bedürfnissen: 2 Eigenschaften, darunter der Wunsch (16×16)
  const selHud = [{ id: ID + ':eigenschaften', w: 16, order: 20,
    draw(A, S, c, x, y) {
      const d = K.peek(c);
      if (!d) return;
      symbol(EIG_ICON[d.eig[0]], x, y);
      symbol(EIG_ICON[d.eig[1]], x + 8, y);
      if (d.w) symbol(wunschBild(d.w), x + 4, y + 9);
    } }];

  PS.Packs.addTo(ID, {
    icons, types, poses, particles, render,
    ui: { selHud },
    api: { symbol, zeichnePlakette, zeichneKachel, zeichneStern, zeichneSterne, zeichneKoennen, zeichneSeite, stickerZeichner, wunschTreffer,
      EIG_SYMBOL: EIG_ICON, F_SYMBOL: F_ICON },
  });
})(globalThis.PS = globalThis.PS || {});
