// Kleine Reisegruppen und Personal auf den Wegen. Nur am sichtbaren Ort aus der
// Spielzeit zeichnen. Es gibt keine zusätzlichen Figuren, Betten oder Reiseplätze.
(function (PS) {
  'use strict';
  const ID = 'besucher', C = PS.C;
  const look = (skin, hair, hairStyle, shirt, kind = false) => ({
    skin, hair, hairStyle, shirt, kind, pants: '#536581', waist: PS.U.mix(shirt, C.ink, 0.25),
    links: { dir: -1, stage: kind ? 'kind' : 'erwachsen' },
    rechts: { dir: 1, stage: kind ? 'kind' : 'erwachsen' },
  });
  const mantel = look('#b87654', '#472f3b', 'short', '#488da3');
  const tochter = look('#bc795d', '#472f3b', 'long', '#e87c7e', true);
  const gartengruen = look('#f6d0b1', '#975236', 'long', '#4fa691');
  const sohn = look('#f6d0b1', '#ad6838', 'short', '#e7aa56', true);
  const reisegast = look('#e3a98d', '#584356', 'short', '#9c78b4');
  const helferin = look('#9c6440', '#34263a', 'long', '#527eb2');
  const helfer = look('#f6d0b1', '#73432f', 'short', '#d06554');
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const gruss = new WeakMap();

  // Familien bleiben zusammen, auch wenn sie
  // umkehren. Die Pausen liegen bei einem Ziel, etwa dem Gehege oder dem Eiswagen.
  // Start, Ziel, Gehzeit, Pause, Versatz, Erwachsene, Kind, Zubehör, Höhe ab Boden.
  const WEGE = {
    jahrmarkt: [
      [31, 295, 15, 3, 5, mantel, tochter, 'ballon', 10],
      [504, 352, 9, 3, 3, gartengruen, sohn, 'eis', 10],
      [260, 281, 3, 5, 1, helferin, null, 'watte', 4],
    ],
    spielplatz: [
      [28, 163, 9, 3, 4, gartengruen, sohn, '', 12],
      [447, 298, 10, 4, 2, mantel, tochter, 'eis', 11],
    ],
    strand: [
      [135, 308, 12, 4, 4, mantel, tochter, 'eis', 12],
      [516, 395, 10, 4, 6, helfer, null, 'wache', 12],
    ],
    zoo: [
      [98, 308, 13, 5, 6, gartengruen, sohn, 'kamera', 12],
      [460, 360, 7, 3, 2, helferin, null, 'pflege', 12],
      [704, 533, 12, 4, 4, mantel, tochter, 'kamera', 12],
    ],
    schwimmbad: [
      [288, 370, 8, 2, 1, gartengruen, sohn, 'baden', 11],
      [726, 662, 5, 3, 1, helfer, null, 'wache', 6],
    ],
    'freizeitorte:kino': [[283, 333, 4, 3, 1, helfer, null, 'karte', 12]],
    'freizeitorte:hotel': [
      [32, 90, 4, 4, 2, reisegast, null, 'koffer', 12],
      [411, 492, 6, 3, 2, helferin, null, 'service', 12],
    ],
    'freizeitorte:camping': [[29, 194, 11, 6, 7, gartengruen, sohn, 'rucksack', 11]],
    'freizeitorte:atelier': [[302, 196, 8, 4, 3, reisegast, null, 'kamera', 11]],
    'freizeitorte:werkstatt': [[126, 212, 6, 4, 4, helferin, null, 'werkzeug', 11]],
  };
  // Am hinteren Wagen steigen Reisende aus, am vorderen wartet
  // eine Familie, die vom Fahrkartenautomaten kommt.
  // Die Spiel-Familie und ihre Zielwahl haben stets Vorrang.
  function bahn(S, dl, person) {
    const b = PS.Packs.api('bahnhof'), zug = b && b.zug(S, 'bahnhof');
    if (!zug) return;
    const s = zug.state, t = s.pt || 0, halt = s.phase === b.PHASE.HALT;
    const links = zug.x + 73, rechts = zug.x + 125;
    const y = PS.Loc.get('bahnhof').floorY(0);
    if (halt) {
      // Nach Öffnen der Tür heruntersteigen, dann mit dem Rollkoffer zur Bank.
      const zeit = t - 0.45;
      if (zeit > 0 && zeit < 10) {
        person('an', reisegast, rechts + Math.min(134, Math.max(0, zeit - 0.6) * 20), y - 5 + clamp(zeit / 0.6) * 15,
          1, zeit < 7.3, 'koffer', Math.min(1, zeit * 3, (10 - zeit) * 2));
      }
    }
    if (s.phase === b.PHASE.AB) return;
    const anweg = s.phase === b.PHASE.WEG ? clamp(t / (s.ruf ? 1.5 : 6)) : 1;
    const gehen = halt ? clamp((t - 1) / 3.2) : 0;
    const start = 81 + 106 * anweg;
    for (let i = 0; i < 2; i++) {
      const stufe = halt ? clamp((t - 4.2 - i * 0.7) / 0.65) : 0;
      if (stufe >= 1) continue;
      const x = start + (links - start) * gehen - i * 16 * (1 - gehen * stufe);
      const hell = i ? clamp((dl - 0.2) * 4) : 1;
      person(i ? 'klein' : 'gross', i ? tochter : mantel, x, y + 10 - stufe * 15, 1,
        anweg < 1 || gehen > 0, i ? 'rucksack' : 'koffer', hell * Math.min(1, 2 * (1 - stufe), anweg * 6));
    }
  }

  function runde(S, loc, dl, person) {
    if (loc === 'bahnhof') { bahn(S, dl, person); return; }
    const wege = WEGE[loc];
    if (!wege) return;
    const abends = loc === 'jahrmarkt' || loc === 'freizeitorte:kino' || loc === 'freizeitorte:hotel';
    const hell = abends ? 1 : clamp((dl - 0.2) * 4);
    if (!hell) return;
    const boden = PS.Loc.get(loc).floorY(0);
    for (let i = 0; i < wege.length; i++) {
      const [a, b, dauer, pause, offset, gross, klein, ding, dy] = wege[i];
      const abschnitt = dauer + pause, t = (S.time + offset) % (2 * abschnitt);
      const hin = t < abschnitt, u = t % abschnitt, laeuft = u < dauer;
      const x = a + (b - a) * (hin ? clamp(u / dauer) : 1 - clamp(u / dauer));
      const d = (b > a) === hin ? 1 : -1;
      const beimKind = klein && (ding === 'eis' || ding === 'ballon');
      person(2 * i, gross, x, boden + dy, d, laeuft, beimKind ? '' : ding, hell);
      if (klein) person(2 * i + 1, klein, x + 18, boden + dy, d, laeuft, beimKind || ding === 'baden' ? ding : '', hell);
    }
  }

  // Kleine Köpfe benutzen dieselben HD-Bilder wie die Familienporträts.
  function mensch(A, t, p, x, y, d, geht, ding, winkt) {
    const R = A.R, schritt = geht ? Math.round(Math.sin(t * 9)) : 0;
    const wasser = ding === 'baden';
    const fuss = y - Math.abs(schritt), brust = wasser ? y - 2 + Math.round(Math.sin(t * 4)) : fuss - (p.kind ? 9 : 13);
    const w = p.kind ? 8 : 10, h = p.kind ? 8 : 9;
    const arm = winkt ? brust - 4 + Math.round(Math.sin(t * 12)) : brust + 4 + schritt;
    if (!wasser) {
      R(x - 6, y, 13, 1, '#967968');
      for (let i = -1; i <= 1; i += 2) {
        const bein = x + (i < 0 ? -3 : 1) + i * schritt;
        const unten = y - 2 - (i * schritt > 0 ? 1 : 0);
        R(bein, brust + 5, 3, unten - brust - 5, p.pants);
        R(bein + (d < 0 ? -1 : 0), unten, 4, 2, C.inkSoft);
      }
      R(x - 4, brust, 8, p.kind ? 5 : 7, p.waist);
      R(x - 3, brust, 6, p.kind ? 4 : 6, p.shirt);
      R(x - 1, brust, 2, 1, C.white);
      R(x - 2, brust + 3, 4, 1, C.white);
      R(x - d * 5 - 1, brust + 1, 2, 3, p.shirt);
      R(x - d * 5 - 1, brust + 4 - schritt, 2, 2, p.skin);
      R(x + d * 5 - 1, Math.min(brust + 1, arm + 1), 2, Math.abs(arm - brust - 1) + 1, p.shirt);
      R(x + d * 5 - 1, arm, 2, 2, p.skin);
    } else {
      R(x - 7, brust, 14, 3, C.yellow);
      R(x - 4, brust, 8, 2, p.shirt);
      R(x - 10, brust + 2, 8, 1, C.white);
      R(x + 2, brust + 3, 9, 1, C.white);
      if (winkt) R(x + d * 7 - 1, arm, 2, brust - arm + 1, p.skin);
    }
    const kopf = brust - h;
    A.drawHead(d < 0 ? p.links : p.rechts, x - w / 2, kopf, w, h, winkt ? 'happy' : 'neutral', p);
    const hinten = x - d * 8;
    if (ding === 'koffer') {
      R(hinten, brust + 4, 1, 6, C.inkSoft);
      R(Math.min(hinten, x - d * 5), brust + 4, 4, 1, C.inkSoft);
      R(hinten - 3, y - 8, 7, 7, C.inkSoft);
      R(hinten - 2, y - 7, 5, 5, C.yellow);
      R(hinten - 1, y - 6, 2, 2, C.red);
      R(hinten - 2, y - 1, 1, 1, C.ink); R(hinten + 2, y - 1, 1, 1, C.ink);
    } else if (ding === 'ballon') {
      const hoch = kopf - 10 + Math.round(Math.sin(t * 2));
      R(hinten, hoch + 3, 1, brust - hoch + 1, C.inkSoft);
      R(Math.min(hinten, x - d * 5), brust + 4, 4, 1, p.skin);
      R(hinten - 3, hoch - 3, 7, 6, C.red);
      R(hinten - 2, hoch - 4, 5, 8, C.red);
      R(hinten - 2, hoch - 2, 2, 2, C.white);
    } else if (ding === 'eis' || ding === 'watte') {
      R(hinten - 1, brust - 1, 2, 6, C.wood);
      R(Math.min(hinten, x - d * 5), brust + 4, 4, 1, p.skin);
      if (ding === 'watte') {
        R(hinten - 3, brust - 8, 6, 8, C.pink);
        R(hinten - 4, brust - 6, 8, 4, C.pink);
        R(hinten - 2, brust - 7, 3, 2, C.white);
        R(x - 3, brust + 3, 6, 4, C.white);
        R(x - 2, brust + 4, 4, 2, C.pink);
      } else {
        R(hinten - 2, brust - 2, 4, 4, C.pink);
        R(hinten - 1, brust - 2, 2, 1, C.white);
      }
    } else if (ding === 'rucksack') {
      R(hinten - 2 + d * 2, brust + 1, 5, 5, C.brown);
      R(hinten - 1 + d * 2, brust + 2, 3, 2, C.yellow);
    } else if (ding === 'kamera') {
      const hoch = !geht && !winkt && t % 3 < 1.2;
      const ky = brust + (hoch ? -4 : 1), kx = x + (hoch ? d * 5 : 0);
      R(kx - 3, ky, 7, 5, C.inkSoft); R(kx - 1, ky + 1, 3, 3, C.glass);
      if (hoch) R(kx + d * 5, ky + 1, 1, 2, C.white);
    } else if (ding === 'service') {
      R(hinten - 5, brust + 3, 11, 1, C.inkSoft);
      R(hinten - 3, brust, 6, 3, C.white); R(hinten, brust - 2, 2, 2, C.yellow);
    } else if (ding === 'karte') {
      R(hinten - 2, brust, 5, 4, C.yellow); R(hinten - 1, brust + 2, 3, 1, C.red);
    } else if (ding === 'werkzeug') {
      R(hinten - 4, brust + 4, 8, 6, C.red); R(hinten - 4, brust + 6, 8, 1, C.inkSoft);
      R(hinten - 1, brust + 6, 2, 2, C.yellow);
    } else if (ding === 'wache' || ding === 'pflege') {
      const farbe = ding === 'pflege' ? '#478c66' : C.red;
      R(x - 5, kopf - 3, 10, 3, farbe); R(x - 4, kopf - 4, 8, 1, farbe);
      R(x + d * 3 - 4, kopf, 9, 1, farbe);
    }
  }

  function sichtbar(S, loc, x, y) {
    for (const c of S.chars) {
      if (c.loc === loc && Math.abs(c.x - x) < 14 && Math.abs(c.y - y) < 24) return false;
    }
    return true;
  }
  function draw(A, S, v) {
    if (v.loc !== 'bahnhof' && !WEGE[v.loc]) return;
    const g = A.g(), alpha = g.globalAlpha, antwort = gruss.get(S);
    try {
      runde(S, v.loc, v.dl, (id, p, x, y, d, geht, ding, hell) => {
        if (x + 16 < v.camX || x - 16 > v.camX + v.viewW || hell <= 0) return;
        const winkt = antwort && antwort.loc === v.loc && antwort.id === id && antwort.bis > S.time;
        g.globalAlpha = alpha * hell * (sichtbar(S, v.loc, x, y) ? 0.92 : 0.22);
        mensch(A, S.time, p, Math.round(x), Math.round(y), d, geht, ding, winkt);
      });
    } finally { g.globalAlpha = alpha; }
  }

  // Nur auf freie Stellen reagieren. Figur, Gerät und Tür haben beim Tippen Vorrang.
  function tippen(e) {
    if (e.handled || e.S.selectedId || (e.loc !== 'bahnhof' && !WEGE[e.loc])) return;
    const S = e.S;
    runde(S, e.loc, PS.Cal.daylight(S), (id, p, x, y, d, geht, ding, hell) => {
      if (e.handled || hell < 0.5 || Math.abs(e.x - x) > 8 || e.y > y + 2 ||
          e.y < y - (ding === 'baden' ? 13 : p.kind ? 20 : 26) || !sichtbar(S, e.loc, x, y)) return;
      e.handled = true;
      gruss.set(S, { id, loc: e.loc, bis: S.time + 1.6 });
      PS.Sim.puff(S, e.loc, 'heart', x, y - (p.kind ? 20 : 25), 2, { vy: -11, life: 0.85 });
      PS.Sim.sfx('happy', { volume: 0.3 });
    });
  }
  PS.Packs.register({
    id: ID, title: 'Besucher und Personal', version: 1, coreApi: 2, canDisable: true,
    requires: ['grundhaus'], optional: ['bahnhof', 'jahrmarkt', 'spielplatz', 'strand', 'zoo', 'schwimmbad', 'freizeitorte'],
    render: [{ id: 'besucher:wege', z: PS.Z.ACTORS - 1, loc: null, draw }],
    on: { worldTapped: tippen },
  });
})(globalThis.PS = globalThis.PS || {});
