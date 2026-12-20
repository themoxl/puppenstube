// Hobbys als Teil der Lebensgeschichte: echte, beendete Spielhandlungen statt separater Klickzähler.
// Die bestehende Freizeitsimulation bleibt unverändert. Das Familienbuch zeigt die vier Hobbywege je Figur.
(function (PS) {
  'use strict';
  const ID = 'hobbygeschichte', N = (s) => ID + ':' + s, C = PS.C;
  const HOBBYS = [
    { id: 'reiten', titel: 'Reiten', packs: ['bauernhof', 'pferdehaltung'], ort: 'Ponyhof / eigener Stall' },
    { id: 'rodeln', titel: 'Rodeln', packs: ['ausflug', 'wetter'], ort: 'Winter am Hügel / im Garten' },
    { id: 'kunst', titel: 'Kunst', packs: ['freizeitorte', 'basteln'], ort: 'Atelier / Malen' },
    { id: 'buehne', titel: 'Musik & Bühne', packs: ['musik', 'buehne'], ort: 'Instrumente / Bühne' },
  ];
  const SCHWELLEN = [1, 4, 10, 20], MAX = 999, FIGUREN = 96;
  const lebt = (S) => PS.Haushalt.erweitert(S);
  const hobby = (id) => HOBBYS.find((h) => h.id === id);
  const gueltig = (key) => typeof key === 'string' && /^[\w~.:-]{1,60}$/u.test(key) && !['__proto__', 'constructor', 'prototype'].includes(key);
  const zahl = (n) => Math.min(MAX, Math.max(0, Math.floor(Number(n) || 0)));
  const stufe = (n) => SCHWELLEN.filter((s) => n >= s).length;
  const person = (S, c) => !!c && S.chars.includes(c) && PS.Life.stage(c) !== 'baby' && PS.Life.homeOf(c) != null;
  const verfuegbar = (h) => h.packs.some((id) => PS.Packs.has(id));
  const figuren = (S) => S.chars.filter((c) => person(S, c));
  function sanitize(raw) {
    const out = { figuren: {} }, d = raw && raw.figuren;
    if (!d || typeof d !== 'object' || Array.isArray(d)) return out;
    for (const id of Object.keys(d).filter(gueltig).slice(0, FIGUREN)) {
      const p = d[id];
      if (!p || typeof p !== 'object' || Array.isArray(p)) continue;
      const rec = {};
      for (const h of HOBBYS) if (zahl(p[h.id])) rec[h.id] = zahl(p[h.id]);
      if (Object.keys(rec).length) out.figuren[id] = rec;
    }
    return out;
  }
  function fortschritt(S, c, id) {
    const key = typeof c === 'string' ? c : c && c.id;
    const d = S && S.ext && S.ext[ID];
    const n = hobby(id) && gueltig(key) && d && d.figuren && d.figuren[key] ? zahl(d.figuren[key][id]) : 0;
    const l = stufe(n), weiter = SCHWELLEN[l] || SCHWELLEN[SCHWELLEN.length - 1];
    return { anzahl: n, stufe: l, naechste: weiter, fertig: l === SCHWELLEN.length };
  }
  function ueben(S, c, id) {
    if (!lebt(S) || !person(S, c) || !gueltig(c.id) || !hobby(id)) return;
    const ex = S.ext || (S.ext = {}), d = ex[ID] || (ex[ID] = { figuren: {} });
    const p = d.figuren || (d.figuren = {});
    if (!p[c.id]) {
      if (Object.keys(p).length >= FIGUREN) return;
      p[c.id] = {};
    }
    const vorher = zahl(p[c.id][id]);
    const nachher = Math.min(MAX, vorher + 1);
    p[c.id][id] = nachher;
    if (stufe(nachher) === stufe(vorher)) return;
    PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
    if (PS.Sim.isVisible(S, c.loc)) {
      PS.Sim.puff(S, c.loc, 'sparkle', c.x, c.y - 20, 6, { spread: 5, color: C.yellow });
      PS.Sim.sfx('sparkle', { at: c });
    }
    PS.emit('lebensabschnitt', { S, c, art: 'hobby', other: { hobby: id, titel: hobby(id).titel, stufe: stufe(nachher) } });
  }
  function schnee(S) {
    if (!S) return false;
    if (PS.Cal.season(S) === 'winter') return true;
    const w = PS.Packs.api('wetter');
    return !!(w && w.schneedecke && w.schneedecke(S) > 0.6);
  }
  function objektEnde(e) {
    const { S, c, o, interrupted, t } = e;
    if (!lebt(S) || !c || !o || interrupted || !Number.isFinite(t) || t < 2) return;
    // Der Ponyhof wechselt Pflege / Futter / Flechten / Reiten durch. Nur die Reitrunde zählt.
    if (o.type === 'bauernhof:pony' && o.state.akt === 3 && t >= 6) ueben(S, c, 'reiten');
    else if (o.type === 'wetter:schlitten' && schnee(S) && t >= 5) ueben(S, c, 'rodeln');
    else if (['freizeitorte:atelier-staffelei', 'freizeitorte:atelier-toepfern'].includes(o.type)) ueben(S, c, 'kunst');
    else {
      const musik = PS.Packs.api('musik');
      if (musik && musik.istInstrument && musik.istInstrument(o)) ueben(S, c, 'buehne');
    }
  }
  function kachel(c, hs) {
    return {
      id: N('figur-' + c.id),
      draw(A, x, y, w, h) {
        const S = PS.state, f = PS.Sim.findChar(S, c.id);
        if (!f || !lebt(S)) return;
        if (PS.Spielauswahl && PS.Spielauswahl.koepfe) PS.Spielauswahl.koepfe([f], x + 1, y + h - 5, 18);
        for (let i = 0; i < hs.length; i++) {
          const ry = y + 3 + i * 9, p = fortschritt(S, f, hs[i].id);
          A.icon(N(hs[i].id), x + 20, ry);
          for (let j = 0; j < SCHWELLEN.length; j++) A.R(x + 28 + j * 4, ry + 2, 3, 4, p.stufe > j ? C.yellow : C.grey);
        }
      },
      tap(S) {
        const f = PS.Sim.findChar(S, c.id);
        if (!f || !lebt(S)) return false;
        PS.Sim.Cmd.select(S, f);
        PS.Sim.sfx('tap');
        return true;
      },
    };
  }
  function familienbuchReiter(S) {
    if (!lebt(S)) return null;
    const hs = HOBBYS.filter(verfuegbar);
    if (!hs.length) return null;
    return { icon: N('hobby'), order: 70, items: figuren(S).slice(0, 24).map((c) => kachel(c, hs)) };
  }
  function uebersicht(S) {
    if (!lebt(S)) return 'Hobbys und Meilensteine gehören zur Lebensgeschichte.';
    const f = figuren(S), c = f.find((a) => a.id === S.selectedId) || f[0];
    if (!c) return 'Zuerst eine Figur auswählen.';
    const hs = HOBBYS.filter(verfuegbar);
    if (!hs.length) return 'Aktiviere einen Freizeitinhalt für Hobbys.';
    return (c.name || c.id) + ': ' + hs.map((h) => {
      const p = fortschritt(S, c, h.id);
      return h.titel + ' (' + p.stufe + '/4, ' + p.anzahl + ' Übungen; ' + (p.fertig ? 'alle Meilensteine' : 'nächstes Ziel ' + p.naechste) + ') – ' + h.ort;
    }).join('; ');
  }
  const ic = (rows, col) => ({ rows, pal: { k: col } });
  PS.Packs.register({
    id: ID, title: 'Hobbys & Meilensteine', version: 1, coreApi: 2, canDisable: true,
    optional: ['bauernhof', 'ausflug', 'wetter', 'freizeitorte', 'basteln', 'musik', 'buehne', 'familien-editor', 'pferdehaltung'],
    icons: {
      [N('hobby')]: ic(['...k...', '...k...', '..kkk..', 'kkkkkkk', '.kkkkk.', '..k.k..', '.k...k.'], C.yellow),
      [N('reiten')]: ic(['....k.k', '....kkk', 'kkkkkkk', '.kkkkk.', '.k...k.', '.k...k.', '.k...k.'], C.woodDark),
      [N('rodeln')]: ic(['.......', '.kkkk..', '..k.k..', '..k.k..', 'k.kkkk.', '.kkkkk.', '.......'], C.blue),
      [N('kunst')]: ic(['...kkk.', '..kk.kk', '.kk.kkk', '.kkkk..', '..kk...', '.kk....', 'kk.....'], C.orange),
      [N('buehne')]: ic(['...kkkk', '...k..k', '...k..k', '...k..k', '.kkk.kk', 'kkkkkkk', '.kk.kk.'], C.purple || C.ink),
    },
    on: {
      objectUseEnd: objektEnde,
      'pferdehaltung:geritten'(e) { if (e && e.c) ueben(e.S, e.c, 'reiten'); },
      'ausflug:gerodelt'(e) { if (e && schnee(e.S)) ueben(e.S, e.c, 'rodeln'); },
      'basteln:bildFertig'(e) { if (e && e.c) ueben(e.S, e.c, 'kunst'); },
      'buehne:vorstellung'(e) { if (e && e.art === 'ende') ueben(e.S, e.c, 'buehne'); },
    },
    save: { sanitize },
    ui: { parentMenu: [{ id: N('uebersicht'), label: 'Hobbys & Meilensteine ansehen', order: 71, run: uebersicht }] },
    api: { fortschritt, familienbuchReiter, uebersicht,
      hobbys: () => HOBBYS.map((h) => ({ id: h.id, titel: h.titel, ort: h.ort, verfuegbar: verfuegbar(h) })) },
  });
})(globalThis.PS = globalThis.PS || {});
