// Pack „Wald“, Teil 4: Tiere als Objekte (keine pets, die Grenze 12/6 bleibt für haustiere und bauernhof frei).
// Igel (läuft schnuppernd umher, rollt sich ein, Winterschlaf im Blätternest), Eichhörnchen (flitzt am Birkenstamm,
// versteckt und findet Nüsse, im Frühling wächst ein Bäumchen), Reh (schüchtern hinter seinem Baum, kommt näher,
// wenn es ruhig ist), Specht (klopft), Eule in der Baumhöhle (schläft tags, ruft in der Dämmerung „huhu“).
// Tiere haben Umriss bzw. dunkle Kanten, Augen 1 px C.ink, nie leuchtend; niemand flieht panisch oder jagt.
// Bewegung: type.tick (ohne Allokation; der Igel läuft über PS.World.moveObject, das Reh zeigt seinen Mut nur in
// der Zeichnung); Entscheidungen 1× je Spielsekunde in tickSlow (eine Schleife).
// HD (plan/04 §5.4): type.sprite zeichnet den Baum bzw. den Igel aus art/wald.json (Jahreszeit, Zustand,
// Animation nach S.time); das Tier am Baum (Eichhörnchen, Reh, Specht, Eule), Nusshäufchen und Bäumchen setzt
// overlay mit A.spr an die Punkte aus draw, auf Halbpixel. Das Reh steht hinter Baum und Busch: type.sprite ist
// das Reh (spriteOpts.dx = sein Mut), overlay legt Baum und Busch einmal davor (ohne Kern-underlay kein doppeltes
// Baumbild). draw bleibt als Rückfall ohne Bilddaten (H3 löscht es).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'wald', ORT = 'wald';
  const N = (k) => ID + ':' + k;
  const api = PS.Packs.def(ID).api;
  const SND = api.SND, POSE = api.POSE, PT = api.PT;
  const IGEL = N('igel'), HOERNCHEN = N('eichhoernchen'), REH = N('reh'), SPECHT = N('spechtbaum'), EULE = N('eulenbaum');

  const IGEL_C = '#9a7d68', IGEL_D = U.mix('#9a7d68', C.ink, 0.4), IGEL_H = U.mix('#9a7d68', C.white, 0.35);
  const GESICHT = '#e8c9a8';
  const ROT = '#d9773a', ROT_D = U.mix('#d9773a', C.ink, 0.3), ROT_H = U.mix('#d9773a', C.white, 0.3);
  const NUSS = '#9a6a44';
  const SPROSS = C.green, SPROSS_H = U.mix(C.green, C.white, 0.35);
  const REH_C = '#c98f5a', REH_D = U.mix('#c98f5a', C.ink, 0.35), REH_H = U.mix('#c98f5a', C.white, 0.4);
  const SPECHT_C = '#4a3d3d', SPECHT_D = U.mix('#4a3d3d', C.ink, 0.3);
  const EULE_C = '#a8825e', EULE_D = U.mix('#a8825e', C.ink, 0.35), EULE_H = U.mix('#a8825e', C.white, 0.4);
  const SCHNABEL = '#e8a33c', LOCH = '#4a3328', LOCH_R = U.mix('#4a3328', C.brown, 0.5);
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];

  const ortVon = (o) => api.ortVon(o);
  const sichtbar = (S, o) => api.sichtbar(S, o);
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const feel = (S, c, art, n) => { if (c) PS.Feelings.cause(S, c, art, { staerke: n || 1, quelle: ID }); };
  const besetzt = (o) => !!o.occ && (!!o.occ[0] || !!o.occ[1]);
  const winter = (S) => PS.Cal.season(S) === 'winter';
  const saison = api.saison, anim = api.anim, bild = api.bild;

  // Bildnamen (einmal gebaut; Frames siehe art-src/wald.mjs)
  const B = {
    igel: IGEL, igelLinks: N('igel.links'), lauf: N('igel.lauf'), laufLinks: N('igel.lauf.links'),
    kugel: N('igel.kugel'), igelWinter: N('igel.winter'),
    birke: api.jeSaison(HOERNCHEN), hoernchen: HOERNCHEN + '.tier', hoernchenLauf: HOERNCHEN + '.tier.lauf',
    hoernchenNuss: HOERNCHEN + '.tier.nuss', nuss: HOERNCHEN + '.nuss', spross: HOERNCHEN + '.spross',
    rehBaum: api.jeSaison(REH), reh: REH + '.tier', rehOhr: REH + '.tier.ohr', rehGrasen: REH + '.tier.grasen',
    spechtBaum: api.jeSaison(SPECHT), specht: SPECHT + '.vogel', spechtSchlaf: SPECHT + '.vogel.schlaf', klopf: SPECHT + '.vogel.klopf',
    eulenBaum: api.jeSaison(EULE), euleSchlaf: EULE + '.eule.schlaf', euleBlinzeln: EULE + '.eule.blinzeln',
    euleWach: EULE + '.eule.wach', euleRuf: EULE + '.eule.ruf',
  };
  const saisonBild = (t, S) => t[saison(S)] || t.sommer;
  const SAISON_ZUSTAENDE = ['fruehling', 'sommer', 'herbst', 'winter'];

  // ---------------------------------------------------------------------------
  // Igel
  function igelZiel(S, o) {
    const s = o.state, L = PS.Loc.of(o);
    if (!(s.heim >= 0)) s.heim = Math.round(o.x);
    s.ziel = U.clamp(Math.round(s.heim + U.rand(-35, 35)), 0, L.width - 12);
  }

  // Eichhörnchen: hoch oder runter flitzen; unten versteckt es eine Nuss (oder findet eine wieder)
  function flitzen(S, o) {
    const s = o.state;
    s.oben = s.oben ? 0 : 1;
    s.open = 1.5;
    const r = api.rechteck(o), loc = ortVon(o), zeigen = sichtbar(S, o);
    if (!s.oben) {
      if (!s.finden && s.nuesse < 4) {
        s.nuesse++;
        const d = api.daten(S);
        d.nuesse = Math.min(1e6, d.nuesse + 1);
        if (s.nuesse >= 4) s.finden = 1;
        if (zeigen) PS.Sim.puff(S, loc, 'sand', r.x + 12, r.y + r.h - 1, 4, { vy: -24, g: 130, life: 0.7, floor: r.y + r.h, spread: 4 });
      } else if (s.nuesse > 0) {
        s.nuesse--;
        if (s.nuesse <= 0) s.finden = 0;
        if (zeigen) PS.Sim.puff(S, loc, PT.nuss, r.x + 12, r.y + r.h - 2, 1, { vy: -40, vx: 0, g: 200, life: 1, floor: r.y + r.h });
      } else s.finden = 0;
    }
    if (zeigen) sfx(SND.hoernchen);
  }

  function hoernchen(A, x, y, k, nuss) {
    A.R(x, y - 4, 4, 3, ROT);
    A.R(x + 3, y - 6, 3, 3, ROT);
    A.P(x + 3, y - 7, ROT_D);
    A.P(x + 5, y - 5, C.ink);
    A.R(x - 3, y - 8, 3, 5, ROT_H);
    A.P(x - 2, y - 9, ROT_H);
    A.P(x, y - 1, ROT_D); A.P(x + 3, y - 1 - k, ROT_D);
    if (nuss) A.R(x + 5, y - 4, 2, 2, NUSS);
  }

  // Reh: wie mutig? Ruhige Figuren locken, laufende lassen es zurückgucken, Zuschauer holen es ganz heraus
  function rehZiel(S, o) {
    const cx = o.x + 12, loc = ortVon(o);
    let laut = false, schauer = besetzt(o);
    for (const c of S.chars) {
      if (ortVon(c) !== loc || Math.abs(c.x - cx) > 80) continue;
      if (c.mode === 'walk' || c.mode === 'held' || c.mode === 'fall') laut = true;
    }
    o.state._ziel = schauer ? 1 : laut ? 0 : 0.75;
  }

  // Reh: Bild nach Mut (grasen, Ohrwackeln) und Versatz aus dem Versteck (logisch, Halbpixel)
  const rehMut = (s) => U.clamp(s.mut || 0, 0, 1);
  const rehDx = (s) => 18 - rehMut(s) * 16;
  const REH_OPT = { dx: 0 };
  function rehBild(s, S) {
    const grasen = rehMut(s) > 0.95 && Math.sin(S.time * 0.6) > 0.5;
    const ohr = s.wiggle > 0 && Math.floor(S.time * 8) % 2 === 1;
    return grasen ? B.rehGrasen : ohr ? B.rehOhr : B.reh;
  }

  // Eule wach? In der Dämmerung und nachts; tagsüber nur kurz nach dem Antippen (ein Auge)
  const eulenNacht = (S) => PS.Cal.daylight(S) < 0.6;

  // ---------------------------------------------------------------------------
  const types = {
    [IGEL]: {
      w: 12, h: 8, movable: true, layer: PS.LAYER.SMALL, place: 'aussen', tags: ['tier', 'natur'],
      state: { dir: 1, ziel: -1, heim: -1 }, persist: ['heim', 'dir'],
      spriteStates: ['links', 'lauf', 'lauf.links', 'kugel', 'winter'],
      sprite(o, S) {
        const s = o.state;
        if (winter(S)) return B.igelWinter;            // Winterschlaf im Blätternest
        if (s.open > 0) return B.kugel;
        const links = (s.dir || 1) < 0;
        if (s._lauf) return anim(links ? B.laufLinks : B.lauf, S.time);
        return links ? B.igelLinks : B.igel;
      },
      draw(x, y, w, h, s, S) {
        const A = PS.Art, R = A.R, P = A.P, f = api.farben(S);
        const schlaf = f.winter;
        if (schlaf) { R(x - 1, y + 6, 14, 2, f.haufen[0]); P(x + 1, y + 5, f.haufen[1]); P(x + 10, y + 5, f.haufen[2]); }
        if (schlaf || s.open > 0) {
          A.box(x + 2, y + 2, 8, 6, IGEL_C);
          R(x + 3, y + 1, 6, 1, IGEL_D);
          P(x + 2, y + 1, IGEL_D); P(x + 5, y, IGEL_D); P(x + 9, y + 1, IGEL_D); P(x + 10, y + 3, IGEL_D); P(x + 1, y + 4, IGEL_D);
          P(x + 4, y + 3, IGEL_H); P(x + 7, y + 4, IGEL_H);
          if (schlaf) { P(x + 4, y + 1, f.haufen[0]); P(x + 7, y + 1, f.haufen[2]); }
          return;
        }
        const d = (s.dir || 1) >= 0;
        const k = s._lauf ? Math.floor(S.time * 6) % 2 : 0;
        const bx = d ? x : x + 3;
        A.box(bx, y + 2, 9, 5, IGEL_C);
        R(bx + 1, y + 1, 7, 1, IGEL_D);
        P(bx + 1, y, IGEL_D); P(bx + 4, y, IGEL_D); P(bx + 7, y, IGEL_D); P(d ? bx - 1 : bx + 9, y + 3, IGEL_D);
        P(bx + 3, y + 3, IGEL_H); P(bx + 6, y + 4, IGEL_H);
        const fx = d ? x + 8 : x;
        R(fx, y + 4, 4, 3, GESICHT);
        P(d ? fx + 4 : fx - 1, y + 5, C.ink);
        P(d ? fx + 2 : fx + 1, y + 4, C.ink);
        P(bx + 2, y + 7, IGEL_D); P(bx + 6, y + 7 - k, IGEL_D);
      },
      tap(S, o, r) {
        const loc = ortVon(o);
        if (winter(S)) {
          o.state.wiggle = 0.6;
          PS.Sim.puff(S, loc, 'zzz', r.cx + 2, r.y - 2, 1, { vx: 5, vy: -8, life: 2 });
          sfx(SND.igel, { pitch: 0.8, volume: 0.5 });
          return;
        }
        o.state.open = 1.6;
        sfx(SND.igel);
        PS.Sim.puff(S, loc, 'sparkle', r.cx, r.y - 1, 3, { spread: 4 });
      },
      // Laufen über PS.World.moveObject (K7/K16): ganze Pixel, objectMoved nur beim Pixelwechsel. Den Bruchteil
      // (7 px/s sind bei 60 Bildern je Sekunde 0,12 px) merkt sich s._x; wer den Igel versetzt, setzt ihn zurück.
      tick(S, o, dt) {
        const s = o.state;
        if (o.held || o.fallY != null || s.open > 0 || !(s.ziel >= 0) || besetzt(o) || winter(S)) { s._lauf = 0; return; }
        let x = typeof s._x === 'number' && s._x - o.x < 1 && o.x - s._x < 1 ? s._x : o.x;
        const dx = s.ziel - x;
        if (dx < 0.3 && dx > -0.3) { s._lauf = 0; return; }
        const step = Math.min(dx < 0 ? -dx : dx, 7 * dt);
        x += dx > 0 ? step : -step;
        s._x = x;
        s.dir = dx > 0 ? 1 : -1;
        s._lauf = 1;
        if (Math.round(x) !== o.x) PS.World.moveObject(S, o, { x: Math.round(x), reason: IGEL });
      },
      use: {
        ads: { fun: 8 }, need: 'fun', rate: 8, dur: 5, pose: POSE.leise, slots: [-6, 18], stages: ALLE,
        end(S, c, o, interrupted) {
          if (interrupted) return;
          feel(S, c, 'zufrieden', 2);
          if (sichtbar(S, o)) {
            const r = api.rechteck(o);
            PS.Sim.puff(S, ortVon(o), 'heart', r.cx, r.y - 2, 2, { vy: -14 });
            sfx(SND.igel, { volume: 0.7 });
          }
        },
      },
    },

    [HOERNCHEN]: {
      w: 20, h: 34, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['tier', 'natur', 'baum'],
      state: { oben: 1, nuesse: 0, finden: 0, spross: 0 }, persist: ['oben', 'nuesse', 'finden', 'spross'],
      spriteStates: SAISON_ZUSTAENDE.concat(['tier', 'tier.lauf', 'tier.nuss', 'nuss', 'spross']),
      sprite(o, S) { return saisonBild(B.birke, S); },
      // Nusshäufchen (Pivot = (x+8+3i, y+34)), Bäumchen (x+9+4i, y+34), Eichhörnchen (hx, hy) wie in draw
      overlay(x, y, w, h, s, S) {
        const A = PS.Art;
        for (let i = 0; i < (s.nuesse || 0) && i < 4; i++) bild(A, B.nuss, x + 8 + i * 3, y + 34);
        for (let i = 0; i < (s.spross || 0) && i < 3; i++) bild(A, B.spross, x + 9 + i * 4, y + 34);
        const oben = !!s.oben, lauf = s.open > 0;
        let hx, hy;
        if (lauf) {
          const p = 1 - Math.min(1, s.open / 1.5), q = oben ? p : 1 - p;    // q: 0 = unten, 1 = oben
          if (q < 0.3) { hx = x + 11 - (q / 0.3) * 5; hy = y + 34; }
          else { hx = x + 6; hy = y + 34 - ((q - 0.3) / 0.7) * 22; }
        } else if (oben) { hx = x + 7; hy = y + 12; }
        else { hx = x + 11; hy = y + 34; }
        bild(A, lauf ? anim(oben ? B.hoernchenLauf : B.hoernchenNuss, S.time) : B.hoernchen, hx, hy);
      },
      draw(x, y, w, h, s, S) {
        const A = PS.Art, R = A.R, P = A.P, f = api.farben(S);
        R(x - 3, y, 14, 8, f.laub); R(x - 1, y - 2, 10, 3, f.laub); R(x, y + 1, 5, 2, f.laubH);
        P(x + 7, y + 3, f.akzent[0]); P(x - 1, y + 5, f.akzent[1]);
        if (f.winter) R(x - 1, y - 2, 10, 1, C.white);
        R(x + 2, y + 6, 4, 28, f.birke);
        R(x + 2, y + 12, 2, 1, f.birkeD); R(x + 4, y + 18, 2, 1, f.birkeD); R(x + 2, y + 25, 3, 1, f.birkeD); R(x + 3, y + 30, 2, 1, f.birkeD);
        R(x + 6, y + 12, 6, 1, f.birkeD); P(x + 11, y + 11, f.laub);
        for (let i = 0; i < (s.nuesse || 0) && i < 4; i++) { R(x + 8 + i * 3, y + 33, 2, 1, f.bodenD); P(x + 8 + i * 3, y + 32, f.boden); }
        for (let i = 0; i < (s.spross || 0) && i < 3; i++) {
          const sx = x + 9 + i * 4;
          R(sx, y + 29, 1, 5, SPROSS); P(sx - 1, y + 29, SPROSS_H); P(sx + 1, y + 30, SPROSS_H);
        }
        // Eichhörnchen: oben auf dem Ast, unten am Boden, dazwischen flitzt es am Stamm
        const oben = !!s.oben;
        let hx, hy;
        if (s.open > 0) {
          const p = 1 - Math.min(1, s.open / 1.5), q = oben ? p : 1 - p;    // q: 0 = unten, 1 = oben
          if (q < 0.3) { hx = Math.round(x + 11 - (q / 0.3) * 5); hy = y + 34; }
          else { hx = x + 6; hy = Math.round(y + 34 - ((q - 0.3) / 0.7) * 22); }
        } else if (oben) { hx = x + 7; hy = y + 12; }
        else { hx = x + 11; hy = y + 34; }
        hoernchen(A, hx, hy, s.open > 0 ? Math.floor(S.time * 8) % 2 : 0, !oben && s.open > 0);
      },
      tap(S, o) {
        if (o.state.open > 0) { sfx(SND.hoernchen, { pitch: 1.15 }); return; }
        flitzen(S, o);
      },
      use: {
        ads: { fun: 11 }, need: 'fun', rate: 11, dur: 4, pose: POSE.sammeln, slots: [16], stages: ALLE,
        end(S, c, o, interrupted) {
          if (interrupted) return;
          const s = o.state;
          s.oben = 1;
          s.finden = 0;
          flitzen(S, o);          // runter: versteckt die Nuss der Figur
          feel(S, c, 'verspielt', 2);
          if (sichtbar(S, o)) PS.Sim.puff(S, ortVon(o), 'heart', c.x, c.y - 24, 1, { vy: -14 });
        },
      },
    },

    [REH]: {
      w: 36, h: 44, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['tier', 'natur', 'baum'],
      state: { mut: 0 }, persist: [],
      spriteStates: SAISON_ZUSTAENDE.concat(['tier', 'tier.ohr', 'tier.grasen']),
      // Reh (Pivot = (hx, y+44), hx = x + dx), dann Baum und Busch davor: es schaut aus dem Versteck heraus.
      // dx versetzt auch overlay (Vertrag), darum steht der Baum bei x - dx wieder an seinem Platz.
      sprite(o, S) { return rehBild(o.state, S); },
      spriteOpts(o) { REH_OPT.dx = rehDx(o.state); return REH_OPT; },
      overlay(x, y, w, h, s, S) { bild(PS.Art, saisonBild(B.rehBaum, S), x - rehDx(s), y + h); },
      draw(x, y, w, h, s, S) {
        const A = PS.Art, R = A.R, P = A.P, f = api.farben(S);
        const mut = U.clamp(s.mut || 0, 0, 1);
        const hx = Math.round(x + 18 - mut * 16), by = y + 26;
        // Reh (blickt nach links, aus dem Versteck heraus)
        R(hx + 5, by + 7, 1, 11, REH_D); R(hx + 8, by + 7, 1, 11, REH_D); R(hx + 12, by + 7, 1, 11, REH_D); R(hx + 15, by + 7, 1, 11, REH_D);
        A.box(hx + 3, by, 15, 8, REH_C);
        R(hx + 5, by + 5, 11, 2, REH_H);
        P(hx + 8, by + 2, C.white); P(hx + 11, by + 3, C.white); P(hx + 14, by + 2, C.white); P(hx + 17, by + 1, C.white);
        const grasen = mut > 0.95 && Math.sin(S.time * 0.6) > 0.5;
        const hy = grasen ? by + 3 : by - 9;
        R(hx + 3, grasen ? by + 1 : by - 5, 3, grasen ? 4 : 6, REH_C);
        A.box(hx, hy, 7, 5, REH_C);
        R(hx - 1, hy + 2, 2, 2, REH_H); P(hx - 1, hy + 2, C.ink); P(hx + 2, hy + 1, C.ink);
        const ew = s.wiggle > 0 ? Math.floor(S.time * 8) % 2 : 0;
        R(hx + 4, hy - 3 + ew, 2, 3, REH_C); P(hx + 4, hy - 2 + ew, C.cheek); R(hx + 6, hy - 2, 2, 2, REH_D);
        // Versteck: Baum und Busch davor
        R(x + 26, y + 6, 9, 38, f.stamm); R(x + 26, y + 6, 2, 38, f.stammH); R(x + 33, y + 6, 2, 38, f.stammD);
        R(x + 20, y, 16, 8, f.laub); R(x + 22, y - 3, 12, 4, f.laub); P(x + 25, y + 2, f.laubH); P(x + 31, y + 4, f.akzent[0]);
        if (f.winter) R(x + 22, y - 3, 12, 1, C.white);
        R(x + 18, y + 36, 18, 8, f.laubD); R(x + 20, y + 33, 14, 4, f.laub); P(x + 23, y + 34, f.laubH); P(x + 29, y + 35, f.akzent[1]);
      },
      tap(S, o, r) {
        const s = o.state;
        s.wiggle = 1;
        s.mut = Math.min(1, (s.mut || 0) + 0.3);
        if ((s._ziel || 0) < s.mut) s._ziel = s.mut;
        sfx(SND.reh);
        PS.Sim.puff(S, ortVon(o), s.mut > 0.6 ? 'heart' : 'sparkle', r.x + 10, r.y + 14, 1, { vy: -12 });
      },
      tick(S, o, dt) {
        const s = o.state;
        const ziel = typeof s._ziel === 'number' ? s._ziel : 0.2;
        const m = s.mut || 0;
        if (m < ziel) s.mut = Math.min(ziel, m + dt * 0.12);
        else if (m > ziel) s.mut = Math.max(ziel, m - dt * 0.25);
      },
      use: {
        ads: { fun: 9, energy: 2 }, need: 'fun', rate: 9, dur: 7, pose: POSE.leise, slots: [-8], stages: ALLE,
        rateMod(S, c, o) { return 0.5 + (o.state.mut || 0); },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          feel(S, c, 'zufrieden', 2);
          if (sichtbar(S, o)) { sfx(SND.reh, { volume: 0.8 }); PS.Sim.puff(S, ortVon(o), 'heart', c.x, c.y - 22, 2, { vy: -12 }); }
        },
      },
    },

    [SPECHT]: {
      w: 14, h: 70, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['tier', 'natur', 'baum'],
      spriteStates: SAISON_ZUSTAENDE.concat(['vogel', 'vogel.schlaf', 'vogel.klopf']),
      sprite(o, S) { return saisonBild(B.spechtBaum, S); },
      // Specht an der rechten Stammseite: Pivot = (x+11, y+44); klopft nach dem Antippen, schläft nachts
      overlay(x, y, w, h, s, S) {
        const klopf = s.open > 0, schlaf = PS.Cal.daylight(S) < 0.4 && !klopf;
        bild(PS.Art, klopf ? anim(B.klopf, S.time) : schlaf ? B.spechtSchlaf : B.specht, x + 11, y + 44);
      },
      draw(x, y, w, h, s, S) {
        const A = PS.Art, R = A.R, P = A.P, f = api.farben(S);
        R(x + 3, y + 4, 8, 66, f.stamm); R(x + 3, y + 4, 2, 66, f.stammH); R(x + 9, y + 4, 2, 66, f.stammD);
        P(x + 6, y + 14, f.stammD); P(x + 7, y + 50, f.stammD); P(x + 8, y + 37, LOCH); P(x + 7, y + 39, LOCH);
        R(x + 11, y + 22, 4, 1, f.stammD);
        R(x + 1, y + 67, 12, 3, f.stamm);
        R(x - 4, y - 4, 22, 10, f.laub); R(x - 1, y - 7, 16, 4, f.laub); R(x, y - 3, 6, 2, f.laubH); R(x + 8, y + 3, 9, 3, f.laubD);
        P(x + 3, y - 1, f.akzent[0]); P(x + 12, y + 1, f.akzent[1]);
        if (f.winter) R(x - 1, y - 7, 16, 1, C.white);
        // Specht an der rechten Stammseite, schaut zum Stamm
        const schlaf = PS.Cal.daylight(S) < 0.4 && !(s.open > 0);
        const pk = s.open > 0 ? Math.floor(S.time * 8) % 2 : 0;
        const bx = x + 11;
        R(bx, y + 34, 3, 7, SPECHT_C); R(bx + 1, y + 36, 1, 3, C.white); P(bx + 2, y + 35, SPECHT_D); R(bx + 1, y + 41, 1, 2, SPECHT_D);
        R(bx - pk, y + 31, 3, 3, SPECHT_C); P(bx + 1 - pk, y + 30, C.red); P(bx + 2 - pk, y + 31, C.red);
        if (schlaf) P(bx - pk, y + 32, SPECHT_D);
        else { P(bx - pk, y + 32, C.white); P(bx - 1 - pk, y + 32, C.greyDark); }
      },
      tap(S, o, r) {
        o.state.open = 1.2;
        sfx(SND.specht);
        PS.Sim.puff(S, ortVon(o), PT.span, r.x + 10, r.y + 33, 4, { spread: 2, vy: -20, g: 160, life: 1.2, floor: r.y + r.h });
      },
    },

    [EULE]: {
      w: 40, h: 84, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['tier', 'natur', 'baum'],
      spriteStates: SAISON_ZUSTAENDE.concat(['eule.schlaf', 'eule.blinzeln', 'eule.wach', 'eule.ruf']),
      sprite(o, S) { return saisonBild(B.eulenBaum, S); },
      // Eule in der Höhle: Pivot = (x+20, y+54). Tags schläft sie (angetippt: blinzelt), nachts wach (angetippt: ruft)
      overlay(x, y, w, h, s, S) {
        const nacht = eulenNacht(S), getippt = s.open > 0;
        const name = nacht ? (getippt ? anim(B.euleRuf, S.time) : B.euleWach) : getippt ? B.euleBlinzeln : B.euleSchlaf;
        bild(PS.Art, name, x + 20, y + 54);
      },
      draw(x, y, w, h, s, S) {
        const A = PS.Art, R = A.R, P = A.P, f = api.farben(S);
        R(x + 4, y + 8, 32, 26, f.laub); R(x + 8, y + 2, 24, 8, f.laub); R(x, y + 14, 40, 14, f.laub);
        R(x + 8, y + 4, 10, 3, f.laubH); R(x + 2, y + 15, 8, 4, f.laubH);
        R(x + 26, y + 22, 12, 7, f.laubD); R(x + 8, y + 30, 24, 4, f.laubD);
        P(x + 12, y + 10, f.akzent[0]); P(x + 30, y + 14, f.akzent[1]); P(x + 6, y + 24, f.akzent[2]); P(x + 20, y + 20, f.akzent[0]);
        if (f.winter) { R(x + 8, y + 1, 24, 2, C.white); R(x + 1, y + 13, 10, 2, C.white); R(x + 28, y + 13, 11, 2, C.white); }
        R(x + 15, y + 32, 10, 52, f.stamm); R(x + 15, y + 32, 2, 52, f.stammH); R(x + 23, y + 32, 2, 52, f.stammD);
        R(x + 9, y + 36, 6, 2, f.stamm); R(x + 25, y + 40, 7, 2, f.stamm);
        R(x + 10, y + 80, 20, 4, f.stamm); R(x + 8, y + 82, 4, 2, f.stammD); R(x + 28, y + 82, 5, 2, f.stammD);
        P(x + 19, y + 60, f.stammD); P(x + 21, y + 70, f.stammD);
        R(x + 16, y + 44, 8, 10, LOCH_R); R(x + 17, y + 45, 6, 9, LOCH);
        // Eule: schläft tagsüber in der Höhle, sitzt nachts (oder kurz nach dem Antippen) am Rand
        const nacht = eulenNacht(S), getippt = s.open > 0;
        if (!nacht && !getippt) {
          R(x + 17, y + 47, 6, 7, EULE_C); R(x + 18, y + 50, 4, 4, EULE_H);
          R(x + 17, y + 48, 2, 1, EULE_D); R(x + 21, y + 48, 2, 1, EULE_D); P(x + 20, y + 49, SCHNABEL);
          return;
        }
        const flap = nacht && getippt ? Math.floor(S.time * 4) % 2 : 0;
        R(x + 16, y + 40, 8, 13, EULE_C); R(x + 18, y + 45, 4, 6, EULE_H);
        P(x + 19, y + 47, EULE_D); P(x + 20, y + 49, EULE_D);
        P(x + 16, y + 39, EULE_D); P(x + 23, y + 39, EULE_D);
        R(x + 14, y + 44 - flap, 2, 5, EULE_D); R(x + 24, y + 44 - flap, 2, 5, EULE_D);
        const look = getippt && nacht ? Math.floor(S.time * 2) % 2 : 1;
        if (nacht) R(x + 17, y + 41, 2, 2, C.white);
        else R(x + 17, y + 42, 2, 1, EULE_D);           // tagsüber: ein Auge bleibt verschlafen zu
        R(x + 21, y + 41, 2, 2, C.white);
        if (nacht) P(x + 17 + look, y + 42, C.ink);
        P(x + 21 + look, y + 42, C.ink);
        P(x + 20, y + 43, SCHNABEL);
        P(x + 18, y + 53, SCHNABEL); P(x + 21, y + 53, SCHNABEL);
      },
      tap(S, o, r) {
        const nacht = eulenNacht(S), loc = ortVon(o);
        o.state.open = 1.6;
        if (nacht) sfx(SND.eule);
        else {
          sfx(SND.eule, { pitch: 0.85, volume: 0.45 });
          PS.Sim.puff(S, loc, 'zzz', r.x + 22, r.y + 44, 1, { vx: 5, vy: -8, life: 2 });
        }
        PS.Sim.puff(S, loc, PT.blatt, r.cx, r.y + 18, 3, { spread: 14, vy: 4, g: 30, life: 2.2, color: api.farben(S).laub });
      },
    },
  };

  // ---------------------------------------------------------------------------
  // 1× je Spielsekunde: Igel sucht ein neues Ziel, Eichhörnchen flitzt, Reh fasst Mut, Specht klopft, Eule ruft
  function tickSlow(S) {
    const dl = PS.Cal.daylight(S), kalt = winter(S);
    for (const o of S.objects) {
      const t = o.type;
      if (t !== IGEL && t !== HOERNCHEN && t !== REH && t !== SPECHT && t !== EULE) continue;
      const s = o.state;
      if (o.held) continue;
      const zeigen = sichtbar(S, o);
      if (t === IGEL) {
        if (kalt) {
          if (zeigen && U.chance(0.2)) { const r = api.rechteck(o); PS.Sim.puff(S, ortVon(o), 'zzz', r.cx + 2, r.y - 1, 1, { vx: 5, vy: -8, life: 2 }); }
          continue;
        }
        if (!(s.ziel >= 0) || U.chance(0.12)) igelZiel(S, o);
        if (zeigen && U.chance(0.03)) sfx(SND.igel, { volume: 0.4, at: o });
      } else if (t === HOERNCHEN) {
        if (s.open <= 0 && !besetzt(o) && U.chance(0.05)) flitzen(S, o);
      } else if (t === REH) {
        const vorher = s.mut || 0;
        rehZiel(S, o);
        if (zeigen && vorher < 0.9 && s._ziel >= 0.9 && U.chance(0.5)) sfx(SND.reh, { volume: 0.6, at: o });
      } else if (t === SPECHT) {
        if (dl >= 0.8 && s.open <= 0 && zeigen && U.chance(0.04)) {
          s.open = 1.2;
          sfx(SND.specht, { volume: 0.6, at: o });
        }
      } else {
        const wach = dl < 0.6;
        if (wach && !s._wach && zeigen) sfx(SND.eule, { volume: 0.8, at: o });
        s._wach = wach;
        if (wach && zeigen && U.chance(0.03)) sfx(SND.eule, { volume: 0.6, at: o });
        if (!wach && zeigen && U.chance(0.12)) {
          const r = api.rechteck(o);
          PS.Sim.puff(S, ortVon(o), 'zzz', r.x + 22, r.y + 46, 1, { vx: 5, vy: -8, life: 2 });
        }
      }
    }
  }

  // Frühling: aus einer vergessenen Nuss wächst morgens manchmal ein Bäumchen (höchstens 3)
  function dayStart(e) {
    if (PS.Cal.season(e.S) !== 'fruehling') return;
    for (const o of e.S.objects) {
      if (o.type !== HOERNCHEN) continue;
      const s = o.state;
      if (s.nuesse > 0 && (s.spross || 0) < 3 && U.chance(0.5)) {
        s.nuesse--;
        s.spross = (s.spross || 0) + 1;
        if (s.nuesse <= 0) s.finden = 0;
      }
    }
  }

  const placements = [
    { id: N('igel'), type: IGEL, loc: ORT, level: 0, x: 70 },
    { id: N('eulenbaum'), type: EULE, loc: ORT, level: 0, x: 92 },
    { id: N('eichhoernchen'), type: HOERNCHEN, loc: ORT, level: 0, x: 212 },
    { id: N('reh'), type: REH, loc: ORT, level: 0, x: 376 },
    { id: N('specht'), type: SPECHT, loc: ORT, level: 0, x: 420 },
  ];

  PS.Packs.addTo(ID, { types, placements, tickSlow, on: { dayStart } });
  api.tiere = { tickSlow, dayStart, flitzen, rehZiel, igelZiel, IGEL, HOERNCHEN, REH, SPECHT, EULE, bilder: B };
})(globalThis.PS = globalThis.PS || {});
