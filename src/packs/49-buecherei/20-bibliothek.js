// Pack „Bücherei & Museum“, Teil 3: Lesesaal und Bücher für zu Hause (02 §4.2/§4.3/§4.8).
// Animationen hängen an S.time und kurzen Laufzeitfeldern (_bildAb, _hopAb, _stempelAb …), nie am Zufall.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'buecherei', ORT = 'buecherei';
  const API = (PS.Packs.def(ID) || {}).api || {};
  const TYP = API.TYP, POSE = API.POSE, SND = API.SND;
  const N = (k) => ID + ':' + k;
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const JUNG = ['kleinkind', 'kind', 'teen'];
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const puff = (S, o, kind, x, y, n, opts) => API.puffAn(S, o, kind, x, y, n, opts);
  const nachts = (S) => PS.Cal.daylight(S) < 0.4;
  const seit = (S, v) => (typeof v === 'number' ? S.time - v : 99);

  // Farben (einmal gemischt)
  const HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_H = C.woodLight, RUECK = U.mix(C.woodDark, C.ink, 0.3);
  const SESSEL = '#c95f6a', SESSEL_D = U.mix('#c95f6a', C.ink, 0.3), SESSEL_H = U.mix('#c95f6a', C.white, 0.35);
  const TEPPICH = '#8fb4e3', TEPPICH_D = U.mix('#8fb4e3', C.ink, 0.25), TEPPICH_H = U.mix('#8fb4e3', C.white, 0.4);
  const VORHANG = C.red, VORHANG_D = U.mix(C.red, C.ink, 0.3), BUEHNE_IN = '#5a4a7a', GOLD = '#e8c25a';
  const IGEL = C.brown, IGEL_D = U.mix(C.brown, C.ink, 0.35), GESICHT = '#e8c9a0';
  const HASE = '#f2ece4', HASE_D = U.mix('#f2ece4', C.ink, 0.2);
  const MESSING = '#d9b25a', MESSING_D = U.mix('#d9b25a', C.ink, 0.3), SCHIRM = '#5fae7c', SCHIRM_H = U.mix('#5fae7c', C.white, 0.35);
  const LAMPE_AN = '#fff3b0', TUER = '#b9784a', TUER_D = U.mix('#b9784a', C.ink, 0.3), HIMMEL = '#c9ecff';
  const PAPIER = C.white, BUCH_ROT = C.red, SONNE = C.yellow;
  const KISSEN = [C.pink, C.blue, C.yellow, C.green, C.purple];
  const KISSEN_H = KISSEN.map((k) => U.mix(k, C.white, 0.4)), KISSEN_D = KISSEN.map((k) => U.mix(k, C.ink, 0.3));
  const BUCH_FARBEN = [C.red, C.yellow, C.blue, C.green, C.pink, C.purple, C.orange, C.teal];
  // Buchrücken je Brett: [Breite, Höhe, Farbe]
  const BRETTER = [
    [[3, 8, 0], [2, 7, 1], [3, 8, 2], [2, 6, 3], [4, 8, 4], [3, 7, 5], [3, 8, 6]],
    [[2, 7, 7], [3, 8, 0], [3, 6, 1], [2, 8, 2], [4, 7, 3], [3, 8, 5], [2, 7, 4]],
    [[4, 8, 6], [2, 7, 2], [3, 8, 4], [3, 7, 7], [2, 8, 0], [3, 6, 1], [3, 8, 3]],
  ];

  // Wer sitzt in der Nähe und hört zu? (Kissen, Teppich)
  function zuhoerer(S, o) {
    const out = [], list = S.chars, wo = o.loc || PS.Loc.home;
    for (const c of list) {
      if (c.mode !== 'use' || !c.use || (c.loc || PS.Loc.home) !== wo || Math.abs(c.x - o.x) > 120) continue;
      const x = PS.Sim.findObj(S, c.use.objId);
      if (x && (x.type === TYP.kissen || x.type === TYP.teppich)) out.push(c);
    }
    return out;
  }
  function jungeHier(S, o) {
    const wo = o.loc || PS.Loc.home;
    for (const c of S.chars) {
      const st = PS.Life.stage(c);
      if ((st === 'kind' || st === 'kleinkind') && (c.loc || PS.Loc.home) === wo && Math.abs(c.x - o.x) < 200) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // Bilderbuchregal 30×34: drei Bretter voller bunter Buchrücken. Antippen: ein Buch hüpft heraus, Bilderblase.
  function drawRegal(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    box(x, y, w, h, HOLZ);
    R(x + 1, y + 1, w - 2, 1, HOLZ_H);
    R(x + 2, y + 2, w - 4, h - 4, RUECK);
    const aktiv = seit(S, s._bildAb) < API.BILD_DAUER || (S.chars && API.nutzer(S, o));
    const raus = aktiv ? ((s._bild | 0) * 5) % 21 : -1;
    for (let r = 0; r < 3; r++) {
      const by = y + 2 + r * 10, row = BRETTER[r];
      let bx = x + 3;
      for (let i = 0; i < row.length; i++) {
        const b = row[i], hop = r * 7 + i === raus ? 2 : 0;
        R(bx - (hop ? 1 : 0), by + 9 - b[1] - hop, b[0], b[1], BUCH_FARBEN[b[2]]);
        if (hop) R(bx, by + 9 - b[1] - hop, 1, b[1], PAPIER);
        bx += b[0];
      }
      R(x + 2, by + 9, w - 4, 1, HOLZ_H);
    }
  }

  // Kissenberg 34×12: fünf bunte Kissen. Antippen: sie hüpfen.
  const KISSEN_POS = [[0, 5, 13, 7], [11, 6, 12, 6], [21, 5, 13, 7], [5, 1, 12, 6], [17, 0, 12, 6]];
  function drawKissen(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const a = seit(S, s._hopAb), hopp = a < 1.2 ? 1.2 - a : 0;
    for (let i = 0; i < 5; i++) {
      const k = KISSEN_POS[i];
      const dy = hopp > 0 ? -Math.round(Math.abs(Math.sin(a * 9 + i)) * 2 * hopp) : 0;
      box(x + k[0], y + k[1] + dy, k[2], k[3], KISSEN[i]);
      R(x + k[0] + 1, y + k[1] + dy + 1, k[2] - 2, 1, KISSEN_H[i]);
      P(x + k[0] + (k[2] >> 1), y + k[1] + dy + (k[3] >> 1), KISSEN_D[i]);
    }
  }

  // Vorlesesessel 20×20: rotes Polster, Holzfüße, ein Buch auf der Lehne (klappt beim Antippen auf)
  function drawSessel(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    R(x + 2, y + 18, 2, 2, HOLZ_D); R(x + 16, y + 18, 2, 2, HOLZ_D);
    box(x + 3, y, 14, 12, SESSEL); R(x + 4, y + 1, 12, 1, SESSEL_H);
    P(x + 7, y + 4, SESSEL_D); P(x + 12, y + 4, SESSEL_D); P(x + 10, y + 7, SESSEL_D);
    box(x + 2, y + 11, 16, 7, SESSEL); R(x + 3, y + 12, 14, 1, SESSEL_H);
    box(x, y + 7, 4, 11, SESSEL_D); box(x + 16, y + 7, 4, 11, SESSEL_D);
    if (S.chars && API.nutzer(S, o)) return;                       // das Buch hat jetzt die Vorleserin
    if (seit(S, s._klappAb) < 1) { R(x + 14, y + 4, 8, 2, PAPIER); P(x + 18, y + 4, BUCH_ROT); P(x + 16, y + 5, C.blue); }
    else { R(x + 16, y + 5, 4, 2, BUCH_ROT); P(x + 17, y + 5, SONNE); }
  }

  // Erzählteppich 40×3: ovaler Teppich mit Sternen
  function drawTeppich(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const glanz = seit(S, s._ab) < 1.6, k = Math.floor(S.time * 3) % 2;
    R(x + 3, y, w - 6, 1, TEPPICH); R(x, y + 1, w, 2, TEPPICH); R(x + 1, y + 2, w - 2, 1, TEPPICH_D);
    R(x + 4, y, w - 8, 1, TEPPICH_H);
    for (let i = 0; i < 6; i++) P(x + 4 + i * 6, y + 1, glanz && (i + k) % 2 ? C.white : SONNE);
  }

  // Puppenbühne 30×32: rote Pfosten, gestreifte Blende, Vorhang; offen tanzen Igel und Hase
  function drawBuehne(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const spieler = S.chars ? API.nutzer(S, o) : null;
    const offen = s.open > 0 || !!spieler;
    box(x + 1, y + 20, 28, 12, HOLZ); R(x + 2, y + 21, 26, 1, HOLZ_H); R(x + 12, y + 24, 6, 4, HOLZ_D);
    R(x + 4, y + 5, 22, 15, BUEHNE_IN);
    if (offen) {
      const t = S.time, bug = s.open > 0 && s.open < 0.8;           // zum Schluss verbeugen
      const d1 = bug ? 2 : Math.round(Math.sin(t * 6) * 1.5), d2 = bug ? 2 : Math.round(Math.sin(t * 6 + 2) * 1.5);
      // Igel (links)
      const ix = x + 7, iy = y + 12 + d1;
      R(ix, iy, 7, 6, IGEL); P(ix + 1, iy, IGEL_D); P(ix + 3, iy - 1, IGEL_D); P(ix + 5, iy, IGEL_D);
      R(ix + 6, iy + 2, 3, 3, GESICHT); P(ix + 8, iy + 3, C.ink); P(ix + 6, iy + 2, C.ink);
      // Hase (rechts)
      const hx = x + 18, hy = y + 13 + d2;
      R(hx, hy, 5, 5, HASE); R(hx + 1, hy - 4, 1, 4, HASE); R(hx + 3, hy - 4, 1, 4, HASE); P(hx + 3, hy - 3, C.pink);
      P(hx + 1, hy + 2, C.ink); P(hx + 3, hy + 2, C.ink); P(hx + 2, hy + 3, C.pink); P(hx + 4, hy + 4, HASE_D);
      R(x + 4, y + 5, 3, 15, VORHANG); R(x + 23, y + 5, 3, 15, VORHANG); P(x + 5, y + 8, VORHANG_D); P(x + 24, y + 8, VORHANG_D);
    } else {
      R(x + 4, y + 5, 11, 15, VORHANG); R(x + 15, y + 5, 11, 15, VORHANG);
      R(x + 7, y + 5, 1, 15, VORHANG_D); R(x + 11, y + 5, 1, 15, VORHANG_D); R(x + 18, y + 5, 1, 15, VORHANG_D); R(x + 22, y + 5, 1, 15, VORHANG_D);
      R(x + 15, y + 5, 1, 15, VORHANG_D);
    }
    R(x + 4, y + 19, 22, 1, HOLZ_D);
    box(x, y + 4, 4, 17, VORHANG); box(x + 26, y + 4, 4, 17, VORHANG);
    box(x, y, 30, 6, VORHANG);
    for (let i = 0; i < 7; i++) R(x + 2 + i * 4, y + 1, 2, 4, GOLD);
  }

  // Ausleihtheke 26×16: Holztresen, Stempel, Zettel (Herzchen-Stempel), Bücherstapel
  function drawTheke(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const a = seit(S, s._stempelAb), unten = a < 0.3 ? 2 : 0;
    box(x, y + 4, 26, 12, HOLZ); R(x + 1, y + 5, 24, 1, HOLZ_H);
    R(x + 8, y + 7, 1, 8, HOLZ_D); R(x + 17, y + 7, 1, 8, HOLZ_D);
    box(x - 1, y + 3, 28, 3, HOLZ_H);
    R(x + 11, y + 1, 7, 2, PAPIER);
    if (a < 3) { P(x + 13, y + 1, C.red); P(x + 15, y + 1, C.red); P(x + 14, y + 2, C.red); }
    R(x + 4, y + unten - 3, 2, 3, HOLZ_D); R(x + 3, y + unten - 4, 4, 1, C.red); R(x + 2, y + unten, 6, 2, C.greyDark);
    R(x + 20, y + 1, 5, 2, C.blue); R(x + 21, y - 1, 4, 2, C.green); P(x + 22, y, SONNE);
  }

  // Leselampe 10×30: Messingfuß, grüner Schirm, an: warm leuchtend
  function drawLampe(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x + 2, y + 28, 6, 2, MESSING_D); R(x + 3, y + 27, 4, 1, MESSING);
    R(x + 4, y + 6, 2, 21, MESSING);
    box(x, y, 10, 6, s.on ? LAMPE_AN : SCHIRM);
    R(x + 1, y + 1, 8, 1, s.on ? C.white : SCHIRM_H);
    if (s.on) R(x + 2, y + 6, 6, 1, LAMPE_AN);
  }

  // Tür 14×30 (Rundbogen, Bullauge): offen zeigt sie draußen Himmel und Wiese
  function drawTuer(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    R(x, y + 2, 14, 28, HOLZ_D); R(x + 2, y, 10, 2, HOLZ_D);
    if (s.open > 0) {
      R(x + 1, y + 3, 12, 20, HIMMEL); R(x + 3, y + 1, 8, 2, HIMMEL);
      R(x + 1, y + 23, 12, 7, A.theme('gras', C.grass));
      R(x + 1, y + 3, 3, 27, TUER); R(x + 3, y + 1, 1, 2, TUER);
      return;
    }
    R(x + 1, y + 3, 12, 27, TUER); R(x + 3, y + 1, 8, 2, TUER);
    R(x + 4, y + 9, 1, 20, TUER_D); R(x + 9, y + 9, 1, 20, TUER_D);
    R(x + 5, y + 4, 4, 3, PS.Cal.daylight(S) < 0.5 ? C.glassNight : C.glass); P(x + 5, y + 4, C.white);
    P(x + 11, y + 17, GOLD);
  }

  // Bücherkiste 16×12 (zu Hause): Holzkiste mit bunten Bilderbüchern
  function drawKiste(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const hop = seit(S, s._bildAb) < 0.5 ? 2 : 0;
    R(x + 2, y + 1, 2, 4, C.red); R(x + 4, y + 2 - hop, 3, 3 + hop, C.blue); R(x + 8, y + 1, 2, 4, C.yellow); R(x + 11, y + 2, 3, 3, C.green);
    box(x, y + 4, 16, 8, HOLZ); R(x + 1, y + 5, 14, 1, HOLZ_H);
    R(x + 5, y + 7, 6, 3, PAPIER); P(x + 7, y + 8, C.red); P(x + 9, y + 8, C.blue);
  }

  // Bilderbuch 8×5 (Ding): zugeklappt mit Stern; offen beim Antippen
  function drawBilderbuch(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    if (seit(S, s._bildAb) < 0.8) {
      R(x - 2, y + 2, 12, 3, BUCH_ROT); R(x - 1, y + 2, 4, 2, PAPIER); R(x + 5, y + 2, 4, 2, PAPIER); P(x + 4, y + 4, U.mix(C.red, C.ink, 0.3));
      return;
    }
    box(x, y + 1, 8, 4, BUCH_ROT); R(x + 1, y + 3, 6, 1, PAPIER); P(x + 4, y + 2, SONNE);
  }

  // Wegweiser 12×26 (Garten): Pfosten, Schild mit Buch und Pfeil
  function drawWegweiser(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x + 5, y + 8, 2, 18, HOLZ_D);
    box(x, y, 12, 9, HOLZ_H);
    R(x + 2, y + 2, 5, 4, BUCH_ROT); R(x + 3, y + 2, 1, 3, PAPIER); R(x + 5, y + 2, 1, 3, PAPIER);
    P(x + 8, y + 3, C.ink); P(x + 9, y + 4, C.ink); P(x + 8, y + 5, C.ink);
    if (s.open > 0) P(x + 10, y + 1, SONNE);
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5.4): sprite(o, S, night) → Frame-Name aus art/buecherei.json (Bestand im Kopf von
  // art-src/buecherei.mjs). Dieselben Bedingungen wie die draw-Funktionen oben; die bleiben bis H3 als Rückfall.
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');
  const BILD_N = 14;                      // regal.raus.<b>: b = s._bild (0…13, ein Bild je Bilderbuch)
  function spriteRegal(o, S) {
    const s = o.state;
    if (seit(S, s._bildAb) < API.BILD_DAUER || (S.chars && API.nutzer(S, o))) {
      return N('regal.raus.' + ((((s._bild | 0) % BILD_N) + BILD_N) % BILD_N));
    }
    return N('regal');
  }
  // Kissen hüpfen 1,2 s; die Bilder 0…3 zeigen den Sprung bei 0,12 + k·0,24 s, danach liegen sie still
  function spriteKissen(o, S) {
    const a = seit(S, o.state._hopAb), k = Math.floor(a / 0.24);
    return a >= 0 && k < 4 ? N('kissen.hopp.' + k) : N('kissen');
  }
  function spriteSessel(o, S) {
    if (S.chars && API.nutzer(S, o)) return N('sessel.leer');
    return seit(S, o.state._klappAb) < 1 ? N('sessel.klapp') : N('sessel');
  }
  function spriteTeppich(o, S) {
    return seit(S, o.state._ab) < 1.6 ? N('teppich.glanz.' + (Math.floor(S.time * 3) % 2)) : N('teppich');
  }
  function spriteBuehne(o, S) {
    const s = o.state, offen = s.open > 0 || !!(S.chars && API.nutzer(S, o));
    if (!offen) return N('buehne');
    if (s.open > 0 && s.open < 0.8) return N('buehne.verbeugen');
    return anim(N('buehne.offen'), S.time);
  }
  function spriteTheke(o, S) {
    const a = seit(S, o.state._stempelAb);
    return a < 0.3 ? N('theke.stempel') : a < 3 ? N('theke.herz') : N('theke');
  }
  const spriteLampe = (o) => (o.state.on ? N('lampe.an') : N('lampe.aus'));
  const spriteTuer = (o, S, night) => (o.state.open > 0 ? N('tuer.offen') : night ? N('tuer.zu.nacht') : N('tuer.zu'));
  const spriteKiste = (o, S) => (seit(S, o.state._bildAb) < 0.5 ? N('kiste.hopp') : N('kiste'));
  const spriteBilderbuch = (o, S) => (seit(S, o.state._bildAb) < 0.8 ? N('bilderbuch.offen') : N('bilderbuch'));
  const spriteWegweiser = (o) => (o.state.open > 0 ? N('wegweiser.offen') : N('wegweiser'));

  const tapBild = (S, o) => {
    API.zeigeBild(S, o, API.naechstesBuch(S));
    o.state.wiggle = Math.max(o.state.wiggle || 0, 0.4);
  };

  // Das Titelbild ist die Auswahl. Auch ohne Vorleser kann ein Kind die
  // Geschichte selbst starten. Mit Vorleser setzen sich freie Kinder dazu.
  function buchwahl(S, o) {
    const panel = PS.UI && PS.UI.panel;
    if (!panel || panel.isOpen()) return;
    const bilder = API.GESCHICHTEN.map((seiten, i) => ({
      id: N('geschichte_' + i),
      draw(a, x, y, w, h) {
        const links = x + Math.floor(w / 2) - 16, oben = y + Math.floor(h / 2) - 14;
        a.box(links, oben, 32, 28, [C.blue, C.pink, C.teal, C.orange][i]);
        a.R(links + 2, oben + 25, 29, 2, C.white);
        API.bild(a, links + 4, oben + 4, seiten[0], S.time);
      },
      tap() {
        if (!S.objects.includes(o)) return;
        o.state._folge = i;
        o.state._bildAb = S.time;
        sfx(SND.geschichte, { volume: 0.7 });
      },
    }));
    panel.open({ id: N('buchwahl'), pack: ID, tabs: [{ icon: N('buch'), items: bilder }] });
  }
  function zumVorlesen(S, o, leser) {
    if (o.loc !== ORT || PS.Regie && PS.Regie.active(S)) return;
    const kissen = S.objects.find(k => k.type === TYP.kissen && !k.held && k.loc === ORT && Math.abs(k.x - o.x) < 80);
    if (!kissen) return;
    for (const c of S.chars) {
      if (c === leser || c.loc !== ORT || c.mode !== 'idle' || c.cmdT > 0 || c.id === S.selectedId) continue;
      if (Math.abs(c.x - o.x) > 160 || !JUNG.includes(PS.Life.stage(c))) continue;
      PS.Sim.use(S, c, kissen);
    }
  }

  const types = {
    [TYP.regal]: {
      w: 30, h: 34, movable: true, layer: PS.LAYER.TALL, place: 'innen', skill: 'lernen',
      tags: ['buecher', 'bilderbuch', 'regal'], catalog: { group: 'spielen', order: 70, price: 6 },
      sprite: spriteRegal, draw: drawRegal,
      tap: tapBild,
      use: {
        need: 'fun', rate: 8, dur: 7, pose: POSE.lesen, slots: [15], stages: ALLE,
        appeal(S) { return nachts(S) ? 0.5 : 1; },
        start(S, c, o) { o.state._bild = API.naechstesBuch(S); },
      },
    },
    [TYP.kissen]: {
      w: 34, h: 12, movable: true, layer: PS.LAYER.FURN, place: 'innen', skill: 'lernen',
      tags: ['kissen', 'sitz', 'zuhoeren'], catalog: { group: 'spielen', order: 71, price: 5, hidden: true },
      sprite: spriteKissen, draw: drawKissen,
      tap(S, o, r) {
        o.state._hopAb = S.time;
        sfx('pop', { pitch: 0.7, volume: 0.6 });
        puff(S, o, U.chance(0.5) ? 'heart' : 'star', r.cx, r.y, 2, { spread: 10, vy: -16 });
      },
      use: {
        need: 'fun', rate: 9, dur: 9, pose: POSE.zuhoeren, slots: [7, 17, 27], sitY: 4, stages: JUNG, prefer: ['kind'],
        appeal(S, c, o) { return API.vorleserAktiv(S, o) ? 3 : nachts(S) ? 0.4 : 1; },
        rateMod(S, c, o) { return API.vorleserAktiv(S, o) ? 1.6 : 1; },
        end(S, c, o, interrupted) {
          if (!interrupted && API.vorleserAktiv(S, o)) PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID });
        },
      },
    },
    [TYP.sessel]: {
      w: 20, h: 20, movable: true, layer: PS.LAYER.FURN, place: 'innen',
      tags: ['sitz', 'sessel', 'vorlesen'], catalog: { group: 'spielen', order: 72, price: 6, hidden: true },
      sprite: spriteSessel, draw: drawSessel,
      tap(S, o, r) {
        o.state._klappAb = S.time;
        o.state.wiggle = 1;
        sfx(SND.seite);
        puff(S, o, N('seite'), r.x + 18, r.y + 4, 2, { spread: 3, vy: -20, life: 1 });
        if (!o.occ || !o.occ.some(Boolean)) buchwahl(S, o);
      },
      use: {
        need: 'fun', rate: 7, dur: 14, pose: POSE.vorlesen, slots: [10], sitY: 7, stages: ['teen', 'erwachsen', 'senior'],
        appeal(S, c, o) { return (jungeHier(S, o) ? 3 : 0.6) * (nachts(S) ? 0.4 : 1); },
        start(S, c, o) {
          if (seit(S, o.state._bildAb) >= 4 * API.SEITE) o.state._folge = API.naechsteGeschichte(S);
          delete o.state._bildAb;
          zumVorlesen(S, o, c);
          if (PS.Sim.isVisible(S, o.loc || PS.Loc.home)) sfx(SND.geschichte, { volume: 0.7 });
        },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          const hoerer = zuhoerer(S, o);
          for (const h of hoerer) {
            PS.Life.bump(S, c, h, 2);
            puff(S, o, 'heart', h.x, h.y - 20, 1, { vy: -14 });
          }
          PS.Feelings.cause(S, c, 'zufrieden', { staerke: hoerer.length ? 2 : 1, quelle: ID });
          const d = API.daten(S);
          d.vorgelesen = Math.min(1e6, d.vorgelesen + 1);
          PS.emit(N('vorgelesen'), { S, c, o, hoerer: hoerer.map((h) => h.id) });
        },
      },
    },
    [TYP.teppich]: {
      w: 40, h: 3, movable: true, layer: PS.LAYER.BACK, place: 'innen',
      tags: ['teppich', 'sitz', 'zuhoeren'], catalog: { group: 'deko', order: 73, price: 3, hidden: true },
      sprite: spriteTeppich, draw: drawTeppich,
      tap(S, o, r) {
        o.state._ab = S.time;
        sfx('sparkle', { volume: 0.7 });
        puff(S, o, 'sparkle', r.cx, r.y - 2, 5, { spread: 16 });
      },
      use: {
        need: 'fun', rate: 10, dur: 9, pose: POSE.zuhoeren, slots: [8, 20, 32], sitY: 1, stages: JUNG,
        appeal(S, c, o) { return API.vorleserAktiv(S, o) ? 3 : nachts(S) ? 0.4 : 0.8; },
        rateMod(S, c, o) { return API.vorleserAktiv(S, o) ? 1.5 : 1; },
      },
    },
    [TYP.buehne]: {
      w: 30, h: 32, movable: true, layer: PS.LAYER.TALL, place: 'innen',
      tags: ['puppen', 'theater', 'spielzeug'], catalog: { group: 'spielen', order: 74, price: 8, hidden: true },
      sprite: spriteBuehne, draw: drawBuehne,
      tap(S, o, r) {
        o.state.open = 2.5;
        sfx(SND.puppe);
        puff(S, o, 'heart', r.cx, r.y + 6, 2, { spread: 6, vy: -14 });
      },
      use: {
        need: 'fun', rate: 12, dur: 10, pose: POSE.puppenspiel, slots: [15], stages: ['kind', 'teen', 'erwachsen', 'senior'],
        appeal(S, c, o) { return jungeHier(S, o) ? 1.4 : 1; },
        sfx: SND.puppe,
        end(S, c, o, interrupted) { if (!interrupted) PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID }); },
      },
    },
    [TYP.theke]: {
      w: 26, h: 16, movable: true, layer: PS.LAYER.FURN, place: 'innen',
      tags: ['theke', 'buecher'],
      sprite: spriteTheke, draw: drawTheke,
      tap(S, o, r) {
        o.state._stempelAb = S.time;
        sfx(SND.stempel);
        puff(S, o, 'star', r.x + 14, r.y, 1, { vy: -14 });
      },
      use: {
        need: 'fun', rate: 4, dur: 3, pose: POSE.ausleihen, slots: [-4], stages: ALLE,
        appeal(S, c) { return c.item ? 0.2 : 1; },
        end(S, c, o, interrupted) { if (!interrupted) API.ausleihen(S, c, o); },
      },
      // Figur mit Leihbuch auf die Theke ziehen: Buch zurückgeben
      receive(S, o, c) { return API.zurueckgeben(S, c, o); },
    },
    [TYP.lampe]: {
      w: 10, h: 30, movable: true, layer: PS.LAYER.TALL, place: 'innen', light: 'room',
      tags: ['licht', 'lampe'], catalog: { group: 'deko', order: 75, price: 3, hidden: true },
      sprite: spriteLampe, spriteStates: ['aus', 'an'], draw: drawLampe,
      tap: 'light',
    },
    [TYP.tuer]: {
      w: 14, h: 30, movable: false, layer: PS.LAYER.TALL, place: 'innen',
      tags: ['tuer', 'tor'], portal: { to: 'zuhause' },
      sprite: spriteTuer, spriteStates: ['zu', 'zu.nacht', 'offen'], draw: drawTuer,
      tap(S, o, r) {
        o.state.open = 1.6;
        sfx('door', { pitch: 1.1, volume: 0.7 });
        puff(S, o, 'sparkle', r.cx, r.y + 6, 3, { spread: 4 });
      },
    },
    [TYP.kiste]: {
      w: 16, h: 12, movable: true, layer: PS.LAYER.SMALL, place: 'innen', skill: 'lernen',
      tags: ['buecher', 'bilderbuch', 'spielzeug'], catalog: { group: 'spielen', order: 76, price: 4 },
      sprite: spriteKiste, draw: drawKiste,
      tap: tapBild,
      use: {
        need: 'fun', rate: 8, dur: 7, pose: POSE.lesenSitzen, slots: [8], stages: ALLE, prefer: ['kind', 'kleinkind'],
        appeal(S) { return nachts(S) ? 0.6 : 1; },
        start(S, c, o) { o.state._bild = API.naechstesBuch(S); },
      },
    },
    [TYP.bilderbuch]: {
      w: 8, h: 5, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      tags: ['ding', 'buch', 'bilderbuch'], item: API.BUCH, catalog: { group: 'spielen', order: 77, price: 1 },
      sprite: spriteBilderbuch, draw: drawBilderbuch,
      tap: tapBild,
    },
    [TYP.wegweiser]: {
      w: 12, h: 26, movable: true, layer: PS.LAYER.TALL, place: 'aussen',
      tags: ['tor', 'wegweiser'], catalog: { group: 'draussen', order: 78, price: 0, hidden: true },
      portal: { to: ORT, arriveAt: N('eingang') },
      sprite: spriteWegweiser, draw: drawWegweiser,
      tap(S, o, r) {
        o.state.open = 1.6;
        o.state.wiggle = 1;
        sfx('tap');
        puff(S, o, 'sparkle', r.cx, r.y, 3, { spread: 5 });
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Aufstellung im Lesesaal (x 20…290); Ort 'buecherei' gehört nur diesem Pack. Die Leselampe steht am
  // Vorlesesessel, so leuchtet sie nachts im ersten Bild (Kamera zeigt etwa x 100…460).
  const P_ = (id, type, x) => ({ id: N(id), type, loc: ORT, level: 0, x });
  const placements = [
    P_('eingang', TYP.tuer, 17),
    P_('theke', TYP.theke, 36),
    P_('regal', TYP.regal, 66),
    P_('regal2', TYP.regal, 98),
    P_('kissen', TYP.kissen, 132),
    P_('lampe', TYP.lampe, 168),
    P_('sessel', TYP.sessel, 180),
    P_('teppich', TYP.teppich, 204),
    P_('buehne', TYP.buehne, 250),
  ];

  PS.Packs.addTo(ID, { types, placements });
})(globalThis.PS = globalThis.PS || {});
