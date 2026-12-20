// Ein Familienkoffer pro Spiel. Die drei Reisesachen sind Leihstücke, keine Kopien
// gekaufter Möbel. Was bereits ausgepackt ist, lässt sich wieder einpacken.
(function (PS) {
  'use strict';
  const ID = 'reisekoffer', n = key => ID + ':' + key, KOFFER = n('tasche');
  const AIR = 'freizeitorte:flughafen', GATE = AIR + '-flugzeug';
  const farben = ['#ec7190', '#4885cf', '#27abac'];
  const umriss = '#473349';
  const symbol = (rows, extra) => ({ rows, pal: Object.assign({ b: umriss, w: '#fff8da', r: '#ef685d', y: '#ffcb47', t: '#4ab9bc' }, extra) });
  const tasche = i => symbol(['..bbb..','..b.b..','bbbbbbb','bwwwftb','bffyffb','bfffffb','.b...b.'], { f: farben[i] });
  const dinge = [
    { key: 'baer', name: 'BÄR', bild: symbol(['bb...bb','baaaaab','baaaaab','bwbwbwb','.bbybb.','bawwwab','.bb.bb.'], { a: '#c98249' }) },
    { key: 'ball', name: 'BALL', bild: symbol(['..bbb..','.brwwb.','brrwwwb','byyyrrb','btttyyb','.btttb.','..bbb..']) },
    { key: 'buch', name: 'BUCH', bild: symbol(['.......','bbb.bbb','bwwbwwb','bywbwrb','bwwbwwb','bttbttb','...b...']) },
  ];
  const kennt = a => dinge.some(t => t.key === a);
  const ref = t => n(t.key);
  const zuhause = (S, loc) => PS.Haushalt.istEigen(S, loc);
  const familie = (S, c) => !!c && S.chars.includes(c) && PS.Regie.isFamily(c, S);
  function sanitize(d) {
    d = d && typeof d === 'object' ? d : {};
    return {
      farbe: [0, 1, 2].includes(d.farbe) ? d.farbe : 0,
      inhalt: Array.isArray(d.inhalt) ? [...new Set(d.inhalt.filter(kennt))] : [],
      person: typeof d.person === 'string' ? d.person.slice(0, 120) : '',
      ziel: typeof d.ziel === 'string' ? d.ziel.slice(0, 100) : '',
      abgeholt: d.abgeholt === true,
    };
  }
  const daten = S => S.ext[ID] || (S.ext[ID] = sanitize());
  function vorOrt(S, loc) {
    const da = c => familie(S, c) && PS.Life.locOf(c) === loc && c.mode !== 'travel';
    return S.chars.find(c => da(c) && c.id === S.selectedId) || S.chars.find(da);
  }
  function spielzeug(S, t) { return S.objects.find(o => o.type === ref(t)); }
  function packen(S, c, t) {
    if (!familie(S, c) || c.mode === 'travel') return false;
    const d = daten(S), i = d.inhalt.indexOf(t.key), loc = PS.Life.locOf(c);
    const daheim = zuhause(S, loc), o = spielzeug(S, t);
    if (o) {
      if (o.held || PS.Kiste._inUse(S, o) || (!daheim && o.loc !== loc)) return false;
      if (!PS.World.removeObject(S, o.id, n('einpacken'))) return false;
      if (i < 0) d.inhalt.push(t.key);
    } else if (daheim || loc === AIR) {
      if (i < 0) d.inhalt.push(t.key);
      else d.inhalt.splice(i, 1);
    } else {
      if (i < 0 || !d.abgeholt || ![d.ziel, 'strand'].includes(loc)) return false;
      const L = PS.Loc.get(loc), x = Math.round(c.x + (c.dir < 0 ? -16 : 7));
      const obj = PS.World.addObject(S, { type: ref(t), loc, level: c.level, x: L.clampX(c.level, x), reason: n('auspacken') });
      if (!obj) return false;
      d.inhalt.splice(i, 1);
      PS.Sim.puff(S, loc, 'sparkle', obj.x + 5, L.floorY(c.level) - 8, 6);
      PS.Sim.sfx('pop', { at: obj });
      return true;
    }
    if (daheim || loc === AIR) { d.person = c.id; d.abgeholt = false; d.ziel = ''; }
    PS.Sim.sfx('tap', { at: c });
    return true;
  }
  function checkin(S, c) {
    const d = daten(S);
    if (!d.inhalt.length || d.person !== c.id) return;
    const f = PS.Packs.api('freizeitorte');
    if (f && f.gepaeck) f.gepaeck(S, c, d.farbe);
  }
  function kacheln(S, c, weiter) {
    const d = daten(S), ort = c && PS.Life.locOf(c);
    const packt = ort === AIR || zuhause(S, ort);
    const hier = () => c && PS.Life.locOf(c) === ort && c.mode !== 'travel' && PS.UI.loc() === ort;
    const items = [];
    if (packt) items.push({
      id: n('farbe'), stay: true,
      draw(A, x, y, w, h) {
        A.reiseKachel(x, y, w, h, tasche(d.farbe), 'FARBE');
        farben.forEach((f, i) => { A.R(x + 13 + 8*i, y + 28, 6, 3, f); if (d.farbe === i) A.R(x + 13 + 8*i, y + 31, 6, 1, umriss); });
      },
      tap(st) {
        if (!hier() || !familie(st, c)) return false;
        d.farbe = (d.farbe + 1) % farben.length;
        d.person = c.id;
        if (ort === AIR) checkin(st, c);
        return true;
      },
    });
    for (const t of dinge) {
      const drin = () => d.inhalt.includes(t.key);
      const da = () => spielzeug(S, t);
      items.push({
        id: ref(t), stay: packt,
        dim: () => !packt && !drin() && !da(),
        draw(A, x, y, w, h) {
          if (drin()) A.R(x+2, y+2, w-4, h-4, '#cff3d9');
          A.reiseKachel(x, y, w, h, t.bild, t.name);
          if (drin()) A.uiIcon('check', x+w-11, y+3);
          else if (da()) A.uiIcon('house', x+w-11, y+3);
        },
        tap(st) {
          if (!hier() || !packen(st, c, t)) return false;
          if (ort === AIR) checkin(st, c);
          return true;
        },
      });
    }
    items.push({ id: n('fertig'), draw(A,x,y,w,h) { A.reiseKachel(x,y,w,h,'check','FERTIG'); },
      tap(st) { return weiter ? weiter(st) : true; } });
    return { icon: KOFFER, items };
  }
  function oeffnen(S, c, weiter) {
    if (!familie(S, c) || c.mode === 'travel') return false;
    const loc = PS.Life.locOf(c), d = daten(S);
    if (PS.UI.loc() !== loc || (!zuhause(S, loc) && loc !== AIR && (!d.abgeholt || ![d.ziel,'strand'].includes(loc)))) return false;
    return PS.UI.panel.open({ id: n('packen'), pack: ID, rows: 1, tabs: [kacheln(S, c, weiter)] });
  }
  function kartenReiter(S) {
    if (!PS.Packs.has('freizeitorte')) return null;
    const loc = PS.UI.loc(), c = vorOrt(S, loc);
    if (!c) return null;
    const d = daten(S);
    if (!zuhause(S, loc) && loc !== AIR && !(d.abgeholt && [d.ziel, 'strand'].includes(loc))) return null;
    return kacheln(S, c);
  }
  function dabei(S, loc, ids) {
    const d = daten(S);
    return !!(d.inhalt.length && d.ziel === loc && ids.includes(d.person));
  }
  const types = {};
  for (const t of dinge) {
    types[ref(t)] = {
      w: 10, h: 10, layer: PS.LAYER.SMALL, movable: true, place: 'beides', kiste: false,
      tags: ['spielzeug', 'reisegepaeck'],
      draw(x,y,w,h,s) {
        const dy = s.wiggle > 0 ? -Math.round(3*Math.abs(Math.sin(s.wiggle*9))) : 0;
        PS.Art.R(x + 1, y + h - 1, 8, 1, '#a78e86');
        PS.Art.bigIcon(t.bild, x + 1, y + 2 + dy, 1);
      },
      tap(S,o) {
        o.state.wiggle = 1;
        PS.Sim.sfx('toys', { at:o });
        PS.Sim.puff(S, o.loc, t.key === 'baer' ? 'heart' : 'star', o.x+5, PS.Loc.of(o).floorY(o.level)-8, 4);
      },
      use: { ads: { fun: 9 }, pose: 'play', dur: 6, slots: [-3,13], sfx: 'toys' },
    };
  }
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Reisekoffer', canDisable: true, optional: ['freizeitorte'],
    icons: { [KOFFER]: tasche(1) }, types, save: { sanitize },
    on: {
      locationEnter({ S, e, to, via }) {
        if (!familie(S,e)) return;
        if (to === AIR) checkin(S, e);
        const d = daten(S);
        if (via === GATE && d.person === e.id) { d.ziel = to; d.abgeholt = false; }
      },
      'freizeitorte:abgeholt'({ S, c, farbe, loc, ids }) {
        const d = daten(S);
        if (!dabei(S, loc, ids) || !familie(S,c)) return;
        d.farbe = farbe; d.abgeholt = true;
        if (PS.UI.loc() === loc && !PS.UI.panel.isOpen()) oeffnen(S, c);
      },
    },
    api: { icon: KOFFER, flughafen: AIR, oeffnen, dabei, kartenReiter, inhalt: S => sanitize(daten(S)) },
  });
})(globalThis.PS = globalThis.PS || {});
