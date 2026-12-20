// Die Schule hat eine eigene Kachel. An der Glocke lässt sich eine Stunde auch im freien Spiel beginnen.
(function (PS) {
  'use strict';
  const K = PS.Packs.def('kita').api._k, { SCHULE, SND, POSE, T, stage, locOf, kd } = K;
  const { U, C } = PS;
  const BANK = 'kita:schulbank', BRETT = 'kita:lehrtafel', LABOR = 'kita:farbenlabor', HOF = 'kita:huepffeld';
  const MELDEN = 'kita:melden', MISCHEN = 'kita:mischen', HOPS = 'kita:hopsen';
  const UNTERRICHT = 'kita:unterricht';
  const SCHUELER = ['kind', 'teen'];
  const lernt = (c) => SCHUELER.includes(stage(c));
  const unterrichtet = (c) => c.ext && c.ext.kita && c.ext.kita.rolle === 'lehrkraft';
  const uhr = (t, hz) => Math.floor(t * hz) % 2;
  const poses = {
    [MELDEN]: {
      behind: true, sitting: true, face: 'happy',
      arms(t) { return t % 5 > 3 ? [1, 0] : [0, uhr(t, 3)]; },
      bob(t) { return t % 5 > 3 ? -1 : 0; },
      fx: { every: 2, run(S, c) {
        if (c.use && c.use.t % 5 > 3) K.puffAt(S, c, 'star', 1, { vy: -11 }, 20);
        else K.sfx(S, SND.kreide, SCHULE, { volume: 0.3 });
      } },
    },
    [MISCHEN]: {
      face: 'happy', arms(t) { return [uhr(t, 4), 1 - uhr(t, 4)]; },
      fx: { every: 0.9, run(S, c, o) {
        if (o) K.puffObj(S, o, 'bubble', 3, { spread: 5, vy: -15 }, 2);
      } },
    },
    [HOPS]: {
      face: 'happy', arms(t) { return [uhr(t, 2), 1 - uhr(t, 2)]; },
      anchor(S, c, o) {
        if (!o || !c.use) return null;
        const t = c.use.t, r = K.rectOf(o), n = t % 4;
        return { x: r.x + 7 + Math.round(18 * (n <= 2 ? n : 4 - n)),
          y: r.y + r.h - Math.round(7 * Math.abs(Math.sin(t * Math.PI * 2))) };
      },
      fx: { every: 1, run(S, c, o) {
        K.sfx(S, SND.matte, SCHULE, { volume: 0.3 });
        if (o) K.puffObj(S, o, 'star', 1, { spread: 16 });
      } },
    },
  };
  function weiter(S, o, ton, partikel) {
    o.state.motiv = ((o.state.motiv | 0) + 1) % 3;
    K.sfx(S, ton, locOf(o));
    K.puffObj(S, o, partikel, 4, { spread: 6, vy: -12 }, 4);
  }
  const bild = (o) => o.type + '.' + U.clamp(o.state.motiv | 0, 0, 2);
  const types = {
    [BANK]: {
      w: 42, h: 12, movable: false, layer: PS.LAYER.FURN, place: 'innen', tags: ['lernen'], skill: 'lernen',
      sprite: bild, state: { motiv: 0 }, persist: ['motiv'],
      draw(x, y, w, h) {
        const A = PS.Art;
        A.box(x + 2, y + 3, 3, 9, C.woodDark); A.box(x + w - 5, y + 3, 3, 9, C.woodDark);
        A.box(x, y + 1, w, 5, C.wood); A.R(x + 4, y, 10, 2, C.white); A.R(x + 27, y, 10, 2, C.white);
      },
      tap(S, o) { weiter(S, o, SND.perle, 'star'); },
      use: { ads: { fun: 9 }, dur: 14, pose: MELDEN, slots: [10, 32], sitY: 6, stages: SCHUELER,
        start(S, c) { c.dir = -1; },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          weiter(S, o, SND.perle, 'star');
          PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: 'kita' });
        } },
    },
    [BRETT]: {
      w: 58, h: 28, wall: 22, movable: false, layer: PS.LAYER.WALL, place: 'innen', tags: ['lernen'], skill: 'lernen',
      sprite: bild, state: { motiv: 0 }, persist: ['motiv'],
      draw(x, y, w, h) {
        PS.Art.box(x, y, w, h, C.wood); PS.Art.R(x + 2, y + 2, w - 4, h - 4, '#327067');
        PS.Art.R(x + 7, y + 7, 7, 7, C.yellow); PS.Art.R(x + 29, y + 9, 3, 7, C.white);
      },
      tap(S, o) { weiter(S, o, SND.kreide, K.PART.kreide); },
      use: { ads: { fun: 8 }, dur: 10, pose: POSE.tafel, slots: [22], stages: ['kind', 'teen', 'erwachsen', 'senior'],
        start(S, c, o) {
          c.dir = 1;
          weiter(S, o, SND.kreide, K.PART.kreide);
        },
        end(S, c, o, interrupted) {
          if (!interrupted) K.puffObj(S, o, 'sparkle', 6, { spread: 14 });
        } },
    },
    [LABOR]: {
      w: 42, h: 22, movable: false, layer: PS.LAYER.FURN, place: 'innen', tags: ['lernen'], skill: 'lernen',
      sprite: bild, state: { motiv: 0 }, persist: ['motiv'],
      draw(x, y, w, h) {
        PS.Art.box(x, y + 12, w, 10, C.wood); PS.Art.box(x + 10, y + 1, 6, 11, C.teal);
        PS.Art.box(x + 19, y + 4, 8, 8, C.pink);
      },
      tap(S, o) { weiter(S, o, 'pop', 'bubble'); },
      use: { ads: { fun: 12 }, dur: 7, pose: MISCHEN, slots: [8, 34], stages: ['kind', 'teen', 'erwachsen', 'senior'],
        start(S, c, o) { c.dir = c.x < o.x + 21 ? 1 : -1; },
        end(S, c, o, interrupted) { if (!interrupted) weiter(S, o, 'pop', 'bubble'); } },
    },
    [HOF]: {
      w: 50, h: 6, movable: false, layer: PS.LAYER.BACK, place: 'aussen', tags: ['sport'], skill: 'sport',
      sprite: HOF,
      draw(x, y) { for (let i = 0; i < 5; i++) PS.Art.box(x + i * 10, y, 10, 6, i % 2 ? C.yellow : C.blue); },
      tap(S, o) { K.puffObj(S, o, 'star', 6, { spread: 16 }); K.sfx(S, SND.matte, locOf(o)); },
      use: { ads: { fun: 13 }, dur: 8, pose: HOPS, slots: [7], stages: ['kleinkind', 'kind', 'teen', 'erwachsen'] },
    },
  };

  // Das Ziel wird erst beim Start belegt. So können auch mehrere Kinder dieselbe Bank wählen.
  function stunde(S, c, ctx) {
    if (locOf(c) !== SCHULE || !K.offen(S) || (!lernt(c) && !unterrichtet(c))) return null;
    const h = K.hours(S), e = c.ext && c.ext.kita;
    let fach, typ;
    if (h >= 8.25 && h < 10.25) { fach = 'klasse'; typ = unterrichtet(c) ? BRETT : BANK; }
    else if (h >= 10.25 && h < 11.5 && lernt(c)) { fach = 'pause'; typ = HOF; }
    else if (h >= 13 && h < 14.75) { fach = 'forschen'; typ = stage(c) === 'kind' ? T.maltisch : LABOR; }
    else return null;
    if (e && e[fach] === K.heute(S)) return null;
    const o = ctx.nearest(c, (ob) => ob.type === typ);
    return o ? { score: 82, target: o.id, fach } : null;
  }
  const actions = {
    [UNTERRICHT]: {
      band: 'routine', stages: ['kind', 'teen', 'erwachsen'], cooldown: 6,
      plan: stunde,
      run(S, c, plan) {
        const o = K.findObj(S, plan.target);
        if (!o || locOf(o) !== SCHULE || !PS.Sim.use(S, c, o)) return false;
        kd(c)[plan.fach] = K.heute(S);
        return true;
      },
    },
  };
  function klingeln(S) {
    const t = K.findObj(S, 'kita:kreidetafel');
    const baenke = S.objects.filter((o) => o.type === BANK && locOf(o) === SCHULE);
    for (const c of S.chars) {
      if (locOf(c) !== SCHULE || c.mode === 'travel' || c.mode === 'held' || c.mode === 'carried') continue;
      if (unterrichtet(c) && t) PS.Sim.Cmd.use(S, c, t);
      if (lernt(c)) for (const bank of baenke) if (PS.Sim.use(S, c, bank)) break;
    }
  }
  K.klingeln = klingeln;
  const W = 480, F = 190, O = 107, L = 28, R = 326;
  const at = (id, type, x, level) => ({ id: 'kita:' + id, type, loc: SCHULE, level: level || 0, x });
  const placements = [
    at('schulglocke', T.glocke, 12), at('schulhaken', T.garderobe, 33),
    at('kreidetafel', BRETT, 118), at('bank1', BANK, 181), at('bank2', BANK, 229), at('bank3', BANK, 277),
    at('lichtklasse', T.lampe, 223), at('lichtflur', T.lampe, 46),
    at('huepfen', HOF, 341), at('schulklettern', T.kletter, 402), at('schullaterne', T.laterne, 453),
    at('schulwaschen', T.waschrinne, 39, 1), at('versuch', LABOR, 124, 1), at('kunst', T.maltisch, 172, 1),
    at('ausstellung', T.bilderwand, 170, 1), at('mathe', T.perlen, 214, 1), at('mensa', T.essenswagen, 243, 1),
    at('gymnastik', T.turnmatte, 277, 1), at('lichtlabor', T.lampe, 164, 1), at('lichtsport', T.lampe, 287, 1),
  ];
  const icon = { rows: ['..yyy..', '.yyyyy.', 'bbbbbbb', 'bwwbwwb', 'bwwbwwb', 'bbbdbbb', 'bbbdbbb'],
    pal: { y: C.orange, b: C.blue, d: C.brown, w: C.white } };
  const room = (id, level, x0, x1) => ({ id: 'kita:' + id, level, x0, x1, y0: level ? 37 : 114, y1: level ? O : F });
  const landing = (x, y) => x >= L && x <= R && y < O + 5
    ? { level: 1, x: U.clamp(x, L + 5, R - 5) } : { level: 0, x: U.clamp(x, 6, W - 6) };
  const locations = [{
    id: SCHULE, icon, order: 44.5, group: null, width: W, fitW: 352, focusX: 182, focusOnSelect: true,
    levels: [{ floorY: F, ceilY: 114, walk: [6, W - 6] }, { floorY: O, ceilY: 37, walk: [L + 5, R - 5] }],
    stairs: [{ id: 'kita:treppe', a: { level: 0, x: 69 }, b: { level: 1, x: 110 }, len: 93 }],
    rooms: [room('flur', 0, 31, 112), room('klasse', 0, 115, 323), room('atelier', 1, 31, 237), room('sport', 1, 240, 323)],
    entry: { level: 0, x: 16 }, hotspots: [], outdoor: true, sky: true,
    isOutdoor(x, y) { return x < L || x > R || y < 28; },
    landing, tapTarget(x, y) { return y >= (x < L || x > R ? 122 : 33) && y <= F + 6 ? landing(x, y) : null; },
    dropRange(level, w) { return level ? [L + 4, R - 4 - w] : [0, W - w]; },
    ground() { return F; }, roofLine(x) { return x >= L && x <= R ? 28 : null; },
    backdropSprite: 'ort.kita:schule', ambient: 'kita:hof',
    backdrop(A) {
      A.R(0, F, W, 26, C.grass); A.R(L, 29, R - L, F - 29, '#ffefce');
      A.R(L - 4, 28, R - L + 8, 8, C.blue); A.R(L, O, R - L, 7, C.wood);
      A.R(L, F, R - L, 6, C.wood);
      for (let i = 0; i < 16; i++) A.R(68 + i * 2.5, F - 5 - i * 5, 6, 5, C.woodDark);
    },
  }];
  PS.Packs.addTo('kita', {
    types, poses, actions, placements, locations,
    loaded(S) {
      // Das feste Theater markiert das eingerichtete Obergeschoss. Später verschobene
      // oder eingelagerte Spielsachen werden so nicht bei jedem Laden neu angelegt.
      if (!K.findObj(S, 'kita:theater')) for (const p of K.spielraeume) {
        if (!K.findObj(S, p.id)) PS.World.addObject(S, p);
      }
      // Vor Version 2 enthielt ein Spiel mit Kita noch keine Schulmöbel. Die fest montierte
      // Schulglocke bleibt beim Umräumen erhalten und kennzeichnet bereits eingerichtete Schulen.
      if (K.findObj(S, 'kita:schulglocke')) return;
      for (const p of placements) if (!K.findObj(S, p.id)) PS.World.addObject(S, p);
      // Auch bei einem vormittags gespeicherten alten Spiel darf die Lehrkraft heute noch ankommen.
      // ankommen() überspringt alle schon anwesenden Gäste.
      if (K.offen(S) && !K.dat(S).leute.lehrkraft) K.dat(S).offen = -1;
    },
  });
})(globalThis.PS = globalThis.PS || {});
