// Pack „Ausflug“, Datei 2 von 4: Dinge an Land.
// Hang (Winter: rodeln mit Schlitten, sonst hinunterkullern; Antippen: Schneeball, Ball oder Blätter rollen
// hinunter), Spielwiese (Schneemann / Laubhaufen / Blumenwiese), Picknickdecke (Snack durchwechseln, im
// Winter Kakao; mitgebrachtes Gericht aus kochen wird hier gegessen), Drachenkiste und Drachen als Ding und
// Hand-Ding, Baumstamm-Bank mit Eichhörnchen, Laterne, Heimweg (Portal nach Hause). Hand-Ding Blumenstrauß.
// Posen dazu. Drachen, Bank und Laterne sind im Katalog ausgeblendet (Dubletten zu wetter und einrichten).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'ausflug';
  const N = (k) => ID + ':' + k;
  const def = PS.Packs.def(ID);
  const api = (def && def.api) || {};
  const F = api._farben || {};
  const T = api.T || {}, ITEM = api.ITEM || {};
  const HANG_W = api.HANG_W || 116, HANG_H = api.HANG_H || 64;
  const jz = (S) => api.jz(S);
  const hangRel = (x, y, p) => api._hangRel(x, y, p);
  const hangPunkt = (o, p) => api.hangPunkt(o, p);
  const laufzeit = (c) => api._laufzeit(c);
  const gefuehl = (S, c, art, st) => api._gefuehl(S, c, art, st);
  const sichtbar = (S, o) => api._sichtbar(S, o);
  const ortVon = (e) => api._ortVon(e);

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const GROSSE = ['kind', 'teen', 'erwachsen', 'senior'];
  // Arme und Beine als feste Paare (kein Anlegen je Bild)
  const ARME_UNTEN = [0, 0], ARME_HOCH = [1, 1], ARM_R = [0, 1], ARM_L = [1, 0];
  const BEINE_0 = [0, 0];
  const LAUFEN = [[0, 0], [-1, 0], [0, 0], [0, -1]];
  const phaseOf = (c) => (c._ausflug ? c._ausflug.p : 0);
  const modeOf = (c) => (c._ausflug ? c._ausflug.m : '');
  const boden = (o) => { const L = PS.Loc.of(o); return L && L.floorY ? L.floorY(o.level || 0) : 190; };
  const PKT = { x: 0, y: 0 };

  // Farben (einmal gemischt)
  const SCHNEE = F.SCHNEE || C.white, SCHNEE_D = F.SCHNEE_D || C.greyLight;
  const SCHL = C.red, SCHL_L = U.mix(C.red, C.white, 0.35), KUFE = C.woodDark;
  // Winterdecke kräftig blau, damit sie sich vom Schnee abhebt
  const DECKE_W = U.mix(C.blue, C.ink, 0.1), DECKE_W2 = U.mix(C.blue, C.white, 0.4), DECKE_L = U.mix(C.red, C.white, 0.4);
  const KORB = C.woodLight, KORB_L = U.mix(C.woodLight, C.white, 0.35), KORB_D = C.wood;
  const STAMM = U.mix(C.brown, C.wood, 0.4), STAMM_L = U.mix(STAMM, C.white, 0.3);
  const HOERNCHEN = U.mix(C.orange, C.brown, 0.45), HOERNCHEN_L = U.mix(HOERNCHEN, C.white, 0.45);
  const HUT = U.mix(C.purple, C.ink, 0.25), SCHAL = C.red;
  const LAUB = F.LAUB || [C.red, C.orange, C.yellow], BLUMEN = F.BLUMEN || [C.pink, C.yellow, C.purple, C.red];
  const DRACHEN = F.DRACHEN || [C.red, C.blue, C.yellow, C.purple];
  const LICHT = F.LICHT || '#fff3b0';

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5.4, Blatt art/ausflug.*): type.sprite wählt den Frame nach Jahreszeit (jz) und Zustand,
  // overlay setzt bewegte Teile (Schlitten, rollender Ball, Drachen, Schmetterlinge, wirbelndes Laub) mit A.spr
  // an die Stellen der alten Zeichenfunktion; Schnüre bleiben Code auf Halbpixeln (P2). draw bleibt als Rückfall
  // (Mischbetrieb, fehlt das Bild), bis H3 es löscht. Alle Namen einmal gebaut.
  const spr = (name, x, y, flip) => A.spr(name, x, y, flip);
  const bild = (name, x, y, flip) => (api._bild ? api._bild(name, x, y, flip) : false);
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');
  const nr = (v, n) => { const i = v | 0; return i < 0 ? 0 : i >= n ? n - 1 : i; };
  const reihe = (n, f) => { const out = []; for (let i = 0; i < n; i++) out.push(f(i)); return out; };
  const FARBNAME = ['rot', 'blau', 'gelb', 'lila'];
  const WI = (S) => (jz(S) === 'winter' ? 1 : 0);
  const B = {
    heimweg: [N('heimweg'), N('heimweg.winter')],
    hang: [N('hang'), N('hang.winter'), N('hang.winter.leer')],
    schlitten: N('hang.schlitten'), schneeball: reihe(4, (i) => N('hang.schneeball.' + i)),
    ball: N('hang.ball'), blaetter: N('hang.blaetter'),
    schneemann: reihe(5, (i) => N('spielwiese.schneemann.' + i)), huepfen: N('spielwiese.schneemann.huepfen'),
    laub: reihe(4, (i) => N('spielwiese.laub.' + i)), wirbel: reihe(4, (i) => N('spielwiese.wirbel.' + i)),
    fruehling: reihe(4, (i) => N('spielwiese.fruehling.' + i)), sommer: reihe(4, (i) => N('spielwiese.sommer.' + i)),
    falter: ['rosa', 'gelb'].map((f) => [0, 1].map((n) => N('spielwiese.falter.' + f + '.' + n))),
    picknick: ['apfel', 'brot', 'beeren', 'kuchen'].map((n) => N('picknick.' + n)), picknickWinter: N('picknick.winter'),
    // [farbe][leer][winter]
    kiste: reihe(4, (f) => [0, 1].map((l) => [0, 1].map((w) => N('drachenkiste.' + FARBNAME[f] + (l ? '.leer' : '') + (w ? '.winter' : ''))))),
    drache: FARBNAME.map((f) => N('drache.' + f)),
    poseDrache: reihe(4, (f) => 'pose.' + N('drachen') + '.over.' + f),
    ding: FARBNAME.map((f) => N('drachen_ding.' + f)),
    bank: [N('bank'), N('bank.winter')],
    hoernchen: [0, 1].map((w) => reihe(3, (i) => N('bank' + (w ? '.winter' : '') + '.hoernchen.' + i))),
    // [an, aus, aus.nacht][winter]
    laterne: ['an', 'aus', 'aus.nacht'].map((m) => [0, 1].map((w) => N('laterne.' + m + (w ? '.winter' : '')))),
    itemDrachen: ['item.' + ITEM.drachen].concat(FARBNAME.slice(1).map((f) => 'item.' + ITEM.drachen + '.' + f)),
    itemStrauss: 'item.' + ITEM.strauss,
  };
  api._B = B;

  // ---------------------------------------------------------------------------
  // Hang: Zeitplan einer Fahrt (Spielsekunden): hinaufstapfen, bereit, hinuntersausen, jubeln, stehen
  const HANG_DUR = 6.0;
  const hangPhase = (z) => (z < 2.0 ? 1 : z < 2.5 ? 2 : z < 4.1 ? 3 : z < 5.3 ? 4 : 5);
  function hangPos(z) {
    if (z < 2.0) return 1 - z / 2.0;
    if (z < 2.5) return 0;
    if (z < 4.1) { const q = (z - 2.5) / 1.6; return q * q; }
    return 1;
  }
  const BALL_T = 1.6;

  function schlitten(x, y) {
    box(x, y, 14, 4, SCHL);
    R(x + 1, y + 1, 12, 1, SCHL_L);
    R(x + 2, y + 4, 1, 1, KUFE); R(x + 11, y + 4, 1, 1, KUFE);
    R(x, y + 5, 14, 1, KUFE); P(x - 1, y + 4, KUFE);
  }

  function zeichneHang(x, y, w, h, s, S) {
    const z = jz(S);
    const fahrt = s.nutzer ? hangPos(s.zeit) : 1;
    if (z === 'winter') {
      // Kufenspur im Schnee
      for (let i = 1; i < 12; i++) { const p = hangRel(x, y, i / 12); R(p.x, p.y + 1, 2, 1, SCHNEE_D); }
      // Schlitten: unten am Fuß, beim Hinaufstapfen hinter der Figur hergezogen
      let sp = fahrt;
      if (s.nutzer && hangPhase(s.zeit) === 1) sp = Math.min(1, fahrt + 0.1);
      const q = hangRel(x, y, sp);
      const sx = q.x - (s.nutzer ? 7 : 12), sy = q.y - 5;
      schlitten(sx, sy);
    } else {
      // Grasbüschel am Hang
      for (let i = 0; i < 4; i++) { const p = hangRel(x, y, 0.2 + i * 0.22); P(p.x, p.y + 2, C.grassDark); P(p.x + 2, p.y + 3, C.grassDark); }
    }
    // Antippen: etwas rollt hinunter
    if (s.ball > 0) {
      const k = 1 - s.ball / BALL_T, p = hangRel(x, y, k * k);
      const bx = p.x, by = p.y;
      if (s.ballArt === 0) {           // Schneeball wird rollend größer
        const d = 2 + Math.round(k * 4);
        R(bx - (d >> 1), by - d, d, d, C.white);
        R(bx - (d >> 1), by - 1, d, 1, SCHNEE_D);
      } else if (s.ballArt === 2) {    // Blätter purzeln
        const ph = Math.floor(S.time * 8) % 2;
        R(bx - 2, by - 3 - ph, 2, 1, LAUB[0]); R(bx + 1, by - 2 + ph, 2, 1, LAUB[1]); R(bx - 1, by - 1, 2, 1, LAUB[2]);
      } else {                          // rot-weißer Ball
        const ph = Math.floor(S.time * 10) % 2;
        box(bx - 2, by - 5, 5, 5, ph ? C.red : C.white);
        R(bx - 1, by - 3, 3, 1, ph ? C.white : C.red);
      }
    }
  }

  function tippeHang(S, o, r) {
    const s = o.state, z = jz(S);
    s.ball = BALL_T;
    s.ballArt = z === 'winter' ? 0 : z === 'herbst' ? 2 : 1;
    const p = hangPunkt(o, 0);
    PS.Sim.puff(S, ortVon(o), z === 'winter' ? N('schnee') : z === 'herbst' ? N('blatt') : N('bluete'), p.x, p.y - 2, 5,
      { spread: 5, vy: -24, g: 90, life: 0.9, color: BLUMEN[0] });
    PS.Sim.sfx(N('ball_roll'));
    PS.Sim.sfx(z === 'winter' ? N('snow_crunch') : 'pop', { volume: 0.7 });
  }

  function tickHang(S, o, dt) {
    const s = o.state;
    if (s.ball > 0) s.ball = Math.max(0, s.ball - dt);
    if (!s.nutzer) return;
    const vor = hangPhase(s.zeit);
    s.zeit += dt;
    const c = api._figur(S, s.nutzer);
    if (!c || c.mode !== 'use') { s.nutzer = ''; s.zeit = 0; if (c) laufzeit(c).p = 0; return; }
    const lz = laufzeit(c), ph = hangPhase(s.zeit);
    lz.p = ph;
    lz.t = s.zeit;
    if (ph === vor || !sichtbar(S, o)) return;
    const rodeln = lz.m === 'rodeln';
    if (ph === 3) {
      PS.Sim.sfx(rodeln ? N('sled_whoosh') : 'whee', { at: o, pitch: rodeln ? 1 : ((c.voice && c.voice.pitch) || 220) / 220 });
    } else if (ph === 4) {
      const p = hangPunkt(o, 1);
      PS.Sim.puff(S, ortVon(o), rodeln ? N('schnee') : 'sparkle', p.x, p.y - 6, 8, { spread: 6, vy: -30, g: 80, life: 1 });
      PS.Sim.sfx(N('cheer'), { at: o, pitch: ((c.voice && c.voice.pitch) || 220) / 220 });
      PS.Sim.say(c, 'excited', 2);
    }
  }

  // ---------------------------------------------------------------------------
  // Spielwiese: Schneemann (Winter), Laubhaufen (Herbst), Blumenwiese (Frühling, Sommer)
  const FALTER_T = 4, WIRBEL_T = 1.2;

  // Schneekugel: ab 9 px Durchmesser mit zwei Pixeln Rundung, damit sie rund wirkt und nicht eckig
  function kugel(cx, top, d, col) {
    const x = cx - (d >> 1), k = d >= 9 ? 2 : 1;
    R(x + k, top, d - 2 * k, d, C.ink);
    R(x, top + k, d, d - 2 * k, C.ink);
    if (k === 2) R(x + 1, top + 1, d - 2, d - 2, C.ink);
    R(x + k, top + 1, d - 2 * k, d - 2, col);
    R(x + 1, top + k, d - 2, d - 2 * k, col);
    R(x + k, top + 1, 2, 1, C.white);
    R(x + d - k - 2, top + d - 2, 2, 1, SCHNEE_D);
  }

  function schneemann(x, y, w, h, s, S) {
    const y0 = y + h, cx = x + 14, st = s.stufe | 0;
    if (st <= 0) {                                  // frischer Schneehügel zum Bauen
      R(x + 5, y0 - 3, 18, 3, SCHNEE);
      R(x + 8, y0 - 4, 12, 1, C.white);
      P(x + 12, y0 - 2, SCHNEE_D);
      return;
    }
    R(x + 3, y0 - 1, 22, 1, SCHNEE_D);               // Schatten am Boden
    kugel(cx, y0 - 11, 12, SCHNEE);
    if (st >= 2) {
      kugel(cx, y0 - 19, 9, SCHNEE);
      if (st >= 4) { P(cx, y0 - 16, C.ink); P(cx, y0 - 13, C.ink); }      // Knöpfe
    }
    if (st >= 3) {
      const hop = st >= 4 && s.wirbel > 0 ? Math.round(Math.abs(Math.sin(S.time * 12)) * 2) : 0;
      kugel(cx, y0 - 25, 7, SCHNEE);
      P(cx - 2, y0 - 23, C.ink); P(cx + 1, y0 - 23, C.ink);             // Augen
      if (st >= 4) {
        R(cx, y0 - 21, 3, 1, C.orange);                                 // Möhrennase
        R(cx - 4, y0 - 26 - hop, 9, 1, HUT); R(cx - 2, y0 - 29 - hop, 5, 3, HUT);   // Hut
        R(cx - 2, y0 - 28 - hop, 5, 1, C.red);
        R(cx - 4, y0 - 19, 9, 2, SCHAL); R(cx + 2, y0 - 17, 2, 3, SCHAL);         // Schal
        P(cx - 6, y0 - 15, C.woodDark); P(cx - 7, y0 - 16, C.woodDark); P(cx - 8, y0 - 17, C.woodDark);   // Arme
        P(cx + 5, y0 - 15, C.woodDark); P(cx + 6, y0 - 16, C.woodDark); P(cx + 7, y0 - 17, C.woodDark);
      } else {
        P(cx, y0 - 21, C.inkSoft);
      }
    }
  }

  function laubhaufen(x, y, w, h, s, S) {
    const y0 = y + h, n = s.laub | 0;
    if (n <= 0) {                                    // flach gesprungen: Blätter liegen verstreut
      for (let i = 0; i < 6; i++) R(x + 1 + i * 4 + (i % 2), y0 - 1 - (i % 2), 2, 1, LAUB[i % 3]);
    } else {
      const bw = 10 + n * 5, bx = x + 14 - (bw >> 1);
      R(bx, y0 - 3, bw, 3, LAUB[1]);
      R(bx + 2, y0 - 5, bw - 4, 2, LAUB[0]);
      if (n >= 2) R(bx + 4, y0 - 7, bw - 8, 2, LAUB[2]);
      if (n >= 3) R(bx + 7, y0 - 9, bw - 14, 2, LAUB[1]);
      for (let i = 0; i < 5; i++) P(bx + 2 + ((i * 7) % (bw - 3)), y0 - 2 - (i % 3) * 2, LAUB[(i + 2) % 3]);
    }
    if (s.wirbel > 0) {                              // Blätter wirbeln
      const k = 1 - s.wirbel / WIRBEL_T, t = S.time;
      for (let i = 0; i < 6; i++) {
        const lx = Math.round(x + 4 + i * 4 + Math.sin(t * 6 + i) * 3);
        const ly = Math.round(y0 - 8 - Math.sin(k * Math.PI) * (10 + (i % 3) * 4));
        R(lx, ly, 2, 1, LAUB[i % 3]);
      }
    }
  }

  // Blumen: x-Versatz, Stängelhöhe
  const BLUMEN_POS = [[2, 4], [6, 6], [10, 3], [14, 7], [18, 4], [22, 6], [25, 3]];
  function blumenwiese(x, y, w, h, s, S, sommer) {
    const y0 = y + h, gras = A.theme('grasDunkel', C.grassDark);
    R(x + 1, y0 - 1, w - 2, 1, gras);
    for (let i = 0; i < BLUMEN_POS.length; i++) {
      const fx = x + BLUMEN_POS[i][0], hgt = BLUMEN_POS[i][1] + (sommer ? 2 : 0), fy = y0 - hgt - 2;
      const col = BLUMEN[(s.farbe + i) % 4];
      R(fx, fy + 1, 1, hgt + 1, gras);
      R(fx - 1, fy, 3, 1, col); P(fx, fy - 1, col); P(fx, fy + 1, col); P(fx, fy, C.yellow);
    }
    if (s.falter > 0) {                              // Schmetterlinge kommen
      const t = S.time;
      for (let i = 0; i < 2; i++) {
        const bx = Math.round(x + 8 + i * 12 + Math.sin(t * 2 + i * 3) * 6), by = Math.round(y0 - 16 - i * 4 + Math.sin(t * 3 + i) * 3);
        const col = i ? C.yellow : C.pink;
        if (Math.floor(t * 4 + i) % 2) { R(bx - 2, by, 2, 2, col); R(bx + 1, by, 2, 2, col); } else { R(bx - 1, by - 1, 1, 2, col); R(bx + 1, by - 1, 1, 2, col); }
        P(bx, by, C.inkSoft);
      }
    }
  }

  // Schneemann eine Stufe weiterbauen; liefert true, wenn er gerade fertig geworden ist
  function bauen(S, o, c) {
    const s = o.state;
    if (s.stufe >= 4) return false;
    s.stufe = Math.min(4, (s.stufe | 0) + 1);
    if (s.stufe < 4) return false;
    api.daten(S).schneemaenner++;
    api._album(S, N('schneemann'), c);
    if (sichtbar(S, o)) {
      const L = PS.Loc.of(o);
      PS.Sim.puff(S, ortVon(o), 'sparkle', o.x + 14, L.floorY(o.level || 0) - 30, 10, { spread: 10 });
      PS.Sim.sfx(N('flower_chime'));
    }
    PS.emit(N('schneemann'), { S, o, c: c || null });
    return true;
  }

  function tippeWiese(S, o, r) {
    const s = o.state, z = jz(S), y0 = r.y + r.h;
    if (z === 'winter') {
      if (s.stufe < 4) {
        PS.Sim.puff(S, ortVon(o), N('schnee'), r.cx, y0 - 6 - (s.stufe | 0) * 6, 6, { spread: 6, vy: -26, g: 110, life: 0.8, floor: y0 });
        PS.Sim.sfx(N('snow_pat'));
        bauen(S, o, null);
      } else {
        s.wirbel = WIRBEL_T;                          // der Hut hüpft
        PS.Sim.sfx(N('snow_crunch'), { volume: 0.7 });
        PS.Sim.puff(S, ortVon(o), 'sparkle', r.cx, y0 - 28, 4, { spread: 5 });
      }
    } else if (z === 'herbst') {
      if (s.laub <= 0) {                             // wieder zusammenrechen
        s.laub = 3;
        PS.Sim.sfx('leaves');
      } else {
        s.wirbel = WIRBEL_T;
        PS.Sim.sfx(N('leaves_jump'));
      }
      PS.Sim.puff(S, ortVon(o), N('blatt'), r.cx, y0 - 6, 8, { spread: 10, vy: -34, g: 40, life: 1.6, floor: y0 });
    } else {
      s.farbe = ((s.farbe | 0) + 1) % 4;             // Durchwechseln: andere Blumenfarben
      s.falter = FALTER_T;
      PS.Sim.sfx(N('flower_chime'));
      PS.Sim.puff(S, ortVon(o), 'flower', r.cx, y0 - 10, 3, { spread: 8, vy: -18 });
    }
  }

  function tickWiese(S, o, dt) {
    const s = o.state;
    if (s.falter > 0) s.falter = Math.max(0, s.falter - dt);
    if (s.wirbel > 0) s.wirbel = Math.max(0, s.wirbel - dt);
  }

  function endeWiese(S, c, o, interrupted) {
    const lz = laufzeit(c), m = lz.m, s = o.state;
    lz.p = 0;
    if (interrupted) return;
    if (m === 'bauen') {
      bauen(S, o, c);
      gefuehl(S, c, s.stufe >= 4 ? 'stolz' : 'verspielt', 2);
    } else if (m === 'umarmen') {
      if (sichtbar(S, o)) PS.Sim.puff(S, ortVon(o), 'heart', c.x, c.y - 24, 2, { vy: -14 });
      gefuehl(S, c, 'gluecklich', 2);
    } else if (m === 'springen') {
      s.laub = Math.max(0, (s.laub | 0) - 2);
      s.laubT = 0;
      s.wirbel = WIRBEL_T;
      if (sichtbar(S, o)) PS.Sim.puff(S, ortVon(o), N('blatt'), o.x + 14, c.y - 8, 10, { spread: 12, vy: -40, g: 40, life: 1.6, floor: c.y });
      gefuehl(S, c, 'verspielt', 3);
    } else {
      // Blumen gepflückt: ein Strauß in die Hand (wenn sie frei ist) – zum Verschenken
      if (!c.item && PS.Sim.give(S, c, ITEM.strauss, { data: { farbe: s.farbe | 0 } })) api.daten(S).straeusse++;
      gefuehl(S, c, 'gluecklich', 2);
    }
  }

  // ---------------------------------------------------------------------------
  // Picknickdecke
  const SNACKS = 4;
  function snack(x, y, n, S, winter) {
    R(x, y, 8, 1, C.white);                                   // Teller
    if (winter) {                                             // Thermoskanne und Becher mit Kakao
      box(x - 6, y - 7, 4, 8, C.blue); R(x - 5, y - 8, 2, 1, C.greyDark);
      R(x + 2, y - 3, 3, 3, C.white); R(x + 2, y - 3, 3, 1, C.brown);
      const ph = Math.floor(S.time * 1.5) % 2;
      P(x + 3 + ph, y - 5, C.white); P(x + 4 - ph, y - 7, C.white);
      return;
    }
    if (n === 0) { R(x + 2, y - 3, 3, 3, C.red); P(x + 3, y - 4, C.green); P(x + 2, y - 3, U.mix(C.red, C.white, 0.5)); }
    else if (n === 1) { R(x + 1, y - 3, 6, 3, C.woodLight); R(x + 1, y - 3, 6, 1, C.wood); P(x + 3, y - 2, C.green); }
    else if (n === 2) { P(x + 2, y - 1, C.purple); P(x + 4, y - 1, C.red); P(x + 3, y - 2, C.purple); P(x + 5, y - 1, C.purple); }
    else { R(x + 1, y - 4, 6, 4, C.pink); R(x + 1, y - 4, 6, 1, C.white); P(x + 4, y - 5, C.red); }
  }

  function zeichnePicknick(x, y, w, h, s, S) {
    const y0 = y + h, winter = jz(S) === 'winter';
    const a = winter ? DECKE_W : C.red, b = winter ? DECKE_W2 : C.white;
    R(x, y0 - 3, w, 3, a);
    for (let i = 1; i < 7; i += 2) R(x + i * 6, y0 - 3, 6, 3, b);
    R(x, y0 - 3, w, 1, winter ? U.mix(DECKE_W2, C.white, 0.4) : DECKE_L);
    // Korb mit Henkel
    box(x + 27, y0 - 10, 12, 7, KORB);
    R(x + 28, y0 - 9, 10, 1, KORB_L);
    for (let i = 0; i < 3; i++) R(x + 30 + i * 3, y0 - 8, 1, 4, KORB_D);
    R(x + 29, y0 - 13, 1, 3, KORB_D); R(x + 36, y0 - 13, 1, 3, KORB_D); R(x + 29, y0 - 14, 8, 1, KORB_D);
    if (winter) R(x + 27, y0 - 11, 12, 1, SCHNEE);
    snack(x + 13, y0 - 4, (s.snack | 0) % SNACKS, S, winter);
  }

  function tippePicknick(S, o, r) {
    const s = o.state, winter = jz(S) === 'winter';
    s.snack = ((s.snack | 0) + 1) % SNACKS;
    PS.Sim.sfx('pop');
    PS.Sim.puff(S, ortVon(o), winter ? 'steam' : 'sparkle', r.x + 16, r.y + r.h - 8, 3, { spread: 3, vy: -12 });
  }

  // Mitgebrachtes Essen aus der Küche (kochen, weich) auf der Decke essen
  function picknickEmpfang(S, o, c) {
    if (!c || !c.item) return false;
    const ko = PS.Packs.api('kochen');
    if (!ko) return false;
    const essbar = (typeof ko.istGericht === 'function' && ko.istGericht(c.item)) ||
      (typeof ko.istZutat === 'function' && ko.istZutat(c.item));
    if (!essbar || !PS.Sim.useItem(S, c)) return false;
    if (sichtbar(S, o)) PS.Sim.puff(S, ortVon(o), 'sparkle', o.x + 16, boden(o) - 6, 4, { spread: 6 });
    gefuehl(S, c, 'zufrieden', 2);
    return true;
  }

  // ---------------------------------------------------------------------------
  // Drachen
  const FLIEG_T = 2.2;
  // Drachen 7×7 als Raute (oben kurz, unten lang), Querstab hell, Schwanz mit Schleifen
  const HELL = {};
  const hell = (col) => HELL[col] || (HELL[col] = U.mix(col, C.white, 0.45));
  function drache(cx, top, col) {
    R(cx, top, 1, 1, col);
    R(cx - 1, top + 1, 3, 1, col);
    R(cx - 3, top + 2, 7, 1, hell(col));
    R(cx - 2, top + 3, 5, 1, col);
    R(cx - 1, top + 4, 3, 2, col);
    R(cx, top + 6, 1, 1, col);
    P(cx - 1, top + 1, C.white);
    P(cx + 1, top + 7, C.pink); P(cx, top + 8, C.orange); P(cx + 1, top + 9, C.pink);
  }
  api._drache = drache;

  function zeichneKiste(x, y, w, h, s, S) {
    const y0 = y + h, col = DRACHEN[(s.farbe | 0) % 4];
    R(x + 2, y0 - 4, 2, 4, C.woodDark); R(x + w - 4, y0 - 4, 2, 4, C.woodDark);
    if (s.flieg > 0) {                                // der Drachen hüpft heraus und flattert
      const k = 1 - s.flieg / FLIEG_T;
      const hgt = 4 + Math.round(Math.sin(k * Math.PI) * 18), kx = x + 7 + Math.round(Math.sin(S.time * 7) * 2);
      const ky = y0 - 14 - hgt;
      for (let i = 1; i < 4; i++) P(Math.round(x + 7 + (kx - x - 7) * i / 4), Math.round(y0 - 11 + (ky + 6 - y0 + 11) * i / 4), C.greyLight);
      drache(kx, ky, col);
    } else {
      R(x + 5, y0 - 14, 4, 2, col); P(x + 6, y0 - 15, col); P(x + 6, y0 - 14, C.white);   // schaut heraus
    }
    box(x, y0 - 12, w, 8, C.wood);
    R(x + 1, y0 - 11, w - 2, 1, C.woodLight);
    R(x + 1, y0 - 8, w - 2, 1, C.woodDark);
    P(x + 3, y0 - 10, col); P(x + w - 4, y0 - 10, col);
    if (jz(S) === 'winter') R(x, y0 - 13, w, 1, SCHNEE);
  }

  function tippeKiste(S, o, r) {
    const s = o.state;
    s.farbe = ((s.farbe | 0) + 1) % 4;               // Durchwechseln: nächste Drachenfarbe
    s.flieg = FLIEG_T;
    PS.Sim.sfx(N('kite_flap'));
    PS.Sim.puff(S, ortVon(o), 'sparkle', r.cx, r.y - 4, 4, { spread: 4, color: DRACHEN[s.farbe] });
  }

  // abgestellter Hand-Drachen: Farbe aus itemData (PS.Sim.putDown), sonst aus state
  const drachenFarbe = (s) => (s.itemData && typeof s.itemData.farbe === 'number' ? s.itemData.farbe : s.farbe | 0) % 4;
  function zeichneDrachenDing(x, y, w, h, s) {
    const y0 = y + h, col = DRACHEN[drachenFarbe(s)], hell = U.mix(col, C.white, 0.4);
    // liegender Drachen (flach): Raute, Kreuz, Schwanz mit Schleifen, Schnurrolle
    R(x + 5, y0 - 6, 1, 1, col); R(x + 3, y0 - 5, 5, 1, col); R(x + 1, y0 - 4, 9, 1, col);
    R(x + 3, y0 - 3, 5, 1, col); R(x + 5, y0 - 2, 1, 1, col);
    R(x + 2, y0 - 4, 7, 1, hell);
    P(x + 10, y0 - 3, C.pink); P(x + 12, y0 - 2, C.orange); P(x + 14, y0 - 3, C.pink);
    box(x + 11, y0 - 7, 4, 4, C.woodLight); P(x + 12, y0 - 6, C.white);
  }

  // ---------------------------------------------------------------------------
  // Baumstamm-Bank mit Eichhörnchen, Laterne
  const HOERN_T = 2.4;
  function zeichneBank(x, y, w, h, s, S) {
    const y0 = y + h;
    box(x + 2, y0 - 6, 6, 6, C.wood); box(x + w - 8, y0 - 6, 6, 6, C.wood);
    if (s.hoernchen > 0) {                            // Eichhörnchen klettert aus dem Stamm und guckt
      const k = s.hoernchen, up = Math.round(Math.min(1, (HOERN_T - k) * 4, k * 4) * 5);
      const hx = x + w - 7, hy = y0 - 12 - up;
      R(hx + 4, hy - 2, 3, 6, HOERNCHEN);              // buschiger Schwanz
      box(hx, hy, 5, 5, HOERNCHEN);
      P(hx + 1, hy - 1, HOERNCHEN); P(hx + 1, hy + 2, C.ink); R(hx + 1, hy + 3, 2, 1, HOERNCHEN_L);
    }
    box(x, y0 - 11, w, 6, STAMM);
    R(x + 1, y0 - 10, w - 2, 1, STAMM_L);
    R(x + 1, y0 - 9, 3, 3, C.woodLight); P(x + 2, y0 - 8, C.wood);                // Jahresringe
    for (let i = 0; i < 3; i++) R(x + 8 + i * 6, y0 - 8, 3, 1, C.woodDark);
    if (jz(S) === 'winter') { R(x + 1, y0 - 12, w - 2, 1, SCHNEE); R(x + 3, y0 - 13, w - 8, 1, C.white); }
  }

  function zeichneLaterne(x, y, w, h, s, S, o, night) {
    const y0 = y + h;
    R(x + 4, y + 10, 2, h - 10, C.greyDark);
    R(x + 2, y0 - 2, 6, 2, C.greyDark);
    R(x, y + 1, 10, 2, C.greyDark); P(x + 4, y, C.greyDark); P(x + 5, y, C.greyDark);
    box(x + 1, y + 3, 8, 7, s.on ? LICHT : night ? C.glassNight : C.glass);
    if (s.on) R(x + 3, y + 5, 4, 3, C.lightWarm);
    else R(x + 2, y + 4, 2, 1, C.white);
    if (jz(S) === 'winter') R(x, y, 10, 1, SCHNEE);
  }

  // Heimweg: Wegweiser mit Häuschen und Pfeil nach links (Portal nach Hause)
  function zeichneHeimweg(x, y, w, h, s, S) {
    R(x + 7, y + 9, 2, h - 9, C.woodDark);
    box(x, y + 1, w, 10, C.woodLight);
    R(x + 1, y + 2, w - 2, 1, U.mix(C.woodLight, C.white, 0.35));
    R(x + 8, y + 5, 5, 4, C.wallOut); R(x + 7, y + 4, 7, 1, C.roof); R(x + 9, y + 3, 3, 1, C.roof);
    P(x + 10, y + 7, C.woodDark); P(x + 10, y + 8, C.woodDark);
    R(x + 2, y + 6, 4, 1, C.ink); P(x + 3, y + 5, C.ink); P(x + 3, y + 7, C.ink);
    if (jz(S) === 'winter') R(x, y, w, 1, SCHNEE);
  }

  // ---------------------------------------------------------------------------
  // HD: Frame je Typ (o, S, night) und bewegte Teile (overlay(x, y, w, h, s, S), x/y wie draw, Halbpixel)

  // Hang: Gras bzw. Winter (Schlitten unten geparkt; während der Fahrt ohne, er fährt als Teil mit)
  function hangBild(o, S) {
    if (!WI(S)) return B.hang[0];
    return o.state.nutzer ? B.hang[2] : B.hang[1];
  }
  function hangOverlay(x, y, w, h, s, S) {
    if (s.nutzer && WI(S)) {
      const fahrt = hangPos(s.zeit);
      const q = hangRel(x, y, hangPhase(s.zeit) === 1 ? Math.min(1, fahrt + 0.1) : fahrt);
      spr(B.schlitten, q.x - 7, q.y - 5);                       // Pivot = linke obere Ecke von schlitten()
    }
    if (s.ball > 0) {                                           // etwas rollt hinunter; Pivot = Auflagepunkt
      const k = 1 - s.ball / BALL_T, p = hangRel(x, y, k * k);
      const name = s.ballArt === 0 ? B.schneeball[nr(k * 4, 4)] : anim(s.ballArt === 2 ? B.blaetter : B.ball, S.time);
      spr(name, p.x, p.y);
    }
  }

  // Spielwiese: Schneemann (Stufe 0–4, fertig + Antippen: Hut hüpft), Laubhaufen (0–3), Blumenwiese (Farbe 0–3)
  function wieseBild(o, S) {
    const s = o.state, z = jz(S);
    if (z === 'winter') {
      const st = nr(s.stufe, 5);
      return st >= 4 && s.wirbel > 0 ? anim(B.huepfen, S.time) : B.schneemann[st];
    }
    if (z === 'herbst') return B.laub[nr(s.laub, 4)];
    return (z === 'sommer' ? B.sommer : B.fruehling)[((s.farbe | 0) % 4 + 4) % 4];
  }
  function wieseOverlay(x, y, w, h, s, S) {
    const z = jz(S), y0 = y + h, t = S.time;
    if (z === 'herbst' && s.wirbel > 0) {                       // Blätter wirbeln (Bild deckt das Typ-Rechteck)
      spr(B.wirbel[nr((1 - s.wirbel / WIRBEL_T) * 4, 4)], x, y0);
    } else if ((z === 'sommer' || z === 'fruehling') && s.falter > 0) {
      for (let i = 0; i < 2; i++) {                             // zwei Schmetterlinge; Pivot = Körper
        const bx = Math.round(x + 8 + i * 12 + Math.sin(t * 2 + i * 3) * 6), by = Math.round(y0 - 16 - i * 4 + Math.sin(t * 3 + i) * 3);
        spr(B.falter[i][Math.floor(t * 4 + i) % 2], bx, by);
      }
    }
  }

  // Drachenkiste: Farbe, leer (der Drachen fliegt als Teil), Schnee; Schnur auf Halbpixeln
  function kisteOverlay(x, y, w, h, s, S) {
    if (!(s.flieg > 0)) return;
    const y0 = y + h, k = 1 - s.flieg / FLIEG_T;
    const hgt = 4 + Math.round(Math.sin(k * Math.PI) * 18), kx = x + 7 + Math.round(Math.sin(S.time * 7) * 2);
    const ky = y0 - 14 - hgt;
    for (let i = 1; i < 6; i++) A.P2(x + 7 + (kx - x - 7) * i / 6, y0 - 11 + (ky + 6 - y0 + 11) * i / 6, C.greyLight);
    spr(B.drache[(s.farbe | 0) % 4], kx, ky);                   // Pivot = Spitze (cx, top)
  }

  // Bank: Eichhörnchen schaut heraus (up 1, 3, 5 → Frame 0–2)
  function bankBild(o, S) {
    const s = o.state, w = WI(S);
    if (s.hoernchen > 0) {
      const k = s.hoernchen, up = Math.round(Math.min(1, (HOERN_T - k) * 4, k * 4) * 5);
      if (up > 0) return B.hoernchen[w][up >= 5 ? 2 : up >= 3 ? 1 : 0];
    }
    return B.bank[w];
  }

  // ---------------------------------------------------------------------------
  const types = {
    [T.heimweg]: {
      w: 16, h: 30, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['weg', 'draussen'],
      portal: { to: PS.Loc.home },
      sprite(o, S) { return B.heimweg[WI(S)]; },
      draw: zeichneHeimweg,
      tap(S, o, r) {
        o.state.wiggle = 1;
        PS.Sim.sfx('tap');
        PS.Sim.puff(S, ortVon(o), 'sparkle', r.cx, r.y + 4, 3, { spread: 4 });
      },
    },

    [T.hang]: {
      w: HANG_W, h: HANG_H, movable: false, layer: PS.LAYER.BACK, place: 'aussen',
      state: { ball: 0, ballArt: 0, zeit: 0, nutzer: '' }, persist: [], resetOnLoad: { zeit: 0, nutzer: '', ball: 0 },
      skill: 'sport', tags: ['spielzeug', 'draussen'],
      sprite: hangBild, overlay: hangOverlay,
      draw: zeichneHang, tap: tippeHang, tick: tickHang,
      use: {
        ads: { fun: 14 }, dur: HANG_DUR, pose: N('hang'), slots: [HANG_W - 4], stages: ALLE,
        appeal(S) { return jz(S) === 'winter' ? 1.8 : 1.1; },
        start(S, c, o) {
          o.state.nutzer = c.id;
          o.state.zeit = 0;
          const lz = laufzeit(c);
          lz.m = jz(S) === 'winter' ? 'rodeln' : 'kullern';
          lz.p = 1;
        },
        end(S, c, o, interrupted) {
          o.state.nutzer = '';
          o.state.zeit = 0;
          laufzeit(c).p = 0;
          if (interrupted) return;
          api.daten(S).rodeln++;
          gefuehl(S, c, 'verspielt', 3);
          PS.emit(N('gerodelt'), { S, c, o });
        },
      },
    },

    [T.wiese]: {
      w: 28, h: 26, movable: false, layer: PS.LAYER.FURN, place: 'aussen',
      state: { stufe: 0, laub: 3, farbe: 0, falter: 0, wirbel: 0, laubT: 0 }, persist: ['stufe', 'laub', 'farbe'],
      resetOnLoad: { falter: 0, wirbel: 0 }, tags: ['spielzeug', 'draussen'],
      sprite: wieseBild, overlay: wieseOverlay,
      draw(x, y, w, h, s, S) {
        const z = jz(S);
        if (z === 'winter') schneemann(x, y, w, h, s, S);
        else if (z === 'herbst') laubhaufen(x, y, w, h, s, S);
        else blumenwiese(x, y, w, h, s, S, z === 'sommer');
      },
      tap: tippeWiese, tick: tickWiese,
      use: {
        ads: { fun: 13 }, dur: 6, pose: N('wiese'), slots: [-4, 32], stages: ALLE,
        appeal(S, c, o) {
          const z = jz(S), s = o.state;
          if (z === 'herbst' && s.laub < 2) return 0.4;
          if (z === 'winter' && s.stufe >= 4) return 0.6;
          return 1.2;
        },
        start(S, c, o) {
          const lz = laufzeit(c), z = jz(S);
          lz.m = z === 'winter' ? (o.state.stufe >= 4 ? 'umarmen' : 'bauen') : z === 'herbst' ? 'springen' : 'pfluecken';
          lz.p = 1;
        },
        end: endeWiese,
      },
    },

    [T.picknick]: {
      w: 42, h: 12, movable: true, layer: PS.LAYER.FURN, place: 'aussen',
      state: { snack: 0 }, persist: ['snack'], tags: ['essen', 'draussen'],
      catalog: { group: 'garten', order: 64, price: 4 },
      // Winter: Kakao-Decke, der Dampf steigt (frameTag, 1,5 Hz); sonst der Snack
      sprite(o, S) { return WI(S) ? anim(B.picknickWinter, S.time) : B.picknick[((o.state.snack | 0) % SNACKS + SNACKS) % SNACKS]; },
      draw: zeichnePicknick, tap: tippePicknick, receive: picknickEmpfang,
      use: {
        ads: { hunger: 10, fun: 4 }, dur: 6, pose: N('picknick'), slots: [6, 20], sitY: 1, stages: ALLE,
        appeal(S) { return api.regen(S) ? 0.3 : 1; },
        end(S, c, o, interrupted) { if (!interrupted) gefuehl(S, c, 'zufrieden', 2); },
      },
    },

    [T.kiste]: {
      w: 14, h: 16, movable: true, layer: PS.LAYER.FURN, place: 'aussen',
      state: { farbe: 0, flieg: 0 }, persist: ['farbe'], resetOnLoad: { flieg: 0 },
      skill: 'sport', tags: ['spielzeug', 'draussen'],
      sprite(o, S) { const s = o.state; return B.kiste[(s.farbe | 0) % 4][s.flieg > 0 ? 1 : 0][WI(S)]; },
      overlay: kisteOverlay,
      draw: zeichneKiste, tap: tippeKiste,
      tick(S, o, dt) { if (o.state.flieg > 0) o.state.flieg = Math.max(0, o.state.flieg - dt); },
      use: {
        ads: { fun: 12 }, dur: 8, pose: N('drachen'), slots: [-6, 20], stages: GROSSE,
        appeal(S) { return api.windig(S) ? 1.8 : 1; },
        start(S, c, o) { const lz = laufzeit(c); lz.m = 'kiste'; lz.k = (o.state.farbe | 0) % 4; lz.p = 1; },
        end(S, c, o, interrupted) {
          laufzeit(c).p = 0;
          if (interrupted) return;
          api.daten(S).drachen++;
          gefuehl(S, c, 'verspielt', 2);
          // den Drachen darf die Figur mitnehmen (Hand-Ding), wenn die Hand frei ist
          if (!c.item) PS.Sim.give(S, c, ITEM.drachen, { data: { farbe: (o.state.farbe | 0) % 4 } });
        },
      },
    },

    [T.drachenDing]: {
      w: 16, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'aussen',
      state: { farbe: 0 }, persist: ['farbe'], tags: ['ding', 'spielzeug'], item: ITEM.drachen,
      catalog: { group: 'garten', order: 62, price: 3, hidden: true },
      sprite(o) { return B.ding[drachenFarbe(o.state)]; },
      draw: zeichneDrachenDing,
      tap(S, o) {
        const s = o.state;
        s.wiggle = 1.2;
        s.farbe = (drachenFarbe(s) + 1) % 4;
        if (s.itemData && typeof s.itemData === 'object') s.itemData.farbe = s.farbe;
        PS.Sim.sfx(N('kite_flap'));
      },
    },

    [T.bank]: {
      w: 28, h: 11, movable: true, layer: PS.LAYER.FURN, place: 'aussen',
      state: { hoernchen: 0 }, resetOnLoad: { hoernchen: 0 }, tags: ['sitz', 'draussen'],
      catalog: { group: 'garten', order: 66, price: 3, hidden: true },
      sprite: bankBild,
      draw: zeichneBank,
      tap(S, o, r) {
        o.state.hoernchen = HOERN_T;
        PS.Sim.sfx(N('squirrel_chirp'));
        PS.Sim.puff(S, ortVon(o), N('blatt'), r.x + r.w - 4, r.y, 2, { spread: 3, vy: -10, g: 30, life: 1.4, floor: r.y + r.h });
      },
      tick(S, o, dt) { if (o.state.hoernchen > 0) o.state.hoernchen = Math.max(0, o.state.hoernchen - dt); },
      use: { ads: { energy: 6, fun: 2 }, dur: 8, pose: N('sitzen'), slots: [7, 21], sitY: 6, stages: ALLE },
    },

    [T.laterne]: {
      w: 10, h: 30, movable: true, layer: PS.LAYER.TALL, place: 'aussen', tags: ['licht', 'draussen'],
      catalog: { group: 'garten', order: 68, price: 2, hidden: true },
      // an, aus (Tag), aus mit Nachtglas; Lichtschein und Kern-Licht bleiben im Render-Hook leuchten (Code)
      sprite(o, S, night) { return B.laterne[o.state.on ? 0 : night ? 2 : 1][WI(S)]; },
      draw: zeichneLaterne,
      tap(S, o, r) {
        o.state.on = !o.state.on;
        PS.Sim.sfx('lamp');
        if (o.state.on) PS.Sim.puff(S, ortVon(o), 'sparkle', r.cx, r.y + 6, 3, { spread: 4 });
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Hand-Dinge (höchstens 12 Rechtecke, an F.handR). HD: sprite (c, F) → item.<name>[.<farbe>] (Pivot = Hand,
  // sobald der Figuren-Kern items.sprite zeichnet); bis dahin nimmt draw das Bild selbst (Drachen dort rot, wie bisher).
  const itemFarbe = (d) => (d && typeof d.farbe === 'number' ? ((d.farbe | 0) % 4 + 4) % 4 : 0);
  const items = {
    [ITEM.drachen]: {
      sprite(c) { return B.itemDrachen[itemFarbe(c && c.itemData)]; },
      draw(x, y, dir) {
        if (bild(B.itemDrachen[0], x, y, dir < 0)) return;
        R(x + 1, y - 6, 1, 1, C.red); R(x, y - 5, 3, 1, C.red); R(x - 1, y - 4, 5, 1, C.red);
        R(x, y - 3, 3, 1, C.red); R(x + 1, y - 2, 1, 2, C.woodDark); P(x, y - 5, C.white);
        P(x + 3, y - 1, C.pink); P(x + 4, y, C.orange);
      },
      use: { ads: { fun: 12 }, dur: 7, pose: N('drachen') },
      wert: 2, objType: T.drachenDing, stages: ALLE,
    },
    [ITEM.strauss]: {
      sprite: B.itemStrauss,
      draw(x, y, dir) {
        if (bild(B.itemStrauss, x, y, dir < 0)) return;
        R(x, y - 3, 1, 4, C.grassDark); R(x + 2, y - 3, 1, 4, C.grassDark);
        P(x - 1, y - 4, C.pink); P(x + 1, y - 5, C.yellow); P(x + 3, y - 4, C.purple); P(x + 1, y - 4, C.white);
        R(x - 1, y, 5, 1, C.white);
      },
      use: { ads: { fun: 5 }, dur: 2.5, pose: N('riechen') },
      wert: 1, stages: ALLE,
    },
  };

  // ---------------------------------------------------------------------------
  // Posen (Modus und Phase aus c._ausflug, gesetzt von use.start und den Typ-Ticks)
  const poses = {
    [N('hang')]: {
      behind: true, emote: false,
      anchor(S, c, o) {
        if (!o || o.type !== T.hang) return null;
        const s = o.state, meins = s.nutzer === c.id;
        const z = meins ? s.zeit : 0, ph = hangPhase(z);
        const p = hangPunkt(o, meins ? hangPos(z) : 1);
        PKT.x = p.x; PKT.y = p.y;
        if (modeOf(c) === 'rodeln' && (ph === 2 || ph === 3)) PKT.y += 2;       // sitzt im Schlitten
        return PKT;
      },
      arms(t, c) { const p = phaseOf(c); return p === 3 || p === 4 ? ARME_HOCH : p === 5 ? ARM_R : ARME_UNTEN; },
      legs(t, c) { return phaseOf(c) === 1 ? LAUFEN[Math.floor(t * 8) % 4] : BEINE_0; },
      bob(t, c) {
        const p = phaseOf(c);
        if (p === 4) return -Math.round(Math.abs(Math.sin(t * 9)) * 2);
        if (p === 3 && modeOf(c) === 'kullern') return Math.round(Math.sin(t * 16));
        if (p === 1) return Math.floor(t * 8) % 2 ? -1 : 0;
        return 0;
      },
      face(c) { const p = phaseOf(c); return p === 3 ? 'wow' : p === 4 || p === 5 ? 'happy' : null; },
      fx: { every: 0.3, run(S, c, o) {
        if (!o || phaseOf(c) !== 3 || !sichtbar(S, o)) return;
        const z = jz(S), p = hangPunkt(o, hangPos(o.state.zeit));
        const kind = z === 'winter' ? N('schnee') : z === 'herbst' ? N('blatt') : N('bluete');
        PS.Sim.puff(S, ortVon(o), kind, p.x - 3, p.y - 2, 2, { vy: -16, g: 60, life: 0.7, spread: 3, color: BLUMEN[0] });
      } },
    },

    [N('wiese')]: {
      sitting: true, behind: true,
      anchor(S, c, o) {
        if (!o || o.type !== T.wiese || modeOf(c) !== 'springen') return null;
        PKT.x = c.x < o.x + 14 ? Math.round(o.x) + 10 : Math.round(o.x) + 18;
        PKT.y = boden(o) + 1;
        return PKT;
      },
      arms(t, c) {
        const m = modeOf(c);
        if (m === 'springen' || m === 'umarmen') return ARME_HOCH;
        if (m === 'bauen') return Math.floor(t * 4) % 2 ? ARM_L : ARM_R;
        if (m === 'pfluecken') return Math.floor(t * 3) % 2 ? ARM_R : ARME_UNTEN;
        return ARME_UNTEN;
      },
      bob(t, c) { return modeOf(c) === 'springen' ? -Math.round(Math.abs(Math.sin(t * 4)) * 6) : 0; },
      face(c) { const m = modeOf(c); return m === 'springen' ? 'wow' : m ? 'happy' : null; },
      fx: { every: 0.8, run(S, c, o) {
        if (!o || !sichtbar(S, o)) return;
        const m = modeOf(c), y0 = boden(o);
        if (m === 'bauen') {
          PS.Sim.puff(S, ortVon(o), N('schnee'), o.x + 14, y0 - 8, 3, { spread: 6, vy: -20, g: 100, life: 0.7, floor: y0 });
          PS.Sim.sfx(N('snow_pat'), { volume: 0.6 });
        } else if (m === 'springen') {
          PS.Sim.puff(S, ortVon(o), N('blatt'), o.x + 14, y0 - 6, 4, { spread: 8, vy: -36, g: 40, life: 1.4, floor: y0 });
          if (U.chance(0.5)) PS.Sim.sfx(N('leaves_jump'), { volume: 0.6 });
        } else if (m === 'pfluecken') {
          PS.Sim.puff(S, ortVon(o), N('bluete'), c.x, c.y - 10, 2, { spread: 4, vy: -14, life: 1, color: BLUMEN[(o.state.farbe | 0) % 4] });
        } else if (m === 'umarmen') {
          PS.Sim.puff(S, ortVon(o), 'heart', c.x, c.y - 22, 1, { vy: -14 });
        }
      } },
    },

    [N('picknick')]: {
      sitting: true, face: 'happy',
      // Schneidersitz auf der Decke: Der Kern lässt Sitzbeine 4 px lang ab F.legTop; der Schoß (charLayer sitzbeine)
      // deckt sie zu. Damit er bei jeder Stufe auf der Decke liegt (nicht darunter), sitzt der Rumpf 4 px über c.y.
      anchor(S, c, o) {
        if (!o || o.type !== T.picknick) return null;
        PKT.x = c.x; PKT.y = c.y + PS.Sim.metricsOf(c).lh - 6;
        return PKT;
      },
      arms(t) { return Math.floor(t * 2.5) % 2 ? ARM_R : ARME_UNTEN; },
      fx: { every: 1.6, run(S, c, o) {
        if (!o || !sichtbar(S, o)) return;
        PS.Sim.sfx('eat', { volume: 0.6 });
        if (jz(S) === 'winter') PS.Sim.puff(S, ortVon(o), 'steam', c.x + 3, c.y - 16, 1, { vy: -10, life: 1.2 });
        else PS.Sim.puff(S, ortVon(o), N('krume'), c.x + 2, c.y - 12, 2, { vy: -10, g: 120, life: 0.8, floor: c.y });
      } },
    },

    [N('drachen')]: {
      face: 'happy',
      arms() { return ARM_R; },
      overlay(S, c, F) {
        const lz = c._ausflug;
        let col = 0;
        if (c.item === ITEM.drachen && c.itemData && typeof c.itemData.farbe === 'number') col = c.itemData.farbe;
        else if (lz) col = lz.k;
        const wild = api.windig(S), t = S.time, dir = F.dir < 0 ? -1 : 1;
        const hx = F.handR.x + 1, hy = F.handR.y;
        const kx = hx + dir * 12 + Math.round(Math.sin(t * (wild ? 2.2 : 1.2)) * (wild ? 4 : 2));
        const ky = hy - (wild ? 40 : 30) + Math.round(Math.sin(t * 1.7) * 2);
        // HD: pose.ausflug:drachen.over.<farbe> (Pivot = Spitze), Schnur auf Halbpixeln; ohne Bild wie bisher
        const name = B.poseDrache[((col | 0) % 4 + 4) % 4];
        if (PS.Sprites && PS.Sprites.drawable(name)) {
          for (let i = 1; i < 9; i++) A.P2(hx + (kx - hx) * i / 9, hy + (ky + 5 - hy) * i / 9, C.greyLight);
          spr(name, kx, ky);
          return;
        }
        for (let i = 1; i < 6; i++) P(Math.round(hx + (kx - hx) * i / 6), Math.round(hy + (ky + 5 - hy) * i / 6), C.greyLight);
        drache(kx, ky, DRACHEN[(col | 0) % 4]);
      },
      fx: { every: 1.4, run(S, c) { if (PS.Sim.isVisible(S, ortVon(c))) PS.Sim.sfx(N('kite_flap'), { volume: 0.5 }); } },
    },

    [N('sitzen')]: {
      sitting: true,
      bob(t) { return Math.floor(t * 0.7) % 4 === 0 ? -1 : 0; },
    },

    [N('riechen')]: {
      face: 'happy',
      arms() { return ARM_R; },
      fx: { every: 1, run(S, c) {
        if (PS.Sim.isVisible(S, ortVon(c))) PS.Sim.puff(S, ortVon(c), N('bluete'), c.x + 3, c.y - 20, 2, { vy: -12, life: 1, color: C.pink });
      } },
    },
  };

  // ---------------------------------------------------------------------------
  // Figuren-Schicht (HD): Auf der Picknickdecke sitzt die Figur im Schneidersitz. Das Bild fig.beine.<b>.ausflug:sitz.<art>
  // liegt an (F.bx, F.legTop) über den Sitzbeinen des Kerns, unter Rumpf und Armen (z 'beine'); umgefärbt wie die Beine.
  // Ohne Bild (alte Zeichnung) bleiben die kurzen Sitzbeine des Kerns.
  const SITZ_ART = { dress: 'rock', swim: 'haut', rain: 'stiefel' };
  const charLayers = [
    {
      id: N('sitzbeine'), z: 'beine',
      when(c) { return PS.Sim.poseName(c) === N('picknick'); },
      sprite(c, S, F) {
        if (!F.sitting || typeof F.b !== 'string' || !F.b) return null;
        return 'fig.beine.' + F.b + '.' + N('sitz.') + (SITZ_ART[F.out && F.out.style] || 'hose');
      },
    },
  ];

  api.hangPhase = hangPhase;
  api.hangPos = hangPos;
  api.HANG_DUR = HANG_DUR;

  PS.Packs.addTo(ID, { types, items, poses, charLayers });
})(globalThis.PS = globalThis.PS || {});
