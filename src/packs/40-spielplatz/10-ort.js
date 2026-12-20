// Pack „Spielplatz“, Teil 2: der Ort 'spielplatz' (02 §4.12). Kulisse hell und ohne Umriss (03 §1.2/§1.3):
// Hügel, ferne Bäume, Holzzaun, Hecke am Teich, Wiese mit Blümchen, Sandfläche unter den Spielgeräten, Kiesweg.
// Bewegt: zwei Schmetterlinge am Tag (backdropDyn). Nach der Nacht-Schicht (z 75, 03 §1.8), nur im Park:
// Laternenlicht und Glühwürmchen (die Laterne ist nicht im Katalog). Gras und Laub über A.theme (Jahreszeiten).
// HD (plan/04 §7, H2 Teil 2): backdropSprite 'ort.spielplatz' (art/ort-spielplatz.json; Gras und Laub in den
// Schlüsselrampen grass/green, der Kern färbt sie je Jahreszeit um), backdrop bleibt als Rückfall bis H3.
// Schmetterlinge als Teil-Frames ort.spielplatz.falter.<gelb|rosa>.<0|1> (Pivot = Körper), Bewegung im Code.
// Leuchtende Laternenscheiben nach der Nacht-Schicht: Kopf-Ausschnitt des Frames spielplatz:laterne.an.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'spielplatz', ORT = 'spielplatz';
  const LATERNE = ID + ':laterne';
  const BREITE = 500, BODEN = 190;

  const SAND = '#f5dc9b', SAND_D = U.mix(SAND, C.ink, 0.18), SAND_L = U.mix(SAND, C.white, 0.45);
  const KIES = '#e9dcc4', KIES_D = U.mix('#e9dcc4', C.ink, 0.15);
  const ZAUN = U.mix(C.wood, C.white, 0.45), ZAUN_D = U.mix(C.wood, C.white, 0.25);
  const BLUETEN = [C.pink, C.yellow, C.white, C.purple];
  const HUEGEL = [[70, 150], [250, 124], [420, 160]];   // Mitte, Breite
  const FALTER = [C.yellow, C.pink], FALTER_D = [U.mix(C.yellow, C.ink, 0.25), U.mix(C.pink, C.ink, 0.25)];
  const LICHT = C.lightWarm, GLAS = '#fff3b0', FUNKE = '#fffbe0', GLUEH = '#f3f7a0';
  // HD-Frames (art/ort-spielplatz.json, art/spielplatz.json)
  const ORTSBILD = 'ort.' + ORT;
  const FALTER_FR = [['gelb', 0], ['gelb', 1], ['rosa', 0], ['rosa', 1]].map(([f, n]) => ORTSBILD + '.falter.' + f + '.' + n);
  const LATERNE_AN = LATERNE + '.an';
  // Lampenkopf im Frame (Sprite-px, ab der Ecke der sourceSize): Spalten 2–17, Zeilen 7–20 = logisch (x+1, y+2, 8×7)
  const KOPF = { sx: 2, sy: 7, sw: 16, sh: 14 };

  // Theme-abhängige Mischfarben: nur neu rechnen, wenn sich die Themenfarben ändern (Jahreszeit)
  let farbKey = '', F = null;
  function farben(A) {
    const gras = A.theme('gras', C.grass), laub = A.theme('laub', C.green);
    const key = gras + laub;
    if (key !== farbKey) {
      farbKey = key;
      F = {
        gras, grasD: A.theme('grasDunkel', C.grassDark), grasH: A.theme('grasHell', C.grassLight), laub,
        laubD: A.theme('laubDunkel', C.grassDark), laubH: A.theme('laubHell', C.grassLight),
        huegel: U.mix(gras, C.white, 0.55), huegel2: U.mix(gras, C.white, 0.4),
        baumFern: U.mix(laub, C.white, 0.5), stammFern: U.mix(C.brown, C.white, 0.45),
      };
    }
    return F;
  }

  // ---------------------------------------------------------------------------
  // Statischer Hintergrund (vom Kern je Ort zwischengespeichert)
  function backdrop(A, S, view) {
    const R = A.R, P = A.P, f = farben(A);
    // ferne Hügel: gestufte Rechtecke, oben schmal
    for (let i = 0; i < HUEGEL.length; i++) {
      const cx = HUEGEL[i][0], w = HUEGEL[i][1], col = i === 1 ? f.huegel2 : f.huegel;
      for (let k = 0; k < 5; k++) {
        const rw = Math.round((w * (k + 2)) / 7);
        R(cx - Math.round(rw / 2), 138 + k * 6, rw, 6, col);
      }
      R(cx - Math.round(w / 2), 168, w, BODEN - 168, col);
    }
    // ferne Bäume (hell, ohne Umriss)
    for (let i = 0; i < 7; i++) {
      const bx = 30 + i * 72 + (i % 2) * 14, by = 150 + (i % 3) * 4;
      R(bx + 4, by + 12, 2, BODEN - by - 12, f.stammFern);
      R(bx, by + 2, 10, 10, f.baumFern);
      R(bx + 2, by, 6, 14, f.baumFern);
    }
    // Holzzaun hinter der Spielfläche
    R(0, 178, BREITE, 1, ZAUN_D);
    R(0, 184, BREITE, 1, ZAUN_D);
    for (let x = 4; x < BREITE; x += 14) { R(x, 175, 2, 15, ZAUN); P(x, 175, ZAUN_D); }
    // Hecke hinter dem Teich
    R(366, 180, 84, 10, f.laubD);
    R(370, 176, 30, 6, f.laubD); R(408, 174, 34, 8, f.laubD);
    R(374, 178, 22, 3, f.laub); R(412, 176, 26, 4, f.laub);
    // Wiese
    R(0, BODEN, BREITE, 30, f.gras);
    R(0, BODEN, BREITE, 1, f.grasH);
    R(0, 206, BREITE, 14, f.grasD);
    // Sandfläche unter den Spielgeräten (mit Holzkante)
    R(60, BODEN, 272, 7, SAND);
    R(60, BODEN, 272, 1, SAND_L);
    R(60, BODEN + 7, 272, 1, SAND_D);
    R(58, BODEN, 2, 8, C.woodDark); R(332, BODEN, 2, 8, C.woodDark);
    for (let x = 66; x < 328; x += 23) P(x, BODEN + 3 + (x % 3), SAND_D);
    // Kiesweg vorne, über die ganze Breite
    R(0, 200, BREITE, 4, KIES);
    R(0, 204, BREITE, 1, KIES_D);
    for (let x = 3; x < BREITE; x += 11) P(x, 201 + (x % 3), KIES_D);
    // Gras-Büschel und Blümchen auf der Wiese
    for (let i = 0; i < 26; i++) {
      const x = 7 + i * 19, y = 208 + (i * 5) % 7;
      P(x, y, f.grasH); P(x + 1, y - 1, f.grasH);
      if (i % 3 === 0) P(x + 4, y - 2, BLUETEN[i % BLUETEN.length]);
    }
    for (let i = 0; i < 6; i++) { const x = 8 + i * 9; P(x, BODEN + 4, BLUETEN[i % 4]); P(x, BODEN + 5, f.grasD); }
    for (let i = 0; i < 6; i++) { const x = 340 + i * 26; P(x, BODEN + 4, BLUETEN[(i + 1) % 4]); P(x, BODEN + 5, f.grasD); }
  }

  // Bewegter Hintergrund: zwei Schmetterlinge (nur am Tag); Flügelschlag über die Form, nicht die Helligkeit
  function backdropDyn(A, S) {
    if (PS.Cal.daylight(S) < 0.5) return;
    const t = S.time, Sp = PS.Sprites;
    for (let i = 0; i < 2; i++) {
      const fx = 140 + i * 170 + Math.sin(t * 0.45 + i * 2) * 46;
      const fy = 160 + Math.sin(t * 1.7 + i) * 7 - i * 8;
      const auf = Math.floor(t * 5 + i) % 2;
      // HD: Teil-Frame auf Halbpixel (A.spr rundet), sonst die alten Rechtecke
      const fr = FALTER_FR[i * 2 + auf];
      if (Sp && Sp.drawable(fr) && A.spr(fr, fx, fy)) continue;
      const x = Math.round(fx), y = Math.round(fy);
      A.R(x - 2, y - auf, 2, 2 + auf, FALTER[i]);
      A.R(x + 1, y - auf, 2, 2 + auf, FALTER[i]);
      A.P(x, y, FALTER_D[i]);
    }
  }

  // ---------------------------------------------------------------------------
  // Nach der Nacht-Schicht, nur im Park: Laternen leuchten (selbstleuchtend, 03 §1.8), Glühwürmchen
  function licht(A, S) {
    const dl = PS.Cal.daylight(S);
    if (dl >= 0.9) return;
    const dark = 1 - dl;
    const g = A.g(), L = PS.Loc.get(ORT), Sp = PS.Sprites;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.type !== LATERNE || !o.state.on || o.held || o.loc !== ORT) continue;
      const x = Math.round(o.x), y = L.floorY(o.level) - 30;
      g.globalAlpha = 0.24 * dark;
      A.R(x + 1, y + 9, 8, 6, LICHT);
      A.R(x - 3, y + 15, 16, 7, LICHT);
      A.R(x - 6, y + 22, 22, 8, LICHT);
      g.globalAlpha = 1;
      if (Sp && Sp.drawable(LATERNE_AN) && Sp.part(g, LATERNE_AN, KOPF.sx, KOPF.sy, KOPF.sw, KOPF.sh, x + 1, y + 2, KOPF.sw / 2, KOPF.sh / 2)) continue;
      A.R(x + 2, y + 3, 6, 5, GLAS);
      A.P(x + 3, y + 4, FUNKE);
    }
    g.globalAlpha = 1;
    if (dl > 0.3) return;
    // Glühwürmchen: leuchten auf und ab, langsamer als 2 Hz
    const t = S.time;
    for (let i = 0; i < 7; i++) {
      if (Math.sin(t * 1.6 + i * 1.9) < 0.1) continue;
      const x = Math.round(40 + i * 66 + Math.sin(t * 0.5 + i) * 18);
      const y = Math.round(162 + Math.sin(t * 0.8 + i * 2.3) * 10 + (i % 3) * 6);
      A.P(x, y, GLUEH);
    }
  }

  // Ortssymbol für die Ortsleiste: kleine Rutsche auf der Wiese
  const ICON = {
    rows: ['l......', 'lrr....', 'l..rr..', 'l....r.', 'l.....r', 'l......', 'ggggggg'],
    pal: { l: C.woodDark, r: C.red, g: C.grassDark },
  };

  PS.Packs.addTo(ID, {
    locations: [{
      id: ORT, icon: ICON, order: 20, width: BREITE, fitW: 320,
      levels: [{ floorY: BODEN, ceilY: null, walk: [6, BREITE - 6] }],
      entry: { level: 0, x: 10 }, outdoor: true, sky: true,
      backdrop, backdropDyn, backdropSprite: ORTSBILD,
      ambient: ID + ':park',
    }],
    render: [{ id: ID + ':licht', z: PS.Z.NIGHT + 5, loc: ORT, draw: licht }],
  });
})(globalThis.PS = globalThis.PS || {});
