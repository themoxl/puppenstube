// Pack „Geburtstagsfest“ (party, plan/01 §3 Nr. 25, Welle 2).
//
// Tut: Geburtstag und spontane Feste. Torte mit Pixelkerzen (jede Kerze einzeln antippen, alle aus → Konfetti
//   und eigenes Geburtstagsmotiv; am Geburtstag steht sie auf dem Esstisch), Wimpelgirlande, Luftballons (schweben davon, knallen nie), Geschenke (dreimal
//   tippen → Überraschung), Seifenblasenmaschine und die Partykiste (nur Katalog: baut alles auf bzw. ab und
//   startet ein Fest). Jede Figur hat einen Geburtstag im Spieljahr (32 Spieltage, Elterneinstellung); an dem
//   Morgen wird von selbst geschmückt, Gäste klingeln mit Geschenken, alle tragen Partyhüte. Spiele beim Fest:
//   Tanzen mit Stopptanz (Musik an/aus, alle frieren ein) und Topfschlagen. Elternmenü: „Echter Geburtstag“.
// Aktionen: party:auspusten, party:feiern (auch Miteinander-Rad: zusammen tanzen), party:topfschlagen,
//   party:schenken (Gast mit Geschenk bringt es dem Geburtstagskind).
// Bietet: Ereignisse party:fest {S, loc, kind}, party:festEnde {S, loc}, party:geburtstag {S, c},
//   party:kerzen {S, o, c}, party:geschenk {S, c, was}.
//   api: feiern(S, opts), beenden(S), fest(S), istFest(S, loc), geburtstag(S, c), ueberraschung(S, at, c).
// Nutzt: dayStart, nightStart, charSpawned, itemGiven, itemUsed; PS.Sim.walkTo/busy/give/take/useItem/puff/sfx/
//   say/findObj/findChar, PS.World.addObject/removeObject/isFree, PS.Loc.get/of, PS.Life.spawn/leave/bump,
//   PS.Settings, PS.Wallet.earn (Großeltern-Münze; mit Geld „aus“ neutral), PS.Feelings.cause (aufgeregt,
//   gluecklich, verspielt). Weich (PS.Packs.api, mit Rückfall): besuch.klingeln(S, { quelle }), wetter.markiere,
//   album.registriere/gefunden, charakter.wunsch, eiswagen.rufen(S, 'ballon') am Geburtstag.
//   Älterwerden am Geburtstag: wachsen hört auf party:geburtstag {S, c}.
// Offene Kern-Wünsche: items[n].draw bekommt keine itemData (Ballonfarbe fest; mit HD-Figuren wählt
//   items.sprite(c, F) die Farbe aus c.itemData.f); pose.fx auch bei busy ohne Objekt (Pusten, Tanzen,
//   Topfschlagen; run(S, c) braucht kein o).
// Stil: Farben aus PS.C gemischt, Umriss über box(), Kerzen nur auf der Torte (03 §6.1), kein Text.
// HD (plan/04 §5, H2 Teil 2): Bilder im Blatt 60-party/art/party.json (Generator art-src/party.mjs). Alle 7 Typen
//   haben sprite (Name je Zustand, Animationen über frameTags); Code-Reste als overlay: brennende Kerzen
//   (party:torte.flamme.*) und die Überraschung im offenen Geschenk (party:geschenke.was<k>). Hand-Dinge, Posen-
//   Overlays (Ballon in der Hand, Augenbinde, Kochlöffel, Topf), Partyhut (charLayers.sprite + draw; Ganzkörper-
//   Posen mit draw nur über draw, Pivot = Kopf aus pose.head(c, F) statt F.headTop), Partikel und
//   Kerzenschein-Flammen zeichnen ihr Bild über A.spr, solange es da ist; sonst der alte Rechteck-Code (Rückfall
//   bis H3). Symbole kommen über icon.party:*, das Pusten-Gesicht über fig.gesicht.<k>.party:pusten (HD-Figuren).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'party';

  // ---------------------------------------------------------------------------
  // Namen
  const T = {
    TORTE: 'party:torte', TISCHTORTE: 'party:tischtorte', GIRLANDE: 'party:girlande', BALLONS: 'party:luftballons',
    GESCHENKE: 'party:geschenke', BLASEN: 'party:seifenblasenmaschine', KISTE: 'party:partykiste',
  };
  const IT = { BALLON: 'party:ballon', GESCHENK: 'party:geschenk' };
  const POSE = {
    PUSTEN: 'party:pusten', AUSPACKEN: 'party:auspacken', FANGEN: 'party:fangen', BALLON: 'party:ballon_halten',
    TANZEN: 'party:tanzen', TOPF: 'party:topfschlagen',
  };
  const ACT = { PUSTEN: 'party:auspusten', FEIERN: 'party:feiern', TOPF: 'party:topfschlagen', SCHENKEN: 'party:schenken' };
  const SND = {
    BLOW: 'party:party_blowout', RIP: 'party:party_paper_rip', BALLOON: 'party:party_balloon',
    SONG: 'party:party_song', BONG: 'party:party_bong', FLUTTER: 'party:party_flutter',
  };
  const PT = { KONFETTI: 'party:konfetti', FLUG: 'party:ballonflug', PAPIER: 'party:papier' };
  const ICON = { TORTE: 'party:torte', BALLON: 'party:ballon', GESCHENK: 'party:geschenk', KONFETTI: 'party:konfetti' };
  const FACE_PUSTEN = 'party:pusten';
  // Geburtstagsmotiv: [Frequenz, Einsatz s, Länge s] – E G A G | E D E G | C'
  const LIED = [[659, 0, 0.16], [784, 0.18, 0.16], [880, 0.36, 0.16], [784, 0.54, 0.16], [659, 0.72, 0.16],
    [587, 0.9, 0.16], [659, 1.08, 0.16], [784, 1.26, 0.16], [1047, 1.46, 0.4]];

  const JAHR = 32;                 // Spieljahr: 4 Jahreszeiten × 8 Spieltage
  const FEST_DAUER = 240;          // spontanes Fest: einen halben Spieltag
  const MAX_KERZEN = 5;
  const GEHER = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt, nie pro Bild)
  const mixInk = (c, t) => U.mix(c, C.ink, t);
  const mixHell = (c, t) => U.mix(c, C.white, t);
  const BUNT = [C.red, C.orange, C.yellow, C.green, C.blue, C.purple, C.pink];
  const BUNT_D = BUNT.map((c) => mixInk(c, 0.3));
  const BUNT_L = BUNT.map((c) => mixHell(c, 0.45));
  const ROSA = '#f7b6c9', ROSA_D = mixInk(ROSA, 0.22), ROSA_L = mixHell(ROSA, 0.5);
  const BODEN = '#f5dcb0', BODEN_D = mixInk(BODEN, 0.25);
  const SAHNE = C.white, SAHNE_D = U.mix(C.white, C.ink, 0.12);
  const TELLER = '#e7eef5';
  const SCHNUR = C.inkSoft;
  const BALLON_F = [C.red, C.yellow, C.blue, C.green, C.pink];
  const BALLON_D = BALLON_F.map((c) => mixInk(c, 0.28));
  const BALLON_L = BALLON_F.map((c) => mixHell(c, 0.55));
  const PAPIER_F = [[C.red, C.yellow], [C.blue, C.white], [C.green, C.pink], [C.purple, C.yellow]];
  const PAPIER_D = PAPIER_F.map((p) => mixInk(p[0], 0.28));
  const KISTE_F = mixHell(C.blue, 0.15), KISTE_D = mixInk(C.blue, 0.3), KISTE_L = mixHell(C.blue, 0.5);
  const MASCH = C.teal, MASCH_D = mixInk(C.teal, 0.3), MASCH_L = mixHell(C.teal, 0.45);
  const GLUT = '#fff3b0';
  const KONF = [C.red, C.yellow, C.blue, C.green, C.pink, C.orange, C.purple];
  const HUT_A = [C.pink, C.blue, C.yellow, C.green], HUT_B = [C.yellow, C.white, C.red, C.pink];
  const TEDDY = C.brown, TEDDY_L = mixHell(C.brown, 0.4);

  // ---------------------------------------------------------------------------
  // Hilfen (nicht im heißen Pfad)
  const num = (v) => typeof v === 'number' && isFinite(v);
  const isTorte = (o) => o.type === T.TORTE || o.type === T.TISCHTORTE;
  const int = (v, a, b, d) => (num(v) ? U.clamp(Math.floor(v), a, b) : d);
  const str = (v, n) => (typeof v === 'string' && v.length > 0 && v.length <= (n || 40) ? v : null);
  const now = (S) => PS.Sim.gameNow(S);
  const locOf = (e) => (e && e.loc) || PS.Loc.home;
  const mod = (a, n) => ((a % n) + n) % n;
  const typeOf = (o) => (o && PS.R.types[o.type]) || null;
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const puff = (S, loc, kind, x, y, n, opts) => PS.Sim.puff(S, loc, kind, x, y, n, opts);
  const feel = (S, c, art, staerke) => { if (c) PS.Feelings.cause(S, c, art, { staerke, quelle: ID }); };
  const spaeter = (S, d, name) => PS.Sim.later(S, d, name);   // Klang etwas später (ohne setTimeout)

  function rect(o) {
    const L = PS.Loc.of(o);
    const r = L.objRect(o);
    return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + r.w / 2 };
  }

  // Pack-Daten in S.ext.party (der Kern legt sie über sanitize an)
  function D(S) {
    const ext = S.ext || (S.ext = {});
    let d = ext[ID];
    if (!d || typeof d !== 'object') d = ext[ID] = sanitize(undefined);
    return d;
  }
  // Pro Figur: c.ext.party = { hut } (nur während eines Fests, danach entfernt)
  function cx(c) {
    const e = c.ext || (c.ext = {});
    return e[ID] || (e[ID] = {});
  }
  function cxOpt(c) { return (c.ext && c.ext[ID]) || null; }

  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const out = { fest: null, gb: {}, zuletzt: int(d.zuletzt, -1, 1e7, -1), kerzen: int(d.kerzen, 0, 1e6, 0),
      geschenke: int(d.geschenke, 0, 1e6, 0) };
    if (d.gb && typeof d.gb === 'object' && !Array.isArray(d.gb)) {
      let n = 0;
      for (const k of Object.keys(d.gb)) {
        if (n >= 64) break;
        if (!/^[A-Za-z0-9_~:.+@-]{1,40}$/.test(k) || !num(d.gb[k])) continue;
        out.gb[k] = int(d.gb[k], 0, JAHR - 1, 0);
        n++;
      }
    }
    const f = d.fest;
    if (f && typeof f === 'object' && str(f.loc) && num(f.bis) && num(f.start)) {
      out.fest = {
        loc: f.loc, level: int(f.level, 0, 9, 0), x: int(f.x, 0, 5000, 100),
        kind: str(f.kind), start: f.start, bis: f.bis, gastT: int(f.gastT, 0, 600, 0),
        gaeste: Array.isArray(f.gaeste) ? f.gaeste.filter((g) => !!str(g)).slice(0, 4) : [],
        kiste: str(f.kiste, 80), muenze: f.muenze === true,
      };
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  // Fest: beginnen, ticken, enden
  function festAn(S, loc) {
    const f = D(S).fest;
    return f && (loc == null || f.loc === loc) ? f : null;
  }

  // Geburtstag: am Tisch im Ort des Geburtstagskinds feiern (Tag 'tisch'), sonst dort, wo es steht
  function festPlatz(S, kind) {
    const loc = locOf(kind);
    for (const o of S.objects) {
      if (locOf(o) !== loc || o.held || !PS.World.hasTag(o, 'tisch')) continue;
      return { level: o.level, x: o.x + Math.round(typeOf(o).w / 2) };
    }
    return { level: kind.level, x: kind.x };
  }

  function kerzenFuer(c) {
    const st = PS.Life.stage(c);
    return st === 'baby' ? 1 : st === 'kleinkind' ? 3 : MAX_KERZEN;
  }

  /**
   * Fest beginnen (Partykiste, Geburtstag, Elternmenü, andere Packs).
   * @param {{kind?: string, loc?: string, level?: number, x?: number, dauer?: number, kiste?: string,
   *          geburtstag?: boolean, deko?: boolean}} [opts]
   * @returns {boolean}
   */
  function feiern(S, opts) {
    opts = opts || {};
    const d = D(S);
    if (d.fest) festEnde(S, true);                       // nur ein Fest zugleich
    const kind = opts.kind ? PS.Sim.findChar(S, opts.kind) : null;
    const loc = str(opts.loc) || locOf(kind);
    const platz = kind && !num(opts.x) ? festPlatz(S, kind) : null;
    const level = num(opts.level) ? opts.level : platz ? platz.level : 0;
    const x = Math.round(num(opts.x) ? opts.x : platz ? platz.x : 200);
    let dauer = num(opts.dauer) ? opts.dauer : FEST_DAUER;
    if (kind && !num(opts.dauer)) {
      // Geburtstag: bis zum Abend (clock 0,72 ≙ kurz nach 19 Uhr), mindestens 2 Minuten
      dauer = Math.max(120, (0.72 - (S.clock || 0)) * PS.Cal.DAY_SECONDS);
    }
    const t = now(S);
    const f = d.fest = {
      loc, level, x, kind: kind ? kind.id : null, start: t, bis: t + Math.round(dauer),
      gastT: kind && PS.Settings.get(ID, 'gaeste') !== false ? 12 : 0, gaeste: [],
      kiste: str(opts.kiste, 80), muenze: false,
    };
    // Hüte, Freude, Konfetti
    for (const c of S.chars) {
      if (locOf(c) !== loc) continue;
      cx(c).hut = true;
      feel(S, c, 'aufgeregt', 2);
    }
    puff(S, loc, PT.KONFETTI, x, (PS.Loc.get(loc) || PS.Loc.of(null)).floorY(level) - 40, 12, { spread: 30, vy: -20, g: 40, life: 2.4 });
    sfx(SND.SONG, { at: loc });
    if (kind) {
      // Ballonmann vom Eiswagen (falls da) statt eigener Ballons
      const e = loc === PS.Loc.home ? PS.Packs.api('eiswagen') : null;
      let mann = false;
      if (e && typeof e.rufen === 'function') { try { mann = e.rufen(S, 'ballon') === true; } catch (err) { /* weich */ } }
      if (opts.deko !== false && PS.Settings.get(ID, 'deko') !== false) schmuecken(S, f, kerzenFuer(kind), mann);
      feel(S, kind, 'gluecklich', 3);
      PS.Sim.say(kind, 'excited', 3);
      PS.emit('party:geburtstag', { S, c: kind });
    }
    PS.emit('party:fest', { S, loc, kind: kind || null });
    return true;
  }

  /** Fest beenden: Hüte ab, Gäste winken heim, von selbst Aufgestelltes wandert funkelnd zurück. */
  function festEnde(S, leise) {
    const d = D(S), f = d.fest;
    if (!f) return false;
    d.fest = null;
    for (const c of S.chars) if (c.ext && c.ext[ID]) delete c.ext[ID];
    const b = PS.Packs.api('besuch');
    for (const id of f.gaeste) {
      const g = PS.Sim.findChar(S, id);
      if (!g) continue;
      // Gäste von besuch verabschiedet besuch (Großeltern fahren heim), eigene gehen in die Ablage
      if (b && typeof b.verabschieden === 'function') { try { b.verabschieden(S, g); } catch (err) { /* weich */ } }
      else PS.Life.leave(S, g, 'besuch-ende', {});
    }
    aufraeumen(S, (o) => !!(o.ext && o.ext[ID] && o.ext[ID].fest));
    if (!leise) sfx(SND.FLUTTER, { at: f.loc, volume: 0.6 });
    PS.emit('party:festEnde', { S, loc: f.loc });
    return true;
  }

  // Objekte funkelnd entfernen (nur, was das Pack selbst aufgestellt hat)
  function aufraeumen(S, pred) {
    const weg = [];
    for (const o of S.objects) if (o.type.indexOf(ID + ':') === 0 && pred(o)) weg.push(o);
    for (const o of weg) {
      const r = rect(o);
      puff(S, locOf(o), 'sparkle', r.cx, r.y + 2, 5, { spread: 6 });
      PS.World.removeObject(S, o.id);
    }
    if (weg.length) sfx('sparkle');
    return weg.length;
  }

  // Freie Stelle für w px Breite nahe x0 (gleiches Zimmer bzw. Garten, innerhalb des Wegs)
  function freierPlatz(S, loc, level, x0, w) {
    const L = PS.Loc.get(loc);
    if (!L) return null;
    const lv = L.levels && L.levels[level];
    const walk = lv && lv.walk ? lv.walk : [0, L.width || 400];
    const room = L.roomAt ? L.roomAt(level, x0) : null;
    for (let k = 0; k <= 30; k++) {
      const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 8;
      const x = Math.round(x0 + off - w / 2);
      if (x < walk[0] || x + w > walk[1]) continue;
      if (L.roomAt && (L.roomAt(level, x) !== room || L.roomAt(level, x + w - 1) !== room)) continue;
      if (!PS.World.isFree(loc, level, x, w, S)) continue;
      return x;
    }
    return null;
  }

  function hinstellen(S, type, loc, level, x, mark) {
    if (x == null) return null;
    const o = PS.World.addObject(S, { type, loc, level, x });
    if (!o) return null;
    (o.ext || (o.ext = {}))[ID] = Object.assign({}, mark);   // eigene Kopie je Objekt
    const r = rect(o);
    puff(S, loc, 'sparkle', r.cx, r.y + 2, 6, { spread: 8 });
    return o;
  }

  function findeIn(S, loc, type) {
    for (const o of S.objects) if (o.type === type && locOf(o) === loc && !o.held) return o;
    return null;
  }

  // Platz auf einer Tischplatte (Tag 'tisch', so hoch wie der Esstisch) nahe x0: nichts anderes steht dort
  const TISCH_H = 12, TT_W = 12;
  function aufDemTisch(S, loc, level, x0) {
    const L = PS.Loc.get(loc);
    if (!L) return null;
    const top = L.floorY(level) - TISCH_H;
    let best = null, bd = 1e9;
    for (const t of S.objects) {
      const tt = typeOf(t);
      if (t.held || locOf(t) !== loc || t.level !== level || tt.h !== TISCH_H || tt.wall || !PS.World.hasTag(t, 'tisch')) continue;
      for (let x = t.x; x <= t.x + tt.w - TT_W; x++) {
        const d = Math.abs(x + TT_W / 2 - x0);
        if (d < bd && obenFrei(S, L, loc, level, x, top)) { best = x; bd = d; }
      }
    }
    return best;
  }
  function obenFrei(S, L, loc, level, x, top) {
    for (const o of S.objects) {
      if (o.held || locOf(o) !== loc || o.level !== level) continue;
      const r = L.objRect(o);
      if (Math.abs(r.y + r.h - top) <= 2 && r.x < x + TT_W && r.x + r.w > x) return false;
    }
    return true;
  }

  // Geburtstagsmorgen: Torte mit Kerzen (auf dem Tisch, sonst am Boden), Luftballons, Girlande
  function schmuecken(S, f, kerzen, ohneBallons) {
    const mark = { fest: true };
    let torte = findeIn(S, f.loc, T.TISCHTORTE) || findeIn(S, f.loc, T.TORTE);
    if (!torte) {
      const tx = aufDemTisch(S, f.loc, f.level, f.x);
      torte = tx != null ? hinstellen(S, T.TISCHTORTE, f.loc, f.level, tx, mark)
        : hinstellen(S, T.TORTE, f.loc, f.level, freierPlatz(S, f.loc, f.level, f.x + 14, 14), mark);
    }
    if (torte) { torte.state.n = kerzen; torte.state.kerzen = kerzen; torte.state.biss = 0; }
    const ballons = findeIn(S, f.loc, T.BALLONS);
    if (ballons) ballons.state.weg = 0;
    else if (!ohneBallons) hinstellen(S, T.BALLONS, f.loc, f.level, freierPlatz(S, f.loc, f.level, f.x - 16, 10), mark);
    girlande(S, f.loc, f.level, f.x, mark);
  }

  function girlande(S, loc, level, x, mark) {
    const L = PS.Loc.get(loc);
    const room = L && L.roomAt ? L.roomAt(level, x) : null;
    if (!room) return null;                              // nur drinnen an der Wand
    for (const o of S.objects) {
      if (o.type === T.GIRLANDE && locOf(o) === loc && o.level === level && L.roomAt(level, o.x + 2) === room) return o;
    }
    const w = 40;
    if (room.x1 - room.x0 < w) return null;
    return hinstellen(S, T.GIRLANDE, loc, level, Math.round((room.x0 + room.x1 - w) / 2), mark);
  }

  // Partykiste: alles drumherum aufbauen und ein Fest starten bzw. wieder einpacken
  function aufbauen(S, o) {
    const loc = locOf(o), level = o.level, mark = { von: o.id };
    const plan = [[T.GESCHENKE, 16, -26], [T.BALLONS, 10, 22], [T.TORTE, 14, -48], [T.BLASEN, 10, 40]];
    for (const p of plan) hinstellen(S, p[0], loc, level, freierPlatz(S, loc, level, o.x + p[2], p[1]), mark);
    girlande(S, loc, level, o.x + 7, mark);
    o.state.on = true;
    o.state.open = 1.5;
    feiern(S, { loc, level, x: o.x + 7, kiste: o.id });
    sfx('pop');
  }
  function abbauen(S, o) {
    aufraeumen(S, (x) => !!(x.ext && x.ext[ID] && x.ext[ID].von === o.id));
    o.state.on = false;
    o.state.open = 1.5;
    const f = festAn(S, null);
    if (f && f.kiste === o.id) festEnde(S);
    sfx(SND.FLUTTER);
  }

  // Gäste: über besuch (falls da), sonst kommt höchstens ein Gast selbst und geht abends winkend heim
  const HAUT = ['#f6d0b1', '#e2a982', '#c68a5e', '#8d5a3b', '#f3c9a4'];
  const HAAR = ['#3b2a2a', '#8a4b2a', '#f2c14e', '#b5532d', '#6b4a3a'];
  const FRISUR = ['short', 'long', 'pigtails'];
  function gaesteKommen(S, f) {
    const b = PS.Packs.api('besuch');
    let g = null;
    if (b && typeof b.klingeln === 'function') {
      // besuch klingelt, würfelt den Gast und lässt ihn herein; null an der Grenze (dann ohne Gast)
      try { g = b.klingeln(S, { quelle: ID }); } catch (err) { g = null; }
      if (!g) return;
    } else {
      const L = PS.Loc.get(f.loc);
      g = PS.Life.spawn(S, {
        stage: U.pick(['kind', 'kind', 'teen', 'erwachsen']),
        look: { skin: U.pick(HAUT), hair: U.pick(HAAR), hairStyle: U.pick(FRISUR), outfit: U.randi(0, 9) },
        voice: { pitch: U.randi(180, 320) }, home: null,
      }, { loc: f.loc, level: L.entry.level, x: L.entry.x, reason: ID });
      sfx('ding', { at: f.loc });
      if (!g) return;
    }
    f.gaeste.push(g.id);
    cx(g).hut = true;
    if (!g.item) PS.Sim.give(S, g, IT.GESCHENK, {});          // hat er schon Blumen dabei, schenkt er die
    feel(S, g, 'aufgeregt', 2);
  }

  // ---------------------------------------------------------------------------
  // Torte
  function kerzenX(o, i) {
    const n = int(o.state.n, 1, MAX_KERZEN, MAX_KERZEN);
    return o.x + (typeOf(o).w >> 1) - (n - 1) + i * 2;
  }
  function kerzeAus(S, o, c) {
    const s = o.state;
    if (s.kerzen <= 0) return false;
    s.kerzen = int(s.kerzen, 1, MAX_KERZEN, 1) - 1;
    const r = rect(o);
    puff(S, locOf(o), 'steam', kerzenX(o, s.kerzen), r.y, 1, { vx: 0, vy: -10, life: 1 });
    sfx(SND.BLOW, { pitch: 1 + s.kerzen * 0.08 });
    if (s.kerzen === 0) alleAus(S, o, c);
    return true;
  }
  function alleAus(S, o, c) {
    o.state.kerzen = 0;
    const r = rect(o), loc = locOf(o);
    puff(S, loc, PT.KONFETTI, r.cx, r.y - 6, 12, { spread: 10, vy: -55, g: 90, life: 2.4 });
    puff(S, loc, 'sparkle', r.cx, r.y, 4, { spread: 6 });
    sfx(SND.BLOW);
    spaeter(S, 0.35, SND.SONG);
    const d = D(S);
    d.kerzen++;
    const f = festAn(S, loc);
    if (f) for (const x of S.chars) if (locOf(x) === loc && x !== c) feel(S, x, 'gluecklich', 2);
    feel(S, c, 'gluecklich', 3);
    const al = PS.Packs.api('album');
    if (al && typeof al.gefunden === 'function') { try { al.gefunden(S, ICON.TORTE); } catch (err) { /* weich */ } }
    PS.emit('party:kerzen', { S, o, c: c || null });
  }
  function anzuenden(S, o) {
    const s = o.state;
    s.kerzen = int(s.n, 1, MAX_KERZEN, MAX_KERZEN);
    const r = rect(o);
    puff(S, locOf(o), 'sparkle', r.cx, r.y + 1, 5, { spread: 5, color: GLUT });
    sfx('sparkle');
  }

  // ---------------------------------------------------------------------------
  // Überraschung (Geschenk auspacken): Papierschnipsel, Konfetti, Sterne; manchmal eine Münze von den Großeltern
  const UEBERRASCHUNGEN = 5;     // 0 Teddy, 1 Ball, 2 Stern, 3 Auto, 4 Blume
  function ueberraschung(S, at, c) {
    const loc = locOf(at), x = Math.round(at.x), y = Math.round(at.y);
    puff(S, loc, PT.PAPIER, x, y, 8, { spread: 6, vy: -45, g: 120, life: 1.6, floor: y + 14 });
    puff(S, loc, PT.KONFETTI, x, y - 4, 6, { spread: 8, vy: -40, g: 80, life: 2 });
    puff(S, loc, 'star', x, y - 6, 2, { vy: -18 });
    sfx(SND.RIP);
    spaeter(S, 0.25, 'sparkle');
    const d = D(S);
    d.geschenke++;
    const was = U.randi(0, UEBERRASCHUNGEN - 1);
    if (c) {
      feel(S, c, 'gluecklich', 2);
      const f = festAn(S, loc);
      // Die Großeltern legen eine Münze ins erste Geschenk des Geburtstagskinds, sonst manchmal
      if (f && f.kind === c.id && !f.muenze) { f.muenze = true; PS.Wallet.earn(S, 1, { at: c, why: 'geschenk' }); }
      else if (U.chance(0.25)) PS.Wallet.earn(S, 1, { at: c, why: 'geschenk' });
    }
    PS.emit('party:geschenk', { S, c: c || null, was });
    return was;
  }

  function geschenkAuf(S, o, c) {
    const s = o.state, r = rect(o);
    s.was = ueberraschung(S, { loc: locOf(o), x: r.cx - 3, y: r.y + 2 }, c);
    s.auf = 3.2;
    s.tipp = 0;
  }

  // Ballon in der Hand: schwebt irgendwann (oder sofort) davon, knallt nie
  function ballonFliegt(S, loc, x, y, f) {
    puff(S, loc, PT.FLUG, x, y, 1, { vx: 3, vy: -22, life: 2.6, color: BALLON_F[mod(f || 0, 5)] });
    sfx(SND.BALLOON, { pitch: U.rand(0.9, 1.1) });
  }
  function ballonLos(S, c) {
    const it = PS.Sim.take(S, c);
    if (!it) return false;
    const dd = it.data || {};
    ballonFliegt(S, locOf(c), Math.round(c.x + 3 * (c.dir || 1)), Math.round(c.y - 30), dd.f);
    PS.Sim.say(c, 'excited', 2);
    return true;
  }

  // Geschenk von a an b übergeben (Umarmung, Herzen); b packt es gleich aus (itemGiven unten). Hat b die Hände
  // voll (oder ist zu klein zum Halten), packen beide es gleich zusammen aus: Überraschung bei b, b behält, was es hält.
  function schenken(S, a, b) {
    if (a.item !== IT.GESCHENK) return false;
    const it = PS.Sim.take(S, a);
    if (!it) return false;
    if (b.item || GEHER.indexOf(b.stage || 'erwachsen') < 0 || !PS.Sim.give(S, b, it.id, { data: it.data, from: a })) {
      ueberraschung(S, { loc: locOf(b), x: Math.round((a.x + b.x) / 2), y: Math.round(b.y - 14) }, b);
      PS.Sim.say(b, 'excited', 2);
    }
    puff(S, locOf(b), 'heart', Math.round((a.x + b.x) / 2), Math.round(b.y - 26), 2, { vy: -14 });
    PS.Life.bump(S, a, b, 3);
    PS.Sim.say(a, 'happy', 2);
    return true;
  }

  // ---------------------------------------------------------------------------
  // Geburtstage: fester Tag im Spieljahr je Figur, möglichst verschieden
  function gbTag(S, c) {
    const d = D(S);
    if (num(d.gb[c.id])) return d.gb[c.id];
    let h = 7;
    for (let i = 0; i < c.id.length; i++) h = (h * 31 + c.id.charCodeAt(i)) % 9973;
    const used = {};
    for (const k of Object.keys(d.gb)) used[mod(d.gb[k], 8)] = true;
    let tag = 2 + (h % (JAHR - 2));
    for (let i = 0; i < JAHR && used[mod(tag, 8)]; i++) tag = 2 + ((tag - 2 + 5) % (JAHR - 2));
    d.gb[c.id] = tag;
    return tag;
  }

  function geburtstagHeute(S, tag) {
    const modus = PS.Settings.get(ID, 'geburtstage');
    if (modus === 'aus' || tag <= 0) return null;
    const periode = modus === 'oft' ? 8 : JAHR;
    for (const c of S.chars) {
      if (c.home === null) continue;                       // Gäste feiern zu Hause
      if (mod(tag, periode) === mod(gbTag(S, c), periode)) return c;
    }
    return null;
  }

  // Tortenbildchen im Wandkalender (Pack wetter, falls da) für die nächsten Tage
  function markieren(S, tag) {
    const w = PS.Packs.api('wetter');
    if (!w || typeof w.markiere !== 'function') return;
    for (let k = 1; k <= 6; k++) {
      if (!geburtstagHeute(S, tag + k)) continue;
      try { w.markiere(S, tag + k, ICON.TORTE); } catch (err) { /* weich */ }
    }
  }

  // ---------------------------------------------------------------------------
  // Zeichnen (heißer Pfad: keine Allokation, kein Zufall)
  const A = () => PS.Art;

  // Album-Sticker (album ruft draw(x, y, grau) auf 16×16): Torte im Symbolraster, doppelt groß, mit weißem
  // Stickerrand; grau (noch nicht gefunden) als Umriss wie die Album-eigenen Sticker. Rechtecke einmal berechnet.
  const STICKER_ROWS = ['..y.y..', '..r.b..', '.ppppp.', '.sssss.', 'PPPPPPP', 'sssssss', 'PPPPPPP'];
  const STICKER_PAL = { y: C.yellow, r: C.red, b: C.blue, p: ROSA, s: BODEN, P: ROSA_D };
  const STICKER_GRAU = '#ddd8e6', STICKER_GRAU_RAND = '#a9a3b8';
  const STICKER_RAND = [], STICKER_FILL = [];     // [dx, dy, w, h] bzw. [dx, dy, w, h, Farbe]
  STICKER_ROWS.forEach((row, j) => {
    for (let i = 0; i < row.length;) {
      if (row[i] === '.') { i++; continue; }
      let n = 1;
      while (i + n < row.length && row[i + n] !== '.') n++;
      STICKER_RAND.push([2 * i, 2 * j, 2 * n + 2, 4]);
      for (let k = i; k < i + n;) {
        let m = 1;
        while (k + m < i + n && row[k + m] === row[k]) m++;
        STICKER_FILL.push([2 * k + 1, 2 * j + 1, 2 * m, 2, STICKER_PAL[row[k]]]);
        k += m;
      }
      i += n;
    }
  });
  function stickerTorte(x, y, grau) {
    const R = A().R;
    x = Math.round(x); y = Math.round(y);
    for (const r of STICKER_RAND) R(x + r[0], y + r[1], r[2], r[3], grau ? STICKER_GRAU_RAND : C.white);
    for (const r of STICKER_FILL) R(x + r[0], y + r[1], r[2], r[3], grau ? STICKER_GRAU : r[4]);
  }
  // HD-Bilder (plan/04 §5.4): Frame-Namen einmal gebaut, im Bild nur nachschlagen. Die alten draw-Funktionen
  // darunter bleiben der Rückfall (Mischbetrieb), bis H3 sie löscht.
  const reihe = (n, f) => { const out = []; for (let i = 0; i < n; i++) out.push(f(i)); return out; };
  const KERZEN_BILD = [1, 3, 5];                   // Torten-Bilder gibt es mit 1, 3 und 5 Kerzen (kerzenFuer)
  const KERZEN_STUFE = [0, 0, 1, 1, 2, 2];         // s.n 1–5 → Bild (2 und 4 kommen nicht vor: aufrunden)
  const tortenBilder = (typ) => reihe(3, (k) => reihe(4, (b) => typ + '.kerzen' + KERZEN_BILD[k] + '.biss' + b));
  const SPR = {
    TORTE: tortenBilder(T.TORTE), TISCHTORTE: tortenBilder(T.TISCHTORTE),
    FLAMME: reihe(3, (i) => T.TORTE + '.flamme.' + i),
    GIRLANDE_RUHE: T.GIRLANDE + '.ruhe', GIRLANDE_WACKELN: T.GIRLANDE + '.wackeln',
    BALLONS: reihe(5, (k) => T.BALLONS + '.weg' + k), BALLONS_LEER: T.BALLONS + '.weg5',
    GESCHENKE: reihe(4, (v) => reihe(3, (t) => T.GESCHENKE + '.v' + v + '.tipp' + t)),
    GESCHENKE_OFFEN: reihe(4, (v) => T.GESCHENKE + '.v' + v + '.offen'),
    WAS: reihe(UEBERRASCHUNGEN, (k) => T.GESCHENKE + '.was' + k),
    BLASEN_AUS: T.BLASEN + '.aus', BLASEN_AN: T.BLASEN + '.an',
    KISTE_AUS: T.KISTE + '.aus', KISTE_OFFEN: T.KISTE + '.aus.offen', KISTE_AN: T.KISTE + '.an',
    BALLON: 'item.' + IT.BALLON, BALLON_V: reihe(5, (f) => 'item.' + IT.BALLON + '.v' + f), GESCHENK: 'item.' + IT.GESCHENK,
    BALLON_HALTEN: 'pose.' + POSE.BALLON + '.over',
    BINDE: reihe(3, (k) => 'pose.' + POSE.TOPF + '.over.k' + (8 + k)),
    LOEFFEL: 'pose.' + POSE.TOPF + '.over.loeffel', TOPF: 'pose.' + POSE.TOPF + '.over.topf',
    HUT: reihe(3, (k) => reihe(4, (v) => 'fig.kopf.k' + (8 + k) + '.party:hut.' + v)),
    KONFETTI: reihe(14, (n) => 'p.' + PT.KONFETTI + '.' + n),
    FLUG: reihe(5, (f) => 'p.' + PT.FLUG + '.' + f),
    PAPIER: reihe(8, (n) => 'p.' + PT.PAPIER + '.' + n),
  };
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, num(t) ? t : 0) : tag);
  // Bild zeichnen, wenn es geladen ist; false: der alte Rechteck-Code zeichnet (kein Eintrag in missing)
  function bild(name, x, y, flip) {
    const Sp = PS.Sprites;
    return !!Sp && Sp.drawable(name) && A().spr(name, x, y, flip);
  }
  const kopfKlasse = (hw) => (!num(hw) || hw <= 8 ? 0 : hw >= 10 ? 2 : 1);   // k8, k9, k10
  const hutFarbe = (c) => (c && typeof c.id === 'string' && c.id ? c.id.charCodeAt(0) % 4 : 0);
  const kerzenZahl = (s) => KERZEN_BILD[KERZEN_STUFE[int(s.n, 1, MAX_KERZEN, MAX_KERZEN)]];

  // sprite(o, S, night) der Typen
  const tortenSprite = (namen) => function (o) {
    const s = o.state;
    return namen[KERZEN_STUFE[int(s.n, 1, MAX_KERZEN, MAX_KERZEN)]][int(s.biss, 0, 3, 0)];
  };
  // Brennende Kerzen über dem Bild (Flammenform wechselt, Helligkeit nicht); Pivot = (kx, y + 1)
  function overlayTorte(x, y, w, h, s, S) {
    const n = kerzenZahl(s), lit = int(s.kerzen, 0, n, 0);
    if (!lit) return;
    const a = A(), k0 = x + (w >> 1) - (n - 1), f0 = Math.floor(S.time * 3);
    for (let i = 0; i < lit; i++) a.spr(SPR.FLAMME[mod(f0 + i, 3)], k0 + i * 2, y + 1);
  }
  const spriteGirlande = (o, S) => anim(o.state.wiggle > 0 ? SPR.GIRLANDE_WACKELN : SPR.GIRLANDE_RUHE, S.time);
  function spriteBallons(o, S) {
    const weg = int(o.state.weg, 0, 5, 0);
    return weg >= 5 ? SPR.BALLONS_LEER : anim(SPR.BALLONS[weg], S.time);
  }
  function spriteGeschenke(o) {
    const s = o.state, v = int(s.variant, 0, 3, 0);
    return s.auf > 0 ? SPR.GESCHENKE_OFFEN[v] : SPR.GESCHENKE[v][int(s.tipp, 0, 2, 0)];
  }
  // Überraschung schaut aus dem offenen Geschenk (unten links an x + 2, y + 5; springt kurz hoch)
  function overlayGeschenke(x, y, w, h, s) {
    if (s.auf > 0) A().spr(SPR.WAS[int(s.was, 0, UEBERRASCHUNGEN - 1, 0)], x + 2, y + 5 - (s.auf > 2.6 ? 2 : 0));
  }
  const spriteBlasen = (o, S) => (o.state.on ? anim(SPR.BLASEN_AN, S.time) : SPR.BLASEN_AUS);
  function spriteKiste(o, S) {
    const s = o.state;
    return s.on ? SPR.KISTE_AN : s.open > 0 ? SPR.KISTE_OFFEN : anim(SPR.KISTE_AUS, S.time);
  }
  // Hand-Ding Ballon in seiner Farbe (HD-Figuren rufen items.sprite(c, F) mit c.itemData)
  function spriteBallon(c) {
    const d = c && c.itemData;
    return SPR.BALLON_V[d && num(d.f) ? mod(Math.floor(d.f), 5) : 0];
  }
  // Partyhut als Figuren-Ebene (HD-Figuren: Kopfteil, Pivot = Kopfmitte oben, bei Blick nach links gespiegelt).
  // Ganzkörper-Posen (draw: Baby sitzt, liegt im Bett, badet …) zeichnen den Kopf selbst an head(c, F) (linke obere
  // Ecke); F.headTop gilt dort nicht (Baby sitzend: 6 px zu tief, der Hut säße im Gesicht). Dann zeichnet draw den
  // Hut am Kopf der Pose; ohne head (Turnen, Krabbeln, Salto) bleibt er so lange weg.
  const ganzePose = (F) => !!(F && typeof PS.Sim.poseDef(F.pose).draw === 'function');
  const spriteHut = (c, S, F) => (ganzePose(F) ? null : SPR.HUT[kopfKlasse(F && F.hw)][hutFarbe(c)]);
  // Kopfmitte oben {x, y} für Kopfteile, null = Kopf unbekannt
  const KOPF_OBEN = { x: 0, y: 0 };
  function kopfOben(c, F) {
    const hw = num(F.hw) ? F.hw : 9;
    if (ganzePose(F)) {
      const def = PS.Sim.poseDef(F.pose);
      if (typeof def.head !== 'function') return null;
      let h = null;
      try { h = def.head(c, F); } catch (err) { h = null; }   // fremde Pose: Fehler zählt dort, hier kein Hut
      if (!h || !num(h.x) || !num(h.y)) return null;
      KOPF_OBEN.x = h.x + hw / 2; KOPF_OBEN.y = h.y;
      return KOPF_OBEN;
    }
    if (!num(F.x) || !num(F.headTop)) return null;
    KOPF_OBEN.x = F.x - Math.floor(hw / 2) + hw / 2; KOPF_OBEN.y = F.headTop;   // wie partAt in 41-figuren.js
    return KOPF_OBEN;
  }

  function drawTorte(x, y, w, h, s, S) {
    const a = A(), R = a.R, P = a.P;
    const biss = int(s.biss, 0, 3, 0), n = int(s.n, 1, MAX_KERZEN, MAX_KERZEN), lit = int(s.kerzen, 0, n, 0);
    R(x - 1, y + h - 1, w + 2, 1, TELLER);                       // Teller
    R(x - 1, y + h, w + 2, 1, SAHNE_D);
    // unteres Stockwerk (Bisse schneiden rechts ein Stück ab)
    const bw = w - biss * 3;
    a.box(x, y + 7, bw, h - 8, ROSA);
    R(x + 1, y + 8, bw - 2, 1, ROSA_L);                         // Lichtkante
    R(x + 1, y + 10, bw - 2, 1, SAHNE);                         // Sahneschicht
    for (let i = x + 2; i < x + bw - 2; i += 3) P(i, y + 9, BUNT[(i - x) % 7]);   // Streusel
    if (biss > 0) { R(x + bw - 2, y + 8, 1, h - 10, BODEN); R(x + bw - 2, y + 10, 1, 1, SAHNE); }
    // oberes Stockwerk
    a.box(x + 2, y + 4, w - 4, 4, SAHNE);
    R(x + 3, y + 5, w - 6, 1, C.white);
    P(x + 4, y + 6, C.red); P(x + w - 5, y + 6, C.red);       // Kirschen
    // Kerzen
    const k0 = x + (w >> 1) - (n - 1);
    for (let i = 0; i < n; i++) {
      const kx = k0 + i * 2;
      R(kx, y + 1, 1, 3, BUNT_L[i]);
      P(kx, y + 2, BUNT[i]);
      if (i < lit) {
        const f = (Math.floor(S.time * 3) + i) % 3;           // Form wechselt, Helligkeit nicht
        P(kx, y, C.orange);
        if (f !== 2) P(kx, y - 1, C.yellow);
        if (f === 1) P(kx + (i % 2 ? 1 : -1), y - 1, GLUT);
      }
    }
  }

  // Kerzenschein nachts über dem Nachtschleier (03 §1.8)
  function drawKerzenlicht(a, S, view) {
    if (!(view && view.night)) return;
    const objs = S.objects, g = a.g();
    for (let j = 0; j < objs.length; j++) {
      const o = objs[j];
      if (!isTorte(o) || o.held || o.state.kerzen <= 0) continue;
      if (view.loc && (o.loc || 'zuhause') !== view.loc) continue;
      const r = PS.Loc.of(o).objRect(o);
      const n = kerzenZahl(o.state), lit = int(o.state.kerzen, 0, n, 0);
      const cx = r.x + (r.w >> 1), k0 = cx - (n - 1), f0 = Math.floor(S.time * 3);
      g.globalAlpha = 0.1;                                       // runder Schein aus drei Stufen (bleibt Code)
      a.R(cx - 10, r.y - 3, 20, 6, C.lightWarm);
      a.R(cx - 7, r.y - 6, 14, 12, C.lightWarm);
      a.R(cx - 4, r.y - 8, 8, 16, C.lightWarm);
      g.globalAlpha = 1;
      for (let i = 0; i < lit; i++) {
        const kx = k0 + i * 2;                                   // Flamme als Bild über dem Schleier
        if (!bild(SPR.FLAMME[mod(f0 + i, 3)], kx, r.y + 1)) { a.P(kx, r.y, C.orange); a.P(kx, r.y - 1, C.yellow); }
      }
    }
  }

  function drawGirlande(x, y, w, h, s, S) {
    const a = A(), R = a.R;
    const wig = s.wiggle > 0 ? s.wiggle : 0;
    R(x, y, 1, 3, SCHNUR); R(x + w - 1, y, 1, 3, SCHNUR);       // Nägel
    R(x + 1, y + 1, 12, 1, SCHNUR); R(x + 13, y + 2, 14, 1, SCHNUR); R(x + 27, y + 1, 12, 1, SCHNUR);  // durchhängende Schnur
    for (let i = 0; i < 7; i++) {
      const px = x + 2 + i * 5;
      const sag = i >= 2 && i <= 4 ? 1 : 0;
      const dy = Math.round(Math.sin(S.time * (wig > 0 ? 12 : 0.8) + i * 1.3) * (wig > 0 ? 1.2 * Math.min(1, wig) : 0.6));
      const py = y + 2 + sag + dy;
      R(px, py, 4, 2, BUNT[i]);
      R(px, py, 4, 1, BUNT_L[i]);
      R(px + 1, py + 2, 2, 2, BUNT_D[i]);
      if (h > 6) a.P(px + 1, py + 4, BUNT_D[i]);
    }
  }

  // Ballon-Anordnung in der Traube (Versatz x, y) und Schnurlänge
  const TRAUBE = [[-1, 4], [4, 0], [1, 9], [6, 7], [3, 13]];
  function drawBallons(x, y, w, h, s, S) {
    const a = A(), R = a.R, P = a.P;
    const weg = int(s.weg, 0, 5, 0);
    const bx0 = x + Math.floor(w / 2) - 1, by0 = y + h - 4;
    a.box(bx0 - 1, by0, 4, 4, C.purple);                         // Gewicht
    P(bx0, by0 + 1, mixHell(C.purple, 0.4));
    for (let i = 4; i >= weg; i--) {
      const t = TRAUBE[i];
      const bob = Math.round(Math.sin(S.time * 1.2 + i * 1.7) * 0.6);
      const bx = x + t[0], by = y + t[1] + bob;
      R(bx + 2, by + 6, 1, by0 - by - 6, SCHNUR);                // Schnur
      R(bx, by + 1, 5, 4, BALLON_F[i]);
      R(bx + 1, by, 3, 6, BALLON_F[i]);
      P(bx + 1, by + 1, BALLON_L[i]);
      P(bx + 3, by + 4, BALLON_D[i]);
      P(bx + 2, by + 6, BALLON_D[i]);                            // Knoten
    }
    if (weg >= 5) { R(bx0, by0 - 3, 1, 3, SCHNUR); R(bx0 + 2, by0 - 2, 1, 2, SCHNUR); }
  }

  function drawUeberraschung(was, x, y) {
    const a = A(), R = a.R, P = a.P;
    if (was === 0) {            // Teddy
      R(x, y + 1, 6, 5, TEDDY); P(x, y, TEDDY); P(x + 5, y, TEDDY); R(x + 2, y + 3, 2, 2, TEDDY_L);
      P(x + 2, y + 2, C.ink); P(x + 4, y + 2, C.ink);
    } else if (was === 1) {     // Ball
      R(x + 1, y + 1, 5, 4, C.red); R(x + 2, y, 3, 6, C.red); R(x + 1, y + 3, 5, 1, C.white); P(x + 2, y + 1, mixHell(C.red, 0.5));
    } else if (was === 2) {     // Stern
      R(x + 3, y, 1, 6, C.yellow); R(x, y + 2, 7, 2, C.yellow); R(x + 1, y + 4, 2, 2, C.yellow); R(x + 4, y + 4, 2, 2, C.yellow);
    } else if (was === 3) {     // kleines Auto
      R(x, y + 2, 7, 3, C.blue); R(x + 2, y, 3, 2, C.glass); P(x + 1, y + 5, C.ink); P(x + 5, y + 5, C.ink);
    } else {                    // Blume
      R(x + 3, y + 3, 1, 3, C.green); R(x + 2, y, 3, 3, C.pink); P(x + 3, y + 1, C.yellow);
    }
  }

  function drawGeschenke(x, y, w, h, s, S) {
    const a = A(), R = a.R, P = a.P;
    const v = int(s.variant, 0, 3, 0), f = PAPIER_F[v], f2 = PAPIER_F[(v + 1) % 4];
    const wig = s.wiggle > 0 ? Math.round(Math.sin(S.time * 24) * Math.min(1, s.wiggle)) : 0;
    // kleines Päckchen rechts
    a.box(x + 10, y + 5, 6, 5, f2[0]);
    R(x + 11, y + 6, 4, 1, mixHell(f2[0], 0.4));
    R(x + 12, y + 5, 1, 5, f2[1]);
    if (s.auf > 0) {
      // großes Geschenk offen: Deckel daneben, Überraschung schaut heraus
      a.box(x, y + 5, 10, 5, f[0]);
      R(x + 4, y + 5, 2, 5, f[1]);
      R(x - 2, y + 8, 3, 2, PAPIER_D[v]);
      drawUeberraschung(int(s.was, 0, UEBERRASCHUNGEN - 1, 0), x + 2, y - 1 - (s.auf > 2.6 ? 2 : 0));
      return;
    }
    a.box(x, y + 3, 10, 7, f[0]);
    R(x + 1, y + 4, 8, 1, mixHell(f[0], 0.4));
    R(x + 4, y + 3, 2, 7, f[1]);                                 // Band
    R(x, y + 6, 10, 1, f[1]);
    R(x + 1, y + 9, 8, 1, PAPIER_D[v]);                          // Schatten unten
    // Schleife (wackelt beim Antippen)
    R(x + 2 + wig, y + 1, 2, 2, f[1]); R(x + 6 + wig, y + 1, 2, 2, f[1]); P(x + 4 + wig, y + 2, f[1]); P(x + 5 + wig, y + 2, f[1]);
    const tipp = int(s.tipp, 0, 2, 0);
    if (tipp > 0) P(x + 8, y + 4, C.white);
    if (tipp > 1) P(x + 1, y + 7, C.white);
  }

  const RAD = [[1, 0], [2, 1], [1, 2], [0, 1]];
  function drawBlasen(x, y, w, h, s, S) {
    const a = A(), R = a.R, P = a.P;
    a.box(x, y + 3, w, h - 3, MASCH);
    R(x + 1, y + 4, w - 2, 1, MASCH_L);
    R(x + 1, y + h - 2, w - 2, 1, MASCH_D);
    // Rad mit Ring links, dreht sich, wenn an
    const ph = s.on ? Math.floor(S.time * 4) % 4 : 0;
    a.box(x + 1, y, 5, 5, C.white);
    R(x + 2, y + 1, 3, 3, C.glass);
    P(x + 2 + RAD[ph][0], y + 1 + RAD[ph][1], C.ink);
    P(x + 7, y + 5, s.on ? C.yellow : MASCH_D);                  // Lämpchen (nicht einziges Zeichen: Rad dreht)
    R(x + 7, y + 1, 1, 3, C.greyDark);                            // Düse
    if (s.on) { P(x + 8, y, C.white); P(x + 9, y - 2, '#cfefff'); }
  }

  function drawKiste(x, y, w, h, s, S) {
    const a = A(), R = a.R, P = a.P;
    const top = y + h - 10;
    // Ballon an der Kiste
    if (!s.on) {
      const bob = Math.round(Math.sin(S.time * 1.1) * 0.6);
      R(x + 9, y + 6 + bob, 1, top - y - 6 - bob, SCHNUR);
      R(x + 7, y + 1 + bob, 5, 4, C.red); R(x + 8, y + bob, 3, 6, C.red); P(x + 8, y + 1 + bob, BALLON_L[0]);
    }
    a.box(x, top + 2, w, 8, KISTE_F);
    R(x + 1, top + 3, w - 2, 1, KISTE_L);
    for (let i = x + 2; i < x + w - 2; i += 4) R(i, top + 5, 2, 2, BUNT[(i - x) % 7]);   // Punkte
    if (s.on || s.open > 0) {
      R(x - 1, top - 1, 5, 2, KISTE_D);                            // Deckel steht offen
      R(x + 3, top - 3, 2, 3, KISTE_D);
      P(x + 6, top + 1, C.yellow); P(x + 9, top, C.pink); P(x + 11, top + 1, C.green);   // Konfetti schaut heraus
    } else {
      a.box(x - 1, top, w + 2, 3, KISTE_D);
      R(x + 5, top + 1, 4, 1, C.yellow);
    }
  }

  // ---------------------------------------------------------------------------
  // Antippen (ohne ausgewählte Figur)
  function tapTorte(S, o) {
    if (o.state.kerzen > 0) kerzeAus(S, o, null);
    else anzuenden(S, o);
  }
  function tapGirlande(S, o, r) {
    o.state.wiggle = 1.6;
    sfx(SND.FLUTTER);
    puff(S, locOf(o), PT.KONFETTI, r.cx, r.y + 6, 4, { spread: 14, vy: 6, g: 30, life: 2 });
  }
  function tapBallons(S, o, r) {
    const s = o.state;
    if (s.weg >= 5) {                                            // neue Traube
      s.weg = 0;
      s.nach = 0;
      puff(S, locOf(o), 'sparkle', r.cx, r.y + 6, 6, { spread: 6 });
      sfx('pop');
      return;
    }
    const i = int(s.weg, 0, 4, 0), t = TRAUBE[i];
    s.weg = i + 1;
    ballonFliegt(S, locOf(o), r.x + t[0] + 2, r.y + t[1] + 2, i);
  }
  function tapGeschenke(S, o, r) {
    const s = o.state;
    if (s.auf > 0) {
      puff(S, locOf(o), 'sparkle', r.cx - 3, r.y, 4, { spread: 4 });
      sfx('pop', { pitch: 1.2 });
      return;
    }
    s.tipp = int(s.tipp, 0, 2, 0) + 1;
    s.wiggle = 1;
    if (s.tipp >= 3) return geschenkAuf(S, o, null);
    sfx('tap', { pitch: 1 + s.tipp * 0.15 });
  }
  function tapBlasen(S, o, r) {
    const s = o.state;
    s.on = true;
    s.an = Math.max(num(s.an) ? s.an : 0, 6);
    puff(S, locOf(o), 'bubble', r.x + 8, r.y, 8, { spread: 6, vx: 14, vy: -18, life: 2 });
    sfx('bubbles');
  }
  function tapKiste(S, o) {
    if (o.state.on) abbauen(S, o);
    else aufbauen(S, o);
  }

  // ---------------------------------------------------------------------------
  // Posen und Gesicht
  function drawPustenGesicht(hx, hy, hw, hh, c) {
    const a = A(), R = a.R, P = a.P;
    const ey = hy + Math.floor(hh / 2);
    R(hx + 2, ey, 2, 1, C.ink); R(hx + hw - 4, ey, 2, 1, C.ink);             // Augen zu
    R(hx, ey + 1, 2, 2, C.cheek); R(hx + hw - 2, ey + 1, 2, 2, C.cheek);     // Pausbacken
    P(hx + Math.floor(hw / 2), ey + 2, '#a3443f');                           // spitzer Mund
  }

  // Augenbinde (Bild je Kopfklasse, Knoten hinten: gespiegelt bei Blick nach links), Kochlöffel, Topf
  function drawAugenbinde(S, c, F) {
    const a = A(), R = a.R;
    if (!F || !num(F.x) || !num(F.headTop)) return;
    const hw = num(F.hw) ? F.hw : 9, hh = num(F.hh) ? F.hh : 8;
    const dir = (c && c.dir) < 0 ? -1 : 1;
    if (!bild(SPR.BINDE[kopfKlasse(hw)], Math.round(F.x), F.headTop, dir < 0)) {
      const x = Math.round(F.x) - Math.floor(hw / 2) - 1, ey = F.headTop + Math.floor(hh / 2) - 1;
      R(x, ey, hw + 2, 2, C.red);
      R(x + hw + 2, ey + 1, 2, 1, C.red);
    }
    if (F.handR && num(F.handR.x) && !bild(SPR.LOEFFEL, F.handR.x, F.handR.y)) {   // Kochlöffel
      R(F.handR.x, F.handR.y - 5, 1, 5, C.woodDark);
      R(F.handR.x - 1, F.handR.y - 7, 3, 2, C.wood);
    }
    if (num(F.y)) {                                                           // Topf vor der Figur
      const px = Math.round(F.x) + 9 * dir - 3;
      if (!bild(SPR.TOPF, px, F.y)) {
        a.box(px, F.y - 4, 7, 4, C.grey);
        R(px + 1, F.y - 3, 5, 1, C.greyLight);
      }
    }
  }

  function drawBallonInHand(S, c, F) {
    if (!F || !F.handR || !num(F.handR.x) || c.item === IT.BALLON) return;
    const a = A(), R = a.R;
    const x = Math.round(F.handR.x), y = Math.round(F.handR.y);
    if (bild(SPR.BALLON_HALTEN, x, y)) return;                               // Pivot = Hand
    R(x, y - 8, 1, 8, SCHNUR);
    R(x - 2, y - 13, 5, 4, C.yellow); R(x - 1, y - 14, 3, 6, C.yellow);
    a.P(x - 1, y - 13, BALLON_L[1]);
  }

  function partyHut(S, c, F) {
    const K = F ? kopfOben(c, F) : null;
    if (!K) return;
    const a = A(), R = a.R, P = a.P;
    const k = hutFarbe(c);
    if (bild(SPR.HUT[kopfKlasse(F.hw)][k], K.x, K.y, !!c && c.dir < 0)) return;   // Pivot = Kopfmitte oben
    const x = Math.floor(K.x), t = K.y - 1;
    R(x - 3, t, 7, 1, HUT_A[k]);
    R(x - 2, t - 1, 5, 1, HUT_B[k]);
    R(x - 2, t - 2, 4, 1, HUT_A[k]);
    R(x - 1, t - 3, 3, 1, HUT_B[k]);
    P(x, t - 4, HUT_A[k]);
    P(x, t - 5, C.white);                                                     // Bommel
  }

  // ---------------------------------------------------------------------------
  // Aktionen
  const near = (a, b) => locOf(a) === locOf(b) && a.level === b.level && Math.abs(a.x - b.x) < 40;
  // Wer aus der Familie (kein Gast) passt: freie Hände zuerst, sonst die erste mit vollen Händen
  function familieHier(S, c, list, passt) {
    let voll = null;
    for (const x of list) {
      if (x === c || x.home === null || !passt(x)) continue;
      if (!x.item) return x;
      if (!voll) voll = x;
    }
    return voll;
  }
  function zuGeschenkziel(S, c, b, nach) {
    if (!b || b === c) return false;
    return PS.Sim.walkTo(S, c, { loc: locOf(b), level: b.level, x: b.x + (b.x > c.x ? -10 : 10) }, { action: ACT.SCHENKEN, to: b.id, nach });
  }

  const actions = {
    // Kerzen auspusten: beim Fest vor allem das Geburtstagskind, sonst selten
    [ACT.PUSTEN]: {
      band: 'wunsch', cooldown: 40, stages: GEHER,
      plan(S, c, ctx) {
        const o = ctx.nearest(c, (x) => isTorte(x) && x.state.kerzen > 0, { free: false });
        if (!o) return null;
        const f = festAn(S, locOf(c));
        return { score: f ? (f.kind === c.id ? 95 : 45) : 10, target: o.id };
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        return !!o && PS.Sim.walkTo(S, c, o, { action: ACT.PUSTEN, obj: o.id });
      },
      arrive(S, c, goal) {
        const o = PS.Sim.findObj(S, goal && goal.obj);
        if (o && o.state.kerzen > 0) PS.Sim.busy(S, c, { dur: 2.4, pose: POSE.PUSTEN, action: ACT.PUSTEN, data: { obj: o.id } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        const o = PS.Sim.findObj(S, data && data.obj);
        if (o && o.state.kerzen > 0) alleAus(S, o, c);
      },
    },
    // Tanzen beim Fest (Stopptanz) oder auf Wunsch des Kindes mit einer anderen Figur (Miteinander-Rad)
    [ACT.FEIERN]: {
      band: 'wunsch', cooldown: 45, stages: GEHER,                // Gäste tanzen gern, aber nicht nur (≤ 30 %)
      plan(S, c) {
        const f = festAn(S, locOf(c));
        if (!f || c.item === IT.GESCHENK) return null;
        return { score: f.kind === c.id ? 50 : 30, target: null };
      },
      run(S, c, plan) {
        const f = D(S).fest;
        const b = plan && plan.target ? PS.Sim.findChar(S, plan.target) : null;
        if (b && b !== c) {
          PS.Sim.busy(S, b, { dur: 6, pose: POSE.TANZEN, action: ACT.FEIERN, data: { mit: c.id } });
          return PS.Sim.walkTo(S, c, { loc: locOf(b), level: b.level, x: b.x + (b.x > c.x ? -10 : 10) }, { action: ACT.FEIERN, mit: b.id });
        }
        if (!f) return false;
        return PS.Sim.walkTo(S, c, { loc: f.loc, level: f.level, x: f.x + U.randi(-30, 30) }, { action: ACT.FEIERN });
      },
      arrive(S, c, goal) {
        const f = festAn(S, locOf(c));
        if (f) f._tanz = now(S) + 7;
        PS.Sim.busy(S, c, { dur: 6, pose: POSE.TANZEN, action: ACT.FEIERN, data: { mit: (goal && goal.mit) || null } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        c.needs.fun = Math.min(100, c.needs.fun + 15);
        feel(S, c, 'verspielt', 2);
        const b = data && data.mit ? PS.Sim.findChar(S, data.mit) : null;
        if (b && near(b, c)) {
          PS.Life.bump(S, c, b, 2);
          puff(S, locOf(c), 'heart', Math.round((b.x + c.x) / 2), Math.round(c.y - 26), 1, { vy: -14 });
        }
      },
      ring: { icon: ICON.BALLON, on: 'char', minHerzen: 0, when(S, a, b) { return a !== b && !!festAn(S, locOf(a)); } },
    },
    // Topfschlagen: mit verbundenen Augen den Topf suchen, darunter liegt etwas Süßes
    [ACT.TOPF]: {
      band: 'wunsch', cooldown: 90, stages: ['kleinkind', 'kind', 'teen'],
      plan(S, c) {
        const f = festAn(S, locOf(c));
        return f && !c.item ? { score: 34, target: null } : null;
      },
      run(S, c) {
        const f = D(S).fest;
        if (!f) return false;
        return PS.Sim.walkTo(S, c, { loc: f.loc, level: f.level, x: f.x + U.randi(-24, 24) }, { action: ACT.TOPF });
      },
      arrive(S, c) { PS.Sim.busy(S, c, { dur: 6, pose: POSE.TOPF, action: ACT.TOPF, data: {} }); },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        const dir = c.dir < 0 ? -1 : 1;
        puff(S, locOf(c), 'star', Math.round(c.x + 9 * dir), Math.round(c.y - 8), 4, { spread: 4, vy: -22 });
        puff(S, locOf(c), 'sparkle', Math.round(c.x + 9 * dir), Math.round(c.y - 4), 4, { spread: 4 });
        sfx(SND.BONG, { pitch: 1.4 });
        spaeter(S, 0.3, 'happy');
        c.needs.fun = Math.min(100, c.needs.fun + 20);
        c.needs.hunger = Math.min(100, c.needs.hunger + 6);
        feel(S, c, 'verspielt', 3);
        PS.Sim.say(c, 'excited', 3);
      },
    },
    // Ein Gast (oder wer ein Geschenk trägt) bringt es dem Geburtstagskind bzw. jemandem aus der Familie
    [ACT.SCHENKEN]: {
      band: 'routine', cooldown: 15, stages: GEHER,
      plan(S, c, ctx) {
        if (c.item !== IT.GESCHENK) return null;
        const f = festAn(S, locOf(c));
        // Geburtstagskind (volle Hände: zusammen auspacken), sonst jemand aus der Familie hier, freie Hände zuerst
        let b = f && f.kind && f.kind !== c.id ? PS.Sim.findChar(S, f.kind) : null;
        if (b && locOf(b) !== locOf(c)) b = null;
        if (!b) b = familieHier(S, c, ctx.chars || S.chars, (x) => locOf(x) === locOf(c));
        return b ? { score: f ? 70 : 25, target: b.id } : null;
      },
      run(S, c, plan) { return zuGeschenkziel(S, c, PS.Sim.findChar(S, plan.target), 0); },
      arrive(S, c, goal) {
        if (c.item !== IT.GESCHENK) return;
        const b = PS.Sim.findChar(S, goal && goal.to);
        if (b && b !== c && near(b, c) && schenken(S, c, b)) return;
        // Ziel weitergelaufen: einmal hinterher; sonst bekommt es, wer gleich daneben steht
        if (b && b !== c && locOf(b) === locOf(c) && !(goal.nach > 0) && zuGeschenkziel(S, c, b, 1)) return;
        const x = familieHier(S, c, S.chars, (y) => y !== b && near(y, c));
        if (x) schenken(S, c, x);
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Torte: am Boden (Katalog) und auf dem Esstisch (nur am Geburtstag, steht fest auf der Platte)
  const TORTE_USE = {
    ads: { hunger: 12, fun: 4 }, dur: 5, pose: 'eat', slots: [-3, 17], sfx: 'eat', stages: GEHER,
    appeal(S, c, o) { return festAn(S, locOf(o)) ? 1.6 : 0.6; },
    start(S, c, o) { if (o.state.kerzen > 0) alleAus(S, o, c); },      // erst auspusten, dann essen
    end(S, c, o, interrupted) {
      if (interrupted) return;
      const s = o.state;
      s.biss = int(s.biss, 0, 3, 0) + 1;
      feel(S, c, 'gluecklich', 1);
      if (s.biss >= 3) {                                                // aufgegessen: neue Torte
        s.biss = 0;
        const r = rect(o);
        puff(S, locOf(o), 'sparkle', r.cx, r.y + 4, 8, { spread: 8 });
        sfx('sparkle');
      }
    },
  };
  const TORTE_TYP = {
    w: 14, h: 13, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
    state: { kerzen: MAX_KERZEN, n: MAX_KERZEN, biss: 0 }, persist: ['kerzen', 'n', 'biss'],
    tags: ['party', 'torte', 'kuchen', 'essen'],
    catalog: { group: 'party', order: 10 },                      // macht satt: gratis
    sprite: tortenSprite(SPR.TORTE), overlay: overlayTorte,
    draw: drawTorte, tap: tapTorte, use: TORTE_USE,
  };
  const TISCHTORTE_TYP = {
    w: TT_W, h: 13, wall: TISCH_H, movable: false, layer: PS.LAYER.SMALL, place: 'innen',
    state: TORTE_TYP.state, persist: TORTE_TYP.persist, tags: TORTE_TYP.tags,
    sprite: tortenSprite(SPR.TISCHTORTE), overlay: overlayTorte,
    draw: drawTorte, tap: tapTorte, use: Object.assign({}, TORTE_USE, { slots: [-3, 15] }),
  };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Geburtstagsfest',
    requires: ['grundhaus'],
    optional: ['besuch', 'album', 'wachsen', 'musik', 'wetter', 'eiswagen'],
    canDisable: true,

    types: {
      [T.TORTE]: TORTE_TYP,
      [T.TISCHTORTE]: TISCHTORTE_TYP,
      [T.GIRLANDE]: {
        w: 40, h: 8, wall: 48, movable: true, layer: PS.LAYER.WALL, place: 'innen',   // unter der Decke, über Bildern
        tags: ['party', 'deko', 'wand'], catalog: { group: 'party', order: 20, price: 2 },
        sprite: spriteGirlande, draw: drawGirlande, tap: tapGirlande,
      },
      [T.BALLONS]: {
        w: 10, h: 30, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        state: { weg: 0, nach: 0 }, persist: ['weg'], tags: ['party', 'deko', 'spielzeug'],
        catalog: { group: 'party', order: 30, price: 2 },
        sprite: spriteBallons, draw: drawBallons, tap: tapBallons,
        tick(S, o, dt) {                                                      // leere Schnüre: bald eine neue Traube
          const s = o.state;
          if (s.weg < 5) return;
          s.nach = (num(s.nach) ? s.nach : 0) + dt;
          if (s.nach < 6) return;
          s.weg = 0;
          s.nach = 0;
          if (PS.Sim.isVisible(S, locOf(o))) {
            const r = PS.Loc.of(o).objRect(o);
            puff(S, locOf(o), 'sparkle', r.x + 5, r.y + 6, 5, { spread: 6 });
          }
        },
        use: {
          ads: { fun: 10 }, dur: 4, pose: POSE.BALLON, slots: [5], stages: GEHER, sfx: SND.BALLOON,
          appeal(S, c, o) { return (festAn(S, locOf(o)) ? 1.5 : 0.8) * (o.state.weg < 5 && !c.item ? 1 : 0.2); },
          end(S, c, o, interrupted) {
            const s = o.state;
            if (interrupted || s.weg >= 5) return;
            const f = int(s.weg, 0, 4, 0);
            s.weg = f + 1;
            const bis = Math.round(now(S) + U.randi(60, 150));
            if (!PS.Sim.give(S, c, IT.BALLON, { data: { bis, f } })) {
              const r = rect(o);
              ballonFliegt(S, locOf(o), r.cx, r.y, f);                        // Hand voll: er schwebt davon
            }
            feel(S, c, 'verspielt', 2);
          },
        },
      },
      [T.GESCHENKE]: {
        w: 16, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        state: { tipp: 0, auf: 0, was: 0, variant: 0 }, persist: ['variant'], tags: ['party', 'spielzeug', 'geschenk'],
        catalog: { group: 'party', order: 40, price: 3 },
        sprite: spriteGeschenke, overlay: overlayGeschenke, draw: drawGeschenke, tap: tapGeschenke,
        tick(S, o, dt) {                                                      // nach der Überraschung: neues Geschenk
          const s = o.state;
          if (!(s.auf > 0)) return;
          s.auf -= dt;
          if (s.auf > 0) return;
          s.auf = 0;
          s.tipp = 0;
          s.variant = (int(s.variant, 0, 3, 0) + 1) % 4;
          if (PS.Sim.isVisible(S, locOf(o))) {
            const r = PS.Loc.of(o).objRect(o);
            puff(S, locOf(o), 'sparkle', r.x + 5, r.y + 3, 5, { spread: 5 });
          }
        },
        use: {
          ads: { fun: 14 }, dur: 4, pose: POSE.AUSPACKEN, slots: [-3, 19], stages: GEHER,
          appeal(S, c, o) { return (festAn(S, locOf(o)) ? 1.5 : 0.7) * (o.state.auf > 0 ? 0.3 : 1); },
          start(S, c, o) { feel(S, c, 'aufgeregt', 2); },
          end(S, c, o, interrupted) { if (!interrupted && !(o.state.auf > 0)) geschenkAuf(S, o, c); },
        },
      },
      [T.BLASEN]: {
        w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        state: { an: 0, b: 0 }, persist: [], resetOnLoad: { on: false, an: 0 }, tags: ['party', 'spielzeug', 'blasen'],
        catalog: { group: 'party', order: 50, price: 4 },
        sprite: spriteBlasen, draw: drawBlasen, tap: tapBlasen,
        tick(S, o, dt) {
          const s = o.state;
          if (!s.on) return;
          s.an = (num(s.an) ? s.an : 0) - dt;
          s.b = (num(s.b) ? s.b : 0) - dt;
          if (s.b <= 0) {
            s.b = 0.4;
            if (PS.Sim.isVisible(S, locOf(o))) {
              const r = PS.Loc.of(o).objRect(o);
              puff(S, locOf(o), 'bubble', r.x + 8, r.y, 2, { spread: 3, vx: 12, vy: -16, life: 2.2 });
            }
          }
          if (s.an <= 0) { s.an = 0; s.on = false; }
        },
        use: {
          ads: { fun: 12 }, dur: 6, pose: POSE.FANGEN, slots: [-6, 16], stages: GEHER, sfx: 'bubbles',
          start(S, c, o) { o.state.on = true; o.state.an = Math.max(num(o.state.an) ? o.state.an : 0, 7); },
          end(S, c, o, interrupted) { if (!interrupted) feel(S, c, 'verspielt', 2); },
        },
      },
      [T.KISTE]: {
        w: 14, h: 20, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        persist: ['on'], tags: ['party', 'kiste'], catalog: { group: 'party', order: 5, price: 5 },
        sprite: spriteKiste, draw: drawKiste, tap: tapKiste,
      },
    },

    items: {
      [IT.BALLON]: {
        sprite: spriteBallon,                                                 // HD-Figuren: Farbe aus c.itemData.f
        draw(x, y, dir) {
          const a = A(), R = a.R;
          if (bild(SPR.BALLON, x, y, dir < 0)) return;                        // Pivot = Hand (F.handR)
          R(x, y - 10, 1, 10, SCHNUR);
          R(x - 2, y - 15, 5, 4, C.red); R(x - 1, y - 16, 3, 6, C.red);
          a.P(x - 1, y - 15, BALLON_L[0]); a.P(x, y - 10, BALLON_D[0]);
        },
        use: { ads: { fun: 6 }, dur: 3, pose: POSE.BALLON, consume: false },
        wert: 1, stages: GEHER,
      },
      [IT.GESCHENK]: {
        sprite: SPR.GESCHENK,
        draw(x, y, dir) {
          const a = A(), R = a.R;
          if (bild(SPR.GESCHENK, x, y, dir < 0)) return;
          a.box(x - 3, y - 5, 7, 5, C.purple);
          R(x, y - 5, 1, 5, C.yellow); R(x - 2, y - 3, 5, 1, C.yellow);
          a.P(x - 1, y - 6, C.yellow); a.P(x + 1, y - 6, C.yellow);
        },
        use: { ads: { fun: 14 }, dur: 2.5, pose: POSE.AUSPACKEN, consume: true },
        objType: T.GESCHENKE, stages: GEHER,
      },
    },

    poses: {
      [POSE.PUSTEN]: {
        face: FACE_PUSTEN,
        arms() { return [0, 0]; },
        bob() { return 0; },
        fx: { every: 0.6, run(S, c) {
          const dir = c.dir < 0 ? -1 : 1;
          puff(S, locOf(c), 'steam', Math.round(c.x + 6 * dir), Math.round(c.y - 18), 1, { vx: 14 * dir, vy: -4, life: 0.8 });
          sfx(SND.BLOW, { volume: 0.7 });
        } },
      },
      [POSE.AUSPACKEN]: {
        face: 'wow',
        arms(t) { const a = Math.floor(t * 4) % 2; return [a, 1 - a]; },
        bob() { return 0; },
        fx: { every: 0.8, run(S, c) {
          puff(S, locOf(c), PT.PAPIER, Math.round(c.x), Math.round(c.y - 10), 3, { spread: 4, vy: -30, g: 120, life: 1.2, floor: Math.round(c.y) });
          if (U.chance(0.5)) sfx(SND.RIP, { volume: 0.6 });
        } },
      },
      [POSE.FANGEN]: {
        face: 'happy',
        arms(t) { const a = Math.floor(t * 3) % 2; return [1, a]; },
        bob(t) { return -(Math.floor(t * 3) % 2); },
        fx: { every: 0.9, run(S, c) {
          puff(S, locOf(c), 'sparkle', Math.round(c.x), Math.round(c.y - 26), 2, { spread: 4, color: '#cfefff' });
          sfx('pop', { pitch: U.rand(1.3, 1.6), volume: 0.5 });
        } },
      },
      [POSE.BALLON]: {
        face: 'happy',
        arms() { return [0, 1]; },
        bob(t) { return Math.round(Math.sin(t * 3) * 0.6); },
        overlay: drawBallonInHand,
      },
      [POSE.TANZEN]: {
        face(c) { const e = cxOpt(c); return e && e._stopp ? 'wow' : 'happy'; },
        arms(t, c) {
          const e = cxOpt(c);
          if (e && e._stopp) return [1, 0];                                  // eingefroren
          const a = Math.floor(t * 4) % 2;
          return [a, 1 - a];
        },
        bob(t, c) { const e = cxOpt(c); return e && e._stopp ? 0 : Math.round(Math.sin(t * 6)); },
        fx: { every: 1.0, run(S, c) {
          const e = cxOpt(c);
          if (!(e && e._stopp)) puff(S, locOf(c), 'note', Math.round(c.x), Math.round(c.y - 26), 1, { vy: -16 });
        } },
      },
      [POSE.TOPF]: {
        sitting: true, face: 'happy',
        arms(t) { return [0, Math.floor(t * 3) % 2]; },
        bob() { return 0; },
        overlay: drawAugenbinde,
        fx: { every: 0.8, run(S, c) { sfx(SND.BONG, { pitch: U.rand(0.8, 1.1), volume: 0.6 }); } },
      },
    },

    faces: { [FACE_PUSTEN]: drawPustenGesicht },

    charLayers: [{ id: 'party:hut', z: 'ueber', when(c) { const e = cxOpt(c); return !!(e && e.hut); }, sprite: spriteHut, draw: partyHut }],

    particles: {
      // Bilder p.party:* (Pivot = (x, y) wie a.R bzw. Ballonmitte), sonst Rechtecke wie bisher
      [PT.KONFETTI](a, p, x, y) {
        const f = Math.floor(p.seed * 7) % 7, liegt = Math.floor(p.t * 6 + p.seed * 4) % 2;
        if (bild(SPR.KONFETTI[f * 2 + (liegt ? 0 : 1)], x, y)) return;      // Lage 0 liegend, 1 stehend
        if (liegt) a.R(x, y, 2, 1, KONF[f]);
        else a.R(x, y, 1, 2, KONF[f]);
      },
      [PT.FLUG](a, p, x, y) {
        const sw = Math.sin(p.t * 2 + p.seed * 6);
        const col = p.color || C.red, f = BALLON_F.indexOf(col);
        if (bild(SPR.FLUG[f < 0 ? 0 : f], x + sw, y)) return;                // schwingt auf Halbpixel
        const sx = x + Math.round(sw);
        a.R(sx - 1, y - 2, 3, 4, col);
        a.P(sx - 1, y - 2, C.white);
        a.P(sx, y + 2, SCHNUR);
      },
      [PT.PAPIER](a, p, x, y) {
        // Bild: alle 8 Papiere (Farbe k, Seite aus der nächsten seed-Stelle); Rückfall wie bisher (seed > 0,5)
        const k = Math.floor(p.seed * 4) % 4;
        if (bild(SPR.PAPIER[k * 2 + (Math.floor(p.seed * 8) & 1)], x, y)) return;
        a.R(x, y, 2, 1, PAPIER_F[k][p.seed > 0.5 ? 1 : 0]);
      },
    },

    icons: {
      [ICON.TORTE]: { rows: ['..y.y..', '..w.w..', '.ppppp.', '.wwwww.', 'ppppppp', 'wwwwwww', 'ppppppp'],
        pal: { y: C.yellow, w: C.white, p: ROSA_D } },
      [ICON.BALLON]: { rows: ['.rrr...', 'rrrrr..', 'rwrrr..', 'rrrrr..', '.rrr...', '..k....', '...k...'],
        pal: { r: C.red, w: '#ffb3ad', k: C.inkSoft } },
      [ICON.GESCHENK]: { rows: ['.b...b.', '..b.b..', 'rrrbrrr', 'rrrbrrr', 'bbbbbbb', 'rrrbrrr', 'rrrbrrr'],
        pal: { r: C.purple, b: C.yellow } },
      [ICON.KONFETTI]: { rows: ['r..y..b', '...r...', '.b...y.', 'y..b...', '...r.b.', '.y....r', 'b..y...'],
        pal: { r: C.red, y: C.yellow, b: C.blue } },
    },

    render: [{ id: 'party:kerzenlicht', z: 75, loc: null, draw: drawKerzenlicht }],

    sounds: {
      [SND.BLOW](a, c, d, t, p, v) {
        return a.N(c, d, t, { ft: 'bandpass', f: 1100 * p, f2: 600 * p, gl: 0.3, q: 0.6, a: 0.03, h: 0.08, r: 0.25, v: 0.5 * v });
      },
      [SND.RIP](a, c, d, t, p, v) {
        let end = t;
        for (let i = 0; i < 6; i++) {
          end = Math.max(end, a.N(c, d, t + i * 0.045 + a.rnd(0, 0.02), { f: a.rnd(2200, 3200) * p, q: 1.5, a: 0.003, r: 0.04, v: 0.45 * v }));
        }
        return end;
      },
      [SND.BALLOON](a, c, d, t, p, v) {
        return a.T(c, d, t, { f: 380 * p, f2: 820 * p, gl: 0.45, a: 0.03, h: 0.1, r: 0.4, v: 0.14 * v, vib: [6, 10 * p] });
      },
      // Eigenes Geburtstagsmotiv in C-Dur-Pentatonik (03 §4.5), keine bekannte Melodie
      [SND.SONG](a, c, d, t, p, v) {
        let end = t;
        for (let i = 0; i < LIED.length; i++) {
          const n = LIED[i];
          a.T(c, d, t + n[1], { w: 'triangle', f: n[0] * p, a: 0.01, h: n[2] * 0.5, r: n[2], v: 0.15 * v });
          end = Math.max(end, a.T(c, d, t + n[1], { f: n[0] * 2 * p, a: 0.01, h: 0.02, r: n[2] * 0.6, v: 0.025 * v }));
        }
        return end;
      },
      [SND.BONG](a, c, d, t, p, v) {
        a.T(c, d, t, { f: 300 * p, f2: 280 * p, gl: 0.4, a: 0.003, r: 0.45, v: 0.2 * v });
        return a.T(c, d, t, { f: 760 * p, a: 0.003, r: 0.25, v: 0.05 * v });
      },
      [SND.FLUTTER](a, c, d, t, p, v) {
        return a.N(c, d, t, { ft: 'bandpass', f: 900 * p, q: 0.8, a: 0.02, h: 0.25, r: 0.2, v: 0.4 * v, trem: [12, 0.8] });
      },
    },

    actions,

    on: {
      activated() {
        const al = PS.Packs.api('album');
        if (al && typeof al.registriere === 'function') {
          try { al.registriere({ id: ICON.TORTE, draw: stickerTorte }); } catch (err) { /* weich */ }
        }
      },
      dayStart(e) {
        const S = e.S;
        if (D(S).fest) festEnde(S, true);
        const tag = num(e.day) ? e.day : num(S.day) ? S.day : 0;
        const d = D(S);
        markieren(S, tag);
        const kind = geburtstagHeute(S, tag);
        if (kind && d.zuletzt !== tag) {
          d.zuletzt = tag;
          feiern(S, { kind: kind.id });
        } else if (U.chance(0.12)) {
          // Wunsch „Geburtstag feiern“ (Pack charakter, falls da): erfüllt sich mit dem nächsten Fest
          const ch = PS.Packs.api('charakter');
          const c = S.chars.length ? U.pick(S.chars) : null;
          if (ch && typeof ch.wunsch === 'function' && c) {
            try { ch.wunsch(S, c, { icon: ICON.TORTE, doneOn: 'party:fest' }); } catch (err) { /* weich */ }
          }
        }
      },
      nightStart(e) { festEnde(e.S); },
      charSpawned(e) {
        // Gäste von besuch während eines Fests: Hut auf, Geschenk in die Hand
        const S = e.S, c = e.c, f = c && festAn(S, locOf(c));
        if (!f || e.reason !== 'besuch') return;
        cx(c).hut = true;
        if (!c.item) PS.Sim.give(S, c, IT.GESCHENK, {});
      },
      itemGiven(e) {
        // Geschenk von einer anderen Figur bekommen: gleich auspacken
        if (e.item === IT.GESCHENK && e.to && (e.from || e.by)) PS.Sim.useItem(e.S, e.to);
      },
      itemUsed(e) {
        if (e.item !== IT.GESCHENK || !e.c) return;
        ueberraschung(e.S, { loc: locOf(e.c), x: e.c.x + 4 * (e.c.dir || 1), y: e.c.y - 14 }, e.c);
      },
    },

    tickSlow(S) {
      const d = D(S), t = now(S);
      for (const c of S.chars) {
        if (c.item !== IT.BALLON) continue;
        const dd = c.itemData;
        if (!dd || !num(dd.bis) || t >= dd.bis) ballonLos(S, c);
      }
      const f = d.fest;
      if (!f) return;
      if (t >= f.bis) { festEnde(S); return; }
      // Stopptanz: Musik 3 s, Stopp 2 s, solange jemand tanzt
      const tanzt = num(f._tanz) && f._tanz > t;
      f._phaseT = (num(f._phaseT) ? f._phaseT : 0) + 1;
      if (!tanzt) { f._phase = 1; f._phaseT = 0; }
      else if (f._phase !== 0 && f._phaseT >= 3) { f._phase = 0; f._phaseT = 0; sfx('pop', { at: f.loc, pitch: 0.8 }); }
      else if (f._phase === 0 && f._phaseT >= 2) { f._phase = 1; f._phaseT = 0; sfx(SND.SONG, { at: f.loc, volume: 0.7 }); }
      const stopp = f._phase === 0;
      for (const c of S.chars) {
        const am = locOf(c) === f.loc;
        const e = am ? cx(c) : cxOpt(c);
        if (!e) continue;
        e.hut = am;
        e._stopp = am && stopp;
      }
      if (f.gastT > 0) {
        f.gastT -= 1;
        if (f.gastT <= 0) gaesteKommen(S, f);
      }
    },

    ui: {
      settings: {
        geburtstage: { label: 'Geburtstage im Spiel', type: 'choice', default: 'jahr',
          choices: [['jahr', 'Einmal im Spieljahr (alle 32 Spieltage)'], ['oft', 'Öfter (alle 8 Spieltage)'], ['aus', 'Nur mit der Partykiste']] },
        gaeste: { label: 'Zum Geburtstag kommen Gäste', type: 'toggle', default: true },
        deko: { label: 'Am Geburtstag wird von selbst geschmückt', type: 'toggle', default: true },
      },
      parentMenu: [{
        id: 'party:echt', label: 'Echter Geburtstag: die Kind-Figur feiert jetzt', order: 60,
        run(S) {
          let c = PS.Sim.findChar(S, 'kind');
          if (!c) for (const x of S.chars) if (PS.Life.stage(x) === 'kind') { c = x; break; }
          if (!c) c = S.chars[0] || null;
          if (!c) return 'Keine Figur da.';
          feiern(S, { kind: c.id });
          return 'Das Fest beginnt.';
        },
      }],
    },

    save: { sanitize },

    api: {
      feiern,
      beenden(S) { return festEnde(S); },
      /** aktuelles Fest { loc, kind, bis } oder null (Kopie) */
      fest(S) { const f = D(S).fest; return f ? { loc: f.loc, kind: f.kind, bis: f.bis } : null; },
      istFest(S, loc) { return !!festAn(S, loc == null ? null : loc); },
      /** Tag im Spieljahr (0..31), an dem die Figur Geburtstag hat */
      geburtstag(S, c) { return c ? gbTag(S, c) : null; },
      ueberraschung,
    },
  });

})(globalThis.PS = globalThis.PS || {});
