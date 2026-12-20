// Testort für die Tests der Spur D (test/core/orte, reisen, himmel, theme). Kein Spiel-Inhalt, wird nie gebaut.
// Laden: H.game({ extra: ['test/fixtures/testort.js'] }). Pack 'testort' mit drei Orten:
//   'testort'         Hauptort draußen, eine Ebene (420 px), Hotspot 'testort:bank', Leiter (Portal) zum Turm
//   'testort:turm'    Unterort (group 'testort'): drei Ebenen, zwei Treppen, eigenes night, kein Himmel;
//                     Luke zurück ohne arriveAt (Ankunft am Gegen-Portal, der Leiter)
//   'testort:keller'  Unterort ohne Portal: nur über den Eingang seines Hauptorts erreichbar (Rückfall)
// Typen: 'testort:leiter' (portal → turm, arriveAt Luke), 'testort:luke' (portal → testort),
//        'testort:auto' (seats, portal.pick), 'testort:tor' (Kurzform use.travel → zuhause).
// Objekte legt PS.Testort.place(S) an (Platzierungen stehen auch in der Definition; setzt Spur A sie später
// selbst, legt place nur Fehlendes an).
(function (PS) {
  'use strict';
  const C = PS.C;
  const box = (x, y, w, h, col) => PS.Art.box(x, y, w, h, col);
  const state = () => ({ on: false, t: 0, open: 0, wiggle: 0, v: 0 });

  const types = {
    'testort:leiter': {
      w: 12, h: 30, movable: false, tap: 'wiggle', portal: { to: 'testort:turm', arriveAt: 'testort:luke1', dur: 0.8 },
      draw(x, y, w, h) { box(x, y, w, h, C.wood); },
    },
    'testort:luke': {
      w: 14, h: 6, movable: false, tap: 'wiggle', portal: { to: 'testort' },
      draw(x, y, w, h) { box(x, y, w, h, C.woodDark); },
    },
    'testort:auto': {
      w: 40, h: 20, movable: false, tap: 'wiggle', portal: { pick: true }, seats: [{ dx: 12, dy: -6 }, { dx: 26, dy: -6 }],
      draw(x, y, w, h) { box(x, y + 4, w, h - 4, C.red); box(x + 8, y, w - 16, 8, C.glass); },
    },
    'testort:tor': {
      w: 10, h: 24, movable: false, tap: 'wiggle', use: { travel: 'zuhause', slots: [5], dur: 1, pose: 'idle' },
      draw(x, y, w, h) { box(x, y, w, h, C.green); },
    },
  };

  const icon = (c) => ({ rows: ['.......', '.xxxxx.', '.x...x.', '.x...x.', '.x...x.', '.xxxxx.', '.......'], pal: { x: c } });

  const locations = [
    {
      id: 'testort', order: 20, icon: icon(C.green), width: 420, fitW: 320,
      levels: [{ floorY: 190, ceilY: null, walk: [6, 414] }],
      entry: { level: 0, x: 8 }, outdoor: true, sky: true,
      hotspots: [{ id: 'testort:bank', level: 0, x0: 200, x1: 230, tags: ['bank'] }],
      backdrop(A, S, view) { A.R(view.camX, 190, view.viewW, 26, PS.Theme.get('gras', C.grass)); },
    },
    {
      id: 'testort:turm', group: 'testort', order: 21, icon: icon(C.blue), width: 300, fitW: 300,
      levels: [
        { floorY: 190, ceilY: 140, walk: [10, 290] },
        { floorY: 130, ceilY: 80, walk: [10, 290] },
        { floorY: 70, ceilY: 20, walk: [40, 200] },
      ],
      stairs: [
        { id: 'testort:t1', a: { level: 0, x: 250 }, b: { level: 1, x: 280 }, len: 70 },
        { id: 'testort:t2', a: { level: 1, x: 60 }, b: { level: 2, x: 90 }, len: 70 },
      ],
      rooms: [{ id: 'testort:stube', level: 1, x0: 10, x1: 290 }],
      entry: { level: 0, x: 20 }, outdoor: false, sky: false,
      backdrop(A, S, view) { A.R(view.camX, 0, view.viewW, 216, C.slab); },
      night(A, S, view, dark) { A.g().globalAlpha = dark * 0.3; A.R(0, 0, 300, 216, '#141838'); },
    },
    {
      id: 'testort:keller', group: 'testort', order: 22, icon: icon(C.brown), width: 200,
      levels: [{ floorY: 180, ceilY: 120, walk: [10, 190] }],
      entry: { level: 0, x: 15 }, outdoor: false, sky: false,
    },
  ];

  const placements = [
    { id: 'testort:leiter1', type: 'testort:leiter', loc: 'testort', level: 0, x: 300 },
    { id: 'testort:luke1', type: 'testort:luke', loc: 'testort:turm', level: 0, x: 100 },
  ];

  PS.Packs.register({ id: 'testort', version: 1, coreApi: 1, title: 'Testort', types, locations, placements });

  PS.Testort = {
    // Objekte des Testorts anlegen (nur fehlende); auto: true legt das Auto in den Garten von zuhause
    place(S, opts) {
      const list = placements.concat(opts && opts.auto ? [{ id: 'testort:auto1', type: 'testort:auto', loc: 'zuhause', level: 0, x: 440 }] : [])
        .concat(opts && opts.tor ? [{ id: 'testort:tor1', type: 'testort:tor', loc: 'testort', level: 0, x: 120 }] : []);
      for (const p of list) {
        if (S.objects.some((o) => o.id === p.id)) continue;
        S.objects.push({ id: p.id, type: p.type, loc: p.loc, level: p.level, x: p.x, state: state(), ext: {} });
      }
      return S;
    },
  };
})(globalThis.PS = globalThis.PS || {});
