// Pack wachsen „Kugelbauch & Wiege“ (01 §3 Nr. 8), Ordner-Pack: 00 Logik, 10 Dinge, 20 Figuren und Töne,
//   30 Aufsicht (kein Baby oder Kleinkind bleibt allein oder ewig auf dem Arm).
// Tut: Wiege antippen → leuchtet; Erwachsene darauf ziehen → Kugelbauch (3 Stufen, morgens mit Funkeln, Dauer 1–5
//   Spieltage). Streicheln (Herz), Ohr anlegen (Herzschlag). Ankunft: Nachtblau mit Sternen und Spieluhr, Baby liegt
//   in der Wiege, alle staunen. Pflege (versorgen, Rad): füttern, wiegen, wickeln, kuscheln, Guckguck. Bedürfnis
//   wachsen:kuscheln (Baby, Kleinkind). Älterwerden (Schalter, aus): Baby → Kleinkind → Kind; Neugeborene immer.
//   Am Geburtstag (party:geburtstag) wächst ein Baby oder Kleinkind eine Phase, wenn es nach den eigenen Regeln darf.
// Bietet: Ereignisse wachsen:geburt {S, c, eltern, wiege, loc}, wachsen:bauch {S, c, stufe}; API istSchwanger,
//   bauchStufe, istBaby, babyKommt(S, c?, {ohneBauch}), kannBabyKommen, geburten; absetzen(S, c, b, gehen),
//   wiegeHolen(S, loc) für 30-aufsicht.js.
// Nutzt: dayStart, charDropped, itemGiven, party:geburtstag, Filter walkSpeed; PS.Life (spawn, setStage, bump),
//   PS.Sim (walkTo, busy, attach, detach, useItem, later, Cmd.drop), PS.World, PS.Loc, PS.Cal, PS.Settings, PS.Feelings.
// Daten: S.ext.wachsen {geburten, warte, szene}; c.ext.wachsen {bauch, tage, seit, geboren, eltern, kinder, vorher}.
// Kern-Wünsche: PS.UI.panTo (sanfte Kamerafahrt, Feature-Abfrage), Sanitize-Haken für c.ext[id].
(function (PS) {
  'use strict';
  const U = PS.U;
  const ID = 'wachsen';
  const KUS = ID + ':kuscheln';
  const WIEGE = ID + ':wiege', WICKEL = ID + ':wickeltisch', WAGEN = ID + ':kinderwagen', HOCH = ID + ':hochstuhl';
  const A_BABY = ID + ':baby', A_VERSORGEN = ID + ':versorgen', A_STREICHELN = ID + ':streicheln';
  const A_LAUSCHEN = ID + ':lauschen', A_AUSRUHEN = ID + ':ausruhen', A_SCHIEBEN = ID + ':schieben';
  const A_STAUNEN = ID + ':bestaunen';
  const S_HERZ = ID + ':baby_heartbeat', S_SPIELUHR = ID + ':baby_musicbox', S_COO = ID + ':baby_coo';
  const S_KICHERN = ID + ':baby_giggle', S_PUDER = ID + ':baby_powder';
  const STAGES = ['baby', 'kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const GROSS = ['teen', 'erwachsen', 'senior'];
  const SZENE = { baby: 1.5, ende: 4.4 }; // Ankunft in Sekunden echter Zeit

  const stage = (c) => PS.Life.stage(c);
  const istBaby = (c) => !!c && stage(c) === 'baby';
  const istKlein = (c) => !!c && (stage(c) === 'baby' || stage(c) === 'kleinkind');
  const istGross = (c) => !!c && GROSS.indexOf(stage(c)) >= 0;
  const locOf = (e) => (e && e.loc) || PS.Loc.home;
  const tag = (S) => (typeof S.day === 'number' ? Math.floor(S.day) : 0);
  const cd = (c) => (c && c.ext && c.ext.wachsen) || null;
  function cw(c) {
    if (!c.ext || typeof c.ext !== 'object') c.ext = {};
    if (!c.ext.wachsen || typeof c.ext.wachsen !== 'object') c.ext.wachsen = {};
    return c.ext.wachsen;
  }
  function data(S) {
    if (!S.ext || typeof S.ext !== 'object') S.ext = {};
    if (!S.ext.wachsen || typeof S.ext.wachsen !== 'object') S.ext.wachsen = sanitize(undefined);
    return S.ext.wachsen;
  }
  const findChar = (S, id) => PS.Sim.findChar(S, id) || null;
  const findObj = (S, id) => (id ? PS.Sim.findObj(S, id) || null : null);
  // Klänge nur, wo jemand zuschaut (Partikel prüft der Kern selbst)
  function sfx(S, loc, name, opts) { if (PS.Sim.isVisible(S, loc)) PS.Sim.sfx(name, opts); }
  function spaeter(S, loc, delay, name, opts) { if (PS.Sim.isVisible(S, loc)) PS.Sim.later(S, delay, name, opts); }
  function puff(S, loc, kind, x, y, n, opts) { PS.Sim.puff(S, loc, kind, x, y, n, opts); }
  const pitch = (c) => ((c.voice && c.voice.pitch) || 300) / 300;
  const tune = () => PS.Packs.def(ID).tune;

  function needAdd(c, n, d) {
    const v = c.needs && c.needs[n];
    if (typeof v !== 'number') return;
    const nd = PS.R.needs[n];
    const min = nd && typeof nd.min === 'number' ? nd.min : 5;
    c.needs[n] = U.clamp(v + d, min, 100);
  }
  function freude(S, c, art, staerke) { PS.Feelings.cause(S, c, art, { staerke: staerke || 2, quelle: ID }); }
  function herzen(S, c, n) { puff(S, locOf(c), 'heart', c.x, c.y - 22, n || 2, { vy: -14, spread: 5 }); }
  function funkeln(S, loc, x, y, n) { puff(S, loc, 'sparkle', x, y, n || 8, { spread: 8 }); sfx(S, loc, 'sparkle'); }
  const objX = (o) => o.x + Math.floor(PS.R.types[o.type].w / 2);
  const objTop = (o) => PS.Loc.of(o).objRect(o).y;
  function belegt(o) { if (!o.occ) return false; for (let i = 0; i < o.occ.length; i++) if (o.occ[i]) return true; return false; }
  function frei(o) { if (!o.occ) return true; for (let i = 0; i < o.occ.length; i++) if (!o.occ[i]) return true; return false; }
  const zielX = (L, level, x) => L.clampX(level, x);

  // Platz (02 §4.19): 24 Figuren, 8 je Ort; laufende Bäuche zählen mit
  function erwartet(S) {
    const sz = data(S).szene;
    let n = sz && sz.ohne && !sz.baby ? 1 : 0; // Wartende haben noch ihren Bauch
    for (const c of S.chars) { const d = cd(c); if (d && d.bauch > 0) n++; }
    return n;
  }
  function platz(S, loc, extra) {
    const L = PS.LIMITS;
    let hier = 0;
    for (const c of S.chars) if (locOf(c) === loc) hier++;
    const mehr = erwartet(S) + (extra || 0);
    return S.chars.length + mehr <= L.chars && hier + mehr <= L.charsPerLoc;
  }
  const bauchTage = () => U.clamp(parseInt(PS.Settings.get(ID, 'bauchTage'), 10) || 3, 1, 5);
  const istSchwanger = (S, c) => !!(cd(c) && cd(c).bauch > 0);
  const kannBauch = (S, c) => !!c && stage(c) === 'erwachsen' && !istSchwanger(S, c) && platz(S, locOf(c), 1);

  /** Kugelbauch beginnt (Wiege oder Elternmenü). @returns {boolean} */
  function startBauch(S, c, wiege) {
    if (!kannBauch(S, c)) return false;
    const d = cw(c);
    d.bauch = 1;
    d.tage = 0;
    if (wiege) d.wiege = wiege.id;
    const loc = locOf(c);
    funkeln(S, loc, c.x, c.y - 14, 10);
    spaeter(S, loc, 0.35, S_HERZ, { volume: 0.7 });
    PS.Sim.say(c, 'excited', 3);
    c.emote = { kind: 'happy', t: 0, dur: 1.2 };
    freude(S, c, 'gluecklich', 3);
    for (const f of S.chars) if (f !== c && locOf(f) === loc && !istKlein(f)) freude(S, f, 'aufgeregt', 2);
    if (wiege) { wiege.state.glow = 0; wiege.state.v = 1; }
    PS.emit(ID + ':bauch', { S, c, stufe: 1 });
    return true;
  }

  // Ankunft: Überblendung (Render-Hook in 20-figuren.js), dann liegt das Baby in der Wiege
  function wiegeIn(S, loc, vorzug) {
    const v = findObj(S, vorzug);
    if (v && v.type === WIEGE && locOf(v) === loc && frei(v)) return v;
    for (const o of S.objects) if (o.type === WIEGE && !o.held && locOf(o) === loc && frei(o)) return o;
    return null;
  }
  // Fehlt eine Wiege, stellt das Pack eine dazu (Babysachen sind gratis): ganz in einem Zimmer (L.placeX), auf
  // freiem Boden, 'innen' nie draußen, nicht vor Haus- und Gartentür (Hotspots) und nicht oben an der Treppe.
  // Suche um cx (n Schritte à 12 px), mit alle auch auf den anderen Ebenen; kein Platz: nichts (es gibt sie in der Kiste).
  function platzFrei(S, L, t, level, x) {
    const w = t.w, cx = x + w / 2;
    if (t.place === 'innen' && L.isOutdoor(cx, L.floorY(level) - 4)) return false;
    for (const h of L.hotspots) if ((h.level == null || h.level === level) && h.x0 < x + w && h.x1 > x) return false;
    for (const st of L.stairs) if (st.b.level === level && Math.abs(st.b.x - cx) < 12 + w / 2) return false;
    return PS.World.isFree(L.id, level, x, w, S);
  }
  function aufstellen(S, type, loc, level, cx, n, alle) {
    const L = PS.Loc.get(loc) || PS.Loc.of(null), t = PS.R.types[type];
    for (let k = 0; k < (alle ? L.levels.length : 1); k++) {
      const lv = k ? (k <= level ? k - 1 : k) : level;
      for (let i = 0; i < n; i++) {
        const x = L.placeX(lv, Math.round(cx - t.w / 2 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 12), t.w);
        if (platzFrei(S, L, t, lv, x)) return PS.World.addObject(S, { type, loc: L.id, level: lv, x });
      }
    }
    return null;
  }
  // Kein freier Boden (Grundhaus, alltag-4): die Wiege vor ein hohes Möbel (Schicht TALL: Schrank, Regal) stellen,
  // am liebsten in ein Zimmer mit Bett. Sie verdeckt dabei nur Hohes (TALL/BACK) und Wanddinge, nie ein Möbel,
  // Kleinzeug oder Bodending; Türen, Treppen und draußen wie bei platzFrei. @returns {object|null} die Wiege
  function nurHohesDahinter(S, L, level, x, w) {
    for (const o of S.objects) {
      if (o.held || o.level !== level || locOf(o) !== L.id) continue;
      const t = PS.R.types[o.type];
      if (!t || t.wall || t.ceiling || !(o.x < x + w && o.x + t.w > x)) continue;
      if (t.layer !== PS.LAYER.TALL && t.layer !== PS.LAYER.BACK) return false;
    }
    return true;
  }
  function wiegeVorHohem(S, loc) {
    const L = PS.Loc.get(loc), t = PS.R.types[WIEGE];
    if (!L || !t || typeof L.roomAt !== 'function') return null;
    const bettIn = (lv, room) => S.objects.some((o) => locOf(o) === L.id && o.level === lv && PS.World.hasTag(o, 'bett') &&
      L.roomAt(lv, objX(o)) === room);
    let best = null, bestR = -1;
    for (const h of S.objects) {
      const ht = h.held || locOf(h) !== L.id ? null : PS.R.types[h.type];
      if (!ht || ht.layer !== PS.LAYER.TALL || ht.wall || ht.ceiling) continue;
      const x = L.placeX(h.level, Math.round(h.x + ht.w / 2 - t.w / 2), t.w);
      if (x + t.w <= h.x || x >= h.x + ht.w) continue;
      if (L.isOutdoor(x + t.w / 2, L.floorY(h.level) - 4) || !nurHohesDahinter(S, L, h.level, x, t.w)) continue;
      let ok = true;
      for (const hs of L.hotspots) if ((hs.level == null || hs.level === h.level) && hs.x0 < x + t.w && hs.x1 > x) ok = false;
      for (const st of L.stairs) if (st.b.level === h.level && Math.abs(st.b.x - (x + t.w / 2)) < 12 + t.w / 2) ok = false;
      if (!ok) continue;
      const room = L.roomAt(h.level, x + t.w / 2);
      const r = room && bettIn(h.level, room) ? 2 : 1;
      if (r > bestR) { bestR = r; best = { level: h.level, x }; }
    }
    return best ? PS.World.addObject(S, { type: WIEGE, loc: L.id, level: best.level, x: best.x }) : null;
  }
  // Neugeborene (plan/08 §1): Mädchen oder Junge aus dem Spielzufall (gleicher Seed → gleiches Kind); änderbar im Baukasten
  function babyLook(S, eltern) {
    const look = { skin: '#f6d0b1', hair: '#8a4b2a', hairStyle: 'short', outfit: U.randi(0, PS.Sim.outfits().length - 1), accessories: [] };
    look.geschlecht = U.chance(0.5) ? 'w' : 'm';
    if (eltern && eltern.look) {
      if (eltern.look.skin) look.skin = eltern.look.skin;
      look.hair = babyHaar(S, eltern);
    }
    return look;
  }
  // Haar des Neugeborenen (wuerfel-10): nie grau oder weiß. Sonst das des Partners, sonst Braun (ohne Zufall).
  // grau wie im familien-editor: hell (max ≥ 120) und fast ohne Farbe (Spanne ≤ 28), z. B. #b8b2bf, #eeeae4
  function grauesHaar(col) {
    const v = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(typeof col === 'string' ? col : '');
    if (!v) return false;
    const r = [parseInt(v[1], 16), parseInt(v[2], 16), parseInt(v[3], 16)];
    return Math.max(r[0], r[1], r[2]) >= 120 && Math.max(r[0], r[1], r[2]) - Math.min(r[0], r[1], r[2]) <= 28;
  }
  function babyHaar(S, eltern) {
    const p = eltern.fam && eltern.fam.partner ? findChar(S, eltern.fam.partner) : null;
    // ohne eingetragenen Partner (Startfamilie): die anderen Erwachsenen desselben Zuhauses
    const andere = S.chars.filter((x) => x !== eltern && x !== p && stage(x) === 'erwachsen' && PS.Life.homeOf(x) === PS.Life.homeOf(eltern));
    for (const e of [eltern, p].concat(andere)) {
      const h = e && e.look && e.look.hair;
      if (typeof h === 'string' && h && !grauesHaar(h)) return h;
    }
    return '#8a4b2a';
  }

  function szeneStarten(S, elternId, ohne) {
    const d = data(S);
    const e = findChar(S, elternId);
    const loc = e ? locOf(e) : PS.Loc.home;
    d.szene = { t: 0, loc, eltern: elternId || null, ohne: !!ohne, baby: null };
    sfx(S, loc, S_SPIELUHR, { volume: 0.9 });
    spaeter(S, loc, 1.9, S_SPIELUHR, { volume: 0.6, pitch: 1.12 });
  }

  function ankunft(S, sz) {
    const e = findChar(S, sz.eltern);
    const loc = sz.loc || PS.Loc.home;
    const L = PS.Loc.get(loc) || PS.Loc.of(null);
    const level = e ? e.level : 0, ex = e ? e.x : (L.entry ? L.entry.x : 100);
    let wiege = wiegeIn(S, loc, e && cd(e) && cd(e).wiege);
    if (!wiege) wiege = aufstellen(S, WIEGE, loc, level, ex + 24, 40, true) || wiegeVorHohem(S, loc);
    const at = wiege ? { loc, level: wiege.level, x: zielX(L, wiege.level, objX(wiege)) } : { loc, level, x: zielX(L, level, ex + 12) };
    const ids = e ? [e.id] : [];
    if (e && e.fam && e.fam.partner && ids.indexOf(e.fam.partner) < 0) ids.push(e.fam.partner);
    const baby = PS.Life.spawn(S, {
      stage: 'baby', look: babyLook(S, e), voice: { pitch: U.randi(380, 440) },
      fam: { partner: null, parents: ids.slice() }, home: e && e.home !== undefined ? e.home : PS.Loc.home,
    }, at);
    if (!baby) {
      // Kein Platz (8 Figuren): Wiege funkelt nur, der Bauch wartet bis morgen
      if (wiege) funkeln(S, loc, objX(wiege), objTop(wiege), 6);
      if (e && cd(e) && cd(e).bauch > 0) cd(e).tage = Math.max(0, bauchTage() - 1);
      return null;
    }
    const bd = cw(baby);
    bd.geboren = tag(S);
    bd.seit = tag(S);
    bd.eltern = ids;
    if (e && cd(e)) { const d = cd(e); delete d.bauch; delete d.tage; d.kinder = (d.kinder | 0) + 1; delete d.wiege; }   // wie sanitize (sonst Hin und zurück verschieden)
    data(S).geburten++;
    if (wiege) {
      // ins Bett legen wie das Kind: über der Wiege loslassen
      const top = objTop(wiege);
      baby.y = top - 6;
      inMoebel(S, baby, wiege);
      funkeln(S, loc, objX(wiege), top - 2, 12);
      if (PS.UI && typeof PS.UI.panTo === 'function') PS.UI.panTo(objX(wiege), { soft: true }); // Kern-Wunsch, noch nicht da
    } else {
      funkeln(S, loc, baby.x, baby.y - 8, 12);
    }
    spaeter(S, loc, 0.8, S_COO, { pitch: pitch(baby) });
    // Alle laufen hin und staunen
    const wx = wiege ? objX(wiege) : baby.x;
    let n = 0;
    for (const f of S.chars) {
      if (f === baby || locOf(f) !== loc || istBaby(f)) continue;
      freude(S, f, 'aufgeregt', 3);
      const m = PS.Life.metrics(f);
      if (m && m.walk === false) continue;
      if (f.mode === 'held' || f.mode === 'fall' || f.mode === 'travel' || f.mode === 'carried') continue;
      const off = (n % 2 ? -1 : 1) * (14 + Math.floor(n / 2) * 10);
      n++;
      PS.Sim.walkTo(S, f, { loc, level: wiege ? wiege.level : baby.level, x: zielX(L, wiege ? wiege.level : baby.level, wx + off) }, { action: A_STAUNEN });
    }
    // Erstausstattung, falls im Ort noch keine da ist
    let flasche = false;
    for (const o of S.objects) if (o.type === ID + ':flasche' && locOf(o) === loc) flasche = true;
    if (!flasche) {
      aufstellen(S, ID + ':flasche', loc, at.level, wx - 18, 8);
      aufstellen(S, ID + ':rassel', loc, at.level, wx + 24, 8);
    }
    PS.emit(ID + ':geburt', { S, c: baby, eltern: ids, wiege: wiege ? wiege.id : null, loc });
    return baby;
  }

  // Wachsen: Baby → Kleinkind (immer für Neugeborene) → Kind (nur mit Elternschalter). Nie weiter.
  function proPhase() { const a = PS.Settings.get(ID, 'alter'); return a === 'normal' ? 4 : a === 'langsam' ? 8 : 0; }
  function wachse(S, c, to) {
    const from = stage(c);
    if (!PS.Life.setStage(S, c, to)) return false;
    const d = cw(c);
    if (!d.vorher) d.vorher = from;
    d.seit = tag(S);
    c._wPose = null;
    funkeln(S, locOf(c), c.x, c.y - 10, 10);
    PS.Sim.say(c, 'excited', 2);
    freude(S, c, 'stolz', 3);
    return true;
  }
  function morgens(S) {
    const heute = tag(S), per = proPhase();
    const liste = S.chars.slice();
    for (const c of liste) {
      const d = cd(c);
      // Bauch wächst
      if (d && d.bauch > 0) {
        d.tage = (d.tage | 0) + 1;
        const D = bauchTage();
        if (d.tage >= D) {
          if (data(S).warte.indexOf(c.id) < 0) data(S).warte.push(c.id);
        } else {
          const st = Math.min(3, 1 + Math.floor((d.tage * 3) / D));
          if (st !== d.bauch) {
            d.bauch = st;
            funkeln(S, locOf(c), c.x, c.y - 12, 8);
            PS.emit(ID + ':bauch', { S, c, stufe: st });
          }
        }
      }
      // Älterwerden
      const st = stage(c);
      if (st !== 'baby' && st !== 'kleinkind') continue;
      const w = cw(c);
      if (typeof w.seit !== 'number') { w.seit = heute; continue; }
      const seit = heute - w.seit;
      if (st === 'baby') {
        const n = typeof w.geboren === 'number' ? (per ? Math.min(per, tune().babyTage) : tune().babyTage) : per;
        if (n > 0 && seit >= n) wachse(S, c, 'kleinkind');
      } else if (per > 0 && seit >= per) {
        wachse(S, c, 'kind');
      }
    }
  }

  // Babys haben keine Autonomie: das Pack hält sie in Baby-Posen (sitzen, Nickerchen)
  function babyPose(S, c) {
    const nacht = nachts(S);
    // Nach dem Mittagsschlaf sitzt das Baby oft noch genau an der Wiege.
    // Dort kann es auch dann einschlafen, wenn die Großen schon schlafen.
    if (nacht && c.cmdT >= 8 && !PS.Regie.controls(S, c)) {
      const w = zielObjekt(S, c, 'schlafen');
      if (w && w.level === c.level && c.x >= w.x && c.x < w.x + PS.R.types[WIEGE].w) {
        inMoebel(S, c, w);
        return;
      }
    }
    const muede = (c.needs.energy < 35) || nacht;
    const pose = muede ? ID + ':nickerchen' : ID + ':sitzen';
    if (PS.Sim.busy(S, c, { dur: muede ? 25 : U.rand(9, 15), pose, action: A_BABY, data: { pose } })) c._wPose = pose;
  }
  function babysPflegen(S) {
    for (const c of S.chars) {
      if (!istBaby(c)) continue;
      if (c.mode === 'idle') { babyPose(S, c); continue; }
      if (c.mode === 'carried') { needAdd(c, KUS, 2.5); continue; } // auf dem Arm ist Kuscheln
      if (c.mode !== 'busy') { c._wPose = null; continue; }
      if (c._wPose === ID + ':nickerchen') needAdd(c, 'energy', 3);
      else if (c._wPose === ID + ':sitzen') {
        needAdd(c, 'fun', 0.3);
        if (U.chance(0.05)) sfx(S, locOf(c), S_COO, { pitch: pitch(c) * U.rand(0.95, 1.08), volume: 0.6 });
        else if (U.chance(0.02) && Math.min(c.needs.hunger, c.needs.energy) < 25) PS.Sim.say(c, 'sad', 2); // quengeln: höchstens 2 Silben
      }
    }
  }

  // Pflege durch Große (versorgen, Rad): hin, Baby nehmen, versorgen
  const ARTEN = {
    essen: { need: 'hunger', pose: ID + ':fuettern', dur: 4, ziel: HOCH },
    schlafen: { need: 'energy', pose: ID + ':wiegen', dur: 5, ziel: WIEGE, tragen: true },
    wickeln: { need: 'hygiene', pose: ID + ':wickeln', dur: 3.5, ziel: WICKEL },
    kuscheln: { need: KUS, pose: ID + ':kuscheln', dur: 5, tragen: true },
    spielen: { need: 'fun', pose: ID + ':guckguck', dur: 4.5 },
  };
  const ART_LISTE = ['essen', 'schlafen', 'wickeln', 'kuscheln', 'spielen'];
  function bedarf(b) {
    let art = null, v = 101;
    for (let i = 0; i < ART_LISTE.length; i++) {
      const n = ARTEN[ART_LISTE[i]].need, x = b.needs && b.needs[n];
      if (typeof x === 'number' && x < v) { v = x; art = ART_LISTE[i]; }
    }
    return { art, v };
  }
  const erreichbar = (b) => b.mode !== 'carried' && b.mode !== 'held' && b.mode !== 'fall' && b.mode !== 'travel' && b.mode !== 'use';
  // Trägt c das Kleine selbst auf dem Arm? Dann darf c es auch versorgen (alltag-1, familie-2)
  const traegt = (b, c) => b.mode === 'carried' && !!b.carrier && b.carrier.kind === 'char' && b.carrier.id === c.id;
  const erreichbarFuer = (b, c) => erreichbar(b) || traegt(b, c);

  function pflege(S, c, babyId, art, fromUser) {
    const b = findChar(S, babyId);
    if (!b || b === c || !ARTEN[art] || locOf(b) !== locOf(c)) return false;
    // Schon auf dem eigenen Arm: gleich zum Möbel (Hochstuhl, Wiege …) tragen und hineinlegen, sonst hier versorgen
    if (traegt(b, c)) {
      const z = istGross(c) ? ablageZiel(S, b, art) : null;
      if (z && PS.Sim.walkTo(S, c, z.o || z.at, { action: A_VERSORGEN, baby: b.id, art, schritt: 'ablegen', obj: z.o ? z.o.id : null, fromUser: !!fromUser })) return true;
      pflegeAnkunft(S, c, { baby: b.id, art, schritt: 'hier' });
      return c.mode === 'busy';
    }
    const L = PS.Loc.of(b);
    const x = zielX(L, b.level, b.x + (b.x > c.x ? -9 : 9));
    return !!PS.Sim.walkTo(S, c, { loc: locOf(b), level: b.level, x }, { action: A_VERSORGEN, baby: b.id, art, schritt: 'hin', fromUser: !!fromUser });
  }
  // Möbel der Art im Ort des Kleinen, das nächste zuerst; die Wiege auch auf einer anderen Ebene (alltag-4)
  function zielObjekt(S, b, art) {
    const t = ARTEN[art].ziel;
    if (!t) return null;
    let best = null, bd = Infinity;
    for (const o of S.objects) {
      if (o.type !== t || o.held || locOf(o) !== locOf(b) || !frei(o) || (o.level !== b.level && art !== 'schlafen')) continue;
      const d = Math.abs(o.level - b.level) * 1000 + Math.abs(objX(o) - b.x);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  // Nacht für die Kleinen (wie babyPose): dann gehören Babys in die Wiege
  const nachts = (S, ctx) => (ctx && typeof ctx.dl === 'number' ? ctx.dl : PS.Cal.daylight(S)) < 0.5;
  // Draußen? Dann die nächste Stelle drinnen auf derselben Ebene ({ loc, level, x }), sonst null
  function drinnen(S, b) {
    const L = PS.Loc.of(b);
    if (typeof L.isOutdoor !== 'function') return null;
    const y = L.floorY(b.level) - 4;
    if (!L.isOutdoor(b.x, y)) return null;
    for (let d = 6; d < L.width; d += 6) {
      for (const s of [-1, 1]) {
        const x = L.clampX(b.level, b.x + s * d);
        if (!L.isOutdoor(x, y)) return { loc: locOf(b), level: b.level, x };
      }
    }
    return null;
  }
  // Wohin eine Große das Kleine zum Versorgen trägt: Möbel der Art ({ o }) oder nachts von draußen ins Haus ({ at })
  function ablageZiel(S, b, art) {
    const o = zielObjekt(S, b, art);
    if (o) return { o };
    const at = art === 'schlafen' && istBaby(b) && nachts(S) ? drinnen(S, b) : null;
    return at ? { at } : null;
  }
  // Schlafenszeit (alltag-4): ein Baby, das nicht in der Wiege liegt, kommt hinein (oder von draußen ins Haus)
  const insBett = (S, b) => istBaby(b) && !!(zielObjekt(S, b, 'schlafen') || drinnen(S, b));
  // Sanft absetzen: in ein Möbel (plain, sonst fände das Zusammenbringen die tragende Große unter dem Punkt und
  // hängte das Kleine gleich wieder an, alltag-1) oder ohne Möbel neben die Große (sinkt mit Funkeln)
  function ablegenBei(S, c, b, o) {
    PS.Sim.detach(S, b);
    if (o && !o.held && locOf(o) === locOf(b)) inMoebel(S, b, o);
  }
  // In der Mitte des Möbels loslassen: so gewinnt es auch vor einem Schrank dahinter (die Wiege steht oft davor)
  function inMoebel(S, b, o) {
    const r = PS.Loc.of(o).objRect(o);
    PS.Sim.Cmd.drop(S, b, r.x + r.w / 2, r.y + r.h / 2, { plain: true });
  }
  // Absetzen ohne Versorgen (für 30-aufsicht.js): nachts das Baby in die Wiege, sonst Laufgitter, Spieldecke,
  // Kinderwagen (Baby auch Wiege). gehen: die Große trägt es hin (auch über die Treppe); sonst nur in ein Möbel
  // gleich daneben (≤ 60 px, gleiche Ebene) oder neben sich. @returns {boolean} abgesetzt oder auf dem Weg dorthin
  const ABLAGE = ['kleinkind:laufgitter', ID + ':spieldecke', WAGEN];
  function ablageFuer(S, c, b, gehen) {
    const liste = istBaby(b) && nachts(S) ? [WIEGE] : istBaby(b) ? ABLAGE.concat([WIEGE]) : ABLAGE;
    const L = PS.Loc.of(c);
    let best = null, bd = Infinity;
    for (const o of S.objects) {
      const u = liste.indexOf(o.type) >= 0 && PS.R.types[o.type] ? PS.R.types[o.type].use : null;
      if (!u || o.held || locOf(o) !== locOf(c) || !frei(o) || (Array.isArray(u.stages) && u.stages.indexOf(stage(b)) < 0)) continue;
      if (!gehen && (o.level !== c.level || Math.abs(objX(o) - c.x) > 60)) continue;
      const d = gehen ? L.distance(c.level, c.x, o.level, objX(o)) : Math.abs(objX(o) - c.x);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  function absetzen(S, c, b, gehen) {
    if (!c || !b || !traegt(b, c)) return false;
    const o = ablageFuer(S, c, b, !!gehen);
    const art = o && o.type === WIEGE ? 'schlafen' : 'spielen';
    if (o && gehen && PS.Sim.walkTo(S, c, o, { action: A_VERSORGEN, baby: b.id, art, schritt: 'ablegen', obj: o.id })) return true;
    ablegenBei(S, c, b, gehen ? null : o);
    herzen(S, c, 1);
    return true;
  }
  // Grundbedarf (alltag-4): eine Wiege gratis ins Zuhause, nah an einem Bett (freier Boden, sonst vor ein hohes
  // Möbel), mit Funkeln
  function wiegeHolen(S, loc) {
    const L = PS.Loc.get(loc);
    if (!L) return null;
    const bett = S.objects.find((o) => !o.held && locOf(o) === loc && PS.World.hasTag(o, 'bett'));
    const lv = bett ? bett.level : L.entry ? L.entry.level : 0, x = bett ? objX(bett) : L.entry ? L.entry.x : 100;
    const w = aufstellen(S, WIEGE, loc, lv, x, 40, true) || wiegeVorHohem(S, loc);
    if (w) funkeln(S, loc, objX(w), objTop(w) - 2, 10);
    return w;
  }
  function pflegeAnkunft(S, c, goal) {
    const b = findChar(S, goal.baby), A = ARTEN[goal.art];
    if (!b || !A || locOf(b) !== locOf(c)) return;
    if (goal.schritt === 'ablegen') {
      if (!traegt(b, c)) return;                  // inzwischen hat das Kind es genommen
      ablegenBei(S, c, b, findObj(S, goal.obj));
      herzen(S, c, 1);
      freude(S, c, 'zufrieden', 2);
      PS.Life.bump(S, c, b, 2);
      return;
    }
    const darfTragen = istGross(c);
    const z = darfTragen && goal.schritt !== 'hier' ? ablageZiel(S, b, goal.art) : null;
    if (z && erreichbarFuer(b, c) && PS.Sim.attach(S, b, c)) {
      if (PS.Sim.walkTo(S, c, z.o || z.at, { action: A_VERSORGEN, baby: b.id, art: goal.art, schritt: 'ablegen', obj: z.o ? z.o.id : null })) return;
      PS.Sim.detach(S, b);
    }
    c.dir = b.x >= c.x ? 1 : -1;
    if (!A.tragen && traegt(b, c)) PS.Sim.detach(S, b);        // füttern, wickeln, spielen: erst sanft absetzen
    const trage = !!(A.tragen && darfTragen && erreichbarFuer(b, c) && PS.Sim.attach(S, b, c));
    if (!PS.Sim.busy(S, c, { dur: A.dur, pose: A.pose, action: A_VERSORGEN, data: { baby: b.id, art: goal.art, trage } })) {
      if (trage) PS.Sim.detach(S, b);
      return;
    }
    if (goal.art === 'spielen') spaeter(S, locOf(c), 1.2, S_KICHERN, { pitch: pitch(b) });
    else if (goal.art === 'wickeln') sfx(S, locOf(c), S_PUDER);
    else sfx(S, locOf(c), S_COO, { pitch: pitch(b), volume: 0.8 });
  }
  function pflegeFertig(S, c, d, unterbrochen) {
    const b = d && findChar(S, d.baby);
    if (!b) return;
    if (d.trage && traegt(b, c)) PS.Sim.detach(S, b);
    if (unterbrochen) return;
    const loc = locOf(b);
    if (d.art === 'essen') { needAdd(b, 'hunger', 45); needAdd(b, KUS, 10); }
    else if (d.art === 'schlafen') { needAdd(b, 'energy', 30); needAdd(b, KUS, 15); }
    else if (d.art === 'wickeln') {
      needAdd(b, 'hygiene', 70);
      puff(S, loc, ID + ':puder', b.x, b.y - 8, 6, { spread: 6, vy: -8, life: 1.2 });
      funkeln(S, loc, b.x, b.y - 10, 6);
    } else if (d.art === 'kuscheln') { needAdd(b, KUS, 45); needAdd(b, 'fun', 10); }
    else if (d.art === 'spielen') { needAdd(b, 'fun', 40); needAdd(b, KUS, 10); sfx(S, loc, S_KICHERN, { pitch: pitch(b) }); }
    herzen(S, b, 2);
    PS.Life.bump(S, c, b, 2);
    PS.Sim.say(c, 'happy', 2);
    freude(S, c, d.art === 'spielen' ? 'verspielt' : 'zufrieden', 2);
  }
  // Rad-Eintrag (KW9): nur auf Wunsch des Kindes; autonom läuft alles über versorgen
  function radPflege(art, icon, stages) {
    return {
      band: 'wunsch', stages, cooldown: 0,
      ring: { icon, on: 'baby', minHerzen: 0 },
      plan() { return null; },
      run(S, c, plan) { return pflege(S, c, plan && plan.target, art, true); },
      arrive(S, c, goal) { pflegeAnkunft(S, c, goal); },
      done(S, c, d, unterbrochen) { pflegeFertig(S, c, d, unterbrochen); },
    };
  }

  // Bauch streicheln und lauschen
  function zuBauch(S, c, id, action) {
    const b = findChar(S, id);
    if (!b || b === c || !istSchwanger(S, b) || locOf(b) !== locOf(c)) return false;
    const L = PS.Loc.of(b);
    return !!PS.Sim.walkTo(S, c, { loc: locOf(b), level: b.level, x: zielX(L, b.level, b.x + (b.x > c.x ? -8 : 8)) }, { action, ziel: b.id });
  }
  function bauchNah(S, c, goal, pose, dur) {
    const b = findChar(S, goal.ziel);
    if (!b || !istSchwanger(S, b)) return;
    c.dir = b.x >= c.x ? 1 : -1;
    PS.Sim.busy(S, c, { dur, pose, action: goal.action, data: { ziel: b.id } });
    if (goal.action === A_LAUSCHEN) lauschenEffekt(S, b);
    else { herzen(S, b, 2); b.emote = { kind: 'happy', t: 0, dur: 1.2 }; }
  }
  function lauschenEffekt(S, b) {
    b._wackelBis = (S.time || 0) + 1.4;
    sfx(S, locOf(b), S_HERZ, { volume: 0.8 });
    spaeter(S, locOf(b), 0.9, S_HERZ, { volume: 0.7 });
    puff(S, locOf(b), 'heart', b.x, b.y - 14, 1, { vy: -10 });
  }
  function bauchPlan(S, c, ctx, score) {
    const list = (ctx && ctx.chars) || S.chars;
    for (const b of list) if (b !== c && istSchwanger(S, b) && locOf(b) === locOf(c) && b.mode !== 'travel') return { score, target: b.id };
    return null;
  }
  function bauchAktion(id, stages, cooldown, icon, score, pose, dur) {
    const lausch = id === A_LAUSCHEN;
    return {
      band: 'wunsch', stages, cooldown,
      ring: { icon, on: 'char', minHerzen: 0, when(S, a, b) { return istSchwanger(S, b) && (!lausch || istKlein(a) || stage(a) === 'kind'); } },
      plan(S, c, ctx) { return bauchPlan(S, c, ctx, score); },
      run(S, c, plan) { return zuBauch(S, c, plan.target, id); },
      arrive(S, c, goal) { bauchNah(S, c, goal, pose, dur); },
      done(S, c, d, unterbrochen) {
        const b = d && findChar(S, d.ziel);
        if (!b || unterbrochen) return;
        if (lausch) PS.Sim.say(c, 'excited', 2);
        freude(S, c, lausch ? 'aufgeregt' : 'gluecklich', 2); freude(S, b, 'gluecklich', 2); PS.Life.bump(S, c, b, 2);
      },
    };
  }
  // Sofort-Reaktion, wenn das Rad oder Wege fehlen: trotzdem Herz und Herzschlag
  function bauchSofort(S, a, b, lauschen) {
    if (lauschen) lauschenEffekt(S, b);
    else herzen(S, b, 2);
    freude(S, a, lauschen ? 'aufgeregt' : 'gluecklich', 2);
    freude(S, b, 'gluecklich', 2);
    PS.Life.bump(S, a, b, 2);
  }

  // Elternmenü
  function erwachseneFuer(S) {
    const sel = S.selectedId ? findChar(S, S.selectedId) : null;
    if (sel && kannBauch(S, sel)) return sel;
    for (const c of S.chars) if (kannBauch(S, c) && (c.home === undefined || c.home === PS.Loc.home)) return c;
    for (const c of S.chars) if (kannBauch(S, c)) return c;
    return null;
  }
  function babyKommt(S, c, opts) {
    opts = opts || {};
    if (opts.ohneBauch) {
      const e = c || erwachseneFuer(S) || S.chars.find((x) => istGross(x)) || null;
      const loc = e ? locOf(e) : PS.Loc.home;
      if (!platz(S, loc, 1) || data(S).szene) return false;
      szeneStarten(S, e ? e.id : null, true);
      return true;
    }
    const e = c || erwachseneFuer(S);
    return !!e && startBauch(S, e, null);
  }
  function zuruecksetzen(S) {
    let n = 0;
    for (const c of S.chars) {
      const d = cd(c);
      if (!d || !d.vorher || d.vorher === stage(c)) continue;
      if (PS.Life.setStage(S, c, d.vorher)) { n++; d.seit = tag(S); funkeln(S, locOf(c), c.x, c.y - 10, 6); }
      delete d.vorher;
    }
    return n;
  }

  // Spielstand
  function sanitize(d) {
    d = d && typeof d === 'object' ? d : {};
    const n = Number(d.geburten);
    const warte = Array.isArray(d.warte) ? d.warte.filter((x) => typeof x === 'string').slice(0, 8) : [];
    let szene = null;
    const s = d.szene;
    if (s && typeof s === 'object' && typeof s.t === 'number' && isFinite(s.t)) {
      szene = { t: U.clamp(s.t, 0, SZENE.ende), loc: typeof s.loc === 'string' ? s.loc : PS.Loc.home,
        eltern: typeof s.eltern === 'string' ? s.eltern : null, ohne: !!s.ohne, baby: typeof s.baby === 'string' ? s.baby : null };
    }
    return { geburten: isFinite(n) ? U.clamp(Math.floor(n), 0, 1e6) : 0, warte, szene };
  }
  const int = (v, a, b) => (typeof v === 'number' && isFinite(v) ? U.clamp(Math.floor(v), a, b) : undefined);
  function sanitizeChar(c) {
    if (!c.ext || typeof c.ext !== 'object' || c.ext.wachsen == null) return;
    const d = c.ext.wachsen;
    if (typeof d !== 'object' || Array.isArray(d)) { delete c.ext.wachsen; return; }
    const out = {};
    const bauch = int(d.bauch, 0, 3);
    if (bauch) { out.bauch = bauch; out.tage = int(d.tage, 0, 10) || 0; }
    for (const k of ['seit', 'geboren']) { const v = int(d[k], -1e6, 1e6); if (v !== undefined) out[k] = v; }
    const kinder = int(d.kinder, 0, 99);
    if (kinder) out.kinder = kinder;
    if (STAGES.indexOf(d.vorher) >= 0) out.vorher = d.vorher;
    if (typeof d.wiege === 'string') out.wiege = d.wiege;
    if (Array.isArray(d.eltern)) out.eltern = d.eltern.filter((x) => typeof x === 'string').slice(0, 4);
    c.ext.wachsen = out;
  }

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Kugelbauch & Wiege', canDisable: true,
    requires: ['grundhaus'], optional: ['gefuehle', 'miteinander', 'einrichten', 'geld', 'besuch', 'album'],

    // Kuscheln: nur Baby und Kleinkind (02 §4.6)
    needs: {
      [KUS]: { icon: KUS, decay: 0.22, low: 35, min: 5, weight: 1, order: 60, stages: ['baby', 'kleinkind'] },
    },

    actions: {
      // Babys: Pose halten (nie autonom gewählt)
      [A_BABY]: { band: 'wunsch', stages: ['baby'], plan() { return null; }, run() { return false; },
        done(S, c) { c._wPose = null; } },
      // Große versorgen Babys im selben Ort (auch auf dem eigenen Arm), Kleinkinder bekommen Kuscheln (alltag-7);
      // abends kommen Babys in die Wiege (alltag-4)
      [A_VERSORGEN]: {
        band: 'routine', stages: GROSS, cooldown: 20,
        plan(S, c, ctx) {
          let best = null, bv = 101, art = null;
          const list = (ctx && ctx.chars) || S.chars;
          const nacht = nachts(S, ctx);
          for (const b of list) {
            if (!istKlein(b) || locOf(b) !== locOf(c) || !erreichbarFuer(b, c)) continue;
            const kus = b.needs && b.needs[KUS];
            const x = istBaby(b) ? bedarf(b) : { art: typeof kus === 'number' ? 'kuscheln' : null, v: typeof kus === 'number' ? kus : 101 };
            if (nacht && x.v >= 25 && insBett(S, b)) { x.art = 'schlafen'; x.v = 20; }
            if (x.art && x.v < bv) { bv = x.v; best = b; art = x.art; }
          }
          if (!best || bv >= 55) return null;
          return { score: Math.round(30 + (55 - bv) * 1.3), target: best.id, art };
        },
        run(S, c, plan) { return pflege(S, c, plan.target, plan.art || bedarf(findChar(S, plan.target) || { needs: {} }).art, !!plan.fromUser); },
        arrive(S, c, goal) { pflegeAnkunft(S, c, goal); },
        done(S, c, d, unterbrochen) { pflegeFertig(S, c, d, unterbrochen); },
      },
      [ID + ':kuscheln_baby']: radPflege('kuscheln', ID + ':kuscheln', ['kind', 'teen', 'erwachsen', 'senior']),
      [ID + ':flaeschchen']: radPflege('essen', ID + ':flasche', GROSS),
      [ID + ':guckguck']: radPflege('spielen', ID + ':guckguck', ['kind', 'teen', 'erwachsen', 'senior']),
      [ID + ':schlafenlegen']: radPflege('schlafen', ID + ':wiege', GROSS),
      [ID + ':wickeln']: radPflege('wickeln', ID + ':windel', GROSS),
      // Bauch streicheln (alle außer Babys) und Ohr anlegen (Kind-Figuren)
      [A_STREICHELN]: bauchAktion(A_STREICHELN, ['kind', 'teen', 'erwachsen', 'senior'], 150, ID + ':bauch', 18, ID + ':streicheln', 3),
      [A_LAUSCHEN]: bauchAktion(A_LAUSCHEN, ['kleinkind', 'kind'], 180, ID + ':herzschlag', 24, ID + ':lauschen', 3.2),
      // Mit Kugelbauch ausruhen und den Bauch halten
      [A_AUSRUHEN]: {
        band: 'wunsch', stages: ['erwachsen'], cooldown: 90,
        plan(S, c) { return istSchwanger(S, c) && c.needs.energy < 85 ? { score: 22 + (cd(c).bauch | 0) * 4 } : null; },
        run(S, c) { return !!PS.Sim.busy(S, c, { dur: 5, pose: ID + ':bauch_halten', action: A_AUSRUHEN, data: {} }); },
        done(S, c, d, unterbrochen) { if (!unterbrochen) { needAdd(c, 'energy', 12); herzen(S, c, 1); } },
      },
      // Kinderwagen mit Baby schieben
      [A_SCHIEBEN]: {
        band: 'wunsch', stages: GROSS, cooldown: 120,
        plan(S, c, ctx) {
          const list = (ctx && ctx.objects) || S.objects;
          for (const o of list) if (o.type === WAGEN && locOf(o) === locOf(c) && belegt(o)) return { score: 26, target: o.id };
          return null;
        },
        run(S, c, plan) {
          const o = findObj(S, plan.target);
          if (!o) return false;
          const L = PS.Loc.of(o);
          return !!PS.Sim.walkTo(S, c, { loc: locOf(o), level: o.level, x: zielX(L, o.level, o.x - 4) }, { action: A_SCHIEBEN, obj: o.id });
        },
        arrive(S, c, goal) { c.dir = 1; PS.Sim.busy(S, c, { dur: 6, pose: ID + ':schieben', action: A_SCHIEBEN, data: { obj: goal.obj } }); },
        done(S, c, d, unterbrochen) {
          const o = d && findObj(S, d.obj);
          if (!o || unterbrochen) return;
          if (o.occ) for (const id of o.occ) { const b = findChar(S, id); if (b) { needAdd(b, KUS, 15); needAdd(b, 'energy', 5); herzen(S, b, 1); } }
          freude(S, c, 'zufrieden', 2);
        },
      },
      // Ankunft: alle stehen an der Wiege und staunen
      [A_STAUNEN]: {
        band: 'wunsch', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
        plan() { return null; }, run() { return false; },
        arrive(S, c) { PS.Sim.busy(S, c, { dur: 3, pose: ID + ':staunen', action: A_STAUNEN, data: {} }); PS.Sim.say(c, 'excited', 2); },
        done(S, c, d, unterbrochen) { if (!unterbrochen) herzen(S, c, 1); },
      },
    },

    on: {
      dayStart(e) { morgens(e.S); },
      // Figur auf Figur mit Kugelbauch: lauschen (Kind-Figuren) oder streicheln. Das Rad (miteinander) geht vor.
      charDropped(e) {
        const S = e.S, a = e.c, b = e.onChar;
        if (e.handled || !a || !b || a === b || !istSchwanger(S, b) || istBaby(a)) return;
        e.handled = true;
        const lauschen = stage(a) === 'kind' || stage(a) === 'kleinkind';
        const id = lauschen ? A_LAUSCHEN : A_STREICHELN;
        // Noch in der Hand: der Kern landet a neben b und startet danach die Aktion (dropAct)
        if (a.mode === 'held') a.dropAct = { action: id, target: b.id };
        else if (!PS.Sim.Autonomy.runAction(S, a, id, b.id, { fromUser: true })) bauchSofort(S, a, b, lauschen);
      },
      // Am Geburtstag (party): Baby → Kleinkind → Kind, nie weiter. Neugeborene immer, sonst nur mit Älterwerden an.
      'party:geburtstag'(e) {
        const c = e && e.c, st = c && stage(c);
        if (st !== 'baby' && st !== 'kleinkind') return;
        if (proPhase() || (st === 'baby' && cd(c) && typeof cd(c).geboren === 'number')) wachse(e.S, c, st === 'baby' ? 'kleinkind' : 'kind');
      },
      // Babys haben keine Autonomie: Was sie bekommen, benutzen sie gleich (Fläschchen, Rassel, Schnuller).
      itemGiven(e) {
        const c = e.to;
        if (!c || !istKlein(c) || typeof e.item !== 'string' || e.item.indexOf(ID + ':') !== 0) return;
        if (c.mode !== 'use' && c.mode !== 'carried') PS.Sim.useItem(e.S, c);
      },
    },

    filters: {
      // Mit großem Bauch etwas gemütlicher
      walkSpeed(v, e) { const d = e && e.c && cd(e.c); return d && d.bauch >= 3 ? v * 0.85 : v; },
    },

    tick(S, dt, realDt) {
      const d = S.ext && S.ext.wachsen;
      if (!d) return;
      if (!d.szene) {
        if (!d.warte.length) return;
        const id = d.warte.shift();
        if (findChar(S, id)) szeneStarten(S, id, false); // ausgezogen: Bauch ruht in der Ablage
        return;
      }
      const sz = d.szene;
      sz.t += typeof realDt === 'number' ? realDt : dt;
      if (!sz.baby && sz.t >= SZENE.baby) {
        const b = ankunft(S, sz);
        sz.baby = b ? b.id : '-';
      }
      if (sz.t >= SZENE.ende) d.szene = null;
    },
    tickSlow(S) { babysPflegen(S); },
    newGame(S) { data(S); },
    loaded(S) { data(S); for (const c of S.chars) { sanitizeChar(c); c._wPose = null; } },

    ui: {
      settings: {
        alter: { label: 'Älterwerden bis zur Kind-Figur', type: 'choice', default: 'aus',
          choices: [['aus', 'Aus'], ['langsam', 'Alle 8 Spieltage'], ['normal', 'Alle 4 Spieltage']] },
        bauchTage: { label: 'Spieltage bis das Baby kommt', type: 'choice', default: '3',
          choices: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']] },
      },
      parentMenu: [
        { id: ID + ':baby', label: 'Ein Baby kommt', order: 50, run(S) {
          const c = erwachseneFuer(S);
          if (!c) return 'Geht gerade nicht: keine Erwachsenen frei oder 8 Figuren da.';
          startBauch(S, c, null);
          return (c.name || c.id) + ' bekommt einen Kugelbauch, das Baby kommt in ' + bauchTage() + ' Spieltag(en).';
        } },
        { id: ID + ':ohne-bauch', label: 'Baby kommt ohne Bauch', order: 51, run(S) {
          return babyKommt(S, null, { ohneBauch: true }) ? 'Das Baby kommt gleich.' : 'Geht gerade nicht: 8 Figuren da.';
        } },
        { id: ID + ':zuruecksetzen', label: 'Alle wieder jung machen', order: 52, danger: true, confirm: 'Wirklich? Noch einmal tippen',
          run(S) { const n = zuruecksetzen(S); return n ? 'Erledigt: ' + n + ' Figur(en) wieder jünger.' : 'Niemand ist gewachsen.'; } },
      ],
    },

    save: { sanitize },
    tune: { babyTage: 3 },

    api: {
      istSchwanger, istBaby,
      bauchStufe: (S, c) => (cd(c) && cd(c).bauch) || 0,
      babyKommt,
      /** Leuchtet die Wiege? (kein Baby unterwegs zu viel, Platz im Ort) */
      kannBabyKommen(S, at) {
        const loc = typeof at === 'string' ? at : locOf(at);
        if (S.ext && S.ext.wachsen && S.ext.wachsen.szene) return false;
        let gross = false;
        for (const c of S.chars) if (locOf(c) === loc && kannBauch(S, c)) gross = true;
        return gross && platz(S, loc, 1);
      },
      geburten: (S) => (S.ext && S.ext.wachsen && S.ext.wachsen.geburten) || 0,
      // für 10-dinge.js (Wiege: Figur hineinziehen)
      startBauch,
      // für 30-aufsicht.js: Kleines vom eigenen Arm absetzen (gehen: hintragen), Wiege als Grundbedarf aufstellen
      absetzen, wiegeHolen,
    },
  });
})(globalThis.PS = globalThis.PS || {});
