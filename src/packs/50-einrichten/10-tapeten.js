// Pack „einrichten“, Malerrolle: Muster in der Bildtafel wählen → UI-Modus einrichten:malen → Zimmer antippen
// (jeder Ort mit `rooms`): Die Rolle fährt über die Wand, dahinter erscheint die neue Tapete. Gleiches Muster
// noch einmal: nächste Farbe. Kachel „Haus“: erste Tapete. Zimmer mit Treppe bleiben. Render-Hook nach dem
// Hintergrund, je Zimmer ein Bild (sprite). Daten: tapeten['<ort>/<zimmer>'] = { m, f }. Ergänzt die api.
// Fremde Muster: Ein aktives Pack mit api.tapeten() → Namen und api.tapete(m, x0, y0, w, h, f, c0, c1) (gleiche
// Form wie muster() hier) erscheint in der Malerrolle als '<pack>:<name>' (Wunsch von wohnstile).
// HD (plan/04 §5, H2 Teil 2): Eigene Muster kommen als kachelbare Rapporte aus art/tapeten.json (hdMuster), die
// Rolle als 'tapete.einrichten:rolle.<f>', Ecken, Rahmen, Haus-Kachel und Farbspritzer aus art/einrichten.json.
// Fehlt ein Bild (Seite noch nicht dekodiert), zeichnet der alte Code (Rückfall bis H3). Das Zimmerbild bleibt im
// Offscreen-Speicher (A.sprite); sein Schlüssel trägt mit, ob es aus Bildern gebaut wurde.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R;
  const ID = 'einrichten';
  const K = (n) => ID + ':' + n;
  const MODUS = K('malen'), FARBE = K('farbe');
  const intern = () => { const d = PS.Packs.def(ID); return d && d.api; };
  const daten = (S) => intern().daten(S);
  const jetzt = (S) => PS.Sim.gameNow(S);
  const MAX_TAPETEN = 120, ROLL_DUR = 0.8;

  // Muster: sechs neue (01 Block 5) und die sechs bekannten des Hauses
  const MUSTER = ['herzen', 'wolken', 'wellen', 'karo', 'blaetter', 'regenbogen',
    'streifen', 'punkte', 'sterne', 'rauten', 'fliesen', 'schlicht'];
  const START = { herzen: 0, wolken: 1, wellen: 5, karo: 3, blaetter: 2, regenbogen: 7,
    streifen: 2, punkte: 4, sterne: 0, rauten: 1, fliesen: 5, schlicht: 6 };

  // Pastell-Paare der Kulisse (03 §1.3: sehr hell, Muster im zweiten Ton derselben Farbe), einmal vorgerechnet:
  // [Grund, Muster, Kante, Blatt, Blatt dunkel, Fußleiste]
  const FARBEN = [
    ['#ffd6e0', '#ffbfd0'], ['#d3e6f6', '#bcd6ee'], ['#c4e8cd', '#aedbb9'], ['#fff0b8', '#ffe48a'],
    ['#ddd0f2', '#cbb9ea'], ['#bff0f0', '#a3e3e4'], ['#ffe0c8', '#ffcba4'], ['#f6ecd9', '#eadbbd'],
  ].map((f) => [f[0], f[1], U.mix(f[1], C.ink, 0.25), U.mix(C.green, f[0], 0.45), U.mix(C.grassDark, f[0], 0.4),
    U.mix(f[0], C.inkSoft, 0.35), U.mix(f[1], C.ink, 0.2)]);
  const WOLKE = C.white;
  const RB0 = U.mix(C.red, C.white, 0.45), RB1 = U.mix(C.yellow, C.white, 0.3), RB2 = U.mix(C.blue, C.white, 0.4);
  const MARKE = C.white, MARKE_S = U.mix(C.ink, C.white, 0.4);
  // HD-Frames der Malerrolle (art/einrichten.json)
  const ECKE = 'ui.einrichten:ecke', RAHMEN = 'ui.einrichten:rahmen', KRAHMEN = 'ui.einrichten:kachelrahmen';
  const HAUS = 'ui.einrichten:haus';
  const SPRITZER = {};   // Farbe des Spritzers (FARBEN[f][6]) → p.einrichten:farbe.<f>
  FARBEN.forEach((F, i) => { SPRITZER[F[6]] = 'p.einrichten:farbe.' + i; });
  const kann = (name) => !!PS.Sprites && PS.Sprites.drawable(name);

  // Fremde Muster aktiver Packs: Name '<pack>:<muster>' → api; neu gelesen, wenn sich die aktiven Packs ändern
  let fremdKey = null, fremd = {}, fremdNamen = [];
  function fremde() {
    const ids = PS.Packs.active(), key = ids.join(' ');
    if (key === fremdKey) return fremd;
    fremdKey = key;
    fremd = {};
    fremdNamen = [];
    for (const id of ids) {
      const a = id === ID ? null : PS.Packs.api(id);
      if (!a || typeof a.tapeten !== 'function' || typeof a.tapete !== 'function') continue;
      let l = null;
      try { l = a.tapeten(); } catch (err) { l = null; }
      if (!Array.isArray(l)) continue;
      for (const n of l.slice(0, 12)) {
        if (typeof n !== 'string' || !/^[a-z0-9_-]{1,30}$/.test(n)) continue;
        fremd[id + ':' + n] = { pack: id, n, a };
        fremdNamen.push(id + ':' + n);
      }
    }
    return fremd;
  }
  const bekannt = (m) => MUSTER.indexOf(m) >= 0 || !!fremde()[m];

  // HD-Tapeten (art/tapeten.json, art-src/tapeten.mjs): je Muster und Farbe ein Rapport 'tapete.einrichten:<m>.<f>',
  // bei (x0, y0) angesetzt und bis zur Fußleiste (yb = y0 + h − 3) wiederholt; darunter der Sockel. Fliesen: oben
  // schlicht, bei ty − 1 die Kante, ab ty die Fliesen. Fehlt ein Bild, zeichnet der Code wie bisher (Rückfall).
  const TP = 'tapete.einrichten:';
  function hdBereit(m, f) {
    const Sp = PS.Sprites;
    if (!Sp || MUSTER.indexOf(m) < 0 || !Sp.drawable(TP + m + '.' + f) || !Sp.drawable(TP + 'sockel.' + f)) return false;
    return (m !== 'fliesen' && m !== 'schlicht') || (Sp.drawable(TP + 'schlicht.' + f) && Sp.drawable(TP + 'kante.' + f));
  }
  // Frame über [xa, xb) × [ya, yb) kacheln, Rapport ab (ox, oy); Randstücke als Ausschnitt (PS.Sprites.part, 1:1)
  function kacheln(name, ox, oy, xa, xb, ya, yb) {
    const Sp = PS.Sprites, sz = Sp.size(name), k = PS.RES || 2, g = A.g();
    if (!sz || xb <= xa || yb <= ya) return;
    const tw = sz.w / k, th = sz.h / k;
    for (let y = oy + Math.floor((ya - oy) / th) * th; y < yb; y += th) {
      const y0 = Math.max(y, ya), y1 = Math.min(y + th, yb);
      for (let x = ox + Math.floor((xa - ox) / tw) * tw; x < xb; x += tw) {
        const x0 = Math.max(x, xa), x1 = Math.min(x + tw, xb);
        Sp.part(g, name, (x0 - x) * k, (y0 - y) * k, (x1 - x0) * k, (y1 - y0) * k, x0, y0, x1 - x0, y1 - y0);
      }
    }
  }
  // Waagerecht (und bei schlicht auch senkrecht) gleichförmige Frames (schlicht, kante, sockel): ein gestreckter
  // Ausschnitt statt vieler Kacheln (ohne Glättung pixelgleich); die Höhe bleibt die des Frames, außer bei voll
  function strecken(name, xa, xb, ya, yb, voll) {
    const Sp = PS.Sprites, sz = Sp.size(name), k = PS.RES || 2;
    if (!sz || xb <= xa || yb <= ya) return;
    const sh = voll ? sz.h : Math.min(sz.h, (yb - ya) * k);
    Sp.part(A.g(), name, 0, 0, sz.w, sh, xa, ya, xb - xa, voll ? yb - ya : sh / k);
  }
  // Muster als HD-Kacheln, nur die Spalten [a, b); false = kein Bild (dann Code)
  function hdMuster(m, x0, y0, w, h, f, a, b) {
    if (!hdBereit(m, f)) return false;
    const yb = y0 + h - 3;
    if (m === 'fliesen') {
      const ty = y0 + Math.floor(h * 0.45);
      strecken(TP + 'schlicht.' + f, a, b, y0, ty - 1, true);
      strecken(TP + 'kante.' + f, a, b, ty - 1, ty);
      kacheln(TP + 'fliesen.' + f, x0, ty, a, b, ty, yb);
    } else if (m === 'schlicht') {
      strecken(TP + 'schlicht.' + f, a, b, y0, yb, true);
      strecken(TP + 'kante.' + f, a, b, yb - 3, yb - 2);                      // Zierleiste
    } else {
      kacheln(TP + m + '.' + f, x0, y0, a, b, y0, yb);
    }
    strecken(TP + 'sockel.' + f, a, b, yb, y0 + h);
    return true;
  }

  // Muster zeichnen: Rechteck (x0, y0, w, h), nur die Spalten [c0, c1) (für das Rollen). Keine Allokation.
  function muster(m, x0, y0, w, h, f, c0, c1) {
    const F = FARBEN[f] || FARBEN[0], q = F[1];
    const a = Math.max(x0, c0), b = Math.min(x0 + w, c1);
    if (b <= a) return;
    const fr = MUSTER.indexOf(m) < 0 && fremde()[m];
    if (fr) {
      // Fehler im fremden Muster: einfarbig statt Quarantäne für einrichten
      try { if (fr.a.tapete(fr.n, x0, y0, w, h, f, a, b) !== false) return; } catch (err) { /* weiter unten schlicht */ }
      m = 'schlicht';
    }
    if (hdMuster(m, x0, y0, w, h, f, a, b)) return;
    const yb = y0 + h - 3;
    R(a, y0, b - a, h, F[0]);
    let j = 0;
    switch (m) {
      case 'herzen':
        for (let y = y0 + 4; y < yb - 5; y += 11, j++) {
          for (let x = x0 + (j % 2 ? 9 : 3); x < x0 + w - 5; x += 12) {
            if (x < a || x + 5 > b) continue;
            R(x, y, 2, 1, q); R(x + 3, y, 2, 1, q); R(x, y + 1, 5, 1, q); R(x + 1, y + 2, 3, 1, q); R(x + 2, y + 3, 1, 1, q);
          }
        }
        break;
      case 'wolken':
        for (let y = y0 + 5; y < yb - 4; y += 12, j++) {
          for (let x = x0 + (j % 2 ? 10 : 2); x < x0 + w - 7; x += 16) {
            if (x < a || x + 7 > b) continue;
            R(x + 2, y, 3, 1, WOLKE); R(x, y + 1, 7, 2, WOLKE); R(x + 1, y + 3, 5, 1, q);
          }
        }
        break;
      case 'wellen':
        for (let y = y0 + 5; y < yb - 3; y += 10) {
          for (let x = x0; x < x0 + w - 9; x += 10) {
            if (x < a || x + 10 > b) continue;
            R(x, y + 1, 2, 1, q); R(x + 2, y, 3, 1, q); R(x + 5, y + 1, 2, 1, q); R(x + 7, y + 2, 3, 1, q);
          }
        }
        break;
      case 'karo':
        for (let y = y0; y < yb; y += 8, j++) {
          for (let x = x0 + (j % 2 ? 8 : 0); x < x0 + w; x += 16) {
            const xa = Math.max(x, a), xe = Math.min(x + 8, b);
            if (xe > xa) R(xa, y, xe - xa, Math.min(8, yb - y), q);
          }
        }
        break;
      case 'blaetter':
        for (let y = y0 + 4; y < yb - 4; y += 10, j++) {
          for (let x = x0 + (j % 2 ? 8 : 2); x < x0 + w - 4; x += 12) {
            if (x < a || x + 4 > b) continue;
            R(x + 1, y, 3, 1, F[3]); R(x, y + 1, 3, 1, F[3]); R(x, y + 2, 1, 1, F[4]);
          }
        }
        break;
      case 'regenbogen':
        for (let y = y0 + 6; y < yb - 5; y += 13, j++) {
          for (let x = x0 + (j % 2 ? 10 : 2); x < x0 + w - 9; x += 17) {
            if (x < a || x + 9 > b) continue;
            R(x + 1, y, 7, 1, RB0); R(x, y + 1, 1, 3, RB0); R(x + 8, y + 1, 1, 3, RB0);
            R(x + 2, y + 1, 5, 1, RB1); R(x + 1, y + 2, 1, 2, RB1); R(x + 7, y + 2, 1, 2, RB1);
            R(x + 3, y + 2, 3, 1, RB2); R(x + 2, y + 3, 1, 1, RB2); R(x + 6, y + 3, 1, 1, RB2);
          }
        }
        break;
      case 'streifen':
        for (let x = x0 + 2; x < x0 + w; x += 8) if (x >= a && x < b) R(x, y0, Math.min(3, b - x), yb - y0, q);
        break;
      case 'punkte':
        for (let y = y0 + 4; y < yb - 2; y += 8, j++) {
          for (let x = x0 + (j % 2 ? 2 : 6); x < x0 + w - 1; x += 8) if (x >= a && x + 2 <= b) R(x, y, 2, 2, q);
        }
        break;
      case 'sterne':
        for (let y = y0 + 5; y < yb - 4; y += 11, j++) {
          for (let x = x0 + (j % 2 ? 4 : 10); x < x0 + w - 3; x += 13) {
            if (x >= a && x + 3 <= b) { R(x + 1, y, 1, 3, q); R(x, y + 1, 3, 1, q); }
          }
        }
        break;
      case 'rauten':
        for (let y = y0 + 3; y < yb - 4; y += 10, j++) {
          for (let x = x0 + (j % 2 ? 3 : 9); x < x0 + w - 4; x += 12) {
            if (x >= a && x + 5 <= b) { R(x + 2, y, 1, 5, q); R(x + 1, y + 1, 3, 3, q); R(x, y + 2, 5, 1, q); }
          }
        }
        break;
      case 'fliesen': {
        const ty = y0 + Math.floor(h * 0.45);
        for (let y = ty; y < yb; y += 6) R(a, y, b - a, 1, q);
        for (let y = ty; y < yb; y += 6, j++) {
          for (let x = x0 + (j % 2 ? 0 : 3); x < x0 + w; x += 6) if (x >= a && x < b) R(x, y, 1, Math.min(6, yb - y), q);
        }
        R(a, ty - 1, b - a, 1, F[2]);
        break;
      }
      default:   // schlicht
        R(a, yb - 3, b - a, 1, q);
    }
    R(a, yb, b - a, 3, F[5]);   // Fußleiste
  }

  // zwischengespeichertes Bild eines Musters (PS.Art.sprite); Schlüssel aus Muster, Farbe und Größe
  const bilder = {};
  function bild(m, f, w, h) {
    const key = K('tapete~') + m + '~' + f + '~' + w + 'x' + h + (hdBereit(m, f) ? '~hd' : '');
    return bilder[key] || (bilder[key] = A.sprite(key, w, h, (x, y) => muster(m, x, y, w, h, f, x, x + w)));
  }

  // Zimmer
  const raeume = (L) => (L && Array.isArray(L.rooms) ? L.rooms : []);
  const num = (v) => typeof v === 'number' && isFinite(v);
  function trifft(e, r) { return !!e && e.level === r.level && e.x >= r.x0 - 2 && e.x <= r.x1 + 2; }
  /** Zimmer mit Maßen, nicht zu klein, ohne Treppe (die Treppe gehört zum Hintergrund des Ortes) */
  function bemalbar(L, r) {
    if (!r || typeof r.id !== 'string' || !num(r.x0) || !num(r.x1) || !num(r.y0) || !num(r.y1)) return false;
    if (r.x1 - r.x0 < 12 || r.y1 - r.y0 < 12) return false;
    const st = L.stairs || [];
    for (let i = 0; i < st.length; i++) if (trifft(st[i].a, r) || trifft(st[i].b, r)) return false;
    return true;
  }
  function raumBei(L, x, y) {
    const rs = raeume(L);
    for (let i = 0; i < rs.length; i++) {
      const r = rs[i];
      if (x >= r.x0 && x < r.x1 && y >= r.y0 - 2 && y <= r.y1 + 3 && bemalbar(L, r)) return r;
    }
    return null;
  }
  function raumVon(L, id) {
    const rs = raeume(L);
    for (let i = 0; i < rs.length; i++) if (rs[i].id === id) return rs[i];
    return null;
  }

  // Liste der bemalten Zimmer je Ort, neu gebaut nur nach Änderungen (ver) oder neuem Zustand
  let ver = 0, cS = null, cVer = -1, cHd = null;
  let cache = {};
  function liste(S, L) {
    const hd = hdBereit('schlicht', 0);   // Bilder (wieder) da: Zimmerbilder neu bauen
    if (cS !== S || cVer !== ver || cHd !== hd) { cache = {}; cS = S; cVer = ver; cHd = hd; }
    let l = cache[L.id];
    if (l) return l;
    l = cache[L.id] = [];
    const t = daten(S).tapeten;
    for (const r of raeume(L)) {
      const key = L.id + '/' + r.id, v = t[key];
      if (v && bemalbar(L, r)) l.push({ r, key, spr: bild(v.m, v.f, r.x1 - r.x0, r.y1 - r.y0) });
    }
    return l;
  }

  // Malen
  let roll = null;   // { loc, key, r, m, f, pm, pf, t0 } solange die Rolle über die Wand fährt (nur Bild)

  /** Tapete eines Zimmers: { muster, farbe } oder null (erste Tapete) */
  function tapete(S, loc, room) {
    const v = daten(S).tapeten[loc + '/' + room];
    return v ? { muster: v.m, farbe: v.f } : null;
  }

  /**
   * Zimmer neu tapezieren. Gleiches Muster noch einmal: nächste Farbe. muster 'original': erste Tapete.
   * @returns {boolean} gemalt
   */
  function malen(S, loc, room, m) {
    const L = PS.Loc.get(loc);
    const r = L && raumVon(L, room);
    if (!r || !bemalbar(L, r) || (m !== 'original' && !bekannt(m))) return false;
    const d = daten(S), key = L.id + '/' + r.id, alt = d.tapeten[key] || null;
    let neu = null;
    if (m === 'original') {
      if (!alt) { PS.Sim.sfx('tap', { volume: 0.5 }); return false; }
      delete d.tapeten[key];
    } else {
      if (!alt && Object.keys(d.tapeten).length >= MAX_TAPETEN) return false;
      neu = { m, f: alt && alt.m === m ? (alt.f + 1) % FARBEN.length : START[m] || 0 };
      d.tapeten[key] = neu;
    }
    ver++;
    roll = { loc: L.id, key, r, m: neu ? neu.m : null, f: neu ? neu.f : 0, pm: alt ? alt.m : null, pf: alt ? alt.f : 0, t0: S.time };
    PS.Sim.sfx(K('deco_roll'));
    const col = (FARBEN[neu ? neu.f : 7] || FARBEN[0])[6];
    PS.Sim.puff(S, L.id, FARBE, (r.x0 + r.x1) / 2, r.y0 + 12, 8,
      { spread: Math.round((r.x1 - r.x0) / 3), vy: -12, g: 140, life: 1.2, floor: r.y1 - 1, color: col });
    for (const c of S.chars) {
      if ((c.loc || PS.Loc.home) === L.id && c.level === r.level && c.x >= r.x0 && c.x < r.x1) {
        PS.Feelings.cause(S, c, 'inspiriert', { staerke: 1, quelle: ID });
      }
    }
    d.zuletzt = { loc: L.id, level: r.level, x: Math.round((r.x0 + r.x1) / 2), bis: jetzt(S) + 90, wer: [] };
    PS.emit(K('gemalt'), { S, loc: L.id, room: r.id, muster: neu ? neu.m : 'original' });
    return true;
  }

  function allesOriginal(S) {
    daten(S).tapeten = {};
    ver++;
    roll = null;
  }

  // Rolle über die Wand: links die neue Tapete, rechts die alte (oder der Hintergrund), dazwischen die Rolle
  function rollen(S, L) {
    const r = roll.r, w = r.x1 - r.x0, h = r.y1 - r.y0;
    const p = (S.time - roll.t0) / ROLL_DUR;
    if (!(p >= 0 && p < 1)) {
      if (roll.m) bild(roll.m, roll.f, w, h).draw(r.x0, r.y0);
      roll = null;
      return;
    }
    const sx = r.x0 + Math.round(w * p);
    if (roll.m) muster(roll.m, r.x0, r.y0, w, h, roll.f, r.x0, sx);
    if (roll.pm) muster(roll.pm, r.x0, r.y0, w, h, roll.pf, sx, r.x1);
    const fi = roll.m ? roll.f : 7, F = FARBEN[fi];
    const ry = r.y0 + 4 + Math.round(Math.abs(Math.sin(p * Math.PI * 2)) * Math.max(0, h - 26));
    if (kann(TP + 'rolle.' + fi) && A.spr(TP + 'rolle.' + fi, sx, ry)) return;   // Pivot = (sx, ry)
    R(sx - 3, ry, 6, 13, C.ink); R(sx - 2, ry + 1, 4, 11, F[1]); R(sx - 2, ry + 1, 1, 11, F[0]);
    R(sx + 3, ry + 5, 3, 1, C.inkSoft); R(sx + 5, ry + 6, 1, 8, C.inkSoft); R(sx + 4, ry + 13, 3, 5, C.red);
  }

  // UI-Modus Malerrolle: Zimmer antippen. Andere Fingertipps (außerhalb der Zimmer) gehen an die Welt.
  const modus = { m: 'herzen', ziel: null, loc: null, sx: 0, sy: 0 };
  const viewLoc = () => (PS.Loc.get(PS.view.loc) ? PS.view.loc : PS.Loc.home);

  /** Malerrolle mit diesem Muster aufnehmen (UI-Modus). @returns {boolean} */
  function starten(m) {
    if (m !== 'original' && !bekannt(m)) return false;
    modus.m = m;
    modus.ziel = null;
    return PS.UI.mode() === MODUS || PS.UI.pushMode(MODUS) === true;
  }

  function ecken(x, y, w, h) {
    if (kann(ECKE)) { A.spr(ECKE, x, y, false, 'oben'); A.spr(ECKE, x + w - 5, y, true, 'oben'); return; }
    R(x + 1, y + 1, 4, 1, MARKE_S); R(x + 1, y + 1, 1, 4, MARKE_S); R(x, y, 4, 1, MARKE); R(x, y, 1, 4, MARKE);
    R(x + w - 4, y + 1, 4, 1, MARKE_S); R(x + w - 1, y + 1, 1, 4, MARKE_S); R(x + w - 4, y, 4, 1, MARKE); R(x + w - 1, y, 1, 4, MARKE);
  }

  const MALMODUS = {
    blocksWorld: false,
    enter() { modus.ziel = null; },
    exit() { modus.ziel = null; },
    down(p) {
      const S = PS.state;
      if (!S) return false;
      const L = PS.Loc.get(viewLoc());
      const r = raumBei(L, p.x, p.y);
      if (!r) return false;
      modus.ziel = r.id;
      modus.loc = L.id;
      modus.sx = p.sx;
      modus.sy = p.sy;
      return true;
    },
    move() {},
    up(p) {
      const S = PS.state, z = modus.ziel;
      modus.ziel = null;
      if (!S || !z) return;
      if (Math.abs(p.sx - modus.sx) + Math.abs(p.sy - modus.sy) <= 12) malen(S, modus.loc, z, modus.m);
    },
    // Zimmer, die man bemalen kann, bekommen helle Ecken; über dem Kiste-Knopf hängt die gewählte Tapete
    draw(g, S, V) {
      const L = PS.Loc.get(viewLoc());
      const camX = Math.round(V.camX), ex = V.extra || 0, rs = raeume(L);
      for (let i = 0; i < rs.length; i++) {
        const r = rs[i];
        if (bemalbar(L, r)) ecken(r.x0 - camX, r.y0 + ex, r.x1 - r.x0, r.y1 - r.y0);
      }
      const H = V.H || PS.H, x = 5, y = H - 40, hd = kann(RAHMEN);
      if (!hd) R(x, y, 16, 16, C.ink);
      if (modus.m === 'original') R(x + 1, y + 1, 14, 14, C.white);
      else bild(modus.m, START[modus.m] || 0, 14, 14).draw(x + 1, y + 1);
      if (hd) A.spr(RAHMEN, x, y, false, 'oben');
    },
  };

  // Kacheln im Reiter Malerrolle: jedes Muster in seiner Startfarbe, dazu „Haus“ = erste Tapete
  function hausBild(x, y) {
    if (kann(HAUS)) { A.spr(HAUS, x, y, false, 'oben'); return; }
    R(x, y, 40, 28, C.white);
    R(x + 18, y + 4, 4, 1, C.roofDark); R(x + 15, y + 5, 10, 2, C.roof); R(x + 12, y + 7, 16, 2, C.roof);
    R(x + 13, y + 9, 14, 13, C.ink); R(x + 14, y + 10, 6, 11, '#c4e8cd'); R(x + 20, y + 10, 6, 11, '#ffd6e0');
    R(x + 14, y + 15, 12, 1, C.slabDark); R(x + 8, y + 22, 24, 2, C.grass);
  }
  // Symbol icon.einrichten:malerrolle (sonst die 7×7-Karte aus PS.R.icons, über A.icon)
  function rolleSymbol(x, y) { A.icon(K('malerrolle'), x, y); }
  function malKacheln() {
    const out = [];
    fremde();
    for (const m of MUSTER.concat(fremdNamen, ['original'])) {
      const spr = m === 'original' ? null : bild(m, START[m] || 0, 40, 28);
      out.push({
        id: K('muster~') + m,
        draw(A2, x, y) {
          const hd = kann(KRAHMEN);
          if (!hd) R(x + 3, y + 3, 42, 30, C.ink);
          if (spr) spr.draw(x + 4, y + 4);
          else hausBild(x + 4, y + 4);
          if (hd) A.spr(KRAHMEN, x + 3, y + 3, false, 'oben');
          rolleSymbol(x + 20, y + 35);
        },
        tap() { return starten(m); },
      });
    }
    return out;
  }

  PS.Packs.addTo(ID, {
    render: [{
      id: K('tapeten'), z: PS.Z.BACKDROP + 1, loc: null,
      draw(A2, S, view) {
        const L = view.L || PS.Loc.get(view.loc);
        if (!L || !L.rooms) return;
        const l = liste(S, L);
        const a = view.camX, b = view.camX + view.viewW;
        const rl = roll && roll.loc === L.id ? roll.key : null;
        for (let i = 0; i < l.length; i++) {
          const e = l[i], r = e.r;
          if (r.x1 < a || r.x0 > b || e.key === rl) continue;
          e.spr.draw(r.x0, r.y0);
        }
        if (rl) rollen(S, L);
      },
    }],
    // Farbspritzer: Bild je Tapetenfarbe (p.color = FARBEN[f][6]), sonst ein Rechteck
    particles: {
      [FARBE](A2, p, x, y) {
        const n = SPRITZER[p.color];
        if (n && kann(n) && A2.spr(n, x, y)) return;
        A2.R(x, y, 1, 2, p.color || C.pink);
      },
    },
    ui: { modes: { [MODUS]: MALMODUS } },
    api: {
      tapete, malen, allesOriginal, malKacheln,
      muster: () => { fremde(); return MUSTER.concat(fremdNamen); },
      malmodus: starten,
      /** bemalbare Zimmer eines Ortes (ids), z. B. für Tests und andere Packs */
      zimmer(loc) { const L = PS.Loc.get(loc); return raeume(L).filter((r) => bemalbar(L, r)).map((r) => r.id); },
    },
  });
})(globalThis.PS = globalThis.PS || {});
