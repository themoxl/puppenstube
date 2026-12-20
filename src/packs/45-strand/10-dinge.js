// Pack „Strand“, Datei 2 von 3: Dinge am Strand und im Ferienzimmer.
// Strandkorb (Markise, dösen), Sandburg (jedes Tippen ein Turm mehr, bauen), Schwanen-Tretboot (schaukelt, fahren),
// Leuchtturm (das Licht kreist), Strandbude (Glöckchen, Eis oder Pommes durchwechseln; Eis kostet 1 Münze, fehlt
// sie, gibt es das Eis geschenkt), Laterne, Ferienbett, Muschellampe (Zimmerlicht), Muschelbrett (gefundene Muscheln
// bunt, fehlende als graue Umrisse). Hand-Dinge Eis und Pommes, Posen dösen und paddeln.
// HD (plan/04 §5.4): Jeder Typ hat sprite (Frames aus art/strand.json, Namen im Kopf von art-src/strand.mjs);
// Animationen über frameTags (PS.Sprites.anim), das Muschelbrett legt gefundene Muscheln im overlay auf.
// Hand-Dinge mit sprite (item.strand:*, wirkt mit hd/figuren). draw bleibt Rückfall (Mischbetrieb, bis H3).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'strand';
  const def = PS.Packs.def(ID);
  const api = (def && def.api) || {};
  const F = api._farben || {};
  const T = api.T || {};
  const ortVon = (e) => (e && e.loc) || PS.Loc.home;
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const IT_EIS = 'strand:eis', IT_POMMES = 'strand:pommes';
  const LICHT = F.LICHT || '#fff3b0';
  // HD: Bild zeichnen, wenn da (00-pack.js _bild), Frame eines Tags zur Zeit t (_anim)
  const bild = api._bild || (() => false);
  const anim = api._anim || ((tag) => tag);
  const SORTE = ['erdbeer', 'vanille', 'schoko', 'pommes'];
  const B_BUDE = SORTE.map((n) => 'strand:strandbude.' + n);
  const B_BUDE_BIM = SORTE.map((n) => 'strand:strandbude.' + n + '.bimmeln');
  const B_BRETT = [0, 1, 2, 3, 4, 5].map((i) => 'strand:muschelbrett.m' + i);
  const B_BURG = ['strand:sandburg.haufen', 'strand:sandburg.tuerme1', 'strand:sandburg.tuerme2', 'strand:sandburg.tuerme3',
    'strand:sandburg.tuerme4', 'strand:sandburg.tuerme5'];

  // Farben (einmal gemischt)
  const KORB = U.mix(C.woodLight, C.white, 0.3), KORB_L = U.mix(KORB, C.white, 0.45), KORB_D = U.mix(KORB, C.ink, 0.22);
  const BURG = U.mix(F.SAND || '#f5dc9b', C.orange, 0.18), BURG_L = U.mix(BURG, C.white, 0.4), BURG_D = U.mix(BURG, C.ink, 0.3);
  const BURG_N = U.mix(BURG, C.brown, 0.35);
  const RING_RL = U.mix(C.red, C.white, 0.35), RING_WL = C.white, RING_WD = C.greyLight;
  const BUDE = U.mix(C.teal, C.white, 0.45), BUDE_L = U.mix(BUDE, C.white, 0.45), BUDE_D = U.mix(BUDE, C.ink, 0.22);
  const BUDE_IN = U.mix(C.woodDark, C.ink, 0.25);
  const BETT = U.mix(C.blue, C.white, 0.35), DECKE = U.mix(C.teal, C.white, 0.3), DECKE_L = U.mix(DECKE, C.white, 0.4);
  const SCHALE = U.mix(C.pink, C.white, 0.45), SCHALE_D = U.mix(SCHALE, C.ink, 0.2);
  const WASSER_L = F.WASSER_L || C.glass;
  const KUGEL = [C.pink, U.mix(C.white, C.yellow, 0.2), C.brown];        // Erdbeer, Vanille, Schoko (3 = Pommes)
  // Sechs Muschelarten: Herzmuschel, Jakobsmuschel, Schnecke, Miesmuschel, Seestern, Perlmuschel
  const MUSCHEL_FARBE = [C.pink, C.orange, U.mix(C.white, C.brown, 0.25), U.mix(C.purple, C.blue, 0.4),
    U.mix(C.red, C.orange, 0.5), U.mix(C.teal, C.white, 0.3)];
  api._muschelFarben = MUSCHEL_FARBE;

  // Pose-Arme als feste Paare (kein Anlegen je Bild)
  const ARME_UNTEN = [0, 0], ARME_A = [1, 0], ARME_B = [0, 1];

  function rect(o, r) {
    if (r && typeof r.cx === 'number') return r;
    const q = PS.Loc.of(o).objRect(o);
    q.cx = q.x + q.w / 2;
    return q;
  }
  const puff = (S, o, kind, x, y, n, opts) => PS.Sim.puff(S, ortVon(o), kind, x, y, n, opts);
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);

  // ---------------------------------------------------------------------------
  // Logik
  // Sandburg: ein Turm mehr (höchstens 5, dann weht die Fahne). c = Figur, die gebaut hat (oder null)
  function turmBauen(S, o, r, c) {
    const s = o.state;
    r = rect(o, r);
    s.wiggle = 0.5;
    if (s.tuerme >= 5) {
      sfx('pop', { pitch: 1.3 });
      puff(S, o, 'sparkle', r.cx, r.y + 2, 5, { spread: 8 });
      if (c) PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID });
      return false;
    }
    s.tuerme = U.clamp(Math.floor(s.tuerme || 0), 0, 4) + 1;
    s.flach = 0;
    sfx('dig', { pitch: 1.2 });
    puff(S, o, 'sand', r.cx, r.y + r.h - 8, 5, { vy: -35, g: 130, life: 0.9, floor: r.y + r.h, spread: 8 });
    if (s.tuerme === 5) {
      sfx('sparkle');
      puff(S, o, 'sparkle', r.cx, r.y, 8, { spread: 10 });
      if (c) PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
    } else if (c) {
      PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID });
    }
    return true;
  }

  // Strandbude: Eis oder Pommes (Durchwechseln über das Glöckchen). Eis kostet 1 Münze; fehlt sie, ist es geschenkt.
  function kaufen(S, o, c) {
    const s = o.state, pommes = s.sorte === 3;
    const item = pommes ? IT_POMMES : IT_EIS;
    const bezahlt = PS.Wallet.canPay(S, 1) ? PS.Wallet.pay(S, 1, { why: pommes ? 'pommes' : 'eis' }) : false;
    let bekommen = false;
    if (c && !c.item) bekommen = PS.Sim.give(S, c, item, { data: { sorte: s.sorte } }) === true;
    if (bekommen) PS.Sim.useItem(S, c);
    if (c) PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID });
    const r = rect(o);
    puff(S, o, 'sparkle', r.cx, r.y + 14, 4, { spread: 8 });
    return { item, bezahlt: !!bezahlt, bekommen };
  }
  api.kaufen = kaufen;
  api.turmBauen = turmBauen;

  // ---------------------------------------------------------------------------
  // Zeichnen
  // Gefundene Muschelarten (Bitmaske aus S.ext.strand), auch ohne Spielstand des Packs
  function gefundenBits(S) {
    const d = S && S.ext ? S.ext[ID] : null;
    return d && typeof d.gefunden === 'number' ? d.gefunden & 63 : 0;
  }

  function turm(tx, ty, tw, th) {
    box(tx, ty, tw, th, BURG);
    R(tx + 1, ty + 1, 1, th - 2, BURG_L);
    R(tx, ty - 1, 2, 1, C.ink); R(tx + tw - 2, ty - 1, 2, 1, C.ink);
    if (th >= 6) P(tx + (tw >> 1), ty + 3, BURG_D);
  }

  function schild(sx, sy, sorte) {
    if (sorte < 3) {
      box(sx, sy, 8, 5, KUGEL[sorte]);
      P(sx + 2, sy + 1, C.white);
      R(sx + 2, sy + 5, 4, 1, C.woodLight); R(sx + 3, sy + 6, 2, 1, C.woodLight);
    } else {
      R(sx + 1, sy, 1, 3, C.yellow); R(sx + 3, sy - 1, 1, 4, C.yellow); R(sx + 5, sy, 1, 3, C.yellow);
      box(sx, sy + 2, 8, 5, C.red);
      R(sx + 1, sy + 3, 6, 1, U.mix(C.red, C.white, 0.35));
    }
  }

  const types = {
    [T.korb || 'strand:strandkorb']: {
      w: 20, h: 22, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['sitz', 'strand'],
      catalog: { group: 'draussen', order: 60, price: 4 },
      state: { on: false }, persist: ['on'],
      sprite(o) { return o.state.on ? 'strand:strandkorb.an' : 'strand:strandkorb.aus'; },   // Markise ragt (Pivot)
      draw(x, y, w, h, s) {
        R(x + 3, y, 14, 1, C.ink);
        R(x + 1, y + 1, 18, 13, C.ink);
        R(x + 2, y + 2, 16, 12, KORB);
        R(x + 3, y + 1, 14, 1, KORB_L);
        R(x + 2, y + 3, 16, 1, KORB_D);
        R(x + 4, y + 5, 12, 8, C.white);
        R(x + 5, y + 5, 2, 8, C.blue); R(x + 9, y + 5, 2, 8, C.blue); R(x + 13, y + 5, 2, 8, C.blue);
        box(x, y + 13, 20, 9, KORB);
        R(x + 1, y + 14, 18, 1, KORB_L);
        R(x + 2, y + 16, 16, 1, KORB_D); R(x + 2, y + 18, 16, 1, KORB_D);
        R(x + 2, y + 13, 16, 1, C.blue);
        if (s.on) {   // Markise ausgeklappt
          R(x - 2, y + 2, 24, 3, C.white);
          for (let i = 0; i < 6; i++) R(x - 2 + i * 4, y + 2, 2, 3, C.blue);
          for (let i = 0; i < 6; i++) P(x - 1 + i * 4, y + 5, C.blue);
        }
      },
      tap(S, o) {
        o.state.on = !o.state.on;
        o.state.wiggle = 0.5;
        sfx('swing', { pitch: o.state.on ? 1.6 : 1.3, volume: 0.5 });
      },
      use: {
        ads: { energy: 7, fun: 3 }, dur: 10, pose: 'strand:doesen', slots: [10], sitY: 8, stages: ALLE,
        appeal(S) { return PS.Cal.daylight(S) < 0.5 ? 0.4 : PS.Env.weather(S) === 'klar' ? 1.3 : 0.8; },
        end(S, c, o, interrupted) { if (!interrupted) PS.Feelings.cause(S, c, 'zufrieden', { staerke: 1, quelle: ID }); },
      },
    },

    [T.burg || 'strand:sandburg']: {
      w: 24, h: 24, movable: true, layer: PS.LAYER.SMALL, place: 'aussen', tags: ['spielzeug', 'sand'],
      catalog: { group: 'draussen', order: 61, price: 2 },
      state: { tuerme: 1, flach: 0 }, persist: ['tuerme'], resetOnLoad: { flach: 0 },
      // 0 Türme: Haufen (nach der Welle nass), 1–4 Türme, 5 mit wehender Fahne (Tag, 2 Hz)
      sprite(o, S) {
        const s = o.state, n = U.clamp(Math.floor(s.tuerme || 0), 0, 5);
        if (n === 0) return s.flach > 0 ? 'strand:sandburg.nass' : B_BURG[0];
        return n === 5 ? anim(B_BURG[5], S.time) : B_BURG[n];
      },
      draw(x, y, w, h, s, S) {
        const n = U.clamp(Math.floor(s.tuerme || 0), 0, 5);
        const by = y + h - 6;
        if (s.flach > 0 || n === 0) {   // flacher Sandhaufen (nach der Welle nass)
          const col = s.flach > 0 ? BURG_N : BURG;
          R(x + 2, y + h - 3, w - 4, 3, col);
          R(x + 5, y + h - 5, w - 10, 2, col);
          R(x + 5, y + h - 5, w - 10, 1, BURG_L);
          P(x + 8, y + h - 2, C.pink);
          if (s.flach > 0) { P(x + 4, y + h - 7, WASSER_L); P(x + 17, y + h - 8, WASSER_L); }
          if (n === 0) return;
        }
        box(x, by, w, 6, BURG);
        R(x + 1, by + 1, w - 2, 1, BURG_L);
        P(x + 4, by + 3, C.pink); P(x + 18, by + 4, C.white);
        if (n >= 2) turm(x + 2, by - 5, 5, 6);
        if (n >= 3) turm(x + 17, by - 5, 5, 6);
        turm(x + 8, by - 8, 8, 9);
        if (n >= 4) turm(x + 10, by - 12, 4, 5);
        if (n >= 5) {   // Fahne weht (2 Bilder, 2 Hz)
          const f = Math.floor(S.time * 2) % 2;
          R(x + 11, by - 18, 1, 6, C.woodDark);
          R(x + 12, by - 18, 3, 2, C.red);
          P(x + 15, by - 18 + f, C.red);
        }
      },
      tick(S, o, dt) { if (o.state.flach > 0) o.state.flach = Math.max(0, o.state.flach - dt); },
      tap(S, o, r) { turmBauen(S, o, r, null); },
      use: {
        ads: { fun: 11 }, dur: 7, pose: 'dig', slots: [-3, 27], stages: ALLE, sfx: 'dig',
        appeal(S, c, o) { return o.state.tuerme < 5 ? 1.4 : 0.7; },
        end(S, c, o, interrupted) { if (!interrupted) turmBauen(S, o, null, c); },
      },
    },

    [T.boot || 'strand:tretboot']: {
      w: 26, h: 14, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['wasser', 'strand'],
      state: { v: 0 }, persist: [],
      // besetzt: Schaufelrad und Wellen (Tag fahrt), angestupst: schaukelt (Tag schaukeln), sonst ruhig
      sprite(o, S) {
        if (o.occ && o.occ[0]) return anim('strand:tretboot.fahrt', S.time);
        return o.state.v > 0.05 ? anim('strand:tretboot.schaukeln', S.time) : 'strand:tretboot';
      },
      draw(x, y, w, h, s, S, o) {
        const bob = s.v > 0.05 ? Math.round(Math.sin(S.time * 5) * Math.min(1, s.v) * 1.5) : 0;
        const fahrt = !!(o && o.occ && o.occ[0]);
        const yy = y - 3 + bob;                                                     // schwimmt hoch genug über dem Wasser
        R(x, yy + 4, 4, 4, C.ink); R(x + 1, yy + 5, 2, 2, C.white);                // Schwanz
        box(x + 2, yy + 6, 22, 8, C.white);                                         // Rumpf
        R(x + 3, yy + 12, 20, 1, C.greyLight);
        R(x + 6, yy + 9, 9, 1, C.greyLight); R(x + 8, yy + 10, 6, 1, C.greyLight);   // Federn
        R(x + 4, yy + 6, 13, 1, C.blue);                                            // Sitzbank
        const sp = fahrt ? Math.floor(S.time * 4) % 2 : 0;                          // Schaufelrad
        R(x + 16, yy + 8, 5, 5, C.ink); R(x + 17, yy + 9, 3, 3, C.pink); P(x + 17 + sp * 2, yy + 9 + sp * 2, C.white);
        R(x + 20, yy + 3, 3, 5, C.ink); R(x + 21, yy + 3, 1, 5, C.white);            // Hals
        R(x + 20, yy, 5, 4, C.ink); R(x + 21, yy + 1, 3, 2, C.white);               // Kopf
        R(x + 25, yy + 1, 1, 2, C.orange); P(x + 22, yy + 1, C.ink);
        if (fahrt) {
          const f = Math.floor(S.time * 3) % 2;
          R(x - 2 - f, y + h - 1, 3, 1, WASSER_L); R(x + w - 1 + f, y + h - 2, 3, 1, WASSER_L);
        }
      },
      tick(S, o, dt) { if (o.state.v > 0) o.state.v = Math.max(0, o.state.v - dt * 0.35); },
      tap(S, o, r) {
        r = rect(o, r);
        o.state.v = 1;
        sfx('splash', { volume: 0.45, pitch: 1.25 });
        puff(S, o, 'strand:tropfen', r.cx, r.y + r.h - 4, 5, { spread: 10, vy: -30, g: 160, life: 0.8, floor: r.y + r.h });
      },
      use: {
        ads: { fun: 12 }, dur: 8, pose: 'strand:paddeln', slots: [10], sitY: 3, stages: ['kind', 'teen', 'erwachsen', 'senior'],
        sfx: 'splash',
        start(S, c, o) { o.state.v = 1; },
        end(S, c, o, interrupted) { if (!interrupted) PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID }); },
      },
    },

    [T.turm || 'strand:leuchtturm']: {
      w: 24, h: 80, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['strand'],
      state: { licht: 0 }, persist: [], resetOnLoad: { licht: 0 },
      // nachts Laterne hell (der Lichtkegel bleibt Code: leuchten), tags angetippt: Strahl kreist (1,5 Hz)
      sprite(o, S, night) {
        if (night) return 'strand:leuchtturm.nacht';
        return o.state.licht > 0 ? anim('strand:leuchtturm.an', S.time) : 'strand:leuchtturm';
      },
      draw(x, y, w, h, s, S, o, night) {
        const an = !!night || s.licht > 0;
        box(x - 2, y + 74, 28, 6, C.grey);                                          // Felsen
        R(x - 1, y + 75, 26, 1, C.greyLight);
        R(x + 18, y + 72, 6, 3, C.grey); P(x + 19, y + 72, C.greyLight);
        for (let k = 0; k < 7; k++) {                                               // rot-weiße Ringe
          const ry = y + 18 + k * 8, rw = 12 + k, rx = x + 12 - (rw >> 1), rot = k % 2 === 0;
          R(rx - 1, ry, rw + 2, 8, C.ink);
          R(rx, ry, rw, 8, rot ? C.red : C.white);
          R(rx, ry, 1, 8, rot ? RING_RL : RING_WL);
          if (!rot) R(rx + rw - 1, ry, 1, 8, RING_WD);
        }
        R(x + 9, y + 64, 6, 10, C.ink); R(x + 10, y + 65, 4, 9, C.woodDark); P(x + 13, y + 69, C.yellow);   // Tür
        const glas = night ? C.glassNight : C.glass;
        R(x + 11, y + 32, 2, 4, glas); R(x + 11, y + 48, 2, 4, glas);
        R(x + 3, y + 16, 18, 2, C.ink);                                             // Galerie
        R(x + 4, y + 13, 16, 1, C.ink); R(x + 4, y + 13, 1, 3, C.ink); R(x + 19, y + 13, 1, 3, C.ink);
        box(x + 7, y + 6, 10, 9, an ? LICHT : glas);                                // Laternenraum
        R(x + 11, y + 7, 2, 7, an ? C.white : C.lightWarm);
        R(x + 7, y + 3, 10, 3, C.ink); R(x + 8, y + 4, 8, 2, C.red);                // Kuppel
        R(x + 9, y + 1, 6, 2, C.ink); R(x + 10, y + 2, 4, 1, C.red); R(x + 11, y, 2, 1, C.ink);
        if (s.licht > 0 && !night) {                                                // tags: das Licht kreist
          const links = Math.floor(S.time * 1.5) % 2 === 0;
          R(links ? x + 1 : x + 17, y + 9, 6, 2, LICHT);
        }
      },
      tick(S, o, dt) { if (o.state.licht > 0) o.state.licht = Math.max(0, o.state.licht - dt); },
      tap(S, o, r) {
        r = rect(o, r);
        o.state.licht = 8;
        sfx('strand:beach_light');
        puff(S, o, 'sparkle', r.cx, r.y + 10, 5, { spread: 6 });
      },
    },

    [T.bude || 'strand:strandbude']: {
      w: 30, h: 30, movable: false, layer: PS.LAYER.FURN, place: 'aussen', tags: ['laden', 'essen', 'strand'],
      state: { sorte: 0 }, persist: ['sorte'],
      // Schild je Sorte; Glöckchen schwingt beim Wackeln (Tag bimmeln). Lichterkette nachts: leuchten (Code)
      sprite(o, S) {
        const s = o.state, sorte = U.clamp(Math.floor(s.sorte || 0), 0, 3);
        return s.wiggle > 0 ? anim(B_BUDE_BIM[sorte], S.time) : B_BUDE[sorte];
      },
      draw(x, y, w, h, s, S) {
        const sorte = U.clamp(Math.floor(s.sorte || 0), 0, 3);
        schild(x + 11, y + 1, sorte);
        R(x, y + 7, 30, 2, C.ink);                                                  // Dach
        R(x + 1, y + 7, 28, 1, C.woodLight);
        R(x - 1, y + 9, 32, 3, C.white);                                            // Markise
        for (let i = 0; i < 8; i++) R(x - 1 + i * 4, y + 9, 2, 3, C.red);
        for (let i = 0; i < 8; i++) P(x + i * 4, y + 12, C.red);
        box(x + 1, y + 12, 28, 18, BUDE);
        R(x + 2, y + 13, 1, 16, BUDE_L);
        R(x + 4, y + 13, 22, 7, BUDE_IN);                                           // Fenster mit Auslage
        R(x + 6, y + 17, 3, 3, KUGEL[0]); R(x + 10, y + 17, 3, 3, KUGEL[1]); R(x + 14, y + 17, 3, 3, KUGEL[2]);
        R(x + 19, y + 16, 4, 4, C.red); R(x + 20, y + 15, 1, 2, C.yellow); R(x + 22, y + 15, 1, 2, C.yellow);
        R(x + 2, y + 20, 26, 2, C.woodLight); R(x + 2, y + 22, 26, 1, C.woodDark);  // Theke
        R(x + 2, y + 25, 26, 1, BUDE_D);
        for (let k = 0; k < 5; k++) P(x + 3 + k * 6, y + 13, k % 2 ? C.pink : C.yellow);   // Lichterkette
        const sw = s.wiggle > 0 ? Math.round(Math.sin(S.time * 20) * Math.min(1, s.wiggle)) : 0;
        P(x + 27, y + 13, C.inkSoft); R(x + 26 + sw, y + 14, 2, 2, C.yellow);       // Glöckchen
      },
      tap(S, o, r) {
        r = rect(o, r);
        o.state.sorte = (U.clamp(Math.floor(o.state.sorte || 0), 0, 3) + 1) % 4;   // Durchwechseln
        o.state.wiggle = 1;
        sfx('strand:beach_bell');
        puff(S, o, 'sparkle', r.x + 15, r.y + 3, 4, { spread: 5 });
      },
      use: {
        ads: { hunger: 6, fun: 2 }, dur: 3, pose: 'eat', slots: [15], stages: ALLE, sfx: 'strand:beach_bell',
        end(S, c, o, interrupted) { if (!interrupted) kaufen(S, o, c); },
      },
    },

    [T.laterne || 'strand:laterne']: {
      w: 10, h: 28, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['licht', 'strand'],
      catalog: { group: 'draussen', order: 62, price: 3, hidden: true },   // Dublette: Kiste zeigt die von einrichten
      state: { on: false }, tap: 'light',
      sprite(o, S, night) { return o.state.on ? 'strand:laterne.an' : night ? 'strand:laterne.aus.nacht' : 'strand:laterne.aus'; },
      draw(x, y, w, h, s, S, o, night) {
        R(x + 2, y + 26, 6, 2, C.ink);
        R(x + 4, y + 9, 2, 17, C.greyDark); R(x + 4, y + 9, 1, 17, C.grey);
        R(x + 2, y, 6, 1, C.ink);
        box(x + 1, y + 1, 8, 8, C.greyDark);
        R(x + 2, y + 3, 6, 5, s.on ? LICHT : night ? C.glassNight : C.glass);
        R(x + 3, y + 1, 4, 1, C.grey);
        if (!s.on) P(x + 3, y + 4, C.white);
      },
    },

    [T.bett || 'strand:ferienbett']: {
      w: 30, h: 15, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['bett', 'strand'], tap: 'wiggle',
      sprite: 'strand:ferienbett',
      draw(x, y, w, h) {
        box(x, y + 1, 4, 14, C.wood); R(x + 1, y + 2, 1, 12, C.woodLight);
        box(x + 2, y + 8, 28, 5, BETT);
        R(x + 4, y + 13, 2, 2, C.woodDark); R(x + 26, y + 13, 2, 2, C.woodDark);
        R(x + 3, y + 6, 26, 2, C.white);
        box(x + 3, y + 3, 7, 4, C.white);
        R(x + 11, y + 4, 18, 4, DECKE); R(x + 11, y + 4, 18, 1, DECKE_L);
        for (let i = 0; i < 3; i++) { R(x + 14 + i * 5, y + 5, 2, 1, C.white); P(x + 14 + i * 5, y + 6, C.white); }
      },
      use: { ads: { energy: 7 }, dur: 0, pose: 'lie', slots: [15], sitY: 8, stages: ALLE },
    },

    [T.lampe || 'strand:deckenlampe']: {
      w: 10, h: 7, ceiling: true, movable: false, layer: PS.LAYER.WALL, place: 'innen', light: 'room', tap: 'light',
      state: { on: false },
      sprite(o) { return o.state.on ? 'strand:deckenlampe.an' : 'strand:deckenlampe.aus'; },
      draw(x, y, w, h, s) {
        R(x + 4, y, 2, 2, C.inkSoft);
        R(x + 1, y + 2, 8, 4, C.ink);
        R(x + 2, y + 2, 6, 3, s.on ? LICHT : SCHALE);
        R(x + 3, y + 3, 1, 2, s.on ? C.white : SCHALE_D); R(x + 6, y + 3, 1, 2, s.on ? C.white : SCHALE_D);
        R(x + 3, y + 6, 4, 1, s.on ? LICHT : C.inkSoft);
      },
    },

    [T.brett || 'strand:muschelbrett']: {
      w: 24, h: 12, wall: 30, movable: false, layer: PS.LAYER.WALL, place: 'innen', tags: ['strand'],
      // Bild mit sechs grauen Umrissen (alle gefunden: voll); gefundene Muscheln legt overlay einzeln darauf
      sprite(o, S) { return gefundenBits(S) === 63 ? 'strand:muschelbrett.voll' : 'strand:muschelbrett.leer'; },
      overlay(x, y, w, h, s, S) {
        const bits = gefundenBits(S);
        if (bits === 63) return;
        for (let i = 0; i < 6; i++) {
          if (!(bits & (1 << i))) continue;
          const sx = x + 2 + (i % 3) * 7, sy = y + 3 + Math.floor(i / 3) * 4;
          if (!bild(A, B_BRETT[i], sx, sy + 3)) { R(sx, sy, 5, 3, MUSCHEL_FARBE[i]); P(sx + 1, sy, C.white); }
        }
      },
      draw(x, y, w, h, s, S) {
        box(x, y, w, h, C.woodLight);
        R(x + 1, y + 1, w - 2, 1, U.mix(C.woodLight, C.white, 0.4));
        const bits = gefundenBits(S);
        for (let i = 0; i < 6; i++) {
          const sx = x + 2 + (i % 3) * 7, sy = y + 3 + Math.floor(i / 3) * 4;
          if (bits & (1 << i)) { R(sx, sy, 5, 3, MUSCHEL_FARBE[i]); P(sx + 1, sy, C.white); }
          else { R(sx, sy, 5, 1, C.greyLight); R(sx, sy + 2, 5, 1, C.greyLight); P(sx, sy + 1, C.greyLight); P(sx + 4, sy + 1, C.greyLight); }
        }
      },
      tap(S, o, r) {
        r = rect(o, r);
        const d = api.daten ? api.daten(S) : { gefunden: 0 };
        let n = 0;
        for (let i = 0; i < 6; i++) if (d.gefunden & (1 << i)) n++;
        if (n) { sfx('strand:beach_shell'); puff(S, o, 'sparkle', r.cx, r.y + 4, Math.min(12, 2 + n * 2), { spread: 10 }); }
        else { o.state.wiggle = 1; sfx('tap'); }
      },
    },
  };

  const items = {
    [IT_EIS]: {
      // Sorte aus c.itemData (Strandbude: 0 Erdbeer, 1 Vanille, 2 Schoko); Bild mit Slice an F.handR (hd/figuren)
      sprite(c) {
        const d = c && c.itemData, n = d && typeof d.sorte === 'number' ? d.sorte : 0;
        return n === 1 ? 'item.strand:eis.vanille' : n === 2 ? 'item.strand:eis.schoko' : 'item.strand:eis';
      },
      draw(x, y) {
        R(x - 1, y - 6, 4, 3, C.pink); P(x, y - 6, C.white);
        R(x - 1, y - 3, 4, 1, U.mix(C.white, C.yellow, 0.2));
        R(x, y - 2, 2, 3, C.woodLight); P(x, y + 1, C.woodLight);
      },
      use: { ads: { hunger: 10, fun: 5 }, dur: 3, pose: 'eat', consume: true }, wert: 1, stages: ALLE,
    },
    [IT_POMMES]: {
      sprite: 'item.strand:pommes',
      draw(x, y) {
        R(x - 2, y - 4, 1, 3, C.yellow); R(x, y - 5, 1, 4, C.yellow); R(x + 2, y - 4, 1, 3, C.yellow);
        R(x - 2, y - 1, 5, 3, C.red); P(x - 1, y, U.mix(C.red, C.white, 0.35));
      },
      use: { ads: { hunger: 14 }, dur: 3, pose: 'eat', consume: true }, wert: 1, stages: ALLE,
    },
  };

  const poses = {
    // Dösen im Strandkorb: Augen zu, ab und zu ein Zzz
    'strand:doesen': {
      sitting: true, face: 'sleep',
      arms() { return ARME_UNTEN; },
      bob() { return 0; },
      fx: { every: 3.4, run(S, c) {
        if (api._sichtbar && api._sichtbar(S, c)) PS.Sim.puff(S, ortVon(c), 'zzz', c.x + 4, c.y - 22, 1, { vx: 5, vy: -9, life: 2.2 });
      } },
    },
    // Im Schwanenboot paddeln: sitzt im Boot (Rumpf davor), schaukelt, Tropfen hinten
    'strand:paddeln': {
      sitting: true, behind: true, face: 'happy',
      arms(t) { return Math.floor(t * 2) % 2 ? ARME_A : ARME_B; },
      bob(t) { return Math.round(Math.sin(t * 3)); },
      fx: { every: 1.6, run(S, c) {
        if (!api._sichtbar || !api._sichtbar(S, c)) return;
        PS.Sim.puff(S, ortVon(c), 'strand:tropfen', c.x - 8, c.y - 2, 3, { vy: -20, g: 120, life: 0.7, floor: c.y + 2, spread: 3 });
        if (U.chance(0.3)) sfx('splash', { volume: 0.3, pitch: 1.3 });
      } },
    },
  };

  PS.Packs.addTo(ID, { types, items, poses });
})(globalThis.PS = globalThis.PS || {});
