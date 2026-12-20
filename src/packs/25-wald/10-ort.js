// Pack „Wald“, Teil 2: der Ort 'wald' (02 §4.12). Kulisse hell und ohne Umriss (03 §1.2/§1.3): ferne blasse
// Bäume, nahe Bäume mit Kronen in Jahreszeit-Farben, Lichtung in der Mitte (Himmel und Sterne), Moos, Waldweg,
// Farn, Steine, Blüten (Frühling/Sommer), Laub am Boden (Herbst), Schneehauben (Winter). Keine Pilze, keine Beeren.
// Bewegt (backdropDyn): Schmetterlinge, fallende Blätter im Herbst, und 3 s
// Überblendung der alten Kronen nach einem Jahreszeitwechsel (03 §1.3: nie als harter Wechsel).
// Nach der Nacht-Schicht (z 75, 03 §1.8): Laternenlicht (auch für Wald-Laternen im eigenen Garten) und
// Glühwürmchen im Wald, die langsam (< 0,3 Hz) aufglimmen.
// HD (plan/04 §7): Ortsbild je Jahreszeit über backdropSprite(S) (Vertrag 13): 'ort.wald' (Sommer) bzw.
// 'ort.wald.<saison>' (art/ort-wald-<saison>.png, gleiche Deckung, je eine eigene lazy Seite). Laden, 0,3 s
// Einblenden und Themenfarben macht der Kern; backdropDyn blendet nur nach einem Jahreszeitwechsel das alte
// Bild 3 s lang aus (03 §1.3: nie ein harter Wechsel). Falter und Herbstblätter
// sind Bilder (frameTags), Glühwürmchen und Lichtkegel bleiben Code (Halbpixel R2 bzw. globalAlpha); das
// leuchtende Laternenglas zeichnet nachts der Glanz-Durchgang (glowSprite), in der Dämmerung licht().
// backdrop()/kronen() bleiben als Rückfall ohne Bilddaten (H3 löscht sie).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'wald', ORT = 'wald';
  const api = PS.Packs.def(ID).api;
  const BREITE = 560, BODEN = 190;
  const LICHTUNG = [206, 330];
  const NAH = [26, 76, 168, 352, 404, 470, 532];          // nahe Bäume (nicht auf der Lichtung)
  const LATERNE = ID + ':laterne';
  const LICHT = C.lightWarm, GLAS = '#fff3b0', FUNKE = '#fffbe0', GLUEH = '#f3f7a0', GLUEH_H = '#e9f59a';
  const FALTER = [C.yellow, C.pink], FALTER_D = [U.mix(C.yellow, C.ink, 0.25), U.mix(C.pink, C.ink, 0.25)];
  const STEIN = C.stone, STEIN_H = U.mix(C.stone, C.white, 0.35), STEIN_D = U.mix(C.stone, C.ink, 0.25);

  // HD-Bilder: Ortsbild je Jahreszeit (Sommer = backdropSprite), Falter, Herbstblätter, Laternenglas
  const ORTBILD = api.jeSaison('ort.' + ORT, { sommer: 'ort.' + ORT });
  const FALTER_TAG = ['ort.' + ORT + '.falter.gelb', 'ort.' + ORT + '.falter.rosa'];
  const BLATT_TAG = ['ort.' + ORT + '.blatt.orange', 'ort.' + ORT + '.blatt.rot', 'ort.' + ORT + '.blatt.gelb'];
  const GLANZ = LATERNE + '.an.glanz';
  const TOP = PS.MAX_H - PS.H;                             // Ortsbild beginnt TOP über y = 0 (wie im Kern)
  const BD_OPT = { anchor: 'oben', alpha: null, flip: false, pal: null };

  // Kronen der nahen Bäume (auch für die Überblendung mit alten Farben)
  function kronen(A, laub, laubD, laubH, akzent, schnee) {
    const R = A.R, P = A.P;
    for (let i = 0; i < NAH.length; i++) {
      const x = NAH[i], y = 60 + (i % 3) * 6, b = (i % 2) * 4;
      R(x - 14 - b, y + 8, 36 + b * 2, 30, laub);
      R(x - 10, y, 28, 10, laub);
      R(x - 17 - b, y + 18, 42 + b * 2, 14, laub);
      R(x - 8, y + 2, 12, 4, laubH);
      R(x - 15, y + 19, 8, 4, laubH);
      R(x + 8, y + 26, 16, 8, laubD);
      R(x - 12, y + 34, 30, 4, laubD);
      P(x - 4, y + 12, akzent[0]); P(x + 12, y + 16, akzent[1]); P(x - 10, y + 26, akzent[2]); P(x + 4, y + 30, akzent[0]);
      P(x + 8, y + 6, akzent[2]); P(x - 13, y + 21, akzent[1]); P(x + 18, y + 24, akzent[0]); P(x - 2, y + 20, akzent[1]);
      if (schnee) { R(x - 10, y - 1, 28, 2, C.white); R(x - 17, y + 17, 10, 2, C.white); R(x + 14, y + 17, 11, 2, C.white); }
    }
  }

  // ---------------------------------------------------------------------------
  // Statischer Hintergrund (vom Kern je Ort zwischengespeichert; bei Jahreszeitwechsel verworfen)
  function backdrop(A, S) {
    const R = A.R, P = A.P, f = api.farben(S);
    // ferne Bäume: blass, ohne Umriss; runde Laubbäume und Tannen im Wechsel
    for (let i = 0; i < 16; i++) {
      const x = 2 + i * 36 + (i % 2) * 8, y = 122 + (i % 3) * 6;
      if (i % 3 === 1) {
        R(x + 6, y + 30, 2, BODEN - y - 30, f.fernStamm);
        for (let k = 0; k < 5; k++) R(x + 7 - (k + 1) * 2, y + 4 + k * 6, (k + 1) * 4 + 2, 6, k % 2 ? f.fern : f.fern2);
        R(x + 6, y, 2, 4, f.fern2);
      } else {
        R(x + 5, y + 20, 3, BODEN - y - 20, f.fernStamm);
        R(x, y + 4, 14, 22, f.fern);
        R(x + 2, y, 10, 6, f.fern);
        if (i % 2) R(x + 3, y + 8, 8, 10, f.fern2);
      }
    }
    // nahe Bäume: Stämme mit Licht von links, Wurzeln
    for (let i = 0; i < NAH.length; i++) {
      const x = NAH[i], top = 92 + (i % 3) * 6;
      R(x, top, 8, BODEN - top, f.stamm);
      R(x, top, 2, BODEN - top, f.stammH);
      R(x + 6, top, 2, BODEN - top, f.stammD);
      R(x - 3, BODEN - 4, 14, 4, f.stamm);
      R(x - 5, BODEN - 2, 4, 2, f.stammD); R(x + 9, BODEN - 2, 5, 2, f.stammD);
      P(x + 3, top + 20 + (i % 4) * 9, f.stammD); P(x + 4, top + 44, f.stammD);
    }
    kronen(A, f.laub, f.laubD, f.laubH, f.akzent, f.winter);
    // Büsche am Waldrand (hinter allen Dingen), auf der Lichtung lichter
    for (let i = 0; i < 20; i++) {
      const x = 4 + i * 29 + (i % 3) * 5;
      if (x > LICHTUNG[0] + 10 && x < LICHTUNG[1] - 30 && i % 2) continue;
      const bh = 8 + (i % 3) * 3, bw = 18 + (i % 4) * 4;
      R(x, BODEN - bh, bw, bh, f.busch);
      R(x + 3, BODEN - bh - 3, bw - 6, 3, f.busch);
      R(x + 4, BODEN - bh - 2, 5, 2, f.buschH);
      if (f.winter) R(x + 3, BODEN - bh - 3, bw - 6, 1, C.white);
    }
    // Lichtung: Grasbüschel davor
    for (let x = LICHTUNG[0]; x < LICHTUNG[1]; x += 9) { R(x, BODEN - 3, 1, 3, f.grasH); P(x + 2, BODEN - 2, f.grasD); }
    // Waldboden, Moos, Weg
    R(0, BODEN, BREITE, 26, f.gras);
    R(0, BODEN, BREITE, 1, f.grasH);
    R(0, BODEN + 1, BREITE, 2, f.moos);
    R(0, BODEN + 8, BREITE, 5, f.weg);
    R(0, BODEN + 13, BREITE, 1, f.wegD);
    for (let x = 5; x < BREITE; x += 13) P(x, BODEN + 9 + (x % 3), f.wegD);
    R(0, BODEN + 18, BREITE, 8, f.grasD);
    // Farn (Wedel aus Rechtecken)
    for (let i = 0; i < 9; i++) {
      const x = 14 + i * 61 + (i % 2) * 7, y = BODEN - 1;
      R(x, y - 5, 1, 6, f.farn); R(x - 3, y - 3, 3, 1, f.farn); R(x + 1, y - 4, 3, 1, f.farn);
      R(x - 2, y - 1, 2, 1, f.farn); R(x + 1, y - 1, 3, 1, f.farn);
    }
    // Steine
    for (let i = 0; i < 4; i++) {
      const x = 60 + i * 139, y = BODEN + 15;
      R(x, y, 7, 3, STEIN); R(x + 1, y - 1, 5, 1, STEIN_H); R(x + 1, y + 3, 6, 1, STEIN_D);
    }
    // Jahreszeit am Boden: Blüten, Laub oder Schnee
    if (f.winter) {
      for (let i = 0; i < 14; i++) R(8 + i * 40, BODEN + 2 + (i % 3) * 5, 9 + (i % 4) * 3, 1, C.white);
    } else {
      const n = f.saison === 'herbst' ? 30 : 18;
      for (let i = 0; i < n; i++) {
        const x = 6 + ((i * 97) % (BREITE - 12)), y = BODEN + 3 + (i * 5) % 14;
        if (y >= BODEN + 8 && y <= BODEN + 13) continue;       // nicht auf dem Weg
        P(x, y, f.akzent[i % 3]);
        if (f.saison !== 'herbst') P(x, y + 1, f.grasD);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Alte Kronenfarben für die Überblendung (je Jahreszeit einmal gerechnet)
  const altCache = {};
  function altFarben(A, sz) {
    const laub0 = A.theme('laub', C.green);
    let e = altCache[sz];
    if (e && e.laub0 === laub0) return e;
    const z = { fruehling: ['#a8e07a', 0.3], sommer: ['#3f8f3a', 0.2], herbst: ['#f0962e', 0.72], winter: ['#d3dbe2', 0.55] }[sz];
    if (!z) return null;
    const laub = U.mix(laub0, z[0], z[1]);
    const akz = { fruehling: [C.white, C.pink, C.yellow], sommer: [C.yellow, C.white, C.purple],
      herbst: [C.orange, C.red, C.yellow], winter: [C.white, '#dfe9f3', C.white] }[sz];
    e = altCache[sz] = { laub0, laub, laubD: U.mix(laub, C.ink, 0.25), laubH: U.mix(laub, C.white, 0.3), akzent: akz, winter: sz === 'winter' };
    return e;
  }

  // Ortsbild der Jahreszeit (backdropSprite, Vertrag 13): der Kern zeichnet es (lädt die Seite nach, blendet ein)
  function ortbildName(S) { return ORTBILD[PS.Cal.season(S)] || ORTBILD.sommer; }

  // Altes Ortsbild beim Jahreszeitwechsel über das ganze Ort-Rechteck legen, mit Deckkraft a und den Themenfarben
  // wie im Kern; schmaler Ort (mittig): Ränder wie der Kern mit der äußersten Spalte füllen
  function ortbild(A, name, a, view) {
    const Sp = PS.Sprites, g = A.g(), a0 = g.globalAlpha;
    if (a < 1) g.globalAlpha = a0 * Math.max(0, a);
    BD_OPT.pal = PS.Render && PS.Render.themePal ? PS.Render.themePal(name) : null;
    Sp.draw(g, name, 0, -TOP, BD_OPT);
    const camX = view && typeof view.camX === 'number' ? view.camX : 0, viewW = view && view.viewW ? view.viewW : 0;
    const sz = Sp.size(name), k = PS.RES || 2;
    if (camX < 0) Sp.part(g, name, 0, 0, 1, sz.h, camX, -TOP, -camX, sz.h / k, BD_OPT.pal);
    if (camX + viewW > BREITE) Sp.part(g, name, sz.w - 1, 0, 1, sz.h, BREITE, -TOP, camX + viewW - BREITE, sz.h / k, BD_OPT.pal);
    BD_OPT.pal = null;
    g.globalAlpha = a0;
  }

  // Bewegter Hintergrund
  function backdropDyn(A, S, view) {
    const g = A.g(), t = S.time, dl = PS.Cal.daylight(S), f = api.farben(S), Sp = PS.Sprites;
    // hd = es gibt Bilddaten für das Ortsbild der Jahreszeit (der Kern zeichnet es; ohne sie die alte Zeichnung)
    const hd = !!Sp && Sp.has(ortbildName(S));
    // Überblendung nach dem Jahreszeitwechsel: altes Bild (bzw. alte Kronen) 3 s lang ausblenden
    const fade = S._waldFade;
    if (fade && fade.von && fade.von !== f.saison) {
      const k = (t - fade.t0) / 3;
      if (k >= 0 && k < 1) {
        const alt = ORTBILD[fade.von];
        if (hd) { if (alt && Sp.drawable(alt)) ortbild(A, alt, 1 - k, view); }
        else {
          const a = altFarben(A, fade.von);
          if (a) {
            g.globalAlpha = 1 - k;
            kronen(A, a.laub, a.laubD, a.laubH, a.akzent, a.winter);
            g.globalAlpha = 1;
          }
        }
      }
    }
    if (dl < 0.6) return;
    // Schmetterlinge (Frühling, Sommer); Flügelschlag über die Form, nicht die Helligkeit
    if (f.saison === 'fruehling' || f.saison === 'sommer') {
      for (let i = 0; i < 2; i++) {
        const fx = 230 + i * 70 + Math.sin(t * 0.45 + i * 2) * 40;
        const fy = 160 + Math.sin(t * 1.7 + i) * 7 - i * 10;
        if (api.bild(A, api.anim(FALTER_TAG[i], t + i * 0.2), fx, fy)) continue;
        const x = Math.round(fx), y = Math.round(fy);
        const auf = Math.floor(t * 5 + i) % 2;
        A.R(x - 2, y - auf, 2, 2 + auf, FALTER[i]);
        A.R(x + 1, y - auf, 2, 2 + auf, FALTER[i]);
        A.P(x, y, FALTER_D[i]);
      }
    }
    // Herbst: Blätter segeln langsam von den Kronen
    if (f.saison === 'herbst') {
      for (let i = 0; i < 7; i++) {
        const bx = NAH[i] + Math.sin(t * 0.7 + i * 1.3) * 10;
        const by = 96 + ((t * 9 + i * 37) % 92);
        if (api.bild(A, api.anim(BLATT_TAG[i % 3], t + i * 0.5), bx, by)) continue;
        const x = Math.round(bx), y = Math.round(by);
        A.R(x, y, 2, 1, f.akzent[i % 3]);
        A.P(x + (Math.floor(t * 2 + i) % 2), y - 1, f.akzent[i % 3]);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Nach der Nacht-Schicht: Laternen leuchten (selbstleuchtend, 03 §1.8), Glühwürmchen im Wald
  function licht(A, S, view) {
    const dl = PS.Cal.daylight(S);
    if (dl >= 0.9) return;
    const dark = 1 - dl;
    const g = A.g(), here = (view && view.loc) || PS.Loc.home;
    const L = PS.Loc.get(here) || PS.Loc.get();
    const glanzImKern = !!PS.Sprites && PS.Sprites.drawable(GLANZ) && !!(PS.Render && PS.Render.glow);
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.type !== LATERNE || !o.state.on || o.held || (o.loc || PS.Loc.home) !== here) continue;
      const x = Math.round(o.x), y = L.floorY(o.level) - 26;
      g.globalAlpha = 0.16 * dark;
      A.R(x, y + 8, 10, 6, LICHT);
      A.R(x - 4, y + 14, 18, 6, LICHT);
      A.R(x - 7, y + 20, 24, 7, LICHT);
      g.globalAlpha = 1;
      // Glas: nachts (dl < 0,5) zeichnet es der Glanz-Durchgang (glowSprite), sonst hier als Bild bzw. Rechtecke
      if (glanzImKern && dl < 0.5) continue;
      if (api.bild(A, GLANZ, x, y + 26)) continue;
      A.R(x + 3, y + 2, 4, 4, GLAS);
      A.P(x + 4, y + 3, FUNKE);
    }
    g.globalAlpha = 1;
    if (here !== ORT || dl > 0.45) return;
    // Glühwürmchen: glimmen langsam auf und ab, ohne Blitzen
    const t = S.time;
    for (let i = 0; i < 11; i++) {
      const w = Math.sin(t * 1.3 + i * 1.7);
      if (w < 0) continue;
      const x = 24 + i * 49 + Math.sin(t * 0.4 + i) * 14;     // Halbpixel (plan/04 §5.3): ruhiger als ganze px
      const y = 150 + Math.sin(t * 0.6 + i * 2.1) * 12 + (i % 3) * 8;
      g.globalAlpha = 0.35 * w * dark;
      A.R2(x - 1, y - 1, 3, 3, GLUEH_H);
      g.globalAlpha = Math.min(1, 0.4 + w * 0.6);
      A.R2(x, y, 1, 1, GLUEH);
    }
    g.globalAlpha = 1;
  }

  // Ortssymbol für Ortsleiste und Landkarte: Tannenbaum auf Moos
  const ICON = {
    rows: ['...g...', '..ggg..', '.ggggg.', '..ggg..', '.ggggg.', 'ggggggg', '...b...'],
    pal: { g: C.grassDark, b: C.brown },
  };

  PS.Packs.addTo(ID, {
    locations: [{
      id: ORT, icon: ICON, order: 30, group: null, hotspots: [],
      width: BREITE, fitW: 320,
      levels: [{ floorY: BODEN, ceilY: null, walk: [6, BREITE - 6] }],
      stairs: [], rooms: [],
      entry: { level: 0, x: 10 },
      outdoor: true, sky: true,
      isOutdoor() { return true; },
      ground() { return BODEN; },
      backdrop, backdropDyn, backdropSprite: ortbildName,
      ambient: ID + ':wald',
    }],
    render: [{ id: ID + ':licht', z: PS.Z.NIGHT + 5, loc: null, draw: licht }],
  });

  api.zeichnen = { backdrop, backdropDyn, licht, ortbildName, BREITE, BODEN, ORTBILD, FALTER_TAG, BLATT_TAG, GLANZ };
})(globalThis.PS = globalThis.PS || {});
