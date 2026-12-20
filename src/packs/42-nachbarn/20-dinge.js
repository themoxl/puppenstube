// Pack „Das Haus nebenan“, Datei 20: Dinge (Umzugskarton, Gartenpforten, Hamsterkäfig, Umzugswagen, Bildschilder,
// Laterne), Posen, Partikel, Symbole und Klänge.
// Stil (03 §1): nur R/P/box auf ganzen px, Umriss C.ink für Massives, Licht von oben links, ≤ 60 Rechtecke je Ding.
// Zeichnen ruft nie den Zufall auf; Bewegung nur über S.time und den Zustand.
// HD (plan/04 §5.4, H2 Teil 2): jeder Typ hat sprite (Frames in art/nachbarn.json, Zuordnung im Kopf von
// art-src/nachbarn.mjs); die alten draw-Funktionen bleiben bis H3 als Rückfall (Bild fehlt oder lädt noch).
// Umzugswagen beim Wegfahren (s.weg > 0): sprite liefert { name, dx } (Versatz nach plan/04 §5.4, hd-int), der Kern
// verschiebt das Bild; ohne Bild verschiebt drawWagen die Rechtecke wie bisher.
// Partikel span: Frame nach p.seed (A.spr), sonst ein Rechteck. Symbole: icon.<name> nimmt der Kern von selbst.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'nachbarn', ORT = ID, HEIM = 'zuhause';
  const API = PS.Packs.def(ID).api;
  const T = (n) => ID + ':' + n;
  const A = PS.Art;
  const R = (x, y, w, h, c) => A.R(x, y, w, h, c), P = (x, y, c) => A.P(x, y, c);
  const box = (x, y, w, h, f, ink) => A.box(x, y, w, h, f, ink);
  // HD-Bilder (plan/04 §5.4): Frame einer Animation zur Zeit t; ohne PS.Sprites der Tag selbst
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t || 0) : tag);
  const zeit = (S) => (S && S.time ? S.time : 0);
  const kannBild = (n) => !!PS.Sprites && PS.Sprites.drawable(n);

  // Farben (einmal gemischt)
  const PAPPE = '#d9a86a', PAPPE_D = U.mix(PAPPE, C.ink, 0.25), PAPPE_L = U.mix(PAPPE, C.white, 0.3);
  const KLEBE = '#f3d9a0';
  const TEDDY = '#b9824f', TEDDY_L = U.mix(TEDDY, C.white, 0.35);
  const PFORTE = C.white, PFORTE_D = U.mix(C.white, C.ink, 0.2);
  const GITTER = C.grey, GITTER_D = C.greyDark;   // kräftig genug vor hellen Tapeten
  const HAMSTER = '#f2b279', HAMSTER_L = '#fbe3c6';
  const STREU = '#f3dfa6';
  const WAGEN = '#f6f0e4', WAGEN_D = U.mix(WAGEN, C.ink, 0.18), WAGEN_STREIF = '#5b9bd5';
  const KABINE = '#e5534b', KABINE_D = U.mix(KABINE, C.ink, 0.25), KABINE_L = U.mix(KABINE, C.white, 0.3);
  const PFOSTEN = C.woodDark;
  const LAMPE_AUS = U.mix(C.glass, C.grey, 0.3), LAMPE_AN = '#fff3b0';

  const SND_GATE = T('neighbor_gate'), SND_TRUCK = T('neighbor_truck'), SND_BOX = T('neighbor_box');
  const SND_BELL = T('neighbor_bell'), SND_SQUEAK = T('hamster_squeak');

  const rectOf = (o) => PS.Loc.of(o).objRect(o);
  function sfxAt(o, name, opts) { PS.Sim.sfx(name, Object.assign({ at: o.loc || HEIM }, opts || {})); }

  // ---------------------------------------------------------------------------
  // Zeichnen
  // Umzugskarton 14×12: Karton mit Klebeband; offen: Klappen hoch, ein Teddy schaut heraus
  function drawKarton(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    const open = s.open > 0;
    if (open) {
      // Teddy zuerst (steckt im Karton)
      const ty = y - 3 + (s.open > 1.3 ? 2 : 0);   // taucht kurz auf, dann schaut er heraus
      box(x + 4, ty - 3, 7, 7, TEDDY);
      R(x + 4, ty - 5, 3, 3, C.ink); R(x + 8, ty - 5, 3, 3, C.ink);
      R(x + 5, ty - 4, 1, 1, TEDDY_L); R(x + 9, ty - 4, 1, 1, TEDDY_L);
      R(x + 5, ty - 2, 5, 4, TEDDY);
      P(x + 6, ty - 1, C.ink); P(x + 8, ty - 1, C.ink);
      R(x + 6, ty + 1, 3, 2, TEDDY_L); P(x + 7, ty + 1, C.ink);
      // Klappen hoch
      R(x - 1, y, 2, 4, PAPPE_D); R(x + w - 1, y, 2, 4, PAPPE_D);
    }
    box(x, y + 2, w, h - 2, PAPPE);
    R(x + 1, y + 3, w - 2, 1, PAPPE_L);
    R(x + 1, y + h - 2, w - 2, 1, PAPPE_D);
    if (!open) {
      R(x + 1, y + 2, w - 2, 1, PAPPE_D);
      R(x + Math.floor(w / 2) - 1, y + 2, 3, h - 3, KLEBE);
    } else {
      R(x + 1, y + 3, w - 2, 1, PAPPE_D);
    }
    R(x + 3, y + 7, 3, 2, PAPPE_D);         // Pfeil-Aufdruck „oben“ als Bild
    P(x + 4, y + 6, PAPPE_D);
  }

  // Gartenpforte 12×20: weiße Lattenpforte zwischen zwei Pfosten; offen: aufgeschwungen (schmal)
  function drawPforte(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x, y + 2, 2, h - 2, PFOSTEN); R(x + w - 2, y + 2, 2, h - 2, PFOSTEN);
    P(x, y + 1, C.woodLight); P(x + w - 1, y + 1, C.woodLight);
    if (s.open > 0) {
      // aufgeschwungen: Latten als schmale Kante am rechten Pfosten
      R(x + w - 5, y + 6, 3, h - 7, PFORTE);
      R(x + w - 5, y + 6, 1, h - 7, PFORTE_D);
      P(x + w - 4, y + 5, PFORTE);
      return;
    }
    for (let i = 0; i < 4; i++) {
      const lx = x + 2 + i * 2;
      R(lx, y + 6 - (i === 1 || i === 2 ? 1 : 0), 2, h - 7 + (i === 1 || i === 2 ? 1 : 0), i % 2 ? PFORTE_D : PFORTE);
    }
    R(x + 2, y + 9, w - 4, 1, PFORTE_D);
    R(x + 2, y + h - 5, w - 4, 1, PFORTE_D);
    P(x + w - 4, y + 12, C.yellow);          // Riegel
  }

  // Hamsterkäfig 14×10: Schale, Gitter, Laufrad; rennt der Hamster, dreht sich das Rad
  const SPEICHE = [[0, -2], [2, 0], [0, 2], [-2, 0]];
  function drawKaefig(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const t = S && S.time ? S.time : 0;
    const rennt = s.rennt > 0;
    box(x, y + h - 3, w, 3, C.blue);
    R(x + 1, y + h - 3, w - 2, 1, '#88bdf0');
    R(x + 1, y + h - 4, w - 2, 1, STREU);
    // Laufrad (rechts), Ring aus Rechtecken, Speiche aus der Tabelle
    const cx = x + w - 5, cy = y + 4;
    R(cx - 2, cy - 3, 5, 1, GITTER_D); R(cx - 2, cy + 3, 5, 1, GITTER_D);
    R(cx - 3, cy - 2, 1, 5, GITTER_D); R(cx + 3, cy - 2, 1, 5, GITTER_D);
    const sp = SPEICHE[rennt ? Math.floor(t * 8) % 4 : 0];
    P(cx + sp[0], cy + sp[1], GITTER_D); P(cx, cy, GITTER_D);
    R(cx, cy + 4, 1, 2, GITTER_D);
    // Hamster: im Rad (rennt) oder unten in der Streu
    if (rennt) {
      const b = Math.floor(t * 8) % 2;
      R(cx - 2, cy - b, 4, 3, HAMSTER); P(cx - 1, cy + 1 - b, HAMSTER_L); P(cx + 1, cy - b, C.ink);
    } else {
      R(x + 3, y + h - 7, 5, 3, HAMSTER); R(x + 3, y + h - 5, 4, 1, HAMSTER_L);
      P(x + 7, y + h - 7, C.ink); P(x + 3, y + h - 8, HAMSTER); P(x + 8, y + h - 6, C.cheek);
    }
    // Gitter und Dach
    for (let gx = x + 1; gx < x + w - 1; gx += 3) R(gx, y + 1, 1, h - 4, GITTER);
    R(x, y, w, 1, GITTER_D);
    R(x + 2, y - 1, w - 4, 1, GITTER_D);
    P(x + Math.floor(w / 2), y - 2, GITTER_D);
  }

  // Umzugswagen 48×28: Kasten mit Streifen, rote Kabine rechts, zwei Räder; Heckklappe offen; fährt (weg) davon
  function drawWagen(x, y, w, h, s, S, o, night) {
    const off = Math.round(wagenWeg(s));
    x = Math.round(x) + off; y = Math.round(y);
    const t = S && S.time ? S.time : 0;
    const bob = s.weg > 0 ? Math.floor(t * 6) % 2 : 0;
    const ky = y + bob;
    // Kasten
    box(x, ky, 32, 21, WAGEN);
    R(x + 1, ky + 1, 30, 1, C.white);
    R(x + 1, ky + 9, 30, 3, WAGEN_STREIF);
    R(x + 1, ky + 19, 30, 1, WAGEN_D);
    // Bildaufdruck: Haus mit Herz (kein Text, kein Logo)
    R(x + 5, ky + 4, 5, 4, C.white); R(x + 6, ky + 3, 3, 1, C.red); P(x + 7, ky + 2, C.red);
    if (s.open > 0) {
      // Heckklappe offen: Inneres mit Kartons
      R(x + 1, ky + 1, 10, 19, '#e8dcc4');
      box(x + 2, ky + 12, 7, 7, PAPPE); box(x + 3, ky + 6, 6, 6, PAPPE);
      R(x - 3, ky + 1, 3, 19, WAGEN_D);
    }
    // Kabine
    box(x + 31, ky + 6, 16, 15, KABINE);
    R(x + 32, ky + 7, 14, 1, KABINE_L);
    box(x + 37, ky + 8, 8, 6, night ? C.glassNight : C.glass);
    P(x + 38, ky + 9, C.white);
    R(x + 46, ky + 16, 2, 3, C.yellow);      // Scheinwerfer
    R(x + 32, ky + 19, 14, 1, KABINE_D);
    // Räder
    rad(x + 6, y + h - 7);
    rad(x + 34, y + h - 7);
  }

  // Strecke des wegfahrenden Wagens in logischen px (0 … 108), für Bild (dx) und Rückfall gleich
  const wagenWeg = (s) => (s.weg > 0 ? Math.min(1.2, s.weg) * 90 : 0);

  function rad(x, y) {
    box(x, y, 8, 7, '#4a3d3d');
    R(x + 3, y + 2, 2, 2, C.greyLight);
  }

  // Bildschild 16×22: Pfosten mit Holzbrett, darauf ein Bild (Familie bzw. leeres Haus mit Kartons)
  function drawSchild(x, y, w, h, s, S, leer) {
    const t = S && S.time ? S.time : 0;
    const bob = s.wiggle > 0 ? 0 : (Math.floor(t * 1.5) % 4 === 0 ? -1 : 0);   // sanftes Nicken (< 1 Hz)
    x = Math.round(x); y = Math.round(y) + bob;
    R(x + 7, y + 12, 2, h - 12 - bob, PFOSTEN);
    box(x, y, w, 13, C.white, C.woodDark);
    R(x + 1, y + 1, w - 2, 1, C.lightWarm);
    // Bild: Häuschen mit blauem Dach
    R(x + 4, y + 4, 8, 1, '#5b8fd5'); R(x + 3, y + 5, 10, 1, '#5b8fd5'); R(x + 6, y + 3, 4, 1, '#5b8fd5');
    R(x + 4, y + 6, 8, 5, leer ? '#f0e9dc' : '#c98b55');
    if (leer) {
      R(x + 5, y + 8, 3, 3, PAPPE); R(x + 9, y + 9, 3, 2, PAPPE);
    } else {
      R(x + 5, y + 7, 2, 2, '#f6d0b1'); R(x + 9, y + 7, 2, 2, '#9c6440');
      R(x + 5, y + 9, 2, 2, C.red); R(x + 9, y + 9, 2, 2, C.blue);
    }
  }

  // Laterne 8×26: Pfosten und Glaskasten; an: warmes Glas (Schein bei Nacht im Render-Hook von 10-ort.js)
  function drawLaterne(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    R(x + 3, y + 7, 2, h - 8, C.greyDark);
    R(x + 1, y + h - 1, 6, 1, C.greyDark);
    box(x, y + 1, 8, 7, s.on ? LAMPE_AN : LAMPE_AUS, C.greyDark);
    R(x + 1, y, 6, 1, C.greyDark);
    if (s.on) P(x + 2, y + 3, C.white);
  }

  // ---------------------------------------------------------------------------
  // Antippen
  function tapKarton(S, o, r) {
    o.state.open = 1.6;
    sfxAt(o, SND_BOX, { pitch: U.rand(0.95, 1.1) });
    PS.Sim.puff(S, o.loc, 'heart', r.x + r.w / 2, r.y - 4, 1, { spread: 2, vy: -16 });
  }
  function tapPforte(S, o, r) {
    o.state.open = 1.5;
    sfxAt(o, SND_GATE, { pitch: U.rand(0.92, 1.08) });
  }
  function tapKaefig(S, o, r) {
    o.state.rennt = 3;
    o.state.wiggle = 0.4;
    sfxAt(o, SND_SQUEAK, { pitch: U.rand(0.9, 1.1) });
    PS.Sim.puff(S, o.loc, 'heart', r.x + r.w / 2, r.y - 2, 1, { spread: 2, vy: -14 });
  }
  function tapWagen(S, o, r) {
    o.state.open = 1.6;
    sfxAt(o, SND_TRUCK);
    if (API.phase(S) === 'umzug' && !(o.state.weg > 0)) API.einziehen(S);
  }
  function tapSchild(art) {
    return function (S, o, r) {
      o.state.wiggle = 1;
      PS.Sim.sfx('sparkle');
      PS.Sim.puff(S, o.loc, 'sparkle', r.x + r.w / 2, r.y + 4, 6, { spread: 6 });
      API.waehlen(S, art);
    };
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder je Typ (Frame-Namen nach plan/04 §2.3, Zuordnung wie die alten draw-Funktionen)
  // Karton: zu; Teddy taucht auf (s.open > 1,3); offen (Klappen hoch, Teddy schaut heraus)
  function spriteKarton(o) {
    const v = o.state.open || 0;
    return T('umzugskarton') + (v > 1.3 ? '.auf' : v > 0 ? '.offen' : '.zu');
  }
  // Pforte (beide Typen haben eigene Frames): zu / offen (aufgeschwungen)
  const spritePforte = (typ) => function (o) { return T(typ) + (o.state.open > 0 ? '.offen' : '.zu'); };
  // Hamsterkäfig: ruhig oder Laufrad dreht sich (frameTag, 4 × 125 ms wie früher S.time·8)
  function spriteKaefig(o, S) {
    return o.state.rennt > 0 ? anim(T('hamsterkaefig.rennt'), zeit(S)) : T('hamsterkaefig.ruhig');
  }
  // Umzugswagen: Heckklappe zu/offen, nachts dunkles Kabinenfenster. Fährt er davon (s.weg > 0): die Fahr-Animation
  // (wippt, Radkappen drehen) bzw. bei offener Heckklappe das Standbild, um die Strecke nach rechts versetzt (dx).
  const WAGEN_BILD = { name: '', dx: 0 };   // wiederverwendet: kein neues Objekt je Bild
  function spriteWagen(o, S, night) {
    const s = o.state, n = night ? '.nacht' : '';
    if (!(s.weg > 0)) return T('umzugswagen') + (s.open > 0 ? '.offen' : '.zu') + n;
    WAGEN_BILD.name = s.open > 0 ? T('umzugswagen.offen') + n : anim(T('umzugswagen.faehrt') + n, zeit(S));
    WAGEN_BILD.dx = wagenWeg(s);
    return WAGEN_BILD;
  }
  // Bildschild: nickt sanft (frameTag .nicken, 667 + 2000 ms wie früher S.time·1,5), beim Wackeln ruhig
  const spriteSchild = (typ) => function (o, S) {
    return o.state.wiggle > 0 ? T(typ) : anim(T(typ + '.nicken'), zeit(S));
  };
  // Laterne: an / aus (der Lichtschein bei Nacht bleibt Code im Render-Hook von 10-ort.js)
  function spriteLaterne(o) { return T('laterne') + (o.state.on ? '.an' : '.aus'); }

  // ---------------------------------------------------------------------------
  const TYPES = {
    [T('umzugskarton')]: {
      w: 14, h: 12, movable: true, layer: PS.LAYER.SMALL, place: 'innen',
      state: { inhalt: 0, raum: 0, auspacken: 0 }, persist: ['inhalt', 'raum', 'auspacken'],
      tags: [T('karton'), 'spielzeug'],
      sprite: spriteKarton, spriteStates: ['zu', 'auf', 'offen'],
      draw: drawKarton, tap: tapKarton,
      use: {
        ads: { fun: 8 }, dur: 3, pose: T('auspacken'), slots: [-3], sfx: SND_BOX,
        stages: ['kind', 'teen', 'erwachsen', 'senior'],
        // Bewohner packen am liebsten aus
        appeal(S, c) { return API.heim(c) === ORT ? 3 : 1; },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          o.state.auspacken = 1;        // ausgepackt wird in tickSlow (nicht mitten im Benutzen)
          PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: ID });
        },
      },
    },
    [T('gartenpforte')]: {
      w: 12, h: 20, movable: true, layer: PS.LAYER.SMALL, place: 'aussen',
      tags: [T('pforte'), 'tuer'], draw: drawPforte, tap: tapPforte,
      sprite: spritePforte('gartenpforte'), spriteStates: ['zu', 'offen'],
      portal: { to: ORT, arriveAt: T('pforte_heim'), dur: 1.5 },
      catalog: { group: 'garten', order: 90 },          // gratis: ein Weg zu den Nachbarn
    },
    [T('gartenpforte_heim')]: {
      w: 12, h: 20, movable: false, layer: PS.LAYER.SMALL, place: 'aussen',
      tags: [T('pforte'), 'tuer'], draw: drawPforte, tap: tapPforte,
      sprite: spritePforte('gartenpforte_heim'), spriteStates: ['zu', 'offen'],
      portal: { to: HEIM, dur: 1.5 },
    },
    [T('hamsterkaefig')]: {
      w: 14, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'innen',
      state: { rennt: 0 }, resetOnLoad: { rennt: 0 }, tags: ['tier', 'spielzeug'],
      sprite: spriteKaefig, spriteStates: ['ruhig', 'rennt'],
      draw: drawKaefig, tap: tapKaefig,
      tick(S, o, dt) { if (o.state.rennt > 0) o.state.rennt = Math.max(0, o.state.rennt - dt); },
      use: {
        ads: { fun: 9 }, dur: 5, pose: 'play', slots: [-4], sfx: SND_SQUEAK,
        stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
        start(S, c, o) { o.state.rennt = 5; },
        end(S, c, o, interrupted) { if (!interrupted) PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID }); },
      },
      catalog: { group: 'spielen', order: 70, price: 5 },
    },
    [T('umzugswagen')]: {
      w: 48, h: 28, movable: false, layer: PS.LAYER.FURN, place: 'aussen',
      state: { weg: 0 }, persist: ['weg'], tags: ['fahrzeug'],
      sprite: spriteWagen, spriteStates: ['zu', 'zu.nacht', 'offen', 'offen.nacht', 'faehrt', 'faehrt.nacht'],
      draw: drawWagen, tap: tapWagen,
      tick(S, o, dt) { if (o.state.weg > 0 && o.state.weg < 1.2) o.state.weg = Math.min(1.2, o.state.weg + dt * 0.5); },
      // Figur auf den Wagen ziehen: genau sie zieht nebenan ein
      receive(S, o, c) { return !(o.state.weg > 0) && API.zieheEin(S, c); },
    },
    [T('schild_familie')]: {
      w: 16, h: 22, movable: false, layer: PS.LAYER.SMALL, place: 'aussen',
      sprite: spriteSchild('schild_familie'), spriteStates: ['nicken'],
      draw(x, y, w, h, s, S) { drawSchild(x, y, w, h, s, S, false); }, tap: tapSchild('familie'),
    },
    [T('schild_leer')]: {
      w: 16, h: 22, movable: false, layer: PS.LAYER.SMALL, place: 'aussen',
      sprite: spriteSchild('schild_leer'), spriteStates: ['nicken'],
      draw(x, y, w, h, s, S) { drawSchild(x, y, w, h, s, S, true); }, tap: tapSchild('leer'),
    },
    [T('laterne')]: {
      w: 8, h: 26, movable: true, layer: PS.LAYER.SMALL, place: 'aussen',
      state: { on: true }, tap: 'light', draw: drawLaterne,
      sprite: spriteLaterne, spriteStates: ['an', 'aus'],
      catalog: { group: 'garten', order: 91, price: 2, hidden: true },   // Laterne gibt es bei einrichten und feste
    },
  };

  // ---------------------------------------------------------------------------
  const POSES = {
    [T('auspacken')]: {
      face: 'happy',
      arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; },
      fx: { every: 1.1, run(S, c, o) {
        if (!o || !PS.Sim.isVisible(S, o.loc)) return;
        const r = rectOf(o);
        PS.Sim.puff(S, o.loc, T('span'), r.x + r.w / 2, r.y, 3, { vy: -36, g: 140, life: 1, floor: r.y + r.h, spread: 4 });
      } },
    },
    [T('plaudern')]: { face: 'happy', arms(t) { return [0, Math.floor(t * 2) % 2]; } },
    [T('winken')]: { face: 'happy', arms(t) { return [0, 1]; } },
  };

  const SPAN = ['p.' + T('span.0'), 'p.' + T('span.1')];
  const PARTICLES = {
    // Packpapier-Schnipsel beim Auspacken (fällt, prallt ab)
    // HD: 'p.nachbarn:span.0' (dunkler, p.seed > 0,5) bzw. '.1', unten links auf (x, y + 1) wie das Rechteck
    [T('span')](A2, p, x, y) {
      const n = p.seed > 0.5 ? SPAN[0] : SPAN[1];
      if (A2.spr && kannBild(n) && A2.spr(n, x, y + 1)) return;
      A2.R(x, y, 2, 1, p.seed > 0.5 ? '#e8d2a6' : '#f3e6c4');
    },
  };

  const ICONS = {
    // Zaun mit zwei Latten (Miteinander-Rad: plaudern am Zaun)
    [T('zaun')]: { rows: ['.w...w.', 'www.www', 'wwwwwww', '.w...w.', 'wwwwwww', '.w...w.', '.w...w.'], pal: { w: '#c98b55' } },
    // Nachbarhaus (Reiter der Bildtafel)
    [T('haus')]: { rows: ['...b...', '..bbb..', '.bbbbb.', 'bbbbbbb', '.hhhhh.', '.hhdhh.', '.hhdhh.'], pal: { b: '#5b8fd5', h: '#dfa772', d: '#5b9bd5' } },
  };

  // Klänge (02 §4.15, 03 §4): weich, kurz, Spitze ≤ 0,30 (Bedienklick ≤ 0,25)
  const SOUNDS = {
    // Pforte: leises Quietschen und ein kleines Klacken
    [SND_GATE](Y, c, d, t, p, v) {
      Y.T(c, d, t, { w: 'triangle', f: 900 * p, f2: 1250 * p, gl: 0.22, a: 0.02, h: 0.06, r: 0.14, v: 0.12 * v, vib: [11, 30 * p] });
      return Y.T(c, d, t + 0.3, { f: 520 * p, f2: 300 * p, gl: 0.04, a: 0.002, r: 0.06, v: 0.3 * v });
    },
    // Umzugswagen: weiches Brummen und ein freundliches Tüt-tüt
    [SND_TRUCK](Y, c, d, t, p, v) {
      Y.N(c, d, t, { ft: 'lowpass', f: 180 * p, a: 0.12, h: 0.5, r: 0.35, v: 0.4 * v, trem: [9, 0.4] });
      Y.T(c, d, t + 0.25, { w: 'triangle', f: 520 * p, a: 0.01, h: 0.08, r: 0.06, v: 0.3 * v });
      return Y.T(c, d, t + 0.45, { w: 'triangle', f: 660 * p, a: 0.01, h: 0.08, r: 0.08, v: 0.3 * v });
    },
    // Karton: Pappe raschelt, dumpfes Plopp
    [SND_BOX](Y, c, d, t, p, v) {
      Y.N(c, d, t, { ft: 'bandpass', f: 1300 * p, q: 0.9, a: 0.004, r: 0.14, v: 0.45 * v });
      return Y.T(c, d, t + 0.04, { f: 210 * p, f2: 110 * p, gl: 0.1, a: 0.003, r: 0.12, v: 0.4 * v });
    },
    // Klingel nebenan: Ding-Dong, leiser als die Haustürglocke
    [SND_BELL](Y, c, d, t, p, v) {
      Y.T(c, d, t, { f: 880 * p, a: 0.004, r: 0.5, v: 0.25 * v });
      return Y.T(c, d, t + 0.32, { f: 698 * p, a: 0.004, r: 0.6, v: 0.25 * v });
    },
    // Hamster: leises Quieken
    [SND_SQUEAK](Y, c, d, t, p, v) {
      Y.T(c, d, t, { f: 2100 * p, f2: 2600 * p, gl: 0.06, a: 0.004, r: 0.06, v: 0.14 * v });
      return Y.T(c, d, t + 0.09, { f: 2300 * p, f2: 2000 * p, gl: 0.05, a: 0.004, r: 0.07, v: 0.12 * v });
    },
  };

  // Ein Wandbett über dem vorhandenen Bett lässt die Laufwege und die Treppe frei.
  // Das Grundhaus liefert Bild, Deckenmaße und Altersvorlieben wie unten.
  for (const [name, basis] of [['koje', 'bed_kid'], ['doppelkoje', 'bed_double']]) {
    const t = PS.Packs.def('grundhaus').types[basis], wall = 23;
    TYPES[T(name)] = {
      w: t.w, h: t.h, layer: PS.LAYER.FURN, place: 'innen', wall, movable: false,
      tags: t.tags, sprite: t.sprite, draw: t.draw, tap: t.tap,
      use: Object.assign({}, t.use, { sitY: wall + t.use.sitY, stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'] }),
      overlay(x, y, w, h) {
        const rechts = x + w - 2;
        R(x + 1, y + h, 2, wall - h, C.woodDark);
        for (let i = 0; i < 4; i++) R(rechts - 6, y + h + 4 * i, 6, 2, C.woodLight);
        R(rechts - 7, y + h - 2, 2, 17, C.woodDark);
        R(rechts, y + h - 2, 2, 17, C.woodDark);
      },
    };
  }
  PS.Packs.addTo(ID, { types: TYPES, poses: POSES, particles: PARTICLES, icons: ICONS, sounds: SOUNDS });
  Object.assign(API, { _dinge: { drawKarton, drawPforte, drawKaefig, drawWagen, drawSchild, drawLaterne } });
})(globalThis.PS = globalThis.PS || {});
