// Pack „Stadt“ – der Ort 'stadt' (02 §4.12): eine Straße, 780 px breit, mit vier offenen Häusern wie
// Puppenstuben (Kaufladen, Bäckerei, Praxis, Feuerwache), Bürgersteig, Bushaltestelle und einem kleinen Platz mit
// Baum und Lagerfeuer. Teil des Ordner-Packs.
// Hintergrund (backdrop, vom Kern zwischengespeichert): ferne Häuser, Bürgersteig, Fassaden mit Markisen und
// Bild-Schildern (kein Text), Innenräume mit Tapete und Boden. backdropDyn: Rauch aus dem Bäckerei-Schornstein.
// Nacht (night): draußen abgedunkelt, die Läden warm erleuchtet. Render-Hook 'stadt:licht' (z 75, zwischen NIGHT
// und HELD): Laternen, Glut, Blaulicht und Scheinwerfer bleiben nachts hell (03 §1.8).
// HD (plan/04 §7): backdropSprite 'ort.stadt' (art/ort-stadt.json) ersetzt backdrop, sobald es dekodiert ist; nachts
// legt 'stadt:licht' die erleuchteten Fenster 'ort.stadt.fenster' darüber. Rauch auf Halbpixel (R2).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'stadt', LOC = 'stadt';
  const WIDTH = 780, FLOOR = 190;

  // Häuser: außen x0..x1, Fassade ab top, Innenraum (x0+4 .. x1-4) von ceil bis zum Boden
  const SHOPS = [
    { id: 'laden', x0: 48, x1: 200, top: 96, ceil: 126, wand: '#f7e7c9', tap: '#fff3dc', tap2: '#fbe6c0', muster: 'punkte',
      mark: C.red, mark2: C.white, boden: C.wood },
    { id: 'baecker', x0: 208, x1: 360, top: 96, ceil: 126, wand: '#f3d7c0', tap: '#fde9d2', tap2: '#f7d9b8', muster: 'fliesen',
      mark: C.yellow, mark2: C.brown, boden: C.slab },
    { id: 'praxis', x0: 368, x1: 508, top: 96, ceil: 126, wand: '#eef4f4', tap: '#e2f4ee', tap2: '#cfeadf', muster: 'streifen',
      mark: C.teal, mark2: C.white, boden: C.tile },
    { id: 'wache', x0: 516, x1: 656, top: 80, ceil: 114, wand: '#c9594f', tap: '#f1e4d4', tap2: '#e6d4bf', muster: 'ziegel',
      mark: C.red, mark2: C.white, boden: C.slabDark },
  ];
  const inner = (s) => ({ x0: s.x0 + 4, x1: s.x1 - 4, y0: s.ceil, y1: FLOOR });
  const INNEN = SHOPS.map(inner);

  // Farben
  const FERN = ['#ece6f4', '#f3ebe0', '#e6eef4'];
  const STEIG = C.slab, STEIG_D = C.slabDark, STRASSE = U.mix(C.grey, C.white, 0.35), STRASSE_D = U.mix(C.grey, C.white, 0.15);
  const RAND = C.stone;
  const SCHILD = C.white;
  const DUNKEL = '#141838';

  // Bild-Schilder 11×9 (kein Text): Apfel mit Korb, Brezel, Herz mit Pflaster, Helm
  const SCHILDER = {
    laden: { rows: ['.....g.....', '....rgr....', '...rrrrr...', '...rrwrr...', '...rrrrr...', '..bbbbbbb..', '..b.b.b.b..', '..bbbbbbb..', '...........'],
      pal: { g: C.green, r: C.red, w: '#ff9a90', b: C.woodDark } },
    baecker: { rows: ['...........', '..bbb.bbb..', '.b...b...b.', '.b..b.b..b.', '..b.b.b.b..', '...bb.bb...', '..bb...bb..', '...........', '...........'],
      pal: { b: '#b8783e' } },
    praxis: { rows: ['...........', '..pp...pp..', '.ppppppppp.', '.ppwwwwppp.', '.ppwywwppp.', '..ppwwwpp..', '...ppppp...', '....ppp....', '.....p.....'],
      pal: { p: C.pink, w: '#f2c6a0', y: C.yellow } },
    wache: { rows: ['...........', '....rrr....', '..rrryrrr..', '.rrrrrrrrr.', '.rrrrrrrrr.', 'kkkkkkkkkkk', '...........', '...........', '...........'],
      pal: { r: C.red, y: C.yellow, k: U.mix(C.red, C.ink, 0.3) } },
  };

  const A = () => PS.Art;

  function ferneHaeuser(a) {
    for (let i = 0; i < 13; i++) {
      const x = i * 62 - 10, hgt = 46 + ((i * 37) % 30), w = 50;
      const col = FERN[i % 3];
      a.R(x, FLOOR - hgt - 40, w, hgt + 40, col);
      a.R(x + 8, FLOOR - hgt - 46, w - 16, 6, col);
      for (let k = 0; k < 3; k++) a.R(x + 8 + k * 14, FLOOR - hgt - 32, 6, 6, '#f8f6fb');
    }
  }

  function tapete(a, s, b) {
    a.R(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, s.tap);
    if (s.muster === 'punkte') {
      for (let y = b.y0 + 6; y < b.y1 - 8; y += 10) for (let x = b.x0 + 4 + (Math.floor(y / 10) % 2) * 6; x < b.x1 - 2; x += 12) a.R(x, y, 2, 2, s.tap2);
    } else if (s.muster === 'fliesen') {
      for (let y = b.y0 + 8; y < b.y1 - 4; y += 8) a.R(b.x0, y, b.x1 - b.x0, 1, s.tap2);
      for (let x = b.x0 + 8; x < b.x1; x += 8) a.R(x, b.y0 + 24, 1, b.y1 - b.y0 - 28, s.tap2);
    } else if (s.muster === 'streifen') {
      for (let x = b.x0 + 4; x < b.x1; x += 8) a.R(x, b.y0, 3, b.y1 - b.y0, s.tap2);
    } else {
      for (let y = b.y0 + 6; y < b.y1 - 4; y += 6) a.R(b.x0, y, b.x1 - b.x0, 1, s.tap2);
    }
  }

  function haus(a, s) {
    const b = inner(s), w = s.x1 - s.x0;
    // Außenwand mit Umriss, Innenraum
    a.R(s.x0 - 1, s.top - 1, w + 2, FLOOR - s.top + 1, C.ink);
    a.R(s.x0, s.top, w, FLOOR - s.top, s.wand);
    if (s.muster === 'ziegel') {
      for (let y = s.top + 4; y < s.ceil - 2; y += 4) for (let x = s.x0 + 2 + ((y >> 2) % 2) * 5; x < s.x1 - 6; x += 10) a.R(x, y, 7, 1, U.mix(s.wand, C.ink, 0.15));
    }
    tapete(a, s, b);
    a.R(b.x0, b.y0, b.x1 - b.x0, 2, U.mix(s.tap, C.ink, 0.12));          // Deckenschatten
    a.R(b.x0, FLOOR - 3, b.x1 - b.x0, 3, s.boden);                        // Boden
    a.R(b.x0, FLOOR - 3, b.x1 - b.x0, 1, U.mix(s.boden, C.white, 0.3));
    a.R(b.x0 - 1, b.y0, 1, FLOOR - b.y0, C.inkSoft); a.R(b.x1, b.y0, 1, FLOOR - b.y0, C.inkSoft);
    // Markise aus 2-px-Streifen unter der Fassade
    const my = s.ceil - 6;
    a.R(s.x0 + 2, my, w - 4, 5, s.mark2);
    for (let x = s.x0 + 2; x < s.x1 - 2; x += 4) a.R(x, my, 2, 5, s.mark);
    for (let x = s.x0 + 3; x < s.x1 - 3; x += 4) a.P(x, my + 5, s.mark);   // Zackenkante
    a.R(s.x0 + 2, my + 5, w - 4, 1, U.mix(s.mark, C.ink, 0.3));
    // Bild-Schild mittig auf der Fassade
    const sx = s.x0 + (w >> 1) - 8, sy = s.top + 4;
    a.box(sx, sy, 17, 13, SCHILD);
    const sch = SCHILDER[s.id];
    if (sch) a.map(sx + 3, sy + 2, sch.rows, sch.pal);
  }

  function einrichtung(a) {
    // Laden: Wandbrett mit Gläsern
    a.R(130, 146, 30, 2, C.woodDark);
    for (let i = 0; i < 4; i++) { a.R(132 + i * 7, 140, 5, 6, i % 2 ? '#f9c6d8' : '#c6e8f9'); a.R(132 + i * 7, 139, 5, 1, C.red); }
    // Bäckerei: Brotkörbe an der Wand
    a.R(300, 150, 44, 2, C.woodDark);
    for (let i = 0; i < 4; i++) { a.R(302 + i * 11, 145, 8, 5, '#d9a066'); a.R(303 + i * 11, 145, 6, 2, '#f0c58c'); }
    // Praxis: Bildertafel (Tiere statt Buchstaben), Pflanze
    a.box(462, 136, 22, 26, C.white);
    a.R(466, 140, 6, 4, C.orange); a.R(474, 140, 6, 4, C.pink); a.R(468, 147, 4, 3, C.brown); a.R(474, 147, 4, 3, C.yellow);
    a.R(469, 153, 3, 2, C.blue); a.R(474, 153, 3, 2, C.green);
    a.R(486, 176, 8, 11, C.wood); a.R(485, 168, 10, 8, C.green); a.R(487, 165, 6, 4, C.grassLight);
    // Feuerwache: Obergeschoss-Kante mit Loch für die Stange, Helme an der Wand, Tor-Rahmen
    a.R(520, 114, 132, 4, C.slabDark);
    a.R(529, 114, 8, 4, U.mix(C.ink, C.slab, 0.5));
    for (let i = 0; i < 3; i++) {
      const hx = 548 + i * 12;
      a.R(hx, 132, 8, 4, C.red); a.R(hx - 1, 135, 10, 1, U.mix(C.red, C.ink, 0.3)); a.P(hx + 3, 133, C.yellow);
      a.R(hx + 3, 137, 2, 2, C.greyDark);                                    // Haken
      a.box(hx, 139, 8, 12, '#e2a83a'); a.R(hx + 1, 146, 6, 1, C.lightWarm);  // Jacke mit Leuchtstreifen
      a.R(hx + 1, 184, 3, 6, C.ink); a.R(hx + 4, 184, 3, 6, C.ink);           // Stiefel
      a.R(hx + 1, 184, 3, 1, C.greyDark); a.R(hx + 4, 184, 3, 1, C.greyDark);
    }
    // Schlauchrolle an der Wand
    a.R(565, 160, 14, 14, C.ink); a.R(566, 161, 12, 12, C.red); a.R(569, 164, 6, 6, U.mix(C.red, C.ink, 0.3)); a.R(571, 166, 2, 2, C.grey);
    a.R(588, 118, 2, 72, U.mix(C.red, C.ink, 0.2)); a.R(650, 118, 2, 72, U.mix(C.red, C.ink, 0.2));
    // Obergeschoss-Fenster der Wache
    for (let i = 0; i < 4; i++) { a.box(530 + i * 32, 90, 14, 12, C.glass); a.R(531 + i * 32, 91, 12, 1, C.white); }
  }

  function strasse(a, view) {
    const ex = 0;
    // Bürgersteig, Bordstein, Straße
    a.R(0, FLOOR, WIDTH, 6, STEIG);
    for (let x = 6; x < WIDTH; x += 24) a.R(x, FLOOR, 1, 6, STEIG_D);
    a.R(0, FLOOR, WIDTH, 1, U.mix(STEIG, C.white, 0.4));
    a.R(0, FLOOR + 6, WIDTH, 2, RAND);
    a.R(0, FLOOR + 8, WIDTH, PS.H - FLOOR - 8 + 40 + ex, STRASSE);
    for (let x = 20; x < WIDTH; x += 40) a.R(x, FLOOR + 16, 16, 2, '#f6f2ea');
    a.R(0, FLOOR + 8, WIDTH, 1, STRASSE_D);
    // Wiese am Platz rechts
    const gras = a.theme('gras', C.grass), grasD = a.theme('grasDunkel', C.grassDark);
    a.R(658, FLOOR - 2, WIDTH - 658, 8, gras);
    for (let x = 660; x < WIDTH; x += 7) a.R(x, FLOOR - 3, 1, 2, grasD);
  }

  // Haltestellen-Schild hinter der Bank (Bank 6–32)
  function haltestelle(a) {
    a.R(19, 136, 2, 54, C.greyDark);
    a.box(13, 126, 14, 12, C.yellow);
    a.R(16, 129, 8, 5, C.green); a.R(17, 130, 2, 2, C.glass); a.R(20, 130, 2, 2, C.glass);
    a.P(17, 134, C.ink); a.P(22, 134, C.ink);
  }

  // Selbstleuchtendes bleibt nachts hell (03 §1.8): Laternen, Lagerfeuer, Blaulicht, Scheinwerfer
  const LICHT = C.lightWarm;
  const FEUER = ID + ':lagerfeuer';
  // HD-Ortsbild (plan/04 §7, art/ort-stadt.json): ganzer Hintergrund 2·780 × 528, obere linke Ecke auf (0, −TOP)
  const ORTSBILD = 'ort.' + LOC, FENSTER = ORTSBILD + '.fenster', TOP = PS.MAX_H - PS.H;
  const OPT_FENSTER = { anchor: 'oben', alpha: 1, flip: false, pal: null };
  // Das Personal lebt in der Kulisse. Es belegt keine der acht Reisepositionen
  // einer Familie und tritt zur Seite, sobald eine Figur den Arbeitsplatz übernimmt.
  const api = PS.Packs.def(ID).api;
  const helfer = [
    ['kasse', 159, 'verkaufen', '#8d5a3b', '#342c45', 'long', 5],
    ['knettisch', 224, 'kneten', '#f6d0b1', '#a05032', 'short', 2],
    ['liege', 429, 'stehen', '#c98e6a', '#362940', 'long', 3],
    ['feuerwehrauto', 582, 'leiter', '#e2a982', '#8a4b2a', 'short', 4],
  ].map(([platz, x, pose, skin, hair, hairStyle, outfit], i) => ({
    id: ID + ':dienst_' + i, loc: LOC, stage: 'erwachsen', level: 0, platz: ID + ':' + platz,
    x, y: FLOOR, dir: i === 3 ? 1 : -1, mode: 'use', use: { pose: ID + ':' + pose, objId: ID + ':' + platz },
    look: { skin, hair, hairStyle, outfit, accessories: [] }, needs: { energy: 90, hunger: 90, fun: 90, hygiene: 90 },
    ext: {}, anim: 0, voice: { pitch: 210 },
  }));
  function dienst(S, i) {
    const h = PS.Cal.time(S).h;
    if (h < 7 || h >= 20) return null;
    const person = helfer[i], ort = SHOPS[i];
    const o = PS.Sim.findObj(S, person.platz);
    if (!o || o.held || o.loc !== LOC) return null;
    for (const c of S.chars) {
      if (c.loc !== LOC || c.x < ort.x0 || c.x > ort.x1) continue;
      if (Math.abs(c.x - person.x) < 11 || c.busy && c.busy.pose === 'berufe:arbeiten') return null;
    }
    return o;
  }
  // Zwei Einkaufswege vom Bürgersteig zum Regal und zur Theke. Die Kundschaft
  // belegt erst nach dem Begrüßen einen echten Figurenplatz. Der gleiche Weg
  // bestimmt das Bild und das antippbare Einkaufssymbol über dem Kopf.
  function einkauf(S, laden) {
    const h = PS.Cal.time(S).h;
    if (h < 7 || h >= 20) return null;
    const o = PS.Sim.findObj(S, ID + (laden ? ':vitrine' : ':kasse'));
    if (!o || o.held || o.loc !== LOC || o.state.kz || o.state.open > 0) return null;
    const zeit = S.time + (laden ? 8 : 0), t = zeit % 18;
    const wer = 2 * laden + (Math.floor(zeit / 18) % 2);
    if (t >= 16 || api.kundeAktiv(S, wer)) return null;
    const start = laden ? 201 : 42, regal = laden ? 240 : 90, ziel = o.x - 10;
    const x = Math.round(t < 3 ? start + (regal - start) * t / 3 :
      t < 5 ? regal : t < 8 ? regal + (ziel - regal) * (t - 5) / 3 :
      t < 12 ? ziel : ziel - (ziel - start) * (t - 12) / 4);
    if (S.chars.some(c => c.loc === LOC && c.mode !== 'travel' && Math.abs(c.x - x) < 10)) return null;
    return { x, o, wer, zurueck: t >= 12, einkauf: t >= 5, ware: laden ? 'brezel' : 'apfel' };
  }
  function kundschaft(a, S, laden) {
    const g = einkauf(S, laden);
    if (!g) return;
    const x = g.x, y = FLOOR - 31;
    a.spr(ID + ':kunde.v' + g.wer + '.' + (Math.floor(S.time * 3) % 2), x, FLOOR, g.zurueck);
    if (g.zurueck) {
      a.box(x - 9, FLOOR - 9, 7, 8, '#ebbb73');
      a.R(x - 7, FLOOR - 11, 3, 2, C.wood);
    } else {
      a.box(x - 8, y - 7, 16, 13, g.einkauf ? '#fff1aa' : C.white);
      a.R(x - 2, y + 6, 4, 2, C.ink); a.R(x - 1, y + 5, 2, 2, '#fff1aa');
      a.spr('item.' + ID + ':' + g.ware, x, y);
    }
  }
  api.strasseTippen = function (e) {
    const { S, x, y } = e;
    const gewaehlt = S.selectedId && PS.Sim.findChar(S, S.selectedId);
    const figur = gewaehlt && gewaehlt.loc === LOC && gewaehlt.mode !== 'travel' && PS.Sim.metricsOf(gewaehlt).walk ? gewaehlt : null;
    for (let i = 0; i < SHOPS.length; i++) {
      const ort = SHOPS[i], mitte = (ort.x0 + ort.x1) / 2;
      if (Math.abs(x - mitte) <= 21 && Math.abs(y - ort.top - 10) <= 12) {
        const ui = PS.UI;
        if (!ui || !ui.setZoom || !ui.centerWorld) return false;
        ui.setZoom(1.5);
        ui.centerWorld(mitte, 144);
        // Schild mit ausgewählter Figur: in den Laden gehen. Ohne Auswahl
        // bleibt der Blick durchs Schaufenster eine reine Kamerabewegung.
        if (figur) PS.Sim.Cmd.goto(S, figur, 0, [139, 257, 453, 559][i]);
        PS.Sim.puff(S, LOC, 'sparkle', mitte, ort.top + 10, 4, { spread: 7 });
        PS.Sim.sfx(ID + ':shop_bell', { at: LOC, volume: 0.45 });
        return true;
      }
      if (i < 2 && y >= FLOOR - 41 && y <= FLOOR - 21) {
        const g = einkauf(S, i);
        if (g && !g.zurueck && Math.abs(x - g.x) <= 11) {
          if (figur && !api.istWare(figur) && (!g.o.occ || g.o.occ.some(platz => !platz)) &&
              PS.Sim.Cmd.use(S, figur, g.o)) {
            g.o.state.kv = g.wer;
          } else if (!figur) {
            api.kundeTreffen(S, g.o, g.wer, g.x);
          }
          PS.Sim.puff(S, LOC, 'heart', g.x, FLOOR - 32, 3, { vy: -11 });
          return true;
        }
      }
      const c = helfer[i];
      if (Math.abs(x - c.x) > 8 || y < FLOOR - 28 || y > FLOOR) continue;
      const o = dienst(S, i);
      if (!o) continue;
      o.state._gruss = S.time;
      PS.Sim.puff(S, LOC, 'heart', c.x, FLOOR - 26, 2, { vy: -12 });
      PS.Sim.Cmd.tapObj(S, o, o.x + 5, FLOOR - 6);
      return true;
    }
    return false;
  };
  const render = [{
    id: ID + ':strasse', z: 35, loc: LOC,
    draw(a, S, view) {
      const links = (view.camX || 0) - 25, rechts = links + (view.viewW || WIDTH) + 50;
      for (let i = 0; i < SHOPS.length; i++) {
        const ort = SHOPS[i], mitte = (ort.x0 + ort.x1) / 2;
        if (ort.x1 < links || ort.x0 > rechts) continue;
        // Kleine Lupe direkt am Bildschild, wie die Nahansicht in der Bedienleiste.
        const x = mitte + 11, y = ort.top + 9;
        a.box(x, y, 11, 11, '#fff3bd');
        a.box(x + 2, y + 2, 5, 5, C.glass);
        a.R(x + 6, y + 6, 2, 2, C.ink); a.R(x + 7, y + 7, 2, 2, C.ink);
        if (i === 1) {
          for (let j = 0; j < 2; j++) {
            const tisch = PS.Sim.findObj(S, ID + ':cafegalerie' + (j + 1));
            if (!tisch) continue;
            a.box(tisch.x, FLOOR - 30, 30, 4, '#a35c44');
            a.R(tisch.x + 1, FLOOR - 29, 28, 1, '#f1bf7b');
            for (const dx of [1, 26]) a.R(tisch.x + dx, FLOOR - 26, 3, 26, C.woodDark);
          }
        }
        if (i < 2) kundschaft(a, S, i);
        if (i === 2) {
          // Kinderpraxis mit Messlatte und einem Regal über der Wartebank.
          a.box(379, 142, 5, 48, '#ffdc89');
          for (let k = 0; k < 10; k++) a.R(380, 145 + 4 * k, k % 2 ? 2 : 3, 1, C.woodDark);
          a.box(466, 155, 20, 2, C.wood);
          for (let k = 0; k < 4; k++) {
            const bx = 468 + k * 4, by = k % 2 ? 146 : 148;
            a.box(bx, by, 4, 155 - by, [C.blue, C.pink, C.teal, C.yellow][k]);
            a.R(bx + 1, by + 2, 2, 1, C.white);
          }
        }
        const c = helfer[i];
        if (c.x < links || c.x > rechts) continue;
        const o = dienst(S, i);
        if (!o) continue;
        const aktiv = S.time - o.state._gruss < 1.4 || o.state.open > 0;
        c.anim = S.time * (aktiv ? 1.2 : 0.32);
        c.emote = aktiv ? { kind: 'wave', t: 0 } : null;
        if (i === 2) c.use.pose = aktiv ? 'stadt:greifen' : 'stadt:stehen';
        a.drawChar(S, c);
        if (i === 1) {
          a.box(c.x - 6, FLOOR - 27, 12, 5, C.white);
          a.R(c.x - 4, FLOOR - 28, 8, 3, C.white);
        } else if (i === 2) {
          a.R(c.x - 3, FLOOR - 12, 6, 7, C.white);
          a.R(c.x - 2, FLOOR - 12, 1, 4, C.teal); a.R(c.x + 1, FLOOR - 12, 1, 4, C.teal);
          a.R(c.x - 2, FLOOR - 9, 4, 1, C.teal); a.R(c.x - 1, FLOOR - 8, 2, 2, C.greyDark);
        }
      }
    },
  }, {
    id: ID + ':licht', z: 75, loc: LOC,
    draw(a, S, view) {
      a = a || A();
      const dl = PS.Cal.daylight(S);
      if (dl >= 0.6) return;
      const g = a.g();
      if (!g) return;
      const dark = 1 - dl;
      // Erleuchtete Fenster der fernen Häuser und der Wache (ort.stadt.fenster, gleiche Lage wie das Ortsbild),
      // nur zusammen mit dem HD-Ortsbild
      const Sp = PS.Sprites;
      if (Sp && Sp.drawable(FENSTER) && Sp.drawable(ORTSBILD)) {
        OPT_FENSTER.alpha = Math.min(1, dark);
        Sp.draw(g, FENSTER, 0, -TOP, OPT_FENSTER);
      }
      const objs = S.objects;
      for (let i = 0; i < objs.length; i++) {
        const o = objs[i];
        if (o.held || (o.loc || 'zuhause') !== LOC) continue;
        const x = Math.round(o.x);
        if (o.type === ID + ':laterne' && o.state.on) {
          g.globalAlpha = dark * 0.18;
          a.R(x - 8, FLOOR - 24, 26, 24, LICHT);
          a.R(x - 3, FLOOR - 28, 16, 4, LICHT);
          g.globalAlpha = 1;
          a.R(x + 2, FLOOR - 29, 6, 5, LICHT);
        } else if (o.type === FEUER && (o.state.brennt || o.state.aus > 0)) {
          g.globalAlpha = dark * 0.15;
          a.R(x + 5, FLOOR - 16, 24, 16, LICHT);
          g.globalAlpha = 1;
          const t = PS.R.types[FEUER];
          // Flammen ungedämpft über der Nacht: als Bild (wie drawObject), sonst gezeichnet
          const name = t.sprite(o, S, true);
          if (!(PS.Sprites && PS.Sprites.drawable(name) && a.spr(name, x, FLOOR))) t.draw(x, FLOOR - t.h, t.w, t.h, o.state, S, o, true);
        } else if (o.type === ID + ':feuerwehrauto') {
          a.R(x + 1, FLOOR - 8, 3, 2, LICHT);
          if (o.state.blau > 0 && Math.floor(S.time * 4) % 2 === 0) a.R(x + 5, FLOOR - 24, 3, 2, '#7ab8ff');
        }
      }
      g.globalAlpha = 1;
    },
  }];

  PS.Packs.addTo(ID, { render, locations: [{
    id: LOC, order: 43, group: null,
    icon: { rows: ['rwrwrwr', 'rwrwrwr', '.bbbbb.', '.bgggb.', '.bgggb.', '.bbkbb.', '.......'],
      pal: { r: C.red, w: C.white, b: C.wood, g: C.glass, k: C.woodDark } },
    width: WIDTH, fitW: 352, focusX: 170,        // Ansicht beginnt an der Haltestelle (Ankunft), Laden, Bäckerei
    levels: [{ floorY: FLOOR, ceilY: null, walk: [6, 738] }],
    stairs: [], rooms: [],
    entry: { level: 0, x: 12 },
    outdoor: true, sky: true, ambient: ID,
    hotspots: [{ id: ID + ':haltestelle', level: 0, x0: 6, x1: 32, y0: 124, y1: FLOOR, tags: ['haltestelle'] }],
    // In den Läden regnet und schneit es nicht
    isOutdoor(x, y) {
      for (let i = 0; i < INNEN.length; i++) {
        const b = INNEN[i];
        if (x >= b.x0 && x <= b.x1 && y >= b.y0 - 30 && y <= FLOOR) return false;
      }
      return true;
    },
    ground() { return FLOOR; },
    dropRange(level, w) { return [0, WIDTH - w]; },
    // HD-Ortsbild (plan/04 §7): gewinnt, sobald es dekodiert ist; backdrop bleibt Rückfall bis H3
    backdropSprite: ORTSBILD,
    backdrop(a, S, view) {
      a = a || A();
      ferneHaeuser(a);
      strasse(a, view);
      for (let i = 0; i < SHOPS.length; i++) haus(a, SHOPS[i]);
      einrichtung(a);
      haltestelle(a);
      // Schornstein der Bäckerei
      a.box(330, 82, 8, 15, C.slabDark);
    },
    backdropDyn(a, S, view) {
      a = a || A();
      const g = a.g();
      if (!g) return;
      // Rauch aus dem Bäckerei-Schornstein: drei Wölkchen, langsam, auf Halbpixel (Sprite-Raster)
      g.globalAlpha = 0.45;
      for (let i = 0; i < 3; i++) {
        const k = (S.time * 0.25 + i / 3) % 1;
        a.R2(332 + k * 10, 78 - k * 30, 4 + i, 3, C.white);
      }
      g.globalAlpha = 1;
    },
    // Nacht: draußen gedämpft (≤ 45 %), Läden warm erleuchtet (gemütlich, nie schwarz)
    // Die Ränder neben dem Ort (Kamera links über den Rand bis unter die Ortsleiste, Kern hd-2) füllt der Kern mit
    // der äußersten Spalte des Ortsbilds; die Abdunklung reicht deshalb von x0 bis x1 statt nur von 0 bis WIDTH.
    night(a, S, view, dark) {
      a = a || A();
      const g = a.g();
      if (!g) return;
      const ex = (view && view.extra) || 0, H = PS.H + 40;
      const cx = view && typeof view.camX === 'number' && isFinite(view.camX) ? Math.round(view.camX) : 0;
      const vw = view && view.viewW > 0 ? view.viewW : WIDTH;
      const x0 = Math.min(0, cx), x1 = Math.max(WIDTH, cx + vw);
      g.globalAlpha = dark * 0.45;
      a.R(x0, -ex, x1 - x0, 114 + ex, DUNKEL);
      a.R(x0, 114, 520 - x0, 12, DUNKEL); a.R(652, 114, x1 - 652, 12, DUNKEL);
      let x = x0;
      for (let i = 0; i < INNEN.length; i++) { a.R(x, 126, INNEN[i].x0 - x, FLOOR - 126 + 1, DUNKEL); x = INNEN[i].x1; }
      a.R(x, 126, x1 - x, FLOOR - 126 + 1, DUNKEL);
      a.R(x0, FLOOR + 1, x1 - x0, H - FLOOR, DUNKEL);
      for (let i = 0; i < INNEN.length; i++) {
        const b = INNEN[i];
        g.globalAlpha = dark * 0.16;
        a.R(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0 + 1, DUNKEL);
        g.globalAlpha = dark * 0.14;
        a.R(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, C.lightWarm);
      }
      g.globalAlpha = 1;
    },
  }] });
})(globalThis.PS = globalThis.PS || {});
