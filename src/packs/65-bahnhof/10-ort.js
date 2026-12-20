// Pack „Bahnhof“, Teil 2: der Ort 'bahnhof' (02 §4.12). Kulisse hell und ohne Umriss (03 §1.2/§1.3):
// ferne Hügel und Dächer, Bahnhofsgebäude mit Vordach und Bahnhofsschild (Zugbild, kein Text), Oberleitung,
// Gleis mit Schwellen, Bahnsteig mit weißer Kante und Steinmauer, Blumenkübel. Bewegt (backdropDyn): eine Fahne
// auf dem Dach und eine Taube auf dem Vordach. Nach der Nacht-Schicht (z 75, 03 §1.8): Fenster des Gebäudes,
// Lampen, Uhr, Signal und die beleuchteten Zugfenster (Hook nur am Bahnhof). Gras und Laub über A.theme (Jahreszeiten).
// HD (plan/04 §7): Ortsbild ort.bahnhof (art/ort-bahnhof.*, Themenfarben färbt der Kern um), Fahne und Taube als
// Frames in backdropDyn, beleuchtete Fenster als ort.bahnhof.licht. Lampenglas, Zifferblatt und Signallampe leuchten
// über glowSprite der Typen (20-dinge.js); der Hook behält den halbdurchsichtigen Schein (Code). backdrop und der
// alte Code bleiben als Rückfall, bis das Bild geladen ist (H3 räumt auf).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'bahnhof', ORT = 'bahnhof';
  const API = (PS.Packs.def(ID) || {}).api || {};
  const K = API._ || {};
  const T = API.T;
  const BREITE = 520, BODEN = 190;

  const sh = (c, t) => U.mix(c, C.ink, t == null ? 0.3 : t);
  const li = (c, t) => U.mix(c, C.white, t == null ? 0.35 : t);
  const WAND = C.wallOut, WAND_D = C.wallOutDark, WAND_L = li(C.wallOut, 0.4);
  const SOCKEL = li(C.stone, 0.2), SOCKEL_D = C.stone;
  const FENSTER = li(C.glass, 0.25), FENSTER_R = li(C.woodDark, 0.25);
  const TUER = li(C.woodDark, 0.2), TUER_D = C.woodDark;
  const SCHILD = li(C.blue, 0.15);
  const VORDACH = li(C.greyDark, 0.25), VORDACH_D = C.greyDark, VORDACH_L = li(li(C.greyDark, 0.25), 0.3), SPITZE = C.white;
  const SCHOTTER = li(C.stone, 0.15), SCHOTTER_D = sh(C.stone, 0.15), SCHWELLE = li(C.woodDark, 0.15);
  const SCHIENE = C.greyDark, SCHIENE_L = C.greyLight;
  const STEIG = C.slab, STEIG_D = C.slabDark, STEIG_L = li(C.slab, 0.5), MAUER = li(C.stone, 0.3), MAUER_D = C.stone;
  const MAST = li(C.greyDark, 0.35), DRAHT = li(C.greyDark, 0.2);
  const FAHNE = [C.red, C.yellow];
  const TAUBE = C.greyLight, TAUBE_D = C.grey;
  const LICHT = C.lightWarm, GLAS = '#fff3b0', FUNKE = '#fffbe0';
  const ROT = '#ff6b5e', GRUEN = '#7be07a';
  const FERN_GLAS = li(C.glass, 0.5), FERN_STAMM = li(C.brown, 0.45);
  const HUEGEL = [[110, 170], [300, 150], [470, 180]];
  const KUEBEL = [[134, C.pink], [452, C.yellow]];

  // Theme-abhängige Mischfarben: nur neu rechnen, wenn sich die Themenfarben ändern (Jahreszeit)
  let farbKey = '', F = null;
  function farben(A) {
    const gras = A.theme('gras', C.grass), laub = A.theme('laub', C.green), dach = A.theme('dach', C.roof);
    const key = gras + laub + dach;
    if (key !== farbKey) {
      farbKey = key;
      F = {
        gras, grasD: A.theme('grasDunkel', C.grassDark), grasH: A.theme('grasHell', C.grassLight), laub,
        laubD: A.theme('laubDunkel', C.grassDark), dach, dachD: sh(dach, 0.25), dachL: li(dach, 0.3),
        huegel: U.mix(gras, C.white, 0.55), huegel2: U.mix(gras, C.white, 0.42),
        fernDach: U.mix(dach, C.white, 0.55), fernWand: U.mix(C.wallOut, C.white, 0.45),
        baumFern: U.mix(laub, C.white, 0.5),
      };
    }
    return F;
  }

  // ---------------------------------------------------------------------------
  // Statischer Hintergrund (vom Kern je Ort zwischengespeichert)
  function backdrop(A, S, view) {
    const R = A.R, P = A.P, f = farben(A);
    // ferne Hügel
    for (let i = 0; i < HUEGEL.length; i++) {
      const cx = HUEGEL[i][0], w = HUEGEL[i][1], col = i === 1 ? f.huegel2 : f.huegel;
      for (let k = 0; k < 5; k++) {
        const rw = Math.round((w * (k + 2)) / 7);
        R(cx - Math.round(rw / 2), 132 + k * 6, rw, 6, col);
      }
      R(cx - Math.round(w / 2), 162, w, 22, col);
    }
    // ferne Dächer und Bäume (hell, ohne Umriss)
    for (let i = 0; i < 6; i++) {
      const hx = 200 + i * 52 + (i % 2) * 8, hy = 150 + (i % 3) * 4;
      R(hx, hy + 6, 18, 184 - hy - 6, f.fernWand);
      R(hx - 1, hy + 3, 20, 3, f.fernDach);
      R(hx + 2, hy, 14, 3, f.fernDach);
      P(hx + 5, hy + 10, FERN_GLAS);
      P(hx + 11, hy + 10, FERN_GLAS);
      const bx = hx + 28;
      R(bx + 3, hy + 14, 2, 184 - hy - 14, FERN_STAMM);
      R(bx, hy + 6, 9, 9, f.baumFern);
    }
    // Wiese hinter dem Gleis
    R(0, 176, BREITE, 8, f.grasH);
    R(0, 176, BREITE, 1, f.gras);
    // Oberleitung: Masten mit Ausleger und Draht
    for (let x = 178; x < BREITE; x += 96) {
      R(x, 140, 2, 44, MAST);
      R(x - 6, 142, 8, 1, MAST);
    }
    R(160, 146, BREITE - 160, 1, DRAHT);
    // Bahnhofsgebäude (links)
    R(4, 116, 146, 74, WAND);
    R(4, 116, 146, 1, WAND_L);
    R(148, 116, 2, 74, WAND_D);
    R(4, 180, 146, 10, SOCKEL);
    R(4, 180, 146, 1, SOCKEL_D);
    // Dach mit Giebel und Fahnenmast
    R(0, 110, 154, 6, f.dachD);
    R(2, 104, 150, 6, f.dach);
    R(10, 98, 134, 6, f.dach);
    R(22, 92, 110, 6, f.dach);
    R(40, 86, 74, 6, f.dachL);
    R(76, 72, 1, 14, C.greyDark);
    // Uhrtürmchen-Fenster (rund) im Giebel
    R(72, 92, 10, 6, FENSTER);
    R(74, 91, 6, 1, FENSTER);
    // Tür (hier kommen alle an) und Bogenfenster
    R(12, 156, 22, 34, TUER_D);
    R(14, 158, 18, 32, TUER);
    R(16, 160, 6, 9, FENSTER);
    R(24, 160, 6, 9, FENSTER);
    R(22, 158, 2, 32, TUER_D);
    for (let i = 0; i < 3; i++) {
      const fx = 46 + i * 34;
      R(fx, 136, 16, 30, FENSTER_R);
      R(fx + 2, 138, 12, 26, FENSTER);
      R(fx + 4, 134, 8, 2, FENSTER_R);
      R(fx + 2, 150, 12, 1, FENSTER_R);
      R(fx + 7, 138, 1, 26, FENSTER_R);
    }
    // Bahnhofsschild: blaue Tafel mit weißem Zug (Bild statt Schrift)
    R(48, 117, 58, 11, C.ink);
    R(49, 118, 56, 9, SCHILD);
    R(64, 120, 24, 5, C.white);
    R(66, 121, 4, 2, SCHILD);
    R(72, 121, 4, 2, SCHILD);
    R(78, 121, 4, 2, SCHILD);
    R(64, 125, 24, 1, C.white);
    R(60, 122, 3, 3, C.white);
    // Vordach über den Bahnsteig mit Zackenkante
    R(4, 128, 190, 4, VORDACH);
    R(4, 128, 190, 1, VORDACH_L);
    R(4, 132, 190, 1, VORDACH_D);
    for (let x = 6; x < 194; x += 4) P(x, 133, SPITZE);
    for (let k = 0; k < 5; k++) R(150 + k * 2, 140 - k, 2, 1, VORDACH_D);
    // Gleis: Schotter, Schwellen, Schiene
    R(0, 184, BREITE, 6, SCHOTTER);
    for (let x = 2; x < BREITE; x += 7) P(x, 185 + (x % 3), SCHOTTER_D);
    for (let x = 1; x < BREITE; x += 9) R(x, 188, 5, 2, SCHWELLE);
    R(0, 186, BREITE, 2, SCHIENE);
    R(0, 186, BREITE, 1, SCHIENE_L);
    // Bahnsteig: Platten, weiße Kante, Mauer vorne
    R(0, BODEN, 486, 6, STEIG);
    R(0, BODEN, 486, 1, STEIG_L);
    R(0, BODEN + 2, 486, 1, C.white);
    for (let x = 10; x < 486; x += 16) R(x, BODEN + 3, 1, 3, STEIG_D);
    R(0, BODEN + 6, 486, 30, MAUER);
    for (let y = BODEN + 8; y < 216; y += 5) {
      const off = (y >> 2) % 2 ? 0 : 6;
      for (let x = off; x < 486; x += 12) R(x, y, 1, 4, MAUER_D);
      R(0, y + 4, 486, 1, MAUER_D);
    }
    // rechts: Rampe hinunter ins Gras
    for (let k = 0; k < 6; k++) R(486 + k * 4, BODEN + k * 2, 4, 26 - k * 2, k % 2 ? STEIG_D : STEIG);
    R(510, BODEN + 10, 10, 16, f.gras);
    R(504, BODEN + 18, 16, 8, f.grasD);
    // Blumenkübel an der Mauerkante
    for (let i = 0; i < KUEBEL.length; i++) {
      const kx = KUEBEL[i][0], bl = KUEBEL[i][1];
      R(kx, BODEN - 7, 10, 7, C.woodDark);
      R(kx + 1, BODEN - 7, 8, 1, C.woodLight);
      R(kx + 1, BODEN - 11, 8, 4, f.laub);
      P(kx + 2, BODEN - 12, bl); P(kx + 5, BODEN - 13, bl); P(kx + 7, BODEN - 11, bl);
    }
  }

  // HD-Bilder: Frame da und dekodiert? (sonst der alte Code)
  const bild = (n) => !!PS.Sprites && PS.Sprites.drawable(n);
  const FAHNE_TAG = 'ort.' + ORT + '.fahne', TAUBE_B = 'ort.' + ORT + '.taube', TAUBE_PICK = 'ort.' + ORT + '.taube.pick';
  const LICHT_B = 'ort.' + ORT + '.licht';
  const OPT_LICHT = { alpha: 0.85, anchor: null, flip: false, pal: null };

  // Bewegter Hintergrund: Fahne auf dem Dach, Taube auf dem Vordach (Form wechselt, nie die Helligkeit)
  function backdropDyn(A, S) {
    const t = S.time || 0;
    const fahne = PS.Sprites ? PS.Sprites.anim(FAHNE_TAG, t) : '';
    if (bild(fahne)) A.spr(fahne, 77, 73);        // Pivot = Mastpunkt, 1,5 Hz (667 ms je Bild)
    else {
      const w = Math.floor(t * 1.5) % 2;
      A.R(77, 73, 6, 2, FAHNE[0]);
      A.R(77, 75, 6 - w, 2, FAHNE[1]);
      A.P(83 - w, 73 + w, FAHNE[0]);
    }
    if (PS.Cal.daylight(S) < 0.5) return;
    const k = (t * 0.08) % 2;
    const tx = Math.round(30 + (k < 1 ? k : 2 - k) * 140);
    const pick = Math.floor(t * 2) % 5 === 0 ? 1 : 0;
    const taube = pick ? TAUBE_PICK : TAUBE_B;
    if (bild(taube)) {                            // Pivot = Fuß hinten; nach links gespiegelt
      if (k < 1) A.spr(taube, tx, 128);
      else A.spr(taube, tx + 4, 128, true);
      return;
    }
    A.R(tx, 124 + pick, 4, 3, TAUBE);
    A.P(k < 1 ? tx + 4 : tx - 1, 123 + pick * 2, TAUBE_D);
    A.P(k < 1 ? tx + 4 : tx - 1, 125 + pick * 2, C.orange);
  }

  // ---------------------------------------------------------------------------
  // Nach der Nacht-Schicht: Selbstleuchtendes bleibt hell (03 §1.8)
  function licht(A, S, view) {
    const dl = PS.Cal.daylight(S);
    if (dl >= 0.9) return;
    const dark = 1 - dl;
    const g = A.g(), L = PS.Loc.get(ORT);
    const l = S.objects;
    // HD: Glas, Zifferblatt und Signallampe zeichnen die Typen selbst (glowSprite); hier nur noch der Schein
    const hd = bild(T.laterne + '.licht');
    for (let i = 0; i < l.length; i++) {
      const o = l[i];
      if (o.held || o.loc !== ORT) continue;
      const fy = L.floorY(o.level), x = Math.round(o.x);
      if (o.type === T.laterne) {
        if (!o.state.on) continue;
        const y = fy - 30;
        g.globalAlpha = 0.16 * dark;
        A.R(x + 3, y + 9, 9, 6, LICHT);
        A.R(x - 1, y + 15, 17, 7, LICHT);
        A.R(x - 4, y + 22, 23, 8, LICHT);
        g.globalAlpha = 1;
        if (hd) continue;
        A.R(x + 5, y + 5, 5, 4, GLAS);
        A.P(x + 6, y + 6, FUNKE);
      } else if (hd && (o.type === T.uhr || o.type === T.signal)) {
        continue;
      } else if (o.type === T.uhr) {
        const y = fy - 36;
        A.R(x + 3, y + 1, 5, 9, GLAS);
        A.R(x + 1, y + 3, 9, 5, GLAS);
        A.P(x + 5, y + 5, C.red);
      } else if (o.type === T.signal) {
        const y = fy - 34;
        if (o.state.on) A.R(x + 3, y + 7, 4, 4, GRUEN);
        else A.R(x + 3, y + 2, 4, 4, ROT);
      } else if (o.type === T.zug && (o.state.phase | 0) !== 0) {
        // beleuchtete Fenster (halb durchsichtig, Köpfe bleiben sichtbar) und Scheinwerfer
        const zx = x + (K.versatz ? K.versatz(o.state) : 0), y = fy - 34;
        g.globalAlpha = 0.45 * dark;
        A.R(zx + 7, y + 9, 8, 6, LICHT);
        for (let w = 0; w < 2; w++) {
          const bx = zx + 48 + w * 52;
          A.R(bx + 3, y + 9, 11, 8, LICHT);
          A.R(bx + 36, y + 9, 11, 8, LICHT);
          A.R(bx + 19, y + 8, 12, 22, LICHT);
        }
        g.globalAlpha = 1;
        if (!hd) A.R(zx + 1, y + 25, 2, 2, GLAS);   // HD: die Stirnlampe leuchtet im Nachtbild des Zuges
      }
    }
    g.globalAlpha = 1;
    // Fenster des Bahnhofsgebäudes (HD: ein Bild der Scheiben, Sprossen bleiben frei)
    if (bild(LICHT_B)) { PS.Sprites.draw(g, LICHT_B, 16, 91, OPT_LICHT); return; }
    g.globalAlpha = 0.85;
    for (let i = 0; i < 3; i++) A.R(48 + i * 34, 138, 12, 26, LICHT);
    A.R(16, 160, 6, 9, LICHT);
    A.R(24, 160, 6, 9, LICHT);
    A.R(72, 92, 10, 6, LICHT);
    g.globalAlpha = 1;
  }

  // Ortssymbol für die Ortsleiste: roter Zug auf dem Gleis
  const ICON = PS.Packs.def(ID).icons[ID + ':ort'];

  PS.Packs.addTo(ID, {
    locations: [{
      id: ORT, icon: ICON, order: 32, group: null, hotspots: [],   // 30 hat wald
      width: BREITE, focusX: 175,   // fitW wie zuhause (kein Umskalieren beim Wechsel); Kamera: Gebäude, Tür, ganzer Zug
      levels: [{ floorY: BODEN, ceilY: null, walk: [8, BREITE - 10] }],
      stairs: [], rooms: [],
      entry: { level: 0, x: 22 },
      outdoor: true, sky: true,
      isOutdoor() { return true; },
      ground() { return BODEN; },
      backdrop, backdropDyn, backdropSprite: 'ort.' + ORT,
      ambient: ID + ':bahnhof',
    }],
    // nur am Bahnhof (Laterne, Uhr und Bank sind im Katalog ausgeblendet; Nachtleuchten später über glow)
    render: [{ id: ID + ':licht', z: PS.Z.NIGHT + 5, loc: ORT, draw: licht }],
  });
})(globalThis.PS = globalThis.PS || {});
