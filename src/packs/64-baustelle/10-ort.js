// Pack „Baustelle“, Teil 2: der Ort 'baustelle' (02 §4.12). Kulisse hell und ohne Umriss (03 §1.2/§1.3):
// ferne Hügel und Häuser, Bauzaun mit rot-weißen Bändern, Erde mit Reifenspuren, Kiesweg vorne.
// Bewegt (backdropDyn): zwei Wimpel am Zaun. Häuserreihe (z 25): die fertigen Häuser auf dem Hügel rechts,
// in ihren Farben. Nach der Nacht-Schicht (z 75, 03 §1.8): Licht der Baustellenleuchten und erleuchtete Fenster.
// Aufstellung: alle Dinge der Baustelle, nichts im Zuhause (Belegungsplan Teil 2; hin geht es über die Landkarte).
// Stand HD (plan/04 §7): Ortsbild ort.baustelle (art/ort-baustelle.*, Themenfarben färbt der Kern um), Wimpel
// ort.baustelle.wimpel.<rot|gelb>.<0-3> (Breite − 3), Häuserreihe ort.baustelle.siedlung.v<f>[.nacht], Fenster-
// schein mit baustelle:haus.fenster.an. backdrop und die Rechtecke bleiben Rückfall, solange ein Bild fehlt (bis H3).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'baustelle', ORT = 'baustelle';
  const N = (k) => ID + ':' + k;
  const FARBEN = PS.Packs.def(ID).api.FARBEN;   // 00-pack.js lädt vorher
  const BREITE = 640, BODEN = 190;

  const ERDE = U.mix(C.soil, C.white, 0.45), ERDE_D = U.mix(C.soil, C.white, 0.3), ERDE_H = U.mix(C.soil, C.white, 0.6);
  const KIES = '#e6dccd', KIES_D = U.mix('#e6dccd', C.ink, 0.15);
  const ZAUN = U.mix(C.grey, C.white, 0.45), ZAUN_D = U.mix(C.grey, C.white, 0.25);
  const FUSS = U.mix('#c9c3bb', C.white, 0.3);
  const BAND_R = U.mix(C.red, C.white, 0.35), BAND_W = C.white;
  const FERN_HAUS = U.mix(C.wallOut, C.white, 0.35), FERN_DACH = U.mix(C.roof, C.white, 0.55);
  const SIED_D = FARBEN.map((f) => U.mix(f, C.ink, 0.2));
  const LICHT = C.lightWarm, LAMPE = '#fff3b0';

  // Theme-abhängige Mischfarben: nur neu rechnen, wenn sich die Themenfarben ändern (Jahreszeit)
  let farbKey = '', F = null;
  function farben(A) {
    const gras = A.theme('gras', C.grass), laub = A.theme('laub', C.green);
    const key = gras + laub;
    if (key !== farbKey) {
      farbKey = key;
      F = {
        gras, grasD: A.theme('grasDunkel', C.grassDark), grasH: A.theme('grasHell', C.grassLight),
        huegel: U.mix(gras, C.white, 0.55), huegel2: U.mix(gras, C.white, 0.42),
        baum: U.mix(laub, C.white, 0.5), stamm: U.mix(C.brown, C.white, 0.45),
      };
    }
    return F;
  }

  // ---------------------------------------------------------------------------
  // Statischer Hintergrund (vom Kern je Ort zwischengespeichert)
  function backdrop(A, S, view) {
    const R = A.R, P = A.P, f = farben(A);
    // ferne Hügel; rechts ein größerer Hügel für die fertigen Häuser
    const HUEGEL = [[90, 180], [320, 150]];
    for (let i = 0; i < HUEGEL.length; i++) {
      const cx = HUEGEL[i][0], w = HUEGEL[i][1];
      for (let k = 0; k < 4; k++) {
        const rw = Math.round((w * (k + 3)) / 7);
        R(cx - Math.round(rw / 2), 146 + k * 6, rw, 6, f.huegel);
      }
      R(cx - Math.round(w / 2), 170, w, BODEN - 170, f.huegel);
    }
    R(548, 166, 92, 24, f.huegel2); R(560, 162, 80, 4, f.huegel2); R(574, 159, 66, 3, f.huegel2);
    // ferne Häuser (hell, ohne Umriss) und Bäume
    for (let i = 0; i < 5; i++) {
      const hx = 150 + i * 70 + (i % 2) * 12, hy = 152 + (i % 3) * 3;
      R(hx, hy + 6, 14, BODEN - hy - 6, FERN_HAUS);
      R(hx - 1, hy + 3, 16, 3, FERN_DACH); R(hx + 2, hy, 10, 3, FERN_DACH);
      P(hx + 4, hy + 10, ZAUN_D); P(hx + 9, hy + 10, ZAUN_D);
    }
    for (let i = 0; i < 6; i++) {
      const bx = 20 + i * 96 + (i % 2) * 20, by = 154 + (i % 3) * 4;
      R(bx + 4, by + 12, 2, BODEN - by - 12, f.stamm);
      R(bx, by + 2, 10, 10, f.baum); R(bx + 2, by, 6, 14, f.baum);
    }
    // Bauzaun: Felder mit Gitter, Füße, rot-weiße Bänder
    for (let x = 0; x < BREITE; x += 40) {
      R(x, 172, 1, 18, ZAUN_D); R(x, 172, 40, 1, ZAUN_D); R(x, 189, 40, 1, ZAUN_D);
      for (let k = 5; k < 40; k += 5) R(x + k, 173, 1, 16, ZAUN);
      R(x - 3, 188, 7, 2, FUSS);
      if ((x / 40) % 3 === 1) {
        R(x + 2, 176, 36, 4, BAND_W);
        for (let k = 0; k < 6; k++) R(x + 2 + k * 6, 176, 3, 4, BAND_R);
      }
    }
    // Erde mit Reifenspuren, vorne der Kiesweg
    R(0, BODEN, BREITE, 30, ERDE);
    R(0, BODEN, BREITE, 1, ERDE_H);
    for (let x = 6; x < BREITE; x += 13) { R(x, 194 + (x % 3), 6, 1, ERDE_D); P(x + 3, 197, ERDE_H); }
    R(0, 201, BREITE, 5, KIES);
    R(0, 206, BREITE, 1, KIES_D);
    for (let x = 4; x < BREITE; x += 9) P(x, 202 + (x % 4), KIES_D);
    R(0, 207, BREITE, 13, f.grasD);
    for (let i = 0; i < 30; i++) { const x = 5 + i * 21, y = 209 + (i * 5) % 7; P(x, y, f.grasH); P(x + 1, y - 1, f.grasH); }
    // Bretter und Rohre am Rand (Deko, hinten)
    R(232, 186, 40, 2, U.mix(C.wood, C.white, 0.4)); R(236, 184, 30, 2, U.mix(C.wood, C.white, 0.5));
    R(600, 186, 30, 3, U.mix(C.blue, C.white, 0.5)); R(604, 183, 24, 3, U.mix(C.blue, C.white, 0.6));
  }

  // Bild zeichnen, wenn es da ist (Seite dekodiert); sonst false und der Aufrufer zeichnet Rechtecke
  const bild = (A, name, x, y) => !!PS.Sprites && PS.Sprites.drawable(name) && A.spr(name, x, y);
  const WIMPEL = ['ort.' + ORT + '.wimpel.rot.', 'ort.' + ORT + '.wimpel.gelb.'];
  const FENSTER_AN = N('haus') + '.fenster.an';

  // Bewegter Hintergrund: zwei Wimpel am Zaun (Form wechselt, nicht die Helligkeit; < 1 Hz Wind)
  function backdropDyn(A, S) {
    const t = S.time;
    for (let i = 0; i < 2; i++) {
      const x = 58 + i * 360, w = 4 + Math.round(Math.sin(t * 0.9 + i * 2) * 1.5);
      if (bild(A, WIMPEL[i] + U.clamp(w - 3, 0, 3), x, 173)) continue;   // Pivot = Stangenfuß
      A.R(x, 164, 1, 9, C.greyDark);
      A.R(x + 1, 164, w, 2, i ? C.yellow : C.red);
      A.R(x + 1, 166, Math.max(1, w - 2), 1, i ? C.yellow : C.red);
    }
  }

  // Häuserreihe: die fertigen Häuser in ihren Farben auf dem Hügel rechts (liest nur, ändert nichts)
  function siedlung(A, S) {
    const d = S.ext && S.ext[ID];
    if (!d || !Array.isArray(d.siedlung)) return;
    const night = PS.Cal.daylight(S) < 0.5;
    for (let i = 0; i < d.siedlung.length && i < 6; i++) {
      const f = U.clamp(Math.floor(d.siedlung[i]) || 0, 0, FARBEN.length - 1);
      const x = 630 - (i + 1) * 12, y = 150 + (i % 2) * 2;
      if (bild(A, 'ort.' + ORT + '.siedlung.v' + f + (night ? '.nacht' : ''), x, y + 13)) continue;
      A.R(x + 1, y + 5, 9, 8, FARBEN[f]);
      A.R(x + 1, y + 12, 9, 1, SIED_D[f]);
      A.R(x, y + 3, 11, 2, C.roof); A.R(x + 2, y + 1, 7, 2, C.roof); A.R(x + 4, y, 3, 1, C.roof);
      A.R(x + 3, y + 8, 2, 5, C.wood);
      A.R(x + 6, y + 7, 3, 3, night ? LAMPE : C.glass);
    }
  }

  // Nach der Nacht-Schicht: Baustellenleuchten und erleuchtetes Fenster des fertigen Hauses (selbstleuchtend)
  function licht(A, S, view) {
    const dl = PS.Cal.daylight(S);
    if (dl >= 0.9) return;
    const dark = 1 - dl, g = A.g(), here = view.loc || PS.Loc.home;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.held || (o.loc || PS.Loc.home) !== here || !o.state.on) continue;
      if (o.type === N('laterne')) {
        const r = PS.Loc.of(o).objRect(o), x = Math.round(r.x), y = Math.round(r.y);
        g.globalAlpha = 0.18 * dark;
        A.R(x - 7, y - 4, 24, 16, LICHT);
        A.R(x - 4, r.y + r.h - 2, 18, 3, LICHT);
        g.globalAlpha = 1;
        A.R(x + 3, y + 1, 4, 4, LAMPE);
      } else if (o.type === N('haus') && o.state.stufe >= 5) {
        const r = PS.Loc.of(o).objRect(o), x = Math.round(r.x), y = Math.round(r.y);
        g.globalAlpha = 0.16 * dark;
        A.R(x + 26, y + 22, 26, 18, LICHT);
        g.globalAlpha = 1;
        if (bild(A, FENSTER_AN, x + 32, y + 36)) continue;
        A.R(x + 33, y + 26, 5, 4, LAMPE); A.R(x + 39, y + 26, 5, 4, LAMPE);
        A.R(x + 33, y + 31, 5, 4, LAMPE); A.R(x + 39, y + 31, 5, 4, LAMPE);
      }
    }
    g.globalAlpha = 1;
  }

  // Aufstellung (der Ort gehört genau diesem Pack); x aufsteigend, nichts überlappt am Boden außer dem Kran-Ausleger
  const P = (kurz, typ, x) => ({ id: N(kurz), type: N(typ), loc: ORT, level: 0, x });
  const placements = [
    P('tor', 'tor', 4),
    P('bauwagen', 'bauwagen', 40),
    P('helmkiste', 'helmkiste', 86),
    P('laterne1', 'laterne', 110),
    P('arbeiter1', 'bauarbeiter', 124),
    P('sandhaufen', 'sandhaufen', 142),
    P('sitzbagger', 'sitzbagger', 176),
    P('kieshaufen', 'kieshaufen', 198),
    P('kipper', 'kipper', 232),
    P('bagger', 'bagger', 286),
    P('mischer', 'mischer', 336),
    P('ziegel1', 'ziegel', 366),
    P('ziegel2', 'ziegel', 378),
    P('kran', 'kran', 382),
    P('ziegelstapel', 'ziegelstapel', 392),
    P('haus', 'haus', 420),
    P('arbeiter2', 'bauarbeiter', 494),
    P('schubkarre', 'schubkarre', 512),
    P('arbeiter3', 'bauarbeiter', 536),
    P('laterne2', 'laterne', 556),
  ];

  PS.Packs.addTo(ID, {
    // Ort (02 §4.12); als Literal, damit build.py --budget ihn als Ort erkennt (Grenze 130 KB)
    locations: [{
      id: ORT, order: 64, group: null,
      icon: PS.Packs.def(ID).icons[N('helm')],
      width: BREITE, fitW: 352,
      levels: [{ floorY: BODEN, ceilY: null, walk: [6, BREITE - 6] }],
      stairs: [], rooms: [], hotspots: [],
      entry: { level: 0, x: 20 },
      outdoor: true, sky: true,
      isOutdoor() { return true; },
      landing(x) { return { level: 0, x: U.clamp(x, 6, BREITE - 6) }; },
      tapTarget(x, y) { return y >= 110 ? { level: 0, x: U.clamp(x, 6, BREITE - 6) } : null; },
      dropRange(level, w) { return [0, BREITE - w]; },
      placeX(level, x, w) { return U.clamp(Math.round(x), 0, BREITE - w); },
      ground() { return BODEN; },
      roofLine: null,
      backdrop, backdropDyn, backdropSprite: 'ort.' + ORT,
      ambient: N('baustelle'),
    }],
    placements,
    render: [
      { id: N('siedlung'), z: 25, loc: ORT, draw: siedlung },
      { id: N('licht'), z: 75, loc: ORT, draw: licht },
    ],
  });
})(globalThis.PS = globalThis.PS || {});
