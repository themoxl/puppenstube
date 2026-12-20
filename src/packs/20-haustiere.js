// Pack „Pfoten & Flossen“ (haustiere, 01 §3 Block 9, Welle 1b).
// Tut: Hundekorb aufstellen → ein Welpe hüpft heraus; Hasenstall → ein Hase wohnt im Garten; Aquarium mit
//   Fischen; Kratzbaum und Wollknäuel für die Katze. Hund antippen: erste Spielstunde Fell und Muster, danach
//   Kunststücke (Sitz, Pfote, Rolle, Männchen). Ball antippen: der Hund apportiert zur nächsten Figur.
//   Zusammenbringen: Hund auf Napf = frisst, in die Hundewanne = Schaum und Schütteln (alle lachen), auf eine
//   Figur = Leine und Gassi (reist mit). Katze auf den Kratzbaum = klettert. Hund wird mit der Zeit hungrig
//   (nur eine Blase mit Napf); Erwachsene füllen den Napf. Kein Knurren, kein Jagen, kein Katzenklo (03 §2.7).
// Bietet: Ereignisse haustiere:kunststueck {S, pet, trick}, haustiere:apportiert {S, pet, c},
//   haustiere:gebadet {S, pet}; API wirf, fuellen, kunststueck, leine, hunde, istHund.
// Nutzt: PS.Pets, PS.Sim (walkTo, busy, attach, detach, puff, sfx, say, Cmd.travel), PS.World (moveObject für Ball
//   und Wollknäuel, Gründe haustiere:flug/rollen/tragen/gebracht; hasTag 'muelltonnen'), PS.Loc, PS.Cal, PS.Env,
//   PS.Wallet (Preise), PS.Feelings, PS.Skills (sport beim Gassi); objectAdded, petDropped, petPetted,
//   travelStart, itemUsed. Optional: wetter (Regen → Hütte, nasses Fell), spielplatz (Gassi in den Park).
// Kein fester Platz im Zuhause (Belegungsplan): alles kommt über die Möbelkiste.
// Kern-Wünsche: keine offenen (attach an Objekte mit seats gilt seit core-v2 auch für Tiere).
// Stand HD (plan/04 §5, H2 Teil 2): Bilder aus art/haustiere.json (Möbel, Item, Symbole, Partikel) und
//   art/tiere.json (Hund, Hase; Fell in KEY_FUR, umgefärbt nach look.color). Alle Typen haben sprite; Bewegtes
//   (Fische, Futter, Blasen, Hund in der Hütte) zeichnet overlay. Ball im Flug bzw. im Maul (_hoch) und das
//   Wollknäuel, das nach links rollt, nutzen spriteOpts (dy bzw. flip im eigenen Rechteck, plan/04 §5.4).
//   Tierarten zeichnen in draw mit Frames (Körper, Muster-Auflage, Wunschblase, Schütteln), weil species.sprite
//   nur einen Frame ohne Auflagen kennt. Jede alte Zeichnung bleibt Rückfall, solange ein Bild fehlt (H3 löscht).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;

  const ID = 'haustiere';
  const T_KORB = ID + ':hundekorb', T_NAPF = ID + ':napf', T_HUETTE = ID + ':hundehuette';
  const T_KRATZ = ID + ':kratzbaum', T_STALL = ID + ':hasenstall', T_AQUA = ID + ':aquarium';
  const T_WANNE = ID + ':hundewanne', T_BALL = ID + ':ball', T_WOLLE = ID + ':wollknaeuel';
  const HUND = ID + ':hund', HASE = ID + ':hase';
  const I_BALL = ID + ':ball';
  const A_NAPF = ID + ':napf_fuellen', A_GASSI = ID + ':gassi', A_LECKERLI = ID + ':leckerli', A_WERFEN = ID + ':ballwerfen';
  const P_KNOCHEN = ID + ':knochen', P_FUTTER = ID + ':futter', P_TROPFEN = ID + ':tropfen';
  const S_WUFF = ID + ':dog_wuff', S_SCHUETTELN = ID + ':dog_shake', S_QUIETSCH = ID + ':pet_squeak_toy';
  const S_MAMPF = ID + ':bunny_munch', S_BLUBB = ID + ':fish_bubble', S_NAPF = ID + ':bowl_clink';
  const EV_TRICK = ID + ':kunststueck', EV_APPORT = ID + ':apportiert', EV_BAD = ID + ':gebadet';

  // Farben (einmal berechnet, nie im Bild)
  const mix = U.mix;
  const KORB = C.red, KORB_L = mix(C.red, C.white, 0.35), KORB_D = mix(C.red, C.ink, 0.3);
  const KISSEN = '#f2c6a0', KISSEN_D = mix('#f2c6a0', C.ink, 0.15), KNOCHEN = C.white;
  const NAPF_L = mix(C.red, C.white, 0.4), FUTTER = '#b8794a', FUTTER_L = mix('#b8794a', C.white, 0.3);
  const HOLZ_D = C.woodDark, HOLZ_L = C.woodLight, TUER = mix(C.woodDark, C.ink, 0.45);
  const SISAL = '#e2c58f', SISAL_D = mix('#e2c58f', C.ink, 0.25), PLUESCH = '#b9a3d6', PLUESCH_L = mix('#b9a3d6', C.white, 0.35);
  const GITTER = C.greyLight, STALL_IN = mix(C.woodDark, C.ink, 0.25), HEU = '#e8cf7a';
  const WASSER = mix(C.glass, C.blue, 0.3), WASSER_L = mix(C.glass, C.white, 0.4), SAND = '#f5dc9b';
  const PFLANZE = C.green, PFLANZE_D = C.grassDark, STERN = C.lightWarm;
  const ZINK = '#b7bfcc', ZINK_L = mix('#b7bfcc', C.white, 0.45), ZINK_D = mix('#b7bfcc', C.ink, 0.3), SCHAUM = '#ffffff', SCHAUM_B = '#cfefff';
  const WOLLE = C.pink, WOLLE_D = mix(C.pink, C.ink, 0.25), LEINE = C.red, TROPFEN = '#88bdf0';
  const FELL = [C.wood, '#f1d9b5', '#4a3d3d', C.white, '#e8b04a', C.grey]; // Hundefell (03 §2.7: schwarz = #4a3d3d)
  const HASENFELL = [C.white, '#c9a27a', C.grey, '#e8d2b6'];
  const FISCHE = [C.orange, C.yellow, C.red, C.teal, C.pink];
  const darkCache = {}, lightCache = {};
  function dunkel(col) { return darkCache[col] || (darkCache[col] = mix(col, C.ink, col === '#4a3d3d' ? 0.15 : 0.32)); }
  function hell(col) { return lightCache[col] || (lightCache[col] = mix(col, C.white, 0.35)); }
  for (const f of FELL.concat(HASENFELL)) { dunkel(f); hell(f); }
  const DACH = [2, 4, 5, 7, 8, 10, 11]; // Hundehütte: halbe Dachbreite je Zeile

  // gespiegelt zeichnen: Rechteck ab dx (Breite w), Pixel bei dx
  function rx(x, dx, w, d) { return d > 0 ? x + dx : x - dx - w; }
  function px(x, dx, d) { return d > 0 ? x + dx : x - dx - 1; }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5): Frame-Namen aus art/*.json, Hilfen für overlay, draw und Render-Haken
  const F_HUND = 'tier.' + HUND + '.', F_HASE = 'tier.' + HASE + '.';
  const F_FISCH = T_AQUA + '.fisch.', F_ROLLT = T_WOLLE + '.rollt', F_VORN = T_WANNE + '.vorn';
  // Schlüsselrampe Fell im Blatt tiere (art-src/haustiere.mjs: rampFrom('#c8a040')), Zielrampe mit denselben Faktoren
  const KEY_FUR = ['#977459', '#b08b4c', '#c8a040', '#d9b970', '#ead4a3'];
  const SHADE = '#5a3f78', LICHT = '#fff4e0';
  const OPT_BILD = { flip: false, anchor: null, pal: null, alpha: null };
  /** Frame zeichnen, wenn er da und geladen ist (sonst false, ohne „fehlt“ zu zählen: dann zeichnet der Rückfall). */
  function bild(name, x, y, flip, anchor, pal) {
    const Sp = PS.Sprites;
    if (!Sp || !Sp.drawable(name)) return false;
    OPT_BILD.flip = !!flip; OPT_BILD.anchor = anchor || null; OPT_BILD.pal = pal || null;
    return Sp.draw(A.g(), name, x, y, OPT_BILD);
  }
  /** Frame eines frameTags zur Zeit t (Sekunden); ohne PS.Sprites der erste Frame. */
  const takt = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t || 0) : tag + '.0');
  // Umfärbe-Schlüssel je Tiergruppe und Fellfarbe (PS.Sprites.recolor, einmal je Farbe)
  const fellPals = new Map();
  function fellPal(group, col) {
    const Sp = PS.Sprites;
    if (!Sp || typeof Sp.recolor !== 'function' || typeof col !== 'string' || !/^#[0-9a-f]{6}$/i.test(col)) return null;
    const k = group + '|' + col;
    let key = fellPals.get(k);
    if (key === undefined) {
      const ziel = [mix(col, SHADE, 0.45), mix(col, SHADE, 0.22), col, mix(col, LICHT, 0.3), mix(col, LICHT, 0.62)];
      const map = {};
      for (let i = 0; i < KEY_FUR.length; i++) map[KEY_FUR[i]] = ziel[i];
      if (fellPals.size >= 48) fellPals.clear();
      key = Sp.recolor(group, map) || null;
      fellPals.set(k, key);
    }
    return key;
  }

  // Kleine Helfer (Logik)
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const isNum = (n) => typeof n === 'number' && isFinite(n);
  const num = (v, a, b, d) => (isNum(v) ? U.clamp(v, a, b) : d);
  const locOf = (e) => (e && e.loc != null ? e.loc : PS.Loc.home);
  const gt = (S) => PS.Sim.gameNow(S); // Spielzeit
  const typ = (o) => PS.R.types[o.type] || null;
  const visible = (S, loc) => PS.Sim.isVisible(S, loc);
  function puff(S, loc, kind, x, y, n, opts) { if (visible(S, loc)) PS.Sim.puff(S, loc, kind, x, y, n, opts); }
  function rect(o) {
    const r = PS.Loc.of(o).objRect(o);
    return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + r.w / 2 };
  }
  const floorY = (e) => PS.Loc.of(e).floorY(e.level);
  const daylight = (S) => PS.Cal.daylight(S);
  const weather = (S) => PS.Env.weather(S);
  const outdoor = (e) => !!PS.Loc.of(e).isOutdoor(e.x, floorY(e) - 4);
  const setting = (key) => !!PS.Settings.get(ID, key);

  function pets(S) { return PS.Pets.list(S) || []; }
  const istHund = (p) => !!p && p.species === HUND;
  const istHase = (p) => !!p && p.species === HASE;
  const istKatze = (p) => !!p && p.species === 'katze';
  const frei = (p) => p.mode !== 'held' && p.mode !== 'fall' && p.mode !== 'carried' && p.mode !== 'travel';
  function hunde(S, loc) {
    const out = [];
    for (const p of pets(S)) if (istHund(p) && (loc == null || locOf(p) === loc)) out.push(p);
    return out;
  }
  function charsAt(S, loc) {
    const out = [];
    for (const c of S.chars) if (locOf(c) === loc && c.mode !== 'held' && c.mode !== 'travel') out.push(c);
    return out;
  }
  function nearestChar(S, e, maxD) {
    let best = null, bd = maxD || 1e9;
    for (const c of S.chars) {
      if (locOf(c) !== locOf(e) || c.level !== e.level || c.mode === 'held' || c.mode === 'fall' || c.mode === 'travel' || c.mode === 'carried') continue;
      const d = Math.abs(c.x - e.x);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }
  function objsOf(S, type, loc) {
    const out = [];
    for (const o of S.objects) if (o.type === type && !o.held && (loc == null || locOf(o) === loc)) out.push(o);
    return out;
  }
  function nearestObj(S, e, type, pred) {
    let best = null, bd = 1e9;
    for (const o of S.objects) {
      if (o.type !== type || o.held || locOf(o) !== locOf(e) || (pred && !pred(o))) continue;
      const t = typ(o);
      const d = Math.abs(o.x + ((t && t.w) || 0) / 2 - e.x) + (o.level === e.level ? 0 : 200);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  // Suchen ohne Abschluss-Funktionen (heiße Pfade: tick, Render-Haken)
  function objById(S, id) {
    const l = S.objects;
    for (let i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }
  function charById(S, id) {
    const l = S.chars;
    for (let i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }
  const mitte = (o) => o.x + Math.round(((typ(o) && typ(o).w) || 10) / 2);
  // Ball und Wollknäuel bewegen (fliegen, rollen, im Maul, vor die Füße) über PS.World.moveObject (K7/K16).
  // objectMoved heißt für andere Packs „hier abgelegt“, und Mülltonnen (Tag 'muelltonnen') schlucken jedes Ding, das
  // darauf liegt. Über den Tonnen deshalb nur x setzen (reine x-Bewegung im selben Ort, vom Kern erlaubt).
  function ueberTonne(S, o, x) {
    const l = S.objects, loc = locOf(o), w = (typ(o) && typ(o).w) || 10;
    for (let i = 0; i < l.length; i++) {
      const t = l[i];
      if (t === o || t.held || t.level !== o.level || locOf(t) !== loc || !PS.World.hasTag(t, 'muelltonnen')) continue;
      const tw = (typ(t) && typ(t).w) || 0;
      if (x + w >= t.x - 6 && x <= t.x + tw + 6) return true;
    }
    return false;
  }
  function schieben(S, o, x, level, grund) {
    const L = PS.Loc.of(o), w = (typ(o) && typ(o).w) || 10;
    const nx = U.clamp(Math.round(x), 0, L.width - w);
    if (level !== o.level || !ueberTonne(S, o, nx)) return PS.World.moveObject(S, o, { level, x: nx, reason: ID + ':' + grund });
    o.x = nx;
    return true;
  }

  // Pack-Daten (S.ext.haustiere): Zähler zum Freuen, sonst nichts Wichtiges
  function daten(S) {
    if (!S.ext) S.ext = {};
    if (!S.ext[ID] || typeof S.ext[ID] !== 'object') S.ext[ID] = sanitize(undefined);
    return S.ext[ID];
  }
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const n = (v) => (isNum(v) ? U.clamp(Math.floor(v), 0, 1e6) : 0);
    return { welpen: n(d.welpen), hasen: n(d.hasen), apportiert: n(d.apportiert), gebadet: n(d.gebadet), kunststuecke: n(d.kunststuecke) };
  }

  // Daten je Tier (pet.ext.haustiere): satt, geboren (Spielzeit), trick, Leine, nass, Stall
  function tier(p) {
    if (!p.ext || typeof p.ext !== 'object') p.ext = {};
    let d = p.ext[ID];
    if (!d || typeof d !== 'object') d = p.ext[ID] = { satt: 80, geboren: 0, trick: 0, leine: null, leineBis: 0, nass: 0, gassi: 0, stall: null };
    return d;
  }
  function tierSaeubern(p) {
    const d = tier(p);
    d.satt = num(d.satt, 10, 100, 80);
    d.geboren = num(d.geboren, -1e9, 1e12, 0);
    d.trick = Math.floor(num(d.trick, 0, 3, 0));
    d.leine = typeof d.leine === 'string' ? d.leine : null;
    d.leineBis = num(d.leineBis, -1e9, 1e12, 0);
    d.nass = d.nass ? 1 : 0;
    d.gassi = num(d.gassi, 0, 60, 0);
    d.stall = typeof d.stall === 'string' ? d.stall : null;
  }
  // Laufzeit je Tier (nie gespeichert): Kunststück, Schütteln, Apportieren, Baden, Fressen, Ohren
  function lauf(p) { return p._ht || (p._ht = { trick: -1, trickBis: 0, schuettelBis: 0, hol: null, bad: null, badBis: 0, essen: null, essenBis: 0, ohrenBis: 0, freudeBis: 0, mampfBis: 0, klettern: 0 }); }

  function freude(S, c, art, staerke) {
    if (!c) return;
    PS.Feelings.cause(S, c, art || 'gluecklich', { staerke: staerke || 2, quelle: ID });
    c.emote = { kind: 'happy', t: 0, dur: 1.1 };
  }
  function herzen(S, e, n) { puff(S, locOf(e), 'heart', e.x, e.y - 12, n || 2, { vy: -16 }); }

  // Welpe aus dem Korb, Hase im Stall (höchstens 4 Tiere, 01 Block 9)
  const MAX_TIERE = 4, MAX_HUNDE = 2;
  function welpe(S, korb, immer) {
    if (korb.state.welpe || (!immer && !setting('welpe'))) return null;
    if (pets(S).length >= MAX_TIERE || hunde(S).length >= MAX_HUNDE) return null;
    const pet = PS.Pets.spawn(S, HUND, { loc: locOf(korb), level: korb.level, x: mitte(korb),
      look: { color: U.pick(FELL), muster: U.randi(0, 3) } });
    if (!pet) return null;
    korb.state.welpe = 1;
    const d = tier(pet);
    d.geboren = gt(S);
    d.satt = 90;
    pet.mode = 'hop';
    pet.vy = -90;
    pet.y = floorY(pet) - 2;
    daten(S).welpen++;
    puff(S, locOf(korb), 'sparkle', mitte(korb), floorY(korb) - 10, 8, { spread: 8 });
    sfx(S_WUFF, { pitch: 1.4, at: pet });
    for (const c of charsAt(S, locOf(korb))) if (Math.abs(c.x - pet.x) < 120) freude(S, c, 'aufgeregt', 2);
    return pet;
  }
  function hase(S, stall) {
    if (stall.state.hase || pets(S).length >= MAX_TIERE) return null;
    const pet = PS.Pets.spawn(S, HASE, { loc: locOf(stall), level: stall.level, x: mitte(stall) + 10,
      look: { color: U.pick(HASENFELL) } });
    if (!pet) return null;
    stall.state.hase = 1;
    tier(pet).stall = stall.id;
    daten(S).hasen++;
    puff(S, locOf(stall), 'sparkle', mitte(stall), floorY(stall) - 8, 6, { spread: 8 });
    sfx('sparkle', { at: pet });
    return pet;
  }
  // Familie gründen (plan/06 §3, familien-editor): Hund oder Hase ziehen mit Korb (und Napf) bzw. Stall ein,
  // in der gewählten Fellfarbe. Freier Platz im Erdgeschoss bzw. im Garten rechts neben dem Haus (der Stall nur
  // draußen, neben den Zimmern des Erdgeschosses).
  // QA start-1: Mit allen Packs ist der Garten lückenlos belegt (und die Haustür bleibt frei). Dann kommt der Stall in
  // die Möbelkiste (einrichten; mit Hase, es kommt also kein zweiter, wenn das Kind ihn aufstellt), und der Hase hoppelt
  // trotzdem im Garten: Wer ein Tier aussucht, bekommt es.
  function freiAb(S, type, x0, frei) {
    const L = PS.Loc.get(PS.Loc.home), t = PS.R.types[type];
    for (let d = 0; d < 400; d++) {
      for (const x of [x0 + d, x0 - d]) {
        if (x >= 0 && x + t.w <= L.width && (!frei || frei(x)) && PS.World.isFree(L.id, 0, x, t.w, S, null, type)) return x;
      }
    }
    return null;
  }
  // draußen = links oder rechts neben den Zimmern des Erdgeschosses (ohne Zimmer: überall)
  function draussen(w) {
    const r = (PS.Loc.get(PS.Loc.home).rooms || []).filter((z) => z.level === 0);
    if (!r.length) return null;
    const x0 = Math.min.apply(null, r.map((z) => z.x0)), x1 = Math.max.apply(null, r.map((z) => z.x1));
    return (x) => x + w <= x0 || x >= x1;
  }
  // Stall ohne Platz in die Möbelkiste (einrichten.wegraeumen); ohne Kiste bleibt es beim Hasen. @returns {boolean}
  function stallInDieKiste(S, x) {
    const ew = PS.Packs.has('einrichten') ? PS.Packs.api('einrichten') : null;
    if (!ew || typeof ew.wegraeumen !== 'function') return false;
    const o = PS.World.addObject(S, { type: T_STALL, loc: PS.Loc.home, level: 0, x, state: { hase: 1 }, reason: ID + ':einzug' });
    if (!o) return false;
    if (PS.Packs.call('einrichten', ew.wegraeumen, S, o) === true) return true;
    PS.World.removeObject(S, o.id);
    return false;
  }
  function einziehen(S, art, opts) {
    const hund = art === 'hund' || art === HUND, type = hund ? T_KORB : T_STALL;
    if (!hund && art !== 'hase' && art !== HASE) return null;
    const x0 = hund ? 240 : 470, x = freiAb(S, type, x0, hund ? null : draussen(PS.R.types[type].w));
    const o = x == null ? null : PS.World.addObject(S, { type, loc: PS.Loc.home, level: 0, x, state: hund ? { welpe: 1 } : { hase: 1 }, reason: ID + ':einzug' });
    if (o) o.state[hund ? 'welpe' : 'hase'] = 0;
    let pet = o ? (hund ? welpe(S, o, true) : hase(S, o)) : null;
    if (!o && !hund && pets(S).length < MAX_TIERE) {   // kein Platz für den Stall: der Hase kommt trotzdem
      const L = PS.Loc.get(PS.Loc.home), wk = L.levels[0].walk, hx = U.clamp(x0, wk[0] + 4, wk[1] - 4);
      pet = PS.Pets.spawn(S, HASE, { loc: L.id, level: 0, x: hx, look: { color: U.pick(HASENFELL) } });
      if (pet) {
        daten(S).hasen++;
        stallInDieKiste(S, hx);
        puff(S, L.id, 'sparkle', pet.x, floorY(pet) - 8, 6, { spread: 8 });
        sfx('sparkle', { at: pet });
      }
    }
    if (!pet) return null;
    const col = opts && typeof opts.color === 'string' && /^#[0-9a-f]{6}$/i.test(opts.color) ? opts.color : null;
    if (pet && col) pet.look.color = col;
    if (pet && hund) {
      const nx = freiAb(S, T_NAPF, o.x + 24);
      if (nx != null) PS.World.addObject(S, { type: T_NAPF, loc: PS.Loc.home, level: 0, x: nx, reason: ID + ':einzug' });
    }
    return pet;
  }
  function neueTiere(S) {
    for (const o of S.objects) {
      if (o.type === T_KORB && !o.state.welpe) welpe(S, o);
      else if (o.type === T_STALL && !o.state.hase) hase(S, o);
    }
  }

  // Hund: Kunststücke, Fell, Fressen, Baden, Leine, Apportieren
  const TRICKS = 4; // 0 Sitz, 1 Pfote, 2 Rolle, 3 Männchen
  function kunststueck(S, pet, nr) {
    const d = tier(pet), h = lauf(pet);
    const t = nr == null ? d.trick : nr;
    h.trick = t;
    h.trickBis = S.time + 1.8;
    if (nr == null) d.trick = (d.trick + 1) % TRICKS;
    daten(S).kunststuecke++;
    sfx(S_WUFF, { pitch: 1.1 + t * 0.05, at: pet });
    puff(S, locOf(pet), 'star', pet.x, pet.y - 14, 2, { vy: -16 });
    PS.emit(EV_TRICK, { S, pet, trick: t });
    return t;
  }
  function fellWechseln(S, pet) {
    const look = pet.look || (pet.look = {});
    let i = FELL.indexOf(look.color);
    i = (i + 1) % FELL.length;
    look.color = FELL[i];
    if (i % 2 === 0) look.muster = ((look.muster | 0) + 1) % 4;
    puff(S, locOf(pet), 'sparkle', pet.x, pet.y - 8, 6, { spread: 7, color: look.color });
    sfx('sparkle', { at: pet });
  }
  function fressen(S, pet, napf) {
    const d = tier(pet), h = lauf(pet);
    if (napf.state.futter < 0.2) napf.state.futter = 1; // kein Scheitern: der Napf füllt sich
    napf.state.futter = Math.max(0, napf.state.futter - 0.5);
    d.satt = 100;
    h.essen = null;
    h.essenBis = S.time + 2.5;
    pet.x = mitte(napf) - (pet.dir >= 0 ? 8 : -8);
    pet.level = napf.level;
    if (frei(pet)) { pet.mode = 'sit'; pet.wait = 2.5; pet.route = []; }
    sfx('eat', { pitch: 1.3, volume: 0.6, at: pet });
    herzen(S, pet, 1);
  }
  function fuellen(S, napf, c) {
    napf.state.futter = 1;
    napf.state.wiggle = 0.6;
    sfx(S_NAPF, { at: napf });
    const r = rect(napf);
    puff(S, locOf(napf), P_FUTTER, r.cx, r.y, 6, { spread: 3, vy: -30, g: 160, life: 0.8, floor: r.y + r.h - 3 });
    for (const p of hunde(S, locOf(napf))) if (tier(p).satt < 90 && frei(p)) lauf(p).essen = napf.id;
    if (c) freude(S, c, 'gluecklich', 1);
  }
  function baden(S, pet, wanne) {
    const h = lauf(pet);
    if (h.badBis > gt(S)) return false;
    h.bad = null;
    h.badBis = gt(S) + 4;
    leineLos(S, pet);
    wanne.state.schaum = 4.5;
    if (!PS.Sim.attach(S, pet, wanne, { seat: 0 })) {
      pet.level = wanne.level;
      pet.x = mitte(wanne);
      pet.y = floorY(wanne);
      if (frei(pet)) { pet.mode = 'sit'; pet.wait = 4; pet.route = []; }
    }
    sfx('splash', { volume: 0.7, at: wanne });
    const r = rect(wanne);
    puff(S, locOf(wanne), 'bubble', r.cx, r.y, 6, { spread: 9, vy: -14 });
    return true;
  }
  function badEnde(S, pet) {
    const h = lauf(pet);
    h.badBis = 0;
    if (pet.mode === 'carried') PS.Sim.detach(S, pet);
    schuetteln(S, pet, true);
    tier(pet).nass = 0;
    daten(S).gebadet++;
    PS.emit(EV_BAD, { S, pet });
  }
  function schuetteln(S, pet, lachen) {
    lauf(pet).schuettelBis = S.time + 1.2;
    sfx(S_SCHUETTELN, { at: pet });
    puff(S, locOf(pet), P_TROPFEN, pet.x, pet.y - 7, 10, { spread: 8, vy: -40, g: 200, life: 0.8, floor: pet.y });
    if (!lachen) return;
    for (const c of charsAt(S, locOf(pet))) {
      if (c.level !== pet.level || Math.abs(c.x - pet.x) > 90) continue;
      freude(S, c, 'gluecklich', 2);
      if (U.chance(0.7)) PS.Sim.say(c, 'happy', 2);
    }
    if (U.chance(0.6)) sfx('giggle', { at: pet });
  }
  function leine(S, pet, c, dauer) {
    if (!pet || !c || !istHund(pet)) return false;
    const d = tier(pet);
    d.leine = c.id;
    d.leineBis = gt(S) + (dauer || 90);
    d.gassi = 0;
    lauf(pet).hol = null;
    if (frei(pet)) { pet.mode = 'sit'; pet.wait = 0.3; }
    sfx(S_WUFF, { pitch: 1.2, at: pet });
    herzen(S, pet, 1);
    freude(S, c, 'gluecklich', 2);
    return true;
  }
  function leineLos(S, pet) {
    const d = tier(pet);
    if (!d.leine) return;
    d.leine = null;
    if (pet.goal && typeof pet.goal === 'object') pet.goal = null;
  }

  // Ball werfen: er fliegt im Bogen weg, danach holt ihn ein Hund (falls einer da ist)
  // Ziel auf dem Weg dieser Ebene, ganz im Ort; prallt am Rand zurück
  function weite(o, dx) {
    const L = PS.Loc.of(o), w = typ(o) ? typ(o).w : 10, lv = L.levels[o.level], b = lv ? lv.walk : [0, L.width];
    const lo = Math.max(0, b[0]), hi = Math.min(L.width - w, b[1] - w);
    const z = o.x + dx < lo || o.x + dx > hi ? o.x - dx : o.x + dx;
    return U.clamp(Math.round(z), lo, hi);
  }
  function wirf(S, ball, dir, von) {
    if (!ball || ball.held) return false;
    ball._flug = { x0: ball.x, x1: weite(ball, (dir >= 0 ? 1 : -1) * U.randi(36, 56)), t: 0, dur: 0.8, h: 18, von: von ? von.id : null };
    ball.state.wiggle = 0;
    sfx(S_QUIETSCH, { pitch: 0.8, at: ball });
    sfx('pop', { pitch: 0.7, at: ball });
    return true;
  }
  function ballGelandet(S, ball) {
    ball._flug = null;
    ball._hoch = 0;
    liegen(S, ball);
    ball.state.wiggle = 0.6;
    sfx('land', { pitch: 1.6, volume: 0.5, at: ball });
    // nächster freier Hund im selben Ort holt ihn
    let best = null, bd = 1e9;
    for (const p of hunde(S, locOf(ball))) {
      const d = tier(p), h = lauf(p);
      if (!frei(p) || p.mode === 'sleep' || d.leine || h.hol || h.badBis > gt(S)) continue;
      const dist = Math.abs(p.x - ball.x) + (p.level === ball.level ? 0 : 300);
      if (dist < bd) { bd = dist; best = p; }
    }
    if (!best) return;
    lauf(best).hol = { ball: ball.id, phase: 0, bis: gt(S) + 40, zu: null };
    best.mode = 'sit';
    best.wait = 0;
    sfx(S_WUFF, { at: best });
  }

  // Apportieren: Schritt im Entscheiden des Hundes (Ziel liefern oder abgeben)
  function apportieren(S, pet, h) {
    const ball = PS.Sim.findObj(S, h.hol.ball);
    if (!ball || ball.held || locOf(ball) !== locOf(pet) || gt(S) > h.hol.bis) { holEnde(S, pet, ball); return null; }
    if (h.hol.phase === 0) {
      if (ball.level === pet.level && Math.abs(mitte(ball) - pet.x) < 7) {
        h.hol.phase = 1;
        sfx(S_QUIETSCH, { at: pet });
        const c = nearestChar(S, pet) || charsAt(S, locOf(pet))[0] || null;
        h.hol.zu = c ? c.id : null;
      } else return { kind: 'goto', level: ball.level, x: mitte(ball) };
    }
    const c = h.hol.zu ? PS.Sim.findChar(S, h.hol.zu) : null;
    if (!c || locOf(c) !== locOf(pet) || c.mode === 'held' || c.mode === 'travel') { holEnde(S, pet, ball); return null; }
    const side = c.x > pet.x ? -10 : 10;
    if (c.level === pet.level && Math.abs(c.x + side - pet.x) < 8) {
      holEnde(S, pet, ball);
      schieben(S, ball, c.x + side * 0.6 - ((typ(ball) && typ(ball).w) || 10) / 2, c.level, 'gebracht');
      liegen(S, ball);
      ball.state.wiggle = 0.8;
      herzen(S, pet, 2);
      sfx(S_WUFF, { pitch: 1.2, at: pet });
      c.dir = pet.x > c.x ? 1 : -1;
      c.needs.fun = Math.min(100, c.needs.fun + 8);
      freude(S, c, 'verspielt', 2);
      daten(S).apportiert++;
      PS.emit(EV_APPORT, { S, pet, c });
      return { kind: 'goto', level: pet.level, x: pet.x };
    }
    return { kind: 'goto', level: c.level, x: c.x + side };
  }
  function holEnde(S, pet, ball) {
    lauf(pet).hol = null;
    if (ball) { ball._hoch = 0; ball._traeger = null; if (!ball.held) liegen(S, ball); }
  }

  // Hund: eigenes Ziel (species.decide), null = Grundverhalten
  function hundZiel(S, pet) {
    const d = tier(pet), h = lauf(pet), loc = locOf(pet);
    if (h.badBis > gt(S)) return { kind: 'goto', level: pet.level, x: pet.x };
    if (h.hol) { const g = apportieren(S, pet, h); if (g) return g; }
    if (d.leine) {
      const c = PS.Sim.findChar(S, d.leine);
      if (c && locOf(c) === loc && gt(S) < d.leineBis && c.mode !== 'held') return { kind: 'follow', id: c.id, dur: 6 };
      leineLos(S, pet);
    }
    if (h.bad) { // eine Figur will ihn baden
      const w = PS.Sim.findObj(S, h.bad);
      if (!w || locOf(w) !== loc || w.held) h.bad = null;
      else if (w.level === pet.level && Math.abs(mitte(w) - pet.x) < 8) { baden(S, pet, w); return { kind: 'goto', level: pet.level, x: pet.x }; }
      else return { kind: 'goto', level: w.level, x: mitte(w) };
    }
    if (h.essen || (d.satt < 55 && setting('hunger'))) {
      const napf = h.essen ? PS.Sim.findObj(S, h.essen) : nearestObj(S, pet, T_NAPF, (o) => o.state.futter > 0.2);
      if (napf && !napf.held && locOf(napf) === loc && napf.state.futter > 0.05) {
        if (napf.level === pet.level && Math.abs(mitte(napf) - pet.x) < 10) { fressen(S, pet, napf); return { kind: 'goto', level: pet.level, x: pet.x }; }
        h.essen = napf.id;
        return { kind: 'goto', level: napf.level, x: mitte(napf) + (pet.x < mitte(napf) ? -8 : 8) };
      }
      h.essen = null;
    }
    if (daylight(S) < 0.35) return { kind: 'sleep' };
    const wt = weather(S);
    if ((wt === 'regen' || wt === 'schnee') && outdoor(pet)) {
      const hut = nearestObj(S, pet, T_HUETTE);
      if (hut) return { kind: 'goto', level: hut.level, x: mitte(hut) };
      return { kind: 'sleep' };
    }
    if (U.chance(0.15)) { // zur Hütte schauen oder neben dem Napf sitzen
      const o = nearestObj(S, pet, U.chance(0.5) ? T_HUETTE : T_NAPF);
      if (o) return { kind: 'goto', level: o.level, x: mitte(o) + U.randi(-14, 14) };
    }
    return null;
  }

  // Tierart Hase: bleibt bei seinem Stall, hoppelt langsam, schläft nachts im Stall
  function haseZiel(S, pet) {
    const d = tier(pet), h = lauf(pet), loc = locOf(pet);
    let stall = d.stall ? PS.Sim.findObj(S, d.stall) : null;
    if (!stall || stall.held || locOf(stall) !== loc) { stall = nearestObj(S, pet, T_STALL); d.stall = stall ? stall.id : null; }
    if (stall && stall.state.moehre > 0) {
      if (stall.level === pet.level && Math.abs(mitte(stall) + 12 - pet.x) < 6) {
        stall.state.moehre = 0;
        h.mampfBis = S.time + 2.5;
        sfx(S_MAMPF, { at: pet });
        herzen(S, pet, 1);
        return { kind: 'goto', level: pet.level, x: pet.x };
      }
      return { kind: 'goto', level: stall.level, x: mitte(stall) + 12 };
    }
    if (daylight(S) < 0.35) return { kind: 'sleep' };
    if (U.chance(0.3)) { h.mampfBis = S.time + 1.5; return { kind: 'goto', level: pet.level, x: pet.x }; }
    const L = PS.Loc.of(pet), w = L.levels[pet.level].walk;
    const mid = stall ? mitte(stall) : pet.x;
    return { kind: 'goto', level: stall ? stall.level : pet.level, x: U.clamp(mid + U.randi(-46, 46), w[0] + 4, w[1] - 4) };
  }

  // Zeichnen: Hund (14×11, seitlich), Hase (10×9 + Ohren). (x, y) = Mitte unten. Ohne Zufall.
  function hundKopf(x, hy, d, col, dk, lt, zunge) {
    // x = Ansatz des Kopfes (in Blickrichtung), hy = Oberkante
    R(rx(x, 0, 5, d), hy, 5, 1, C.ink);
    R(rx(x, 0, 7, d), hy + 1, 7, 4, C.ink);
    R(rx(x, 1, 3, d), hy + 1, 3, 1, col);
    R(rx(x, 1, 5, d), hy + 2, 5, 2, col);
    P(px(x, 5, d), hy + 2, lt);
    P(px(x, 6, d), hy + 1, C.ink);
    P(px(x, 3, d), hy + 2, C.ink);
    R(rx(x, 1, 2, d), hy + 1, 2, 3, dk);
    if (zunge) P(px(x, 5, d), hy + 5, C.cheek);
  }
  function hundMuster(x, y, d, m, dk) {
    if (m === 1) { R(rx(x, -3, 2, d), y, 2, 2, dk); P(px(x, 1, d), y + 1, dk); }
    else if (m === 2) R(rx(x, -2, 5, d), y + 3, 5, 1, C.white);
    else if (m === 3) R(rx(x, -4, 6, d), y, 6, 1, dk);
  }
  function blase(x, y) { // Wunsch: Blase mit Napf (03 §2.7)
    box(x, y, 9, 7, C.white);
    R(x + 2, y + 4, 5, 2, C.red);
    R(x + 3, y + 3, 3, 1, FUTTER);
    P(x + 1, y + 8, C.white);
  }
  // HD: Frame des Hundes (tier.haustiere:hund.<zustand>[.<n>]) und die Art der Muster-Auflage dazu (musterK)
  let musterK = null;
  function hundFrame(S, pet) {
    const h = pet._ht, t = S.time, a = pet.anim || 0;
    musterK = 'steht';
    if (pet.mode === 'sleep') { musterK = 'schlaf'; return F_HUND + 'schlaf'; }
    const trick = h && h.trickBis > t ? h.trick : -1;
    if (trick === 2) { musterK = null; return takt(F_HUND + 'rolle', a); }            // Rolle zeigt kein Muster
    if (trick === 3) { musterK = 'maennchen'; return takt(F_HUND + 'maennchen', a); }
    if (trick === 0 || trick === 1) { musterK = 'sitz'; return takt(F_HUND + (trick ? 'pfote' : 'sitz'), a); }
    if (h && h.essenBis > t) return takt(F_HUND + 'frisst', a);
    if (pet.mode === 'held' || pet.mode === 'fall') return takt(F_HUND + 'gehalten', a);
    if (pet.mode === 'walk' || pet.mode === 'follow') return takt(F_HUND + 'lauf', a);
    return takt(F_HUND + (h && (h.freudeBis > t || h.hol) ? 'froh' : 'steht'), a);
  }
  // Fellfarbe des ersten Hundes mit eigener Farbe (Hund in der Hütte)
  function hundFarbe(S) {
    const list = PS.Pets.list(S);
    for (let i = 0; i < list.length; i++) if (list[i].species === HUND && list[i].look && list[i].look.color) return list[i].look.color;
    return FELL[0];
  }
  function drawHund(S, pet) {
    const d0 = pet.dir >= 0 ? 1 : -1, h = pet._ht, look = pet.look || {};
    const col = look.color || FELL[0], m = look.muster | 0;
    let x = Math.round(pet.x);
    const y = Math.round(pet.y), anim = pet.anim || 0, t = S.time;
    if (h && h.schuettelBis > t) x += Math.floor(t * 12) % 2 ? 1 : -1;
    const ext = pet.ext && pet.ext[ID];
    // HD: Körper (Pivot = Fußpunkt, gespiegelt für dir < 0), Muster-Auflage, Wunschblase
    const pal = fellPal('tier.' + HUND, col);
    if (bild(hundFrame(S, pet), x, y, d0 < 0, null, pal)) {
      if (m >= 1 && m <= 3 && musterK) bild(F_HUND + 'muster' + m + '.' + musterK, x, y, d0 < 0, null, pal);
      if (ext && ext.satt < 30 && pet.mode !== 'held' && pet.mode !== 'fall' && !bild(F_HUND + 'blase', x + 2, y - 17, false, 'unten')) blase(x + 2, y - 26);
      return;
    }
    const dk = dunkel(col), lt = hell(col);
    const d = d0;
    const froh = !!(h && (h.freudeBis > t || h.hol));
    if (pet.mode === 'sleep') {
      R(x - 7, y - 5, 14, 5, C.ink); R(x - 6, y - 4, 12, 4, col);
      hundMuster(x, y - 4, d, m, dk);
      R(rx(x, 2, 5, d), y - 7, 5, 4, C.ink); R(rx(x, 3, 3, d), y - 6, 3, 2, col);
      R(rx(x, 4, 2, d), y - 5, 2, 1, C.ink);
      R(rx(x, 2, 2, d), y - 6, 2, 2, dk);
      R(rx(x, -7, 3, d), y - 2, 3, 1, dk);
      return;
    }
    const trick = h && h.trickBis > t ? h.trick : -1;
    const eat = !!(h && h.essenBis > t);
    const wag = Math.floor(anim * (froh ? 14 : 8)) % 2;
    if (trick === 2) { // Rolle: auf dem Rücken, Beine zappeln
      const ph = Math.floor(anim * 4) % 2;
      R(x - 6, y - 5, 12, 5, C.ink); R(x - 5, y - 4, 10, 3, col); R(x - 4, y - 2, 8, 1, C.white);
      R(x - 4, y - 7 + ph, 1, 2, dk); R(x - 2, y - 7, 1, 2, dk); R(x + 1, y - 7, 1, 2, dk); R(x + 3, y - 7 + ph, 1, 2, dk);
      R(rx(x, 5, 4, d), y - 5, 4, 4, C.ink); R(rx(x, 6, 2, d), y - 4, 2, 2, col); P(px(x, 6, d), y - 4, C.ink);
      P(px(x, 7, d), y - 2, C.cheek);
      return;
    }
    if (trick === 3) { // Männchen: auf den Hinterbeinen
      R(rx(x, -1, 1, d), y - 3, 1, 3, dk); R(rx(x, 1, 1, d), y - 3, 1, 3, dk);
      R(rx(x, -2, 5, d), y - 12, 5, 10, C.ink); R(rx(x, -1, 3, d), y - 11, 3, 8, col);
      R(rx(x, 0, 2, d), y - 8, 2, 3, m === 2 ? C.white : lt);
      P(px(x, 3, d), y - 10, dk); P(px(x, 3, d), y - 8, dk);
      R(rx(x, -2, 1, d), y - 4, 1, 2, dk);
      hundKopf(rx(x, -1, 0, d) + (d > 0 ? 0 : 0), y - 17, d, col, dk, lt, true);
      return;
    }
    const sitzt = trick === 0 || trick === 1;
    const held = pet.mode === 'held' || pet.mode === 'fall';
    const walk = pet.mode === 'walk' || pet.mode === 'follow';
    const ph = walk ? Math.floor(anim * 8) % 2 : 0;
    if (sitzt) {
      R(rx(x, -5, 4, d), y - 2, 4, 2, dk);
      R(rx(x, 2, 1, d), y - 4, 1, 4, dk);
      if (trick === 1) R(rx(x, 3, 3, d), y - 6, 3, 1, dk); else R(rx(x, 4, 1, d), y - 4, 1, 4, dk);
    } else {
      const lh = held ? 4 : 3;
      R(rx(x, -5, 1, d), y - 3, 1, lh - ph, dk); R(rx(x, -3, 1, d), y - 3, 1, lh - (1 - ph) * (walk ? 1 : 0), dk);
      R(rx(x, 2, 1, d), y - 3, 1, lh - (1 - ph) * (walk ? 1 : 0), dk); R(rx(x, 4, 1, d), y - 3, 1, lh - ph, dk);
    }
    const by = sitzt ? y - 10 : y - 9;
    R(rx(x, -6, 11, d), by, 11, sitzt ? 7 : 6, C.ink);
    R(rx(x, -5, 9, d), by + 1, 9, sitzt ? 5 : 4, col);
    hundMuster(x, by + 1, d, m, dk);
    P(px(x, 2, d), by + 1, C.red); P(px(x, 2, d), by + 2, C.red);
    R(rx(x, -7, 1, d), by - 2 + wag, 1, 3, dk);
    P(px(x, -8, d), by - 3 + wag, dk);
    const hy = eat ? by + 2 : sitzt ? by - 5 : by - 4;
    hundKopf(eat ? rx(x, 4, 0, d) : rx(x, 2, 0, d), hy, d, col, dk, lt, froh || trick >= 0);
    if (ext && ext.satt < 30 && !held) blase(x + 2, y - 26);
  }
  // HD: Frame des Hasen (tier.haustiere:hase.<zustand>[.<n>]); der Hopser steckt im Frame hoppel.1
  function haseFrame(S, pet) {
    const h = pet._ht, t = S.time;
    if (pet.mode === 'sleep') return F_HASE + 'schlaf';
    const ohren = !!(h && h.ohrenBis > t);
    if (h && h.mampfBis > t) return takt(F_HASE + (ohren ? 'mampf-ohren' : 'mampf'), t);
    if (pet.mode === 'walk' || pet.mode === 'follow') return takt(F_HASE + 'hoppel', pet.anim || 0);
    return F_HASE + (ohren ? 'ohren' : 'sitzt');
  }
  function drawHase(S, pet) {
    const d = pet.dir >= 0 ? 1 : -1, h = pet._ht, look = pet.look || {};
    const col = look.color || HASENFELL[0];
    if (bild(haseFrame(S, pet), Math.round(pet.x), Math.round(pet.y), d < 0, null, fellPal('tier.' + HASE, col))) return;
    const dk = dunkel(col), lt = hell(col);
    const x = Math.round(pet.x), anim = pet.anim || 0, t = S.time;
    const walk = pet.mode === 'walk' || pet.mode === 'follow';
    const y = Math.round(pet.y) - (walk && Math.floor(anim / 0.3) % 2 ? 2 : 0);
    if (pet.mode === 'sleep') {
      R(x - 5, y - 5, 10, 5, C.ink); R(x - 4, y - 4, 8, 4, col);
      R(rx(x, -1, 4, d), y - 6, 4, 1, col); R(rx(x, 2, 2, d), y - 3, 2, 1, C.ink);
      R(rx(x, -6, 2, d), y - 4, 2, 2, C.white);
      return;
    }
    const ohr = h && h.ohrenBis > t ? 5 : 3;
    R(rx(x, -5, 8, d), y - 6, 8, 6, C.ink);
    R(rx(x, -4, 6, d), y - 5, 6, 4, col);
    R(rx(x, -3, 4, d), y - 2, 4, 1, lt);
    R(rx(x, -6, 2, d), y - 5, 2, 2, C.white);
    R(rx(x, 1, 5, d), y - 8, 5, 5, C.ink);
    R(rx(x, 2, 3, d), y - 7, 3, 3, col);
    R(rx(x, 2, 1, d), y - 8 - ohr, 1, ohr, col);
    R(rx(x, 3, 1, d), y - 7 - ohr, 1, ohr - 1, dk);
    P(px(x, 2, d), y - 7 - ohr, C.cheek);
    P(px(x, 4, d), y - 7, C.ink);
    const mampf = !!(h && h.mampfBis > t);
    P(px(x, 5, d), y - 6, mampf && Math.floor(t * 6) % 2 ? col : C.cheek);
    if (mampf) { R(rx(x, 6, 3, d), y - 5, 3, 1, C.orange); P(px(x, 9, d), y - 6, C.green); }
    R(rx(x, -4, 3, d), y - 1, 3, 1, dk);
    P(px(x, 2, d), y - 1, dk);
  }

  // Möbel zeichnen (Signatur draw(x, y, w, h, s, S, o, night))
  function drawKorb(x, y, w, h, s) {
    box(x + 2, y, w - 4, 5, KORB);
    R(x + 3, y + 1, w - 6, 1, KORB_L);
    box(x, y + 3, w, h - 3, KORB);
    R(x + 1, y + 4, w - 2, 1, KORB_L);
    R(x + 2, y + 5, w - 4, 2, KISSEN);
    R(x + 2, y + 6, w - 4, 1, KISSEN_D);
    R(x + 4, y + 5, 3, 1, KNOCHEN); P(x + 3, y + 5, KNOCHEN); P(x + 7, y + 5, KNOCHEN);
    R(x + 11, y + 5, 3, 1, KNOCHEN); P(x + 10, y + 5, KNOCHEN); P(x + 14, y + 5, KNOCHEN);
    R(x + 1, y + h - 2, w - 2, 1, KORB_D);
  }
  function drawNapf(x, y, w, h, s) {
    const f = s.futter || 0;
    if (f > 0.05) {
      R(x + 2, y + 3, 6, 2, FUTTER);
      if (f > 0.5) { R(x + 3, y + 2, 4, 1, FUTTER); P(x + 4, y + 2, FUTTER_L); }
      P(x + 3, y + 3, FUTTER_L); P(x + 6, y + 4, FUTTER_L);
    }
    box(x, y + 4, w, h - 4, C.red);
    R(x + 1, y + 5, w - 2, 1, NAPF_L);
    R(x + 1, y + 8, w - 2, 1, KORB_D);
    P(x + 4, y + 6, C.white); P(x + 5, y + 6, C.white);
  }
  function drawHuette(x, y, w, h, s, S, o) {
    const cx = x + 11;
    for (let i = 0; i < DACH.length; i++) {
      const hw = DACH[i];
      R(cx - hw, y + i, hw * 2, 1, i === 0 ? C.roofLight : C.roof);
      P(cx - hw, y + i, C.ink); P(cx + hw - 1, y + i, C.ink);
    }
    R(cx - 11, y + 7, 22, 1, C.roofDark);
    box(x + 1, y + 8, w - 2, h - 8, C.wood);
    R(x + 2, y + 9, w - 4, 1, HOLZ_L);
    R(x + 2, y + 13, w - 4, 1, HOLZ_D); R(x + 2, y + 17, w - 4, 1, HOLZ_D);
    R(x + 7, y + 12, 8, h - 13, TUER);
    R(x + 8, y + 11, 6, 1, TUER);
    R(x + 9, y + 9, 4, 1, KNOCHEN); // Knochen-Schild statt Namen
    if (s.open > 0) { // der Hund schaut heraus
      let col = FELL[0];
      const list = PS.Pets.list(S);
      for (let i = 0; i < list.length; i++) if (list[i].species === HUND && list[i].look && list[i].look.color) { col = list[i].look.color; break; }
      const dk = dunkel(col);
      R(x + 8, y + 13, 6, 5, C.ink); R(x + 9, y + 14, 4, 3, col);
      R(x + 8, y + 13, 1, 3, dk); R(x + 13, y + 13, 1, 3, dk);
      P(x + 10, y + 14, C.ink); P(x + 12, y + 14, C.ink); P(x + 11, y + 16, C.ink);
    }
  }
  function drawKratz(x, y, w, h, s, S) {
    R(x + 2, y + 18, 3, 15, SISAL); R(x + 9, y + 18, 3, 15, SISAL); R(x + 6, y + 6, 3, 10, SISAL);
    for (let j = 20; j < 33; j += 3) { R(x + 2, y + j, 3, 1, SISAL_D); R(x + 9, y + j, 3, 1, SISAL_D); }
    for (let j = 8; j < 16; j += 3) R(x + 6, y + j, 3, 1, SISAL_D);
    box(x, y + 33, w, 3, PLUESCH);
    box(x, y + 15, w, 3, PLUESCH); R(x + 1, y + 16, w - 2, 1, PLUESCH_L);
    box(x + 2, y + 3, w - 2, 3, PLUESCH); R(x + 3, y + 4, w - 4, 1, PLUESCH_L);
    // Kugel am Faden: baumelt nach dem Antippen
    const sw = s.wiggle > 0 ? Math.round(Math.sin(S.time * 8) * 2 * Math.min(1, s.wiggle)) : 0;
    R(x + 3 + (sw > 0 ? 1 : 0), y + 6, 1, 3, C.greyDark);
    R(x + 2 + sw, y + 9, 3, 3, C.red); P(x + 2 + sw, y + 9, KORB_L);
  }
  function drawStall(x, y, w, h, s, S) {
    box(x - 1, y, w + 2, 3, C.roof);
    R(x, y + 1, w, 1, C.roofLight);
    box(x, y + 3, w, 11, C.wood);
    R(x + 1, y + 4, 9, 1, HOLZ_L);
    R(x + 3, y + 6, 5, 7, HOLZ_D); P(x + 7, y + 9, KNOCHEN);
    R(x + 11, y + 4, 14, 9, STALL_IN);
    R(x + 11, y + 11, 14, 2, HEU);
    // Hase im Stall: nur die Ohren, die beim Antippen hochgehen
    const ohr = s.open > 0 ? 4 : 2;
    R(x + 16, y + 11 - ohr, 1, ohr, C.white); R(x + 18, y + 11 - ohr, 1, ohr, C.white);
    if (s.moehre > 0) { R(x + 20, y + 10, 4, 1, C.orange); P(x + 24, y + 9, C.green); }
    for (let i = x + 12; i < x + 25; i += 3) R(i, y + 4, 1, 9, GITTER);
    R(x + 1, y + 14, 2, 2, HOLZ_D); R(x + w - 3, y + 14, 2, 2, HOLZ_D);
  }
  function drawAqua(x, y, w, h, s, S, o, night) {
    box(x, y + 12, w, 4, C.wood); R(x + 1, y + 13, w - 2, 1, HOLZ_L);
    box(x, y, w, 12, night ? C.glassNight : WASSER);
    R(x + 1, y + 1, w - 2, 1, night ? C.glassNight : WASSER_L);
    R(x + 1, y + 10, w - 2, 1, SAND);
    if (night) { P(x + 5, y + 3, STERN); P(x + 15, y + 5, STERN); P(x + 10, y + 2, STERN); }
    const t = S.time, sw = Math.floor(t * 1.2) % 2;
    R(x + 3, y + 5, 1, 5, PFLANZE); P(x + 3 + sw, y + 4, PFLANZE);
    R(x + 5, y + 7, 1, 3, PFLANZE_D); R(x + 18, y + 6, 1, 4, PFLANZE); P(x + 18 - sw, y + 5, PFLANZE);
    // Fische (5×3) auf Sinusbögen; beim Füttern nach oben
    const n = U.clamp(s.fische | 0, 1, 4), hoch = s.futter > 0;
    for (let i = 0; i < n; i++) {
      const ph = t * (0.7 + i * 0.13) + i * 2.1;
      const fxp = x + 3 + Math.round((Math.sin(ph) * 0.5 + 0.5) * 13);
      const fy = hoch ? y + 2 + (i % 2) : y + 3 + i * 2;
      const dir = Math.cos(ph) >= 0 ? 1 : -1, fc = FISCHE[i % FISCHE.length];
      R(fxp, fy, 3, 2, fc);
      P(dir > 0 ? fxp - 1 : fxp + 3, fy, fc); P(dir > 0 ? fxp - 1 : fxp + 3, fy + 1, fc);
      P(dir > 0 ? fxp + 2 : fxp, fy, C.ink);
    }
    for (let k = 0; k < 2; k++) P(x + 15 + k * 2, y + 9 - Math.floor((t * 5 + k * 4) % 7), C.white);
    if (s.futter > 0) { P(x + 8, y + 2, FUTTER); P(x + 12, y + 3, FUTTER); }
    R(x + w - 2, y + 2, 1, 3, C.white);
  }
  function schaum(x, y, t) {
    const b = Math.floor(t * 2) % 2;
    R(x + 2, y + b, 5, 3, SCHAUM); R(x + 7, y - 1, 6, 4, SCHAUM); R(x + 13, y + 1 - b, 5, 3, SCHAUM);
    P(x + 3, y + 1 + b, SCHAUM_B); P(x + 9, y, SCHAUM_B); P(x + 15, y + 2 - b, SCHAUM_B);
  }
  function drawWanne(x, y, w, h, s, S) {
    box(x, y + 2, w, h - 2, ZINK);
    R(x + 1, y + 3, w - 2, 2, WASSER_L);
    R(x + 1, y + 5, w - 2, 1, ZINK_L);
    R(x + 5, y + 6, 1, 3, ZINK_D); R(x + 14, y + 6, 1, 3, ZINK_D);
    P(x - 1, y + 3, ZINK_D); P(x + w, y + 3, ZINK_D);
    if (s.schaum > 0) schaum(x, y, S.time);
  }
  function ballBild(x, y) {
    R(x + 2, y, 4, 1, C.ink); R(x + 1, y + 1, 6, 1, C.ink); R(x, y + 2, 8, 4, C.ink); R(x + 1, y + 6, 6, 1, C.ink); R(x + 2, y + 7, 4, 1, C.ink);
    R(x + 2, y + 1, 2, 1, C.red); R(x + 1, y + 2, 3, 4, C.red); R(x + 2, y + 6, 2, 1, C.red);
    R(x + 4, y + 1, 2, 1, C.white); R(x + 4, y + 2, 3, 4, C.white); R(x + 4, y + 6, 2, 1, C.white);
    P(x + 2, y + 2, KORB_L);
  }
  // Rückfall ohne Bild (das HD-Bild zeichnet der Kern über sprite/spriteOpts)
  function drawBall(x, y, w, h, s, S, o) {
    const hoch = (o && !o.held && o._hoch) || 0;
    ballBild(x + 1, y + 2 - hoch);
  }
  function drawWolle(x, y, w, h, s, S, o) {
    const rollt = (o && o._roll) || 0;
    if (rollt > 0) R(o._rollDir > 0 ? x - 6 : x + w, y + h - 1, 6, 1, WOLLE);
    R(x + 2, y + 2, 6, 1, C.ink); R(x + 1, y + 3, 8, 6, C.ink); R(x + 2, y + 9, 6, 1, C.ink);
    R(x + 2, y + 3, 6, 6, WOLLE);
    const ph = rollt > 0 ? Math.floor(S.time * 6) % 2 : 0;
    R(x + 2, y + 4 + ph, 6, 1, WOLLE_D); R(x + 3, y + 6 + ph, 5, 1, WOLLE_D); P(x + 3, y + 3, C.white);
    R(x + 8, y + 8, 2, 1, WOLLE);
  }

  // HD (plan/04 §5.4): sprite(o, S, night) → Frame-Name je Typ, overlay für Bewegtes (Halbpixel/Frames)
  // Napf: Füllstand in 3 Stufen wie drawNapf (≤ 0,05 leer, ≤ 0,5 halb, sonst voll)
  function spriteNapf(o) {
    const f = (o.state && o.state.futter) || 0;
    return T_NAPF + (f > 0.5 ? '.voll' : f > 0.05 ? '.halb' : '.leer');
  }
  // Kratzbaum: Kugel schwingt nach dem Antippen (frameTag, 8 × 100 ms ≈ sin(t·8))
  function spriteKratz(o, S) {
    return o.state && o.state.wiggle > 0 ? takt(T_KRATZ + '.wackeln', S.time) : T_KRATZ;
  }
  // Hasenstall: Ohren hoch (open), Möhre (moehre); Dach 1 px Überstand über den Anker-Slice
  function spriteStall(o) {
    const s = o.state || {};
    return T_STALL + (s.open > 0 ? '.offen' : '') + (s.moehre > 0 ? '.moehre' : '');
  }
  // Aquarium: Pflanzen wiegen (Tag) bzw. Nachtwasser mit Leuchtpünktchen; Fische und Blasen im overlay
  function spriteAqua(o, S, night) {
    return takt(T_AQUA + (night ? '.nacht' : '.tag'), S.time);
  }
  function overlayAqua(x, y, w, h, s, S) {
    const t = S.time, R2 = A.R2;
    const n = U.clamp(s.fische | 0, 1, 4), hoch = s.futter > 0;
    for (let i = 0; i < n; i++) {
      const ph = t * (0.7 + i * 0.13) + i * 2.1;
      const fxp = x + 3 + Math.round((Math.sin(ph) * 0.5 + 0.5) * 13);
      const fy = hoch ? y + 2 + (i % 2) : y + 3 + i * 2;
      // Frame nach rechts, Pivot = Körper vorn links (fxp, fy); nach links gespiegelt, Schwanz bei fxp + 3
      if (Math.cos(ph) >= 0) bild(F_FISCH + (i % FISCHE.length), fxp, fy);
      else bild(F_FISCH + (i % FISCHE.length), fxp + 3, fy, true);
    }
    for (let k = 0; k < 2; k++) R2(x + 15 + k * 2, y + 9 - Math.floor((t * 5 + k * 4) % 7), 1, 1, C.white);
    if (hoch) { R2(x + 8, y + 2, 1, 1, FUTTER); R2(x + 12, y + 3, 1, 1, FUTTER); }
  }
  // Hundehütte: s.open > 0 → der Hund (umgefärbt) schaut aus der Tür, Auflage gleich groß wie die Hütte
  function overlayHuette(x, y, w, h, s, S) {
    if (!(s.open > 0)) return;
    const col = hundFarbe(S);
    if (bild(F_HUND + 'huette', x, y + h, false, 'unten', fellPal('tier.' + HUND, col))) return;
    const dk = dunkel(col);
    R(x + 8, y + 13, 6, 5, C.ink); R(x + 9, y + 14, 4, 3, col);
    R(x + 8, y + 13, 1, 3, dk); R(x + 13, y + 13, 1, 3, dk);
    P(x + 10, y + 14, C.ink); P(x + 12, y + 14, C.ink); P(x + 11, y + 16, C.ink);
  }
  // Hundewanne: Schaumberge (frameTag, 2 × 500 ms); Griffe 1 px außen über den Anker-Slice
  function spriteWanne(o, S) {
    return o.state && o.state.schaum > 0 ? takt(T_WANNE + '.schaum', S.time) : T_WANNE;
  }
  // Ball: im Flug bzw. im Maul (_hoch) um _hoch höher (spriteOpts.dy, versetzt im Kern auch das Wackeln mit)
  const SO_BALL = { dy: 0 }, SO_WOLLE = { flip: true };
  function optsBall(o) {
    const hoch = !o.held && isNum(o._hoch) ? o._hoch : 0;
    if (!hoch) return null;
    SO_BALL.dy = -hoch;
    return SO_BALL;
  }
  // Wollknäuel: rollt (Streifen wandern, Faden hinten, Anker-Slice); nach links gespiegelt (spriteOpts.flip: der
  //   Kern spiegelt um den Anker bei x + w, das Knäuel bleibt im Rechteck, der Faden wechselt die Seite)
  function spriteWolle(o, S) {
    return o._roll > 0 ? takt(F_ROLLT, S.time) : T_WOLLE;
  }
  function optsWolle(o) {
    return o._roll > 0 && o._rollDir < 0 ? SO_WOLLE : null;
  }

  // Antippen (ohne Figur)
  function tapKorb(S, o, r) {
    o.state.wiggle = 0.8;
    sfx(S_QUIETSCH, { at: o });
    puff(S, locOf(o), P_KNOCHEN, r.cx, r.y + 2, 1, { vx: 0, vy: -70, g: 260, life: 1.2, floor: r.y + r.h - 3 });
    if (!o.state.welpe) welpe(S, o);
  }
  function tapNapf(S, o) {
    o.state.wiggle = 1;
    sfx(S_NAPF, { at: o });
    for (const p of hunde(S, locOf(o))) { // der Hund hört es und kommt gelaufen
      if (!frei(p) || tier(p).leine) continue;
      if (o.state.futter > 0.2) lauf(p).essen = o.id;
      p.dir = mitte(o) > p.x ? 1 : -1;
      if (p.mode === 'sleep' || p.mode === 'sit') { p.mode = 'sit'; p.wait = 0; }
    }
  }
  function tapHuette(S, o) {
    o.state.open = 1.6;
    sfx(S_WUFF, { pitch: 1.15, volume: 0.8, at: o });
  }
  function tapKratz(S, o) {
    o.state.wiggle = 1.6;
    sfx('pop', { pitch: 1.3, volume: 0.6, at: o });
    katzeLocken(S, o, false);
  }
  function tapStall(S, o) {
    o.state.open = 1.6;
    sfx('tap', { pitch: 1.2, at: o });
    for (const p of pets(S)) if (istHase(p) && locOf(p) === locOf(o)) { lauf(p).ohrenBis = S.time + 1.6; p.dir = mitte(o) > p.x ? 1 : -1; }
  }
  function tapAqua(S, o, r) {
    o.state.futter = 2;
    sfx(S_BLUBB, { at: o });
    puff(S, locOf(o), P_FUTTER, r.cx, r.y + 1, 5, { spread: 6, vy: 4, g: 8, life: 1.6, floor: r.y + 10 });
    puff(S, locOf(o), 'bubble', r.cx + 4, r.y + 8, 3, { spread: 4, vy: -10, life: 0.9 });
  }
  function tapWanne(S, o, r) {
    o.state.schaum = Math.max(o.state.schaum || 0, 2.5);
    sfx('bubbles', { volume: 0.7, at: o });
    puff(S, locOf(o), 'bubble', r.cx, r.y + 2, 5, { spread: 8, vy: -14 });
  }
  function tapBall(S, o) {
    if (o._flug) return;
    wirf(S, o, (o.state.t | 0) % 2 ? 1 : -1, null);
  }
  function tapWolle(S, o) {
    rollen(S, o, (o.state.t | 0) % 2 ? 1 : -1);
  }
  function rollen(S, o, dir) {
    o._rollZiel = weite(o, dir * 22);
    o._roll = 1.2;
    o._rollDir = o._rollZiel >= o.x ? 1 : -1;
    sfx('pop', { pitch: 0.6, volume: 0.5, at: o });
    katzeLocken(S, o, true);
  }
  // Katze in der Nähe springt fröhlich hinterher (kein Jagen: nur ein Hopser mit Herz)
  function katzeLocken(S, o, hinterher) {
    for (const k of pets(S)) {
      if (!istKatze(k) || locOf(k) !== locOf(o) || k.level !== o.level || !frei(k) || k.mode === 'sleep') continue;
      if (Math.abs(k.x - mitte(o)) > 90) continue;
      k.dir = (hinterher ? (o._rollZiel || o.x) : mitte(o)) > k.x ? 1 : -1;
      k.mode = 'hop';
      k.route = [];
      k.vy = -80;
      herzen(S, k, 1);
    }
  }
  // Katze klettert auf den Kratzbaum (Sitzplatz oben, 02 §4.10 attach an Objekte)
  function klettern(S, katze, baum) {
    if (!katze || !baum || !istKatze(katze)) return false;
    lauf(katze).klettern = gt(S) + 8;
    baum.state.wiggle = 1;
    if (!PS.Sim.attach(S, katze, baum, { seat: 0 })) {
      katze.level = baum.level;
      katze.x = mitte(baum);
      katze.mode = 'hop';
      katze.vy = -150;
    }
    sfx('meow', { pitch: 1.2, at: katze });
    herzen(S, katze, 2);
    return true;
  }

  // Ball und Wollknäuel bewegen sich (type.tick je Objekt; ohne Zuteilung)
  function tickBall(S, o, dt) {
    const f = o._flug;
    if (!f) return;
    if (o.held) { o._flug = null; o._hoch = 0; return; }
    f.t += dt;
    const p = Math.min(1, f.t / f.dur);
    schieben(S, o, f.x0 + (f.x1 - f.x0) * p, o.level, 'flug');
    o._hoch = Math.round(Math.sin(p * Math.PI) * f.h);
    if (p >= 1) ballGelandet(S, o);
  }
  function tickWolle(S, o, dt) {
    if (!(o._roll > 0)) return;
    if (o.held) { o._roll = 0; return; }
    o._roll -= dt;
    const vorher = o.x;
    schieben(S, o, U.approach(o.x, o._rollZiel, 26 * dt + 0.5), o.level, 'rollen');
    if (o._roll <= 0 || o.x === o._rollZiel || o.x === vorher) { o._roll = 0; liegen(S, o); }
  }
  // Liegen bleiben wie beim Laden (L.placeX: ganz in einem Zimmer, nie in einer Wand); sonst rückt Hin und zurück des
  // Spielstands es zurecht (Dauertest hd-7: Wollknäuel 293 → 286)
  function liegen(S, o) {
    const L = PS.Loc.of(o), t = typ(o);
    if (!L || !t || typeof L.placeX !== 'function') return;
    const x = L.placeX(o.level, Math.round(o.x), t.w);
    if (x !== o.x) schieben(S, o, x, o.level, 'liegen');
  }

  // Benutzen (mit Figur): Ende-Effekte; need/rate = Kurzform von ads (02 §4.8)
  function napfEnde(S, c, o, unterbrochen) { if (!unterbrochen) fuellen(S, o, c); }
  function aquaStart(S, c, o) { o.state.futter = 3; sfx(S_BLUBB, { at: o }); }
  function aquaEnde(S, c, o, unterbrochen) {
    if (unterbrochen) return;
    freude(S, c, 'gluecklich', 1);
    const r = rect(o);
    puff(S, locOf(o), 'bubble', r.cx, r.y + 6, 4, { spread: 6, vy: -10, life: 0.9 });
  }
  function stallStart(S, c, o) { o.state.moehre = 1; o.state.open = 1.6; }
  function stallEnde(S, c, o, unterbrochen) {
    if (unterbrochen) return;
    let da = false;
    for (const p of pets(S)) {
      if (!istHase(p) || locOf(p) !== locOf(o)) continue;
      da = true;
      lauf(p).ohrenBis = S.time + 2;
      if (frei(p)) { p.mode = 'sit'; p.wait = 0; }
    }
    if (!da) { o.state.moehre = 0; sfx(S_MAMPF, { at: o }); }
    freude(S, c, 'gluecklich', 2);
    puff(S, locOf(o), 'heart', mitte(o), floorY(o) - 18, 2, { vy: -14 });
  }
  function wanneStart(S, c, o) {
    o.state.schaum = 6;
    const dog = nearestFreeDog(S, o, 200);
    if (dog) lauf(dog).bad = o.id;
  }
  function wanneEnde(S, c, o, unterbrochen) {
    if (unterbrochen) return;
    freude(S, c, 'verspielt', 2);
  }
  function nearestFreeDog(S, o, maxD) {
    let best = null, bd = maxD;
    for (const p of hunde(S, locOf(o))) {
      if (!frei(p) || lauf(p).badBis > gt(S)) continue;
      const dd = Math.abs(p.x - mitte(o)) + (p.level === o.level ? 0 : 150);
      if (dd < bd) { bd = dd; best = p; }
    }
    return best;
  }
  function ballEnde(S, c, o, unterbrochen) {
    if (unterbrochen) return;
    freude(S, c, 'verspielt', 2);
    if (hunde(S, locOf(o)).length) wirf(S, o, c.dir || 1, c);
  }
  function kratzEnde(S, c, o, unterbrochen) {
    if (unterbrochen) return;
    let katze = null;
    for (const p of pets(S)) if (istKatze(p) && locOf(p) === locOf(o) && frei(p)) { katze = p; break; }
    if (katze) klettern(S, katze, o); else o.state.wiggle = 1.6;
    freude(S, c, 'verspielt', 1);
  }
  function wolleEnde(S, c, o, unterbrochen) { if (!unterbrochen) { rollen(S, o, c.dir || 1); freude(S, c, 'verspielt', 1); } }

  // Aktionen (Autonomie, 02 §4.7) und Rad-Einträge (KW9)
  const nah = (S, c, ctx) => (ctx && ctx.pets) || PS.Pets.list(S);
  function wachHund(S, c, ctx, pred) {
    let best = null, bd = 1e9;
    for (const p of nah(S, c, ctx)) {
      if (!istHund(p) || locOf(p) !== locOf(c) || !frei(p) || p.mode === 'sleep' || (pred && !pred(p))) continue;
      const dd = Math.abs(p.x - c.x) + (p.level === c.level ? 0 : 150);
      if (dd < bd) { bd = dd; best = p; }
    }
    return best;
  }
  function zielTier(S, c, id) { const p = PS.Pets.find(S, id); return p && locOf(p) === locOf(c) ? p : null; }
  const hinZu = (pet, c) => ({ loc: locOf(pet), level: pet.level, x: pet.x + (c.x < pet.x ? -10 : 10) });
  const ringHund = (S, a, b) => istHund(b);
  const ringTier = (S, a, b) => istHund(b) || istHase(b);

  const actions = {
    [A_NAPF]: { // Erwachsene füllen den leeren Napf, wenn der Hund hungrig ist
      band: 'routine', stages: ['teen', 'erwachsen', 'senior'], cooldown: 90,
      plan(S, c, ctx) {
        if (!setting('hunger') || !wachHund(S, c, ctx, (p) => tier(p).satt < 50)) return null;
        const o = nearestObj(S, c, T_NAPF, (x) => x.state.futter < 0.2);
        return o ? { score: 32, target: o.id } : null;
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        return !!o && PS.Sim.walkTo(S, c, o, { action: A_NAPF, obj: o.id });
      },
      arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 2, pose: 'wash', action: A_NAPF, data: { obj: goal.obj } }); },
      done(S, c, data, unterbrochen) {
        const o = PS.Sim.findObj(S, data && data.obj);
        if (o && !unterbrochen) fuellen(S, o, c);
      },
    },
    [A_GASSI]: { // Gassi gehen: Leine an, ein Stück durch den Garten oder in den Park
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 360, skill: 'sport',
      ring: { icon: ID + ':leine', on: 'pet', minHerzen: 0, when: ringHund },
      plan(S, c, ctx) {
        if (daylight(S) < 0.5) return null;
        const p = wachHund(S, c, ctx, (x) => !tier(x).leine && !lauf(x).hol);
        return p ? { score: 16, target: p.id } : null;
      },
      run(S, c, plan) {
        const p = zielTier(S, c, plan.target);
        if (!p) return false;
        return PS.Sim.walkTo(S, c, hinZu(p, c), { action: A_GASSI, pet: p.id, step: 1 });
      },
      arrive(S, c, goal) {
        const p = PS.Pets.find(S, goal.pet);
        if (!p || !istHund(p)) return;
        if (goal.step === 1) {
          leine(S, p, c, 120);
          // in den Park nur, wenn Ausflüge erlaubt sind (Kern-Schalter; der Kern kann den Weg auch ablehnen)
          const park = PS.Loc.get('spielplatz');
          if (park && locOf(c) !== 'spielplatz' && PS.Settings.get('kern', 'ausfluege') !== false && U.chance(0.35)
            && PS.Sim.walkTo(S, c, { loc: 'spielplatz', level: park.entry.level, x: park.entry.x + 50 }, { action: A_GASSI, pet: p.id, step: 2 })) return;
          const L = PS.Loc.of(c), w = L.levels[0].walk;
          PS.Sim.walkTo(S, c, { loc: locOf(c), level: 0, x: U.rand(w[0] + 12, w[1] - 12) }, { action: A_GASSI, pet: p.id, step: 2 });
          return;
        }
        leineLos(S, p);
        herzen(S, p, 2);
        freude(S, c, 'gluecklich', 2);
      },
    },
    [A_LECKERLI]: { // ein Leckerli geben: Männchen (Hund) oder Mümmeln (Hase)
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 240,
      ring: { icon: ID + ':leckerli', on: 'pet', minHerzen: 0, when: ringTier },
      plan(S, c, ctx) {
        const p = wachHund(S, c, ctx, (x) => !tier(x).leine);
        return p ? { score: 10, target: p.id } : null;
      },
      run(S, c, plan) {
        const p = zielTier(S, c, plan.target);
        if (!p) return false;
        return PS.Sim.walkTo(S, c, hinZu(p, c), { action: A_LECKERLI, pet: p.id });
      },
      arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 1.5, pose: 'wash', action: A_LECKERLI, data: { pet: goal.pet } }); },
      done(S, c, data, unterbrochen) {
        const p = PS.Pets.find(S, data && data.pet);
        if (!p || unterbrochen) return;
        if (istHund(p)) { kunststueck(S, p, 3); tier(p).satt = Math.min(100, tier(p).satt + 10); }
        else { lauf(p).mampfBis = S.time + 2; lauf(p).ohrenBis = S.time + 2; sfx(S_MAMPF, { at: p }); }
        herzen(S, p, 2);
        freude(S, c, 'gluecklich', 2);
      },
    },
    [A_WERFEN]: { // Ball werfen: der Hund apportiert
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen'], cooldown: 120,
      ring: { icon: ID + ':ballsym', on: 'pet', minHerzen: 0, when: ringHund },
      plan(S, c, ctx) {
        const p = wachHund(S, c, ctx, (x) => !tier(x).leine && !lauf(x).hol);
        if (!p) return null;
        const b = nearestObj(S, c, T_BALL, (o) => !o._flug);
        return b ? { score: c.stage === 'kind' ? 24 : 14, target: p.id } : null;
      },
      run(S, c, plan) {
        const p = zielTier(S, c, plan.target);
        if (!p) return false;
        const b = nearestObj(S, c, T_BALL, (o) => !o._flug);
        if (b) return PS.Sim.walkTo(S, c, b, { action: A_WERFEN, pet: p.id, ball: b.id });
        return PS.Sim.walkTo(S, c, hinZu(p, c), { action: A_WERFEN, pet: p.id, ball: null });
      },
      arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 1.2, pose: 'play', action: A_WERFEN, data: { pet: goal.pet, ball: goal.ball } }); },
      done(S, c, data, unterbrochen) {
        if (unterbrochen || !data) return;
        const b = data.ball ? PS.Sim.findObj(S, data.ball) : null;
        if (b && locOf(b) === locOf(c)) { wirf(S, b, c.dir || 1, c); freude(S, c, 'verspielt', 2); return; }
        const p = PS.Pets.find(S, data.pet); // ohne Ball: toben und Herzen
        if (p && frei(p)) { p.mode = 'hop'; p.vy = -80; herzen(S, p, 2); sfx(S_WUFF, { at: p }); }
        freude(S, c, 'verspielt', 2);
      },
    },
  };

  // Ereignisse
  const on = {
    objectAdded(e) {
      const o = e.o;
      if (!o) return;
      if (o.type === T_KORB && !o.state.welpe) welpe(e.S, o);
      else if (o.type === T_STALL && !o.state.hase) hase(e.S, o);
    },
    // Zusammenbringen (übernehmbar, 02 §4.9): Hund auf Napf, Wanne, Figur; Katze auf den Kratzbaum
    petDropped(e) {
      if (e.handled || !e.pet) return;
      const S = e.S, pet = e.pet, o = e.onObject;
      if (istHund(pet)) {
        if (o && o.type === T_NAPF) { fressen(S, pet, o); e.handled = true; return; }
        if (o && o.type === T_WANNE) { baden(S, pet, o); e.handled = true; return; }
        if (e.onChar) { leine(S, pet, e.onChar, 90); e.handled = true; return; }
      } else if (istKatze(pet) && o && o.type === T_KRATZ) {
        klettern(S, pet, o);
        e.handled = true;
      } else if (istHase(pet) && o && o.type === T_STALL) {
        o.state.moehre = 1;
      }
    },
    petPetted(e) {
      const p = e.pet;
      if (!p) return;
      if (istHund(p) || istHase(p) || istKatze(p)) {
        lauf(p).freudeBis = e.S.time + 2.5;
        if (istHase(p)) lauf(p).ohrenBis = e.S.time + 1.5;
        if (e.c) PS.Feelings.cause(e.S, e.c, 'gluecklich', { staerke: 2, quelle: ID });
      }
    },
    // Gassi auch an andere Orte: der angeleinte Hund reist mit seiner Figur
    travelStart(e) {
      const c = e.e;
      if (!c || !e.to || istTier(e.S, c)) return;
      for (const p of hunde(e.S)) {
        if (tier(p).leine !== c.id || locOf(p) === e.to) continue;
        tier(p).leineBis = Math.max(tier(p).leineBis, gt(e.S) + 60);
        PS.Sim.Cmd.travel(e.S, p, e.to, {});
      }
    },
    itemUsed(e) {
      if (e.item !== I_BALL || !e.c) return;
      const p = wachHund(e.S, e.c, null, null);
      if (p) { p.mode = 'hop'; p.vy = -80; herzen(e.S, p, 2); sfx(S_WUFF, { at: p }); }
    },
  };
  function istTier(S, e) { return PS.Pets.list(S).indexOf(e) >= 0; }

  // Takt: Ball im Maul (jeder Teilschritt, ohne Zuteilung), sonst langsam (1×/s)
  function tick(S) {
    const list = PS.Pets.list(S);
    for (let i = 0; i < list.length; i++) {
      const p = list[i], h = p._ht;
      if (!h || p.species !== HUND) continue;
      // wer etwas vorhat (holen, fressen, baden), sitzt nach der Ankunft nicht lange herum
      if ((h.hol || h.essen || h.bad) && p.mode === 'sit' && p.wait > 0.4) p.wait = 0.4;
      if (!h.hol || h.hol.phase !== 1) continue;
      const b = objById(S, h.hol.ball);
      if (!b || b.held) continue;
      schieben(S, b, p.x + (p.dir >= 0 ? 6 : -6) - ((typ(b) && typ(b).w) || 10) / 2, p.level, 'tragen');
      b._hoch = Math.max(0, Math.round(PS.Loc.of(b).floorY(p.level) - p.y) + 5);
    }
  }
  function tickSlow(S) {
    const t = gt(S);
    let napf = false;
    for (const o of S.objects) if (o.type === T_NAPF) { napf = true; break; }
    const hunger = napf && setting('hunger');
    for (const p of PS.Pets.list(S)) {
      const h = p._ht;
      if (istHund(p)) {
        const d = tier(p);
        if (hunger && p.mode !== 'sleep') d.satt = Math.max(10, d.satt - 0.14);
        if (h && h.badBis > 0 && t >= h.badBis) badEnde(S, p);
        if (d.leine) {
          const c = PS.Sim.findChar(S, d.leine);
          if (!c || t >= d.leineBis) { leineLos(S, p); herzen(S, p, 1); }
          else if (c.mode === 'walk' && ++d.gassi >= 10) { d.gassi = 0; PS.Skills.practice(S, c, 'sport', 10); }
        }
        // nasses Fell im Regen; drinnen schüttelt er sich
        const wt = weather(S);
        if ((wt === 'regen' || wt === 'schnee') && outdoor(p) && frei(p)) d.nass = 1;
        else if (d.nass && !outdoor(p) && frei(p)) { d.nass = 0; schuetteln(S, p, true); }
      } else if (istKatze(p) && h && h.klettern > 0 && t >= h.klettern) {
        h.klettern = 0;
        if (p.mode === 'carried') PS.Sim.detach(S, p);
      }
    }
  }

  // Nach dem Laden: Tiere an Wanne oder Kratzbaum lösen
  function loaded(S) {
    daten(S);
    for (const p of PS.Pets.list(S)) {
      if (!istHund(p) && !istHase(p)) continue;
      tierSaeubern(p);
      if (p.mode === 'carried' && p.carrier && p.carrier.kind !== 'char') PS.Sim.detach(S, p);
    }
    for (const p of PS.Pets.list(S)) if (istKatze(p) && p.mode === 'carried' && p.carrier && p.carrier.kind !== 'char' && p.carrier.kind !== 'pet') PS.Sim.detach(S, p);
  }

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Pfoten & Flossen (Haustiere)',
    requires: ['grundhaus', 'katze'], optional: ['wetter', 'haushalt', 'spielplatz'], canDisable: true,

    types: {
      [T_KORB]: { w: 18, h: 10, movable: true, layer: PS.LAYER.FURN, place: 'beides', tags: ['hundekorb', 'tier'],
        state: { welpe: 0 }, persist: ['welpe'], catalog: { group: 'schlafen', order: 60, price: 6 },
        sprite: T_KORB, draw: drawKorb, tap: tapKorb },
      [T_NAPF]: { w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['napf', 'tier'],
        state: { futter: 1 }, persist: ['futter'], catalog: { group: 'essen', order: 60 },
        sprite: spriteNapf, spriteStates: ['leer', 'halb', 'voll'], draw: drawNapf, tap: tapNapf,
        use: { dur: 2, pose: 'wash', slots: [-4], stages: ['kind', 'teen', 'erwachsen', 'senior'], end: napfEnde } },
      [T_HUETTE]: { w: 22, h: 20, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['hundehuette', 'tier', 'garten'],
        catalog: { group: 'draussen', order: 60, price: 5 },
        sprite: T_HUETTE, overlay: overlayHuette, draw: drawHuette, tap: tapHuette },
      [T_KRATZ]: { w: 14, h: 36, movable: true, layer: PS.LAYER.TALL, place: 'innen', tags: ['kratzbaum', 'tier', 'spielzeug'],
        catalog: { group: 'spielen', order: 60, price: 4 }, seats: [{ dx: 8, dy: -32 }], // Katze auf dem oberen Brett
        sprite: spriteKratz, draw: drawKratz, tap: tapKratz,
        use: { need: 'fun', rate: 8, dur: 5, pose: 'play', slots: [-5], stages: ['kleinkind', 'kind', 'teen'], end: kratzEnde } },
      [T_STALL]: { w: 26, h: 16, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['hasenstall', 'tier', 'garten'],
        state: { hase: 0, moehre: 0 }, persist: ['hase'], catalog: { group: 'draussen', order: 61, price: 6 },
        sprite: spriteStall, spriteStates: ['offen', 'moehre', 'offen.moehre'], draw: drawStall, tap: tapStall,
        use: { need: 'fun', rate: 8, dur: 4, pose: 'wash', slots: [30], start: stallStart, end: stallEnde } },
      [T_AQUA]: { w: 22, h: 16, movable: true, layer: PS.LAYER.FURN, place: 'innen', tags: ['aquarium', 'tier'],
        state: { fische: 3, futter: 0 }, persist: ['fische'], catalog: { group: 'deko', order: 60, price: 5 },
        sprite: spriteAqua, overlay: overlayAqua, draw: drawAqua, tap: tapAqua,
        tick(S, o, dt) { if (o.state.futter > 0) o.state.futter = Math.max(0, o.state.futter - dt); },
        use: { need: 'fun', rate: 9, dur: 5, pose: 'wash', slots: [11], sfx: S_BLUBB, start: aquaStart, end: aquaEnde } },
      [T_WANNE]: { w: 20, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['hundewanne', 'tier', 'wasser'],
        state: { schaum: 0 }, resetOnLoad: { schaum: 0 }, catalog: { group: 'bad', order: 60 }, seats: [{ dx: 10, dy: -2 }],
        sprite: spriteWanne, draw: drawWanne, tap: tapWanne,
        tick(S, o, dt) { if (o.state.schaum > 0) o.state.schaum = Math.max(0, o.state.schaum - dt); },
        use: { need: 'fun', rate: 6, dur: 5, pose: 'wash', slots: [-4], stages: ['kind', 'teen', 'erwachsen', 'senior'], sfx: 'bubbles',
          start: wanneStart, end: wanneEnde } },
      [T_BALL]: { w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['ding', 'spielzeug', 'ball'],
        item: I_BALL, catalog: { group: 'spielen', order: 61 }, sprite: T_BALL, spriteOpts: optsBall, draw: drawBall, tap: tapBall, tick: tickBall,
        use: { need: 'fun', rate: 10, dur: 4, pose: 'play', slots: [5], stages: ['kleinkind', 'kind', 'teen', 'erwachsen'], end: ballEnde } },
      [T_WOLLE]: { w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['spielzeug', 'tier'],
        catalog: { group: 'spielen', order: 62 }, sprite: spriteWolle, spriteOpts: optsWolle, draw: drawWolle, tap: tapWolle, tick: tickWolle,
        use: { need: 'fun', rate: 8, dur: 4, pose: 'play', slots: [5], stages: ['kleinkind', 'kind', 'teen'], end: wolleEnde } },
    },

    species: {
      [HUND]: { w: 14, h: 11, holdH: 9, speed: 32, bed: T_KORB, bedDy: 3, food: T_NAPF,
        look: { color: FELL[0], muster: 0 },
        sounds: { tap: S_WUFF, pickup: S_WUFF, land: 'land', happy: S_WUFF },
        draw: drawHund,
        box(p) { return { x0: p.x - 11, x1: p.x + 11, y0: p.y - 16, y1: p.y + 3 }; },
        decide: hundZiel,
        tap(S, pet) { // Kern: Ton, Herz, Hopser; hier: Fell (erste Spielstunde) oder Kunststück
          const d = tier(pet);
          lauf(pet).freudeBis = S.time + 2;
          if (gt(S) - d.geboren < 3600) fellWechseln(S, pet);
          else kunststueck(S, pet, null);
        } },
      [HASE]: { w: 10, h: 9, holdH: 8, speed: 5, bed: T_STALL, bedDy: 0, stairs: false,
        look: { color: HASENFELL[0] },
        sounds: { tap: S_MAMPF, pickup: 'pop', land: 'land', happy: S_MAMPF },
        draw: drawHase,
        box(p) { return { x0: p.x - 9, x1: p.x + 9, y0: p.y - 16, y1: p.y + 3 }; },
        decide: haseZiel,
        tap(S, pet) { lauf(pet).ohrenBis = S.time + 1.6; } },
    },

    items: {
      // HD: Frame item.haustiere:ball, Pivot = Griff (F.handR); draw bleibt Rückfall (und für den Kern ohne items.sprite)
      [I_BALL]: { sprite: 'item.' + I_BALL, draw(x, y) { if (!bild('item.' + I_BALL, x, y)) ballBild(x - 3, y - 4); }, objType: T_BALL, wert: 0,
        use: { ads: { fun: 12 }, need: 'fun', rate: 12, dur: 3, pose: 'play' },
        stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'] },
    },

    actions,

    particles: {
      // HD: Frames p.<name> (Pivot = Partikelpunkt, Halbpixel); ohne Bild die alten Rechtecke
      [P_KNOCHEN](Ax, p, x, y) {
        if (!bild('p.' + P_KNOCHEN, p.x, p.y, false, 'mitte')) { Ax.R(x - 2, y, 5, 1, KNOCHEN); Ax.R(x - 2, y - 1, 1, 3, KNOCHEN); Ax.R(x + 2, y - 1, 1, 3, KNOCHEN); }
      },
      [P_FUTTER](Ax, p, x, y) { if (!bild('p.' + P_FUTTER, p.x, p.y, false, 'mitte')) Ax.R(x, y, 1, 1, FUTTER); },
      [P_TROPFEN](Ax, p, x, y) { if (!bild('p.' + P_TROPFEN, p.x, p.y, false, 'mitte')) Ax.R(x, y, 1, 2, TROPFEN); },
    },

    icons: {
      [ID + ':leckerli']: ({ rows: ['.......', 'w.....w', 'ww...ww', '.wwwww.', 'ww...ww', 'w.....w', '.......'], pal: { w: '#f3e3cf' } }),
      [ID + ':ballsym']: ({ rows: ['..rrr..', '.rrrww.', 'rrrwwww', 'rrrwwww', 'rrrwwww', '.rrrww.', '..rrr..'], pal: { r: '#e5534b', w: '#fffaf2' } }),
      [ID + ':leine']: ({ rows: ['rr.....', 'r.r....', 'rr.r...', '....r..', '.....r.', '....bbb', '....b.b'], pal: { r: '#e5534b', b: '#9a6a44' } }),
    },

    // nach den Figuren: Leine, Schaum über dem badenden Hund
    render: [{ id: ID + ':vorne', z: PS.Z.ACTORS + 2, loc: null,
      draw(Ax, S, view) {
        const vloc = view && view.loc != null ? view.loc : PS.Loc.home;
        const list = PS.Pets.list(S);
        for (let i = 0; i < list.length; i++) {
          const p = list[i], d = p.ext && p.ext[ID];
          if (!d || !d.leine || p.species !== HUND || locOf(p) !== vloc) continue;
          const c = charById(S, d.leine);
          if (!c || locOf(c) !== vloc || c.mode === 'travel') continue;
          const hy = Math.round(c.y - PS.Sim.metricsOf(c).h / 2); // Hand auf halber Höhe
          const hx = Math.round(c.x + (p.x > c.x ? 3 : -3));
          const dx = Math.round(p.x + (p.dir >= 0 ? 2 : -3)), dy = Math.round(p.y - 7);
          const n = Math.min(40, Math.max(Math.abs(dx - hx), 1));
          for (let k = 0; k <= n; k += 2) {
            const f = k / n;
            const sag = Math.round(Math.sin(f * Math.PI) * 3);
            Ax.R(Math.round(hx + (dx - hx) * f), Math.round(hy + (dy - hy) * f) + sag, 2, 1, LEINE);
          }
        }
        for (let i = 0; i < S.objects.length; i++) {
          const o = S.objects[i];
          if (o.type !== T_WANNE || o.held || !(o.state.schaum > 0) || locOf(o) !== vloc) continue;
          let badet = false;
          for (let j = 0; j < list.length; j++) {
            const h = list[j]._ht;
            if (h && h.badBis > 0 && list[j].level === o.level && Math.abs(list[j].x - mitte(o)) < 12) { badet = true; break; }
          }
          if (!badet) continue;
          // Vorderwand der Wanne über dem Hund, Schaum am Rand: nur der Kopf schaut heraus
          const r = PS.Loc.of(o).objRect(o), x = r.x, y = r.y, w = r.w;
          if (bild(takt(F_VORN, S.time), x, y + r.h)) continue;          // HD: Frame mit Anker-Slice (Griffe)
          Ax.R(x, y + 4, w, r.h - 4, C.ink); Ax.R(x + 1, y + 4, w - 2, r.h - 5, ZINK);
          Ax.R(x + 1, y + 5, w - 2, 1, ZINK_L); Ax.R(x + 5, y + 6, 1, 3, ZINK_D); Ax.R(x + 14, y + 6, 1, 3, ZINK_D);
          schaum(x, y + 2, S.time);
        }
      } }],

    sounds: {
      [S_WUFF](Ax, c, d, t, p, v) { // leises, freundliches „wuff“
        return Ax.VO(c, d, t, { fc: [[0, 250 * p], [0.07, 330 * p], [0.22, 210 * p]], F: [[0, 520, 1100], [0.08, 720, 1250], [0.22, 430, 900]],
          q: 4, a: 0.015, h: 0.05, r: 0.14, v: 0.6 * v, lp: 1800 });
      },
      [S_SCHUETTELN](Ax, c, d, t, p, v) {
        const end = Ax.N(c, d, t, { f: 1700 * p, q: 0.8, a: 0.03, h: 0.4, r: 0.2, v: 0.45 * v, trem: [14, 0.7] });
        for (let i = 0; i < 4; i++) Ax.T(c, d, t + Ax.rnd(0.1, 0.55), { f: Ax.rnd(800, 1200) * p, f2: Ax.rnd(1400, 1800) * p, gl: 0.05, a: 0.003, r: 0.06, v: 0.1 * v });
        return end;
      },
      [S_QUIETSCH](Ax, c, d, t, p, v) {
        Ax.T(c, d, t, { w: 'triangle', f: 900 * p, f2: 1400 * p, gl: 0.08, a: 0.005, h: 0.04, r: 0.08, v: 0.16 * v });
        return Ax.T(c, d, t + 0.15, { w: 'triangle', f: 1400 * p, f2: 950 * p, gl: 0.09, a: 0.005, h: 0.03, r: 0.09, v: 0.14 * v });
      },
      [S_MAMPF](Ax, c, d, t, p, v) {
        let end = t;
        for (let i = 0; i < 3; i++) end = Ax.N(c, d, t + i * 0.13, { f: 2200 * p * Ax.rnd(0.9, 1.1), q: 1.5, a: 0.003, r: 0.05, v: 0.4 * v });
        return end;
      },
      [S_BLUBB](Ax, c, d, t, p, v) {
        let end = t;
        for (let i = 0; i < 3; i++) {
          const f = Ax.rnd(480, 760) * p;
          end = Ax.T(c, d, t + i * 0.12 + Ax.rnd(0, 0.04), { f, f2: f * 1.8, gl: 0.06, a: 0.004, r: 0.07, v: 0.22 * v });
        }
        return end;
      },
      [S_NAPF](Ax, c, d, t, p, v) {
        Ax.T(c, d, t, { f: 1800 * p, a: 0.002, r: 0.12, v: 0.1 * v });
        Ax.T(c, d, t, { f: 2600 * p, a: 0.002, r: 0.07, v: 0.04 * v });
        return Ax.T(c, d, t + 0.09, { f: 1650 * p, a: 0.002, r: 0.14, v: 0.09 * v });
      },
    },

    on,
    tick,
    tickSlow,
    newGame(S) { daten(S); neueTiere(S); },
    added(S) { daten(S); neueTiere(S); },
    loaded,

    ui: {
      settings: {
        hunger: { label: 'Hund wird hungrig (Blase mit Napf, nie mehr)', type: 'toggle', default: true },
        welpe: { label: 'Welpe hüpft aus einem neuen Hundekorb', type: 'toggle', default: true },
      },
    },

    save: { sanitize },

    api: {
      wirf, fuellen, kunststueck, leine,
      hunde, istHund,
      // Familie gründen (plan/06 §3): Fellfarben und Einzug mit Korb bzw. Stall
      FELL, HASENFELL, einziehen,
    },
  });
})(globalThis.PS = globalThis.PS || {});
