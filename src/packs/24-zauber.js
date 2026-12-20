// Pack „Feengarten“ (zauber, 01 §3 Block 35, Welle 3).
// Tut: In der Dämmerung öffnet sich eine winzige Tür im Baum, eine Fee (6 px, mit Glitzerspur) fliegt
//   durch den Garten, Pilze und Mondblumen leuchten. Dazu:
//   - Feentür (am Baum): Antippen öffnet sie mit Glöckchen, tagsüber schaut die Fee heraus, abends dreht
//     sie eine Runde. Wenn die Fee abends kommt, bringt sie einen Zauberstab mit (falls keiner da ist).
//   - Zauberstab (Ding und Hand-Ding): verwandelt für 10 s, was in der Nähe ist: Blumen und Pflanzen werden
//     riesig, Tiere regenbogenbunt, Figuren schweben. Nichts in der Nähe: Regenbogen und Sternenregen.
//     Antippen zaubert sofort; mit Figur zaubert sie; aus der Hand benutzt (KW1) ebenso.
//   - Pilzkreis: Antippen lässt die Pilze nacheinander leuchten; mit Figur Kreistanz (bis zu drei).
//   - Wunschbrunnen: Antippen lässt das Wasser leuchten; mit Figur ein Wunsch (Durchwechseln: Regenbogen,
//     Blumenregen, Sternschnuppen, Herzen). Manchmal schenkt er eine Münze (PS.Wallet, Elternschalter).
//   - Zaubertrank-Kessel: Antippen blubbert und wechselt die Farbe; mit Figur Trank mischen und trinken
//     (Hand-Ding zauber:trank, KW1): Funkeln, Schweben, Sternenregen, Leuchten oder Blumen je nach Farbe.
//   - Mondblume: öffnet sich beim Antippen und nachts, leuchtet im Dunkeln.
//   - Regenbogenpony: kommt in Sommernächten in den Garten (Elternschalter: Sommer, jede Nacht, nie),
//     wiehert leise, läuft herum, Figuren reiten; morgens geht es mit Funkeln und Regenbogen.
//   Kinder sehen nur Bilder. Keine Hexen, keine Flüche, niemand wird in ein Tier verwandelt, kein Feuer.
// Bietet: Ereignisse 'zauber:verwandelt' {S, art, id}, 'zauber:wunsch' {S, c, o, art}, 'zauber:fee' {S, o};
//   api: zaubern(S, loc, x, level, wer), verzaubert(S, id), feeDa(S), trinken(S, c, farbe), wunsch(S, c, o).
// Nutzt: PS.Sim.sfx/puff/say/busy/walkTo/give/useItem/findObj/findChar/isVisible, PS.World.addObject/
//   removeObject, PS.Loc.of/get, PS.Cal.season/phase/daylight, PS.Pets.list, PS.Life.bump, PS.Wallet.earn,
//   PS.Feelings.cause ('inspiriert', 'aufgeregt', 'verspielt'), PS.Settings, Ereignisse itemUsed, beforeSave,
//   weatherChange (nach Regen ein Regenbogen über der Feentür).
//   Tags der Grundhaus-Möbel: 'baum' (Feentür), 'pflanze'/'blumen' (Riesenblumen). Optional: wetter, album
//   (nur weich, keine Aufrufe nötig). Ohne geld oder mit „Geld aus“ ist alles gratis.
// Platz am Baum (Belegungsplan Zuhause): Feentür und Mondblume stellt das Pack in newGame/added direkt an den
//   Stamm, Feentür bei baum.x + 2, Mondblume bei baum.x + 30, also neben der Stamm-Mitte, die baumhaus
//   (Bausatz, Leiter) gehört, und unabhängig davon, ob baumhaus aktiv ist. Alles andere kommt über die Kiste.
// Kern-Wünsche: keine offenen (extraFrames, spriteOpts und spriteTheme gibt es seit hd-1).
// Stil: Farben aus PS.C bzw. gemischt, Umriss C.ink über box() bei Festem, Natur ohne Umriss, ≤ 45 Rechtecke.
// HD (plan/04, H2 Teil 2): Bilder in src/packs/24-zauber/art (Generator art-src/zauber.mjs, Kopfkommentar =
//   Frame-Liste). Alle sieben Typen haben sprite (Zustand, Nacht, Animation über PS.Sprites.anim); Code bleibt nur
//   für Bewegtes: Kessel-Dampf und Blasen nach dem Antippen, Brunnen-Schleier (overlay, R2), Feen-Schein und
//   Glitzerspur, Stängel der Riesenblumen, Funkeln. Render-Hooks, Posen-Overlays, Hand-Dinge und Partikel zeichnen
//   ihre Frames über A.spr; fehlt ein Frame (Bilder noch nicht eingebettet), läuft der alte Code (Mischbetrieb,
//   die draw-Funktionen fallen in H3 weg). Das Pony hat nur Frames nach rechts: nach links spiegelt spriteOpts
//   (flip), der Hüpfer nach dem Antippen ist spriteOpts.dy; der Pilzkreis färbt seinen Feenring über spriteTheme.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, R2 = A.R2, box = A.box;
  const ID = 'zauber';
  const N = (k) => ID + ':' + k;

  // Typen
  const TUER = N('feentuer'), PILZ = N('pilzkreis'), BRUNNEN = N('wunschbrunnen'), KESSEL = N('kessel');
  const MOND = N('mondblume'), STAB = N('zauberstab'), PONY = N('regenbogenpony');
  // Hand-Dinge (eigene Registry: gleicher Name wie der Typ ist erlaubt)
  const I_STAB = N('zauberstab'), I_TRANK = N('trank');
  // Posen
  const P_TANZ = N('kreistanz'), P_WUNSCH = N('wuenschen'), P_RUEHREN = N('ruehren'), P_ZAUBERN = N('zaubern');
  const P_SCHWEBEN = N('schweben'), P_STAUNEN = N('staunen'), P_REITEN = N('reiten'), P_TRINKEN = N('trinken');
  // Aktionen
  const A_FEE = N('feeschauen'), A_VERZ = N('verzaubern'), A_TIER = N('tierzauber'), A_SCHWEBEN = N('schweben');
  // Klänge (03 §4.3: englisch, thema_ding)
  const K_CHIMES = N('magic_chimes'), K_WAND = N('magic_wand'), K_BUBBLE = N('magic_bubble');
  const K_SONG = N('magic_song'), K_NEIGH = N('magic_neigh');
  // Partikel, Symbole, Render-Hooks
  const T_GLITZER = N('glitzer'), T_DAMPF = N('dampf'), T_STERN = N('stern');
  const I_ICON_STAB = N('stab'), I_ICON_TRANK = N('trank'), I_ICON_BUNT = N('bunt');

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KINDER = ['kleinkind', 'kind', 'teen'];

  // Zahlen, die der Integrator abstimmen darf
  const TUNE = { zauberDauer: 10, muenzChance: 0.3, muenzenProTag: 2, ponyTempo: 10 };
  const GARTEN_X = 504;   // rechter Gartenrand: dahinter (x 504–550) steht die Garage von fahrzeuge, das Pony bleibt davor

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt, nie pro Bild)
  const mix = U.mix;
  const HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_H = C.woodLight;
  const RAHMEN = mix(C.wood, C.ink, 0.35);
  const LICHT = '#fff3b0';
  const STEIN = C.stone, STEIN_D = mix(C.stone, C.ink, 0.3), STEIN_H = mix(C.stone, C.white, 0.35);
  const SEIL = mix(C.wood, C.white, 0.55);
  const WASSER = mix(C.glass, C.blue, 0.35), GLOW_A = mix(C.teal, C.white, 0.55), GLOW_B = mix(C.glass, C.white, 0.5);
  const ROT = C.red, ROT_H = mix(C.red, C.white, 0.35), ROT_D = mix(C.red, C.ink, 0.3);
  const HUT_LIT = mix(C.red, C.lightWarm, 0.6), STIEL = mix(C.white, C.stone, 0.25);
  const KES = mix(C.ink, C.purple, 0.3), KES_H = mix(KES, C.white, 0.3), KES_D = mix(KES, C.ink, 0.45);
  const TRANK = [C.pink, C.teal, C.purple, C.yellow, C.green];
  const TRANK_H = TRANK.map((c) => mix(c, C.white, 0.45));
  const DAMPF = TRANK.map((c) => mix(c, C.white, 0.55));
  const KNOSPE = mix(C.purple, C.white, 0.25), KNOSPE_H = mix(KNOSPE, C.white, 0.4), KNOSPE_D = mix(KNOSPE, C.ink, 0.25);
  const BLUETE = mix(C.lightWarm, C.white, 0.3), BLUETE_D = mix(C.lightWarm, C.orange, 0.3);
  const HALTER = C.purple, HALTER_H = mix(C.purple, C.white, 0.35);
  const RB = [C.red, C.orange, C.yellow, C.green, C.blue, C.purple];
  const BUNT = RB.map((c) => mix(c, C.white, 0.15));
  const KOERPER = C.white, KOERPER_D = mix(C.white, C.greyLight, 0.7), HUF = mix(C.pink, C.ink, 0.25);
  const MAUL = mix(C.pink, C.white, 0.35);
  const HAUT = '#f6d0b1', HAAR = C.yellow, KLEID = C.pink, FLUEGEL = mix(C.glass, C.white, 0.55);
  const RIESEN = [C.pink, C.purple, C.yellow, C.red, C.blue];
  const TRAIL = [C.yellow, C.pink, C.teal, LICHT];
  // Arme [links, rechts], fest vorberechnet (keine Listen pro Bild)
  const ARMS = [[0, 0], [1, 0], [0, 1], [1, 1]];
  const PX = [1, 7, 13, 19, 25], PH = [5, 4, 6, 4, 5];          // Pilze: Versatz, Höhe
  const LEG = [6, 9, 15, 18];                                   // Pony-Beine

  // Regenbogen (Wunsch, Abschied des Ponys): je Spalte (2 px) und Band Höhe ab der Grundlinie, einmal gerechnet
  const BOGEN = [];
  for (let b = 0; b < 6; b++) {
    const ro = 18 - b, ri = ro - 1;
    for (let dx = -18; dx < 18; dx += 2) {
      const cx = Math.abs(dx + 1);
      if (cx >= ro) continue;
      const top = Math.round(Math.sqrt(ro * ro - cx * cx));
      const bot = cx < ri ? Math.round(Math.sqrt(ri * ri - cx * cx)) : 0;
      BOGEN.push(dx, top, Math.max(1, top - bot), b);
    }
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §2.3): Namen einmal gebildet, nie pro Bild
  const F_TRANK = ['rosa', 'tuerkis', 'lila', 'gelb', 'gruen'];             // Reihenfolge wie TRANK
  const F_RIESEN = ['rosa', 'lila', 'gelb', 'rot', 'blau'];                 // Reihenfolge wie RIESEN
  const S_TUER = { zu: TUER + '.zu', nacht: TUER + '.zu.nacht', offen: TUER + '.offen', leer: TUER + '.leer' };
  const S_TUER_SCHEIN = { zu: TUER + '.schein.zu', offen: TUER + '.schein.offen', leer: TUER + '.schein.leer' };
  const S_PILZ = PILZ, S_PILZ_AN = PILZ + '.leuchten', S_PILZ_SCHEIN = PILZ + '.schein';
  const PILZ_DAUER = 4 * 0.18 + 0.8;                                        // letzter Pilz hört auf zu leuchten
  const S_BRUNNEN = BRUNNEN, S_BRUNNEN_AN = [BRUNNEN + '.leuchten.0', BRUNNEN + '.leuchten.1'], S_BRUNNEN_SCHEIN = BRUNNEN + '.schein';
  const S_KESSEL = F_TRANK.map((f) => KESSEL + '.' + f), S_KESSEL_SCHEIN = F_TRANK.map((f) => KESSEL + '.schein.' + f);
  const S_MOND = { zu: MOND + '.zu', offen: MOND + '.offen' }, S_MOND_SCHEIN = MOND + '.schein';
  const S_STAB = STAB, S_STAB_AN = STAB + '.leuchten';
  const S_PONY = { steht: PONY + '.steht', lauf: PONY + '.lauf' };
  const S_FEE = [N('fee.flug.0'), N('fee.flug.1')], S_BOGEN = N('regenbogen');
  const S_RIESEN = F_RIESEN.map((f) => N('riesenblume.' + f)), S_BLATT = N('riesenblume.blatt');
  const S_I_STAB = 'item.' + I_STAB, S_I_TRANK = 'item.' + I_TRANK, S_I_TRANK_F = F_TRANK.map((f) => 'item.' + I_TRANK + '.' + f);
  const S_O_RUEHREN = 'pose.' + P_RUEHREN + '.over', S_O_ZAUBERN = 'pose.' + P_ZAUBERN + '.over';
  const S_P_STERN = 'p.' + T_STERN, S_P_DAMPF = 'p.' + T_DAMPF, S_P_DAMPF_F = F_TRANK.map((f) => 'p.' + T_DAMPF + '.' + f);
  // Glitzer: Farbe des Partikels (p.color) → frameTag p.zauber:glitzer.<farbe>; fremde Farben → nächstliegende
  const GLITZER_FARBEN = [['licht', '#fff3b0'], ['gelb', C.yellow], ['rosa', C.pink], ['tuerkis', C.teal], ['lila', C.purple],
    ['gruen', C.green], ['rot', C.red], ['orange', C.orange], ['blau', C.blue]];
  const glitzerTag = new Map();
  function glitzerName(col) {
    const key = typeof col === 'string' ? col.toLowerCase() : '';
    let tag = glitzerTag.get(key);
    if (tag) return tag;
    const rgb = (h) => (/^#[0-9a-f]{6}$/.test(h) ? [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] : null);
    const c = rgb(key) || rgb(C.yellow.toLowerCase()) || [247, 211, 84];
    let best = 'gelb', bd = Infinity;
    for (const [name, hex] of GLITZER_FARBEN) {
      const v = rgb(hex.toLowerCase());
      if (!v) continue;
      const d = (v[0] - c[0]) ** 2 + (v[1] - c[1]) ** 2 + (v[2] - c[2]) ** 2;
      if (d < bd) { bd = d; best = name; }
    }
    tag = 'p.' + T_GLITZER + '.' + best;
    if (glitzerTag.size < 64) glitzerTag.set(key, tag);           // gemerkt: je Farbe nur einmal gerechnet
    return tag;
  }
  // Dampf: DAMPF[f] → p.zauber:dampf.<farbe>, sonst der weiße
  function dampfName(col) {
    for (let i = 0; i < DAMPF.length; i++) if (col === DAMPF[i]) return S_P_DAMPF_F[i];
    return S_P_DAMPF;
  }
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');
  // Frame zeichnen, wenn er da und dekodiert ist (Anker: Pivot-Slice, sonst unten links); sonst false → alter Code
  function bild(name, x, y, flip) {
    const Sp = PS.Sprites;
    return !!Sp && Sp.drawable(name) && A.spr(name, x, y, flip);
  }
  // Pony: Frames nach rechts; nach links spiegelt der Kern (spriteOpts.flip, im eigenen 24×18-Rechteck), der Hüpfer
  // nach dem Antippen (0,4 s, 2 px) ist ein Versatz (spriteOpts.dy). Nachtleuchten nimmt dieselben Angaben.
  const ponyBild = (s, S) => (s._lauf ? anim(S_PONY.lauf, S.time)
    : anim(S_PONY.steht, S.time + 0.175));                               // Schweif wie round(sin(t·3)): 0, 1, 0, −1
  const ponyHuepft = (s, S) => s._hop != null && S.time - s._hop >= 0 && S.time - s._hop < 0.4;
  const PONY_LAGE = { flip: false, dy: 0 };
  function ponyLage(s, S) {
    PONY_LAGE.flip = s.dir < 0;
    PONY_LAGE.dy = ponyHuepft(s, S) ? -2 : 0;
    return PONY_LAGE;
  }

  // ---------------------------------------------------------------------------
  // Hilfen
  const home = () => PS.Loc.home;
  const ortVon = (e) => (e && e.loc) || home();
  const rect = (o) => PS.Loc.of(o).objRect(o);
  const typDef = (name) => PS.R.types[name] || null;
  const hatTag = (o, tag) => PS.World.hasTag(o, tag);
  const istBaum = (o) => hatTag(o, 'baum');
  const istPflanze = (o) => hatTag(o, 'pflanze') || hatTag(o, 'blumen');
  const istTuer = (o) => o.type === TUER;
  const sichtbar = (S, loc) => PS.Sim.isVisible(S, loc);
  function einstellung(k, d) { const v = PS.Settings.get(ID, k); return v === undefined ? d : v; }
  function sfx(name, opts) { PS.Sim.sfx(name, opts); }
  function puff(S, loc, kind, x, y, n, opts) { if (sichtbar(S, loc)) PS.Sim.puff(S, loc, kind, x, y, n, opts); }
  function freude(S, c, art, st) { PS.Feelings.cause(S, c, art, { staerke: st || 2, quelle: ID }); }
  function mehrSpass(c, n) { if (c.needs && typeof c.needs.fun === 'number') c.needs.fun = Math.min(100, c.needs.fun + n); }
  const tag = (S) => (typeof S.day === 'number' ? S.day : 0);

  // Pack-Daten (S.ext[ID], vom Kern über save.sanitize angelegt)
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const n = (v, max) => (typeof v === 'number' && isFinite(v) ? U.clamp(Math.floor(v), 0, max) : 0);
    const t = (v) => (typeof v === 'number' && isFinite(v) ? U.clamp(Math.floor(v), -1, 1e7) : -1);
    return { wuensche: n(d.wuensche, 1e7), traenke: n(d.traenke, 1e7), zauber: n(d.zauber, 1e7),
      muenzTag: t(d.muenzTag), muenzen: n(d.muenzen, 100), geschenkTag: t(d.geschenkTag), ponyTag: t(d.ponyTag) };
  }
  const daten = (S) => S.ext[ID] || (S.ext[ID] = sanitize(undefined));
  // Laufzeit (nie gespeichert): laufende Verwandlungen, Fee
  function rt(S) { return S._zauber || (S._zauber = { liste: [], feeAn: false, feeT0: -99, twirl: -99 }); }

  // Fee unterwegs: Dämmerung bis kurz vor dem Morgen (Elternschalter)
  function feeZeit(S) {
    const c = S.clock;
    return c >= 0.64 && c < 0.96 && einstellung('fee', true) !== false;
  }

  // ---------------------------------------------------------------------------
  // Verwandlungen (10 s, danach von selbst zurück). Laufzeitliste S._zauber.liste, Einträge mit Verweis.
  function neu(S, art, ref, x, y, loc, dauer) {
    const z = rt(S);
    for (let i = 0; i < z.liste.length; i++) {           // schon verzaubert: nur verlängern
      const e = z.liste[i];
      if (e.art === art && ref && e.ref === ref) { e.bis = S.time + dauer; return e; }
    }
    if (z.liste.length >= 8) return null;
    const e = { art, ref: ref || null, id: ref ? ref.id : null, x: x || 0, y: y || 0, loc: loc || home(),
      t0: S.time, bis: S.time + dauer, k: -1 };
    z.liste.push(e);
    return e;
  }
  function verzaubert(S, id) {
    const z = S._zauber;
    if (!z) return false;
    for (let i = 0; i < z.liste.length; i++) if (z.liste[i].id === id) return true;
    return false;
  }

  // Fellfarbe eines Tieres (pet.look.color)
  const fellGet = (p) => (p.look ? p.look.color : null);
  function fellSet(p, col) {
    if (!p.look) p.look = {};
    if (col == null) delete p.look.color; else p.look.color = col;
  }
  function fellZurueck(p) {
    const x = p.ext && p.ext[ID];
    if (!x || !x.bunt) return;
    fellSet(p, x.farbe);
    delete p.ext[ID];
  }

  function blumeRiesig(S, o) {
    if (!neu(S, 'blume', o, 0, 0, ortVon(o), TUNE.zauberDauer)) return false;
    const r = rect(o);
    puff(S, o.loc, 'flower', r.x + r.w / 2, r.y - 6, 4, { spread: 8, vy: -24 });
    PS.emit(N('verwandelt'), { S, art: 'blume', id: o.id });
    return true;
  }
  function tierBunt(S, p) {
    if (!p || p.mode === 'held') return false;
    if (!p.ext || typeof p.ext !== 'object') p.ext = {};
    if (!p.ext[ID]) { const f = fellGet(p); p.ext[ID] = { bunt: true, farbe: f == null ? null : f }; }
    if (!neu(S, 'tier', p, 0, 0, ortVon(p), TUNE.zauberDauer)) return false;
    puff(S, p.loc, T_GLITZER, p.x, p.y - 8, 6, { spread: 8, vy: -20, color: C.pink });
    sfx(K_CHIMES, { pitch: 1.2, volume: 0.6, at: p });
    PS.emit(N('verwandelt'), { S, art: 'tier', id: p.id });
    return true;
  }
  const schlaeft = (c) => c.mode === 'use' && c.use && c.use.pose === 'lie';
  // Schweben nur, wenn die Figur gerade nichts benutzt, getragen wird, fällt oder reist
  const frei = (c) => !(c.mode === 'held' || c.mode === 'fall' || c.mode === 'travel' || c.mode === 'carried' || c.mode === 'use');
  function schweben(S, b) {
    if (!b || schlaeft(b) || !frei(b)) return false;
    if (!neu(S, 'figur', b, 0, 0, ortVon(b), TUNE.zauberDauer)) return false;
    PS.Sim.busy(S, b, { dur: TUNE.zauberDauer - 1, pose: P_SCHWEBEN, action: A_SCHWEBEN, data: {} });
    puff(S, b.loc, T_GLITZER, b.x, b.y, 6, { spread: 6, vy: -14, color: C.teal });
    PS.Sim.say(b, 'excited', 2);
    freude(S, b, 'verspielt', 2);
    PS.emit(N('verwandelt'), { S, art: 'figur', id: b.id });
    return true;
  }
  function schein(S, c, f) {
    neu(S, 'schein', c, f | 0, 0, ortVon(c), TUNE.zauberDauer);
    puff(S, c.loc, T_GLITZER, c.x, c.y - 12, 8, { spread: 9, vy: -16, color: TRANK[f | 0] });
  }
  function regenbogen(S, loc, x, y) {
    neu(S, 'bogen', null, Math.round(x), Math.round(y), loc, 7);
    puff(S, loc, T_STERN, x, y - 14, 6, { spread: 16, vy: -10, color: C.yellow, life: 1.6 });
  }

  // Zauberstab: verwandelt bis zu drei Dinge in der Nähe; nichts da → Regenbogen und Sternenregen
  function zaubern(S, loc, x, level, wer) {
    loc = loc || home();
    rt(S);
    let n = 0;
    sfx(K_WAND, { at: wer || loc });
    puff(S, loc, T_GLITZER, x, PS.Loc.get(loc) ? PS.Loc.get(loc).floorY(level | 0) - 20 : 150, 10,
      { spread: 14, vy: -26, color: LICHT });
    for (let i = 0; i < S.objects.length && n < 3; i++) {
      const o = S.objects[i];
      if (o.held || o.level !== level || ortVon(o) !== loc || !istPflanze(o)) continue;
      if (Math.abs(o.x + typDef(o.type).w / 2 - x) <= 70 && blumeRiesig(S, o)) n++;
    }
    const pets = PS.Pets.list(S);
    for (let i = 0; i < pets.length && n < 3; i++) {
      const p = pets[i];
      if (ortVon(p) === loc && p.level === level && Math.abs(p.x - x) <= 70 && tierBunt(S, p)) n++;
    }
    for (let i = 0; i < S.chars.length && n < 3; i++) {
      const c = S.chars[i];
      if (c === wer || ortVon(c) !== loc || Math.abs(c.x - x) > 70 || c.level !== level) continue;
      if (schweben(S, c)) n++;
    }
    if (!n) {
      const L = PS.Loc.get(loc);
      regenbogen(S, loc, x, L ? L.floorY(level | 0) - 10 : 180);
    }
    daten(S).zauber++;
    if (wer) freude(S, wer, 'inspiriert', 2);
    return n;
  }

  // ---------------------------------------------------------------------------
  // Wunschbrunnen, Kessel, Trank
  const WUENSCHE = ['bogen', 'blumen', 'sterne', 'herzen'];
  function wunsch(S, c, o) {
    const d = daten(S), r = rect(o), cx = r.x + r.w / 2;
    const art = WUENSCHE[d.wuensche % WUENSCHE.length];
    d.wuensche++;
    o.state._glow = S.time;
    sfx(K_CHIMES, { at: o });
    if (art === 'bogen') regenbogen(S, o.loc, cx, r.y + 4);
    else if (art === 'blumen') puff(S, o.loc, 'flower', cx, r.y - 4, 10, { spread: 16, vy: -34, g: 30, life: 2 });
    else if (art === 'sterne') puff(S, o.loc, T_STERN, cx, r.y - 10, 10, { spread: 18, vy: -8, g: 24, life: 1.8, color: C.yellow });
    else puff(S, o.loc, 'heart', cx, r.y, 5, { spread: 10, vy: -20 });
    // manchmal eine Münze (sanft: höchstens ein paar am Tag, ohne geld oder mit „Geld aus“ nichts)
    if (einstellung('muenzen', true) !== false && PS.Wallet.enabled(S)) {
      if (d.muenzTag !== tag(S)) { d.muenzTag = tag(S); d.muenzen = 0; }
      if (d.muenzen < TUNE.muenzenProTag && U.chance(TUNE.muenzChance)) {
        d.muenzen++;
        PS.Wallet.earn(S, 1, { at: o, why: ID + ':wunschbrunnen' });
      }
    }
    if (c) { freude(S, c, 'inspiriert', 2); PS.Sim.say(c, 'excited', 2); }
    PS.emit(N('wunsch'), { S, c: c || null, o, art });
    return art;
  }

  function trinken(S, c, f) {
    f = U.clamp(f | 0, 0, TRANK.length - 1);
    sfx(K_WAND, { pitch: 1.2, volume: 0.7, at: c });
    schein(S, c, f);
    if (f === 1) schweben(S, c);
    else if (f === 2) puff(S, c.loc, T_STERN, c.x, c.y - 30, 8, { spread: 12, vy: -6, g: 30, life: 1.8, color: C.yellow });
    else if (f === 4) puff(S, c.loc, 'flower', c.x, c.y - 4, 6, { spread: 10, vy: -22 });
    else if (f === 0) puff(S, c.loc, 'heart', c.x, c.y - 26, 3, { vy: -14 });
    mehrSpass(c, 8);
    freude(S, c, 'inspiriert', 3);
    return f;
  }

  function trankFertig(S, c, o) {
    const f = (o.state.farbe | 0) % TRANK.length, r = rect(o);
    daten(S).traenke++;
    sfx(K_BUBBLE, { at: o });
    puff(S, o.loc, T_DAMPF, r.x + r.w / 2, r.y, 5, { spread: 5, vy: -18, life: 1.4, color: DAMPF[f] });
    // Trank in die Hand (KW1) und gleich trinken (itemUsed); mit voller Hand sofort wirken
    if (!c.item && PS.Sim.give(S, c, I_TRANK, { data: { f } })) {
      if (PS.Sim.useItem(S, c)) return;
      PS.Sim.take(S, c);
    }
    trinken(S, c, f);
  }

  // ---------------------------------------------------------------------------
  // Am Baum: Feentür und Mondblume an den Stamm stellen (newGame, added)
  function amBaum(S) {
    let baum = null, tuer = false, blume = false;
    for (const o of S.objects) {
      if (ortVon(o) !== home()) continue;
      if (o.type === TUER) tuer = true;
      else if (o.type === MOND) blume = true;
      else if (!baum && istBaum(o)) baum = o;
    }
    if (!baum) return;
    const at = (x, id, type) => PS.World.addObject(S, { type, loc: ortVon(baum), level: baum.level, x: baum.x + x, id: N(id) });
    if (!tuer) at(2, 'tuer_baum', TUER);
    if (!blume) at(30, 'mondblume_baum', MOND);
  }

  // Fee kommt (Dämmerung) bzw. geht (Morgen); bringt einen Zauberstab, falls keiner da ist
  function feeTakt(S) {
    const z = rt(S), da = feeZeit(S);
    if (da === z.feeAn) return;
    z.feeAn = da;
    if (!da) return;
    z.feeT0 = S.time;
    let tuer = null, stab = false;
    for (const o of S.objects) {
      if (o.type === TUER && !o.held && (!tuer || (ortVon(tuer) !== home() && ortVon(o) === home()))) tuer = o;
      if (o.type === STAB) stab = true;
    }
    if (!tuer) return;
    for (const c of S.chars) if (c.item === I_STAB) stab = true;
    const r = rect(tuer);
    sfx(K_SONG, { at: tuer });
    puff(S, tuer.loc, T_GLITZER, r.x + 5, r.y + 2, 8, { spread: 6, vy: -22, color: LICHT });
    PS.emit(N('fee'), { S, o: tuer });
    const d = daten(S);
    if (!stab && d.geschenkTag !== tag(S)) {
      const x = U.clamp(tuer.x - 14, 0, PS.Loc.of(tuer).width - 12);
      const o = PS.World.addObject(S, { type: STAB, loc: ortVon(tuer), level: tuer.level, x });
      if (o) { d.geschenkTag = tag(S); puff(S, tuer.loc, 'sparkle', x + 6, r.y, 6, { spread: 6 }); }
    }
  }

  // Regenbogenpony: Sommernächte (Elternschalter), morgens geht es wieder
  function ponyTakt(S) {
    const wahl = einstellung('pony', 'sommer');
    let pony = null;
    for (const o of S.objects) if (o.type === PONY) { pony = o; break; }
    const nacht = PS.Cal.phase(S) === 'nacht';
    const passt = wahl === 'immer' || (wahl === 'sommer' && PS.Cal.season(S) === 'sommer');
    const d = daten(S);
    if (!pony && nacht && passt && d.ponyTag !== tag(S)) {
      const L = PS.Loc.get(home());
      if (!L) return;
      const x = U.clamp(Math.round((L.entry && L.entry.x) || 380) + 16, 0, L.width - 24);
      const o = PS.World.addObject(S, { type: PONY, loc: home(), level: 0, x });
      if (!o) return;
      d.ponyTag = tag(S);
      sfx(K_NEIGH, { at: o });
      puff(S, o.loc, T_GLITZER, x + 12, L.floorY(0) - 20, 10, { spread: 12, vy: -20, color: C.pink });
    } else if (pony && !nacht && PS.Cal.phase(S) !== 'abend') {
      const r = rect(pony);
      regenbogen(S, ortVon(pony), r.x + 12, r.y + r.h);
      sfx(K_SONG, { pitch: 1.2, at: pony });
      PS.World.removeObject(S, pony.id, 'heimweg');
    }
  }

  // Ein Teilschritt: Verwandlungen weiterzählen und beenden (ohne Allokation)
  function tickZauber(S) {
    const z = S._zauber;
    if (!z || !z.liste.length) return;
    const L = z.liste;
    let j = 0;
    for (let i = 0; i < L.length; i++) {
      const e = L[i];
      if (S.time >= e.bis) {
        if (e.art === 'tier' && e.ref) fellZurueck(e.ref);
        else if (e.art === 'blume' && e.ref && sichtbar(S, e.loc)) PS.Sim.puff(S, e.loc, 'sparkle', e.ref.x + 4, (PS.Loc.of(e.ref).floorY(e.ref.level)) - 10, 4, { spread: 6 });
        continue;
      }
      if (e.art === 'tier' && e.ref) {
        const k = Math.floor((S.time - e.t0) * 2) % BUNT.length;   // höchstens alle 0,5 s eine neue Farbe
        if (k !== e.k) { e.k = k; fellSet(e.ref, BUNT[k]); }
      }
      L[j++] = e;
    }
    L.length = j;
  }

  // ---------------------------------------------------------------------------
  // Zeichnen
  const dx = (x, d, ox, w) => (d > 0 ? x + ox : x + 24 - ox - w);   // Pony spiegeln

  const TYPES = {};
  TYPES[TUER] = {
    w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'aussen', tags: ['zauber', 'deko'],
    catalog: { group: 'draussen', order: 70, price: 4 },
    spriteStates: ['zu', 'zu.nacht', 'offen', 'leer'],
    // Feenzeit: offen ohne Fee (sie fliegt draußen); angetippt: Fee schaut heraus; zu: Fensterchen hell bei Nacht
    sprite(o, S, night) { return feeZeit(S) ? S_TUER.leer : o.state.open > 0 ? S_TUER.offen : night ? S_TUER.nacht : S_TUER.zu; },
    draw(x, y, w, h, s, S, o, night) {
      const fee = feeZeit(S), auf = s.open > 0 || fee;
      R(x, y + 9, 10, 1, STEIN_D);                              // Stufe
      R(x + 3, y, 4, 1, RAHMEN); R(x + 1, y + 1, 8, 1, RAHMEN); R(x, y + 2, 10, 7, RAHMEN);
      if (auf) {
        R(x + 3, y + 1, 4, 1, C.lightWarm); R(x + 2, y + 2, 6, 7, C.lightWarm);
        R(x + 3, y + 3, 4, 5, LICHT);
        R(x - 2, y + 2, 3, 7, HOLZ); R(x - 2, y + 2, 1, 7, C.ink); P(x - 1, y + 5, C.yellow);   // Tür klappt auf
        if (!fee) {                                             // Fee schaut heraus
          P(x + 4, y + 3, HAAR); P(x + 5, y + 3, HAAR); R(x + 4, y + 4, 2, 2, HAUT);
          R(x + 4, y + 6, 2, 2, KLEID); P(x + 3, y + 5, FLUEGEL); P(x + 6, y + 5, FLUEGEL);
        }
      } else {
        R(x + 3, y + 1, 4, 1, HOLZ); R(x + 2, y + 2, 6, 7, HOLZ);
        R(x + 2, y + 2, 1, 7, HOLZ_H); R(x + 5, y + 4, 1, 5, HOLZ_D);
        R(x + 4, y + 2, 2, 2, night ? LICHT : C.lightWarm);    // rundes Fensterchen
        P(x + 6, y + 6, C.yellow);                              // Knauf
      }
      P(x + 8, y - 1, HOLZ_D); P(x + 8, y, C.yellow);           // Glöckchen
    },
    tap(S, o, r) {
      o.state.open = 1.6;
      sfx(K_CHIMES, { at: o });
      const cx = r ? r.cx || r.x + r.w / 2 : o.x + 5, y = r ? r.y : 170;
      puff(S, o.loc, T_GLITZER, cx, y + 2, 5, { spread: 5, vy: -20, color: LICHT });
      if (feeZeit(S)) rt(S).twirl = S.time;                    // Fee dreht eine Runde
    },
  };
  TYPES[PILZ] = {
    w: 30, h: 6, movable: true, layer: PS.LAYER.SMALL, place: 'aussen', tags: ['zauber', 'tanzen', 'garten'],
    catalog: { group: 'draussen', order: 71, price: 5 },
    // nach dem Antippen leuchten die Pilze nacheinander (einmal, 9 Bilder über 1,52 s), sonst das Ruhebild;
    // der Feenring im Gras folgt den Themenfarben (Jahreszeit, Gras-Ton) wie das Ortsbild
    spriteTheme: true,
    sprite(o, S) {
      const t = o.state._glow == null ? 99 : S.time - o.state._glow;
      return t >= 0 && t < PILZ_DAUER ? anim(S_PILZ_AN, t) : S_PILZ;
    },
    draw(x, y, w, h, s, S) {
      R(x + 1, y + 5, 28, 1, A.theme('grasDunkel', C.grassDark));     // Feenring im Gras
      const t = s._glow == null ? 99 : S.time - s._glow;
      for (let i = 0; i < 5; i++) {
        const mx = x + PX[i], top = y + 6 - PH[i];
        const lit = t >= i * 0.18 && t < i * 0.18 + 0.8;
        const hut = lit ? HUT_LIT : ROT;
        R(mx + 1, top + 2, 2, PH[i] - 2, STIEL);
        R(mx + 1, top, 2, 1, hut); R(mx, top + 1, 4, 2, hut);
        P(mx, top + 1, lit ? LICHT : ROT_H); P(mx + 3, top + 2, ROT_D);
        P(mx + 2, top + 1, C.white);
      }
    },
    tap(S, o, r) {
      o.state._glow = S.time;
      sfx(K_CHIMES, { at: o });
      puff(S, o.loc, T_GLITZER, r ? r.x + 15 : o.x + 15, r ? r.y : 180, 4, { spread: 13, vy: -16, color: LICHT });
    },
    use: {
      ads: { fun: 12 }, dur: 8, pose: P_TANZ, slots: [3, 15, 27], stages: ALLE, sfx: K_CHIMES,
      appeal(S) { return feeZeit(S) ? 1.4 : 1; },
      end(S, c, o, interrupted) {
        if (interrupted) return;
        freude(S, c, 'aufgeregt', 2);
        for (const b of S.chars) {                                // zu zweit oder dritt: Herzen
          if (b === c || !b.use || b.use.objId !== o.id) continue;
          PS.Life.bump(S, c, b, 2);
          puff(S, o.loc, 'heart', (c.x + b.x) / 2, c.y - 26, 2, { vy: -14 });
        }
      },
    },
  };
  TYPES[BRUNNEN] = {
    w: 20, h: 24, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['zauber', 'wasser', 'garten'],
    catalog: { group: 'draussen', order: 72, price: 8 },
    // Wasser leuchtet 1,6 s im Wechsel (4 Hz); der Schleier über der Öffnung ist Code (overlay)
    sprite(o, S) {
      const t = o.state._glow == null ? 99 : S.time - o.state._glow;
      return t >= 0 && t < 1.6 ? S_BRUNNEN_AN[Math.floor(t * 4) % 2] : S_BRUNNEN;
    },
    overlay(x, y, w, h, s, S) {
      const t = s._glow == null ? 99 : S.time - s._glow;
      if (!(t >= 0 && t < 1.6)) return;
      const g = A.g();
      g.globalAlpha = 0.35;
      R2(x + 4, y + 9, 12, 6, GLOW_A);
      g.globalAlpha = 1;
    },
    draw(x, y, w, h, s, S) {
      R(x + 8, y, 4, 1, C.roofDark); R(x + 6, y + 1, 8, 1, C.roof); R(x + 3, y + 2, 14, 1, C.roof);
      R(x + 1, y + 3, 18, 2, C.roof); R(x + 4, y + 2, 4, 1, C.roofLight); R(x + 2, y + 3, 6, 1, C.roofLight);
      R(x, y + 5, 20, 1, C.roofDark);
      R(x + 3, y + 6, 2, 10, HOLZ_D); R(x + 15, y + 6, 2, 10, HOLZ_D); R(x + 3, y + 6, 1, 10, HOLZ);
      R(x + 5, y + 8, 10, 1, HOLZ); R(x + 10, y + 9, 1, 2, SEIL);
      box(x + 8, y + 11, 5, 3, HOLZ); R(x + 9, y + 12, 3, 1, HOLZ_H);                 // Eimer
      const t = s._glow == null ? 99 : S.time - s._glow, glow = t < 1.6;
      R(x + 2, y + 15, 16, 1, glow ? (Math.floor(t * 4) % 2 ? GLOW_A : GLOW_B) : WASSER);
      box(x, y + 16, 20, 8, STEIN);
      R(x + 1, y + 17, 18, 1, STEIN_H);
      R(x + 6, y + 18, 1, 2, STEIN_D); R(x + 13, y + 18, 1, 2, STEIN_D); R(x + 1, y + 20, 18, 1, STEIN_D);
      R(x + 3, y + 21, 1, 2, STEIN_D); R(x + 10, y + 21, 1, 2, STEIN_D); R(x + 16, y + 21, 1, 2, STEIN_D);
      if (glow) { const g = A.g(); g.globalAlpha = 0.35; R(x + 4, y + 9, 12, 6, GLOW_A); g.globalAlpha = 1; }
    },
    tap(S, o, r) {
      o.state._glow = S.time;
      sfx(K_BUBBLE, { at: o });
      puff(S, o.loc, T_GLITZER, r ? r.x + 10 : o.x + 10, r ? r.y + 12 : 170, 6, { spread: 6, vy: -24, color: GLOW_A });
    },
    use: {
      ads: { fun: 8 }, dur: 4, pose: P_WUNSCH, slots: [10], stages: ALLE, sfx: K_BUBBLE,
      end(S, c, o, interrupted) { if (!interrupted) wunsch(S, c, o); },
    },
  };
  TYPES[KESSEL] = {
    w: 14, h: 12, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['zauber', 'spielzeug'],
    state: { farbe: 0 }, persist: ['on', 'v', 'farbe'],
    catalog: { group: 'spielen', order: 73, price: 6 },
    // Trankfarbe s.farbe, Blubberblase als 3-Bild-Animation; bunte Dämpfe und Blasen nach dem Antippen: overlay
    sprite(o, S) { return anim(S_KESSEL[((o.state.farbe | 0) % TRANK.length + TRANK.length) % TRANK.length], S.time); },
    overlay(x, y, w, h, s, S) {
      const f = ((s.farbe | 0) % TRANK.length + TRANK.length) % TRANK.length, g = A.g();
      for (let k = 0; k < 3; k++) {                                 // bunte Dämpfe, langsam
        const ph = (S.time * 0.5 + k / 3) % 1;
        g.globalAlpha = 0.75 * (1 - ph);
        R2(x + 3 + k * 3 + Math.round(Math.sin(S.time * 1.3 + k * 2)), y - Math.round(ph * 9), 2, 2, DAMPF[(f + k) % DAMPF.length]);
      }
      g.globalAlpha = 1;
      const t = s._glow == null ? 99 : S.time - s._glow;
      if (t >= 0 && t < 1) { R2(x + 5, y - 1, 1, 1, TRANK_H[f]); R2(x + 9, y, 1, 1, TRANK_H[f]); }   // Blasen nach dem Antippen
    },
    draw(x, y, w, h, s, S) {
      const f = (s.farbe | 0) % TRANK.length, g = A.g();
      for (let k = 0; k < 3; k++) {                                 // bunte Dämpfe, langsam
        const ph = (S.time * 0.5 + k / 3) % 1;
        g.globalAlpha = 0.75 * (1 - ph);
        R(x + 3 + k * 3 + Math.round(Math.sin(S.time * 1.3 + k * 2)), y - Math.round(ph * 9), 2, 2, DAMPF[(f + k) % DAMPF.length]);
      }
      g.globalAlpha = 1;
      R(x, y + 2, 14, 2, C.ink); R(x + 2, y + 2, 10, 1, TRANK[f]); R(x + 1, y + 3, 12, 1, KES_H);
      R(x + 1, y + 4, 12, 7, C.ink); R(x, y + 5, 14, 5, C.ink);
      R(x + 2, y + 4, 10, 6, KES); R(x + 1, y + 5, 12, 4, KES);
      R(x + 9, y + 5, 3, 4, KES_D); R(x + 2, y + 5, 2, 2, KES_H);
      P(x + 6, y + 6, C.yellow); P(x + 5, y + 7, mix(C.yellow, KES, 0.4));      // Sternchen
      R(x + 2, y + 10, 2, 2, C.ink); R(x + 10, y + 10, 2, 2, C.ink);           // Füße
      const t = s._glow == null ? 99 : S.time - s._glow;
      if (Math.floor(S.time * 2) % 2 || t < 1) P(x + 3 + (Math.floor(S.time * 0.7) % 7), y + 1, TRANK_H[f]);
      if (t < 1) { P(x + 5, y - 1, TRANK_H[f]); P(x + 9, y, TRANK_H[f]); }
    },
    tap(S, o, r) {
      const s = o.state;
      s.farbe = ((s.farbe | 0) + 1) % TRANK.length;                // Durchwechseln
      s._glow = S.time;
      sfx(K_BUBBLE, { at: o });
      const cx = r ? r.x + 7 : o.x + 7, y = r ? r.y : 178;
      puff(S, o.loc, 'bubble', cx, y + 1, 3, { spread: 4, vy: -16 });
      puff(S, o.loc, T_DAMPF, cx, y, 3, { spread: 4, vy: -14, life: 1.4, color: DAMPF[s.farbe] });
    },
    tick(S, o, dt) {                                                // Dampfwölkchen (nur im sichtbaren Ort)
      const s = o.state;
      if (o.held || !sichtbar(S, o.loc)) return;
      s._dampf = (s._dampf == null ? 0.5 : s._dampf) - dt;
      if (s._dampf > 0) return;
      s._dampf = 1.6;
      const L = PS.Loc.of(o);
      PS.Sim.puff(S, o.loc, T_DAMPF, o.x + 7, L.floorY(o.level) - 13, 1, { spread: 3, vy: -12, life: 1.6, color: DAMPF[(s.farbe | 0) % DAMPF.length] });
    },
    use: {
      ads: { fun: 10 }, dur: 6, pose: P_RUEHREN, slots: [-4], stages: ALLE, sfx: K_BUBBLE,
      end(S, c, o, interrupted) { if (!interrupted) trankFertig(S, c, o); },
    },
  };
  TYPES[MOND] = {
    w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['zauber', 'pflanze', 'deko'],
    catalog: { group: 'draussen', order: 74, price: 2 },
    spriteStates: ['zu', 'offen'],
    sprite(o, S, night) { return night || o.state.open > 0 ? S_MOND.offen : S_MOND.zu; },
    draw(x, y, w, h, s, S, o, night) {
      R(x + 4, y + 4, 2, 6, C.grassDark);
      R(x + 1, y + 6, 3, 2, C.green); R(x + 6, y + 7, 3, 2, C.green); P(x + 1, y + 6, C.grassLight);
      if (night || s.open > 0) {
        R(x + 3, y, 4, 5, BLUETE); R(x + 1, y + 1, 8, 3, BLUETE);
        R(x + 1, y + 3, 8, 1, BLUETE_D); R(x + 4, y + 1, 2, 2, C.yellow); P(x + 3, y, C.white);
      } else {
        R(x + 4, y, 2, 1, KNOSPE); R(x + 3, y + 1, 4, 4, KNOSPE); P(x + 3, y + 1, KNOSPE_H); R(x + 6, y + 2, 1, 3, KNOSPE_D);
      }
    },
    tap(S, o, r) {
      o.state.open = 1.6;
      sfx(K_CHIMES, { pitch: 1.5, volume: 0.6, at: o });
      puff(S, o.loc, T_GLITZER, r ? r.x + 5 : o.x + 5, r ? r.y + 1 : 180, 4, { spread: 4, vy: -14, color: LICHT });
    },
  };
  TYPES[STAB] = {
    w: 12, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides', tags: ['ding', 'zauber', 'spielzeug'],
    item: I_STAB, catalog: { group: 'spielen', order: 75, price: 3 },
    // 1 s nach dem Zaubern leuchtet der Stern mit Funkeln (24×24, ragt 2 px über das Rechteck)
    sprite(o, S) {
      const t = o.state._glow == null ? 99 : S.time - o.state._glow;
      return t >= 0 && t < 1 ? anim(S_STAB_AN, t) : S_STAB;
    },
    draw(x, y, w, h, s, S) {
      const t = s._glow == null ? 99 : S.time - s._glow, st = t < 1 ? LICHT : C.yellow;
      P(x + 6, y, st); R(x + 4, y + 1, 5, 1, st); R(x + 5, y + 2, 3, 1, st); P(x + 4, y + 3, st); P(x + 8, y + 3, st);
      P(x + 6, y + 1, C.white);
      R(x + 6, y + 3, 1, 4, C.white);
      box(x + 2, y + 6, 8, 4, HALTER); R(x + 3, y + 7, 6, 1, HALTER_H);
      P(x + 4, y + 8, C.yellow); P(x + 7, y + 8, C.yellow);
      if (t < 1) { P(x + 2, y + 1, LICHT); P(x + 10, y + 2, LICHT); P(x + 6, y - 2, LICHT); }
    },
    tap(S, o, r) {
      o.state._glow = S.time;
      zaubern(S, ortVon(o), r ? r.x + r.w / 2 : o.x + 6, o.level, null);
    },
    use: {
      ads: { fun: 10 }, dur: 3, pose: P_ZAUBERN, slots: [-3], stages: ALLE, sfx: K_WAND,
      end(S, c, o, interrupted) { if (!interrupted) { o.state._glow = S.time; zaubern(S, ortVon(c), c.x + (c.dir || 1) * 20, c.level, c); } },
    },
  };
  TYPES[PONY] = {
    w: 24, h: 18, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['zauber', 'tier'],
    state: { dir: 1 }, persist: ['on', 'v', 'dir'],
    // steht (Schweif schwingt) oder trabt; nach links gespiegelt, nach dem Antippen ein kleiner Hüpfer (spriteOpts)
    sprite(o, S) { return ponyBild(o.state, S); },
    spriteOpts(o, S) { return ponyLage(o.state, S); },
    draw(x, y, w, h, s, S) {
      const d = s.dir < 0 ? -1 : 1;
      const lauf = s._lauf ? 1 + (Math.floor(S.time * 6) % 2) : 0;   // 0 steht, 1/2 Schrittwechsel
      if (s._hop != null && S.time - s._hop < 0.4) y -= 2;
      for (let i = 0; i < 4; i++) {
        const lx = dx(x, d, LEG[i], 2), up = lauf && i % 2 === lauf - 1 ? 1 : 0;
        R(lx, y + 12, 2, 5 - up, KOERPER_D); R(lx, y + 17 - up, 2, 1, HUF);
      }
      const sw = Math.round(Math.sin(S.time * 3));
      R(dx(x, d, 1, 3), y + 5 + sw, 3, 2, RB[0]); R(dx(x, d, 0, 3), y + 7 + sw, 3, 2, RB[2]); R(dx(x, d, 1, 3), y + 9, 3, 2, RB[4]);
      box(dx(x, d, 4, 14), y + 5, 14, 8, KOERPER);
      R(dx(x, d, 5, 12), y + 11, 12, 1, KOERPER_D);
      box(dx(x, d, 15, 5), y + 2, 5, 7, KOERPER);
      box(dx(x, d, 17, 7), y, 7, 6, KOERPER);
      R(dx(x, d, 21, 3), y + 3, 3, 2, MAUL);
      P(dx(x, d, 20, 1), y + 2, C.ink); P(dx(x, d, 19, 1), y + 4, C.cheek); P(dx(x, d, 18, 1), y - 1, KOERPER_D);
      for (let i = 0; i < 6; i++) R(dx(x, d, 15, 2), y + i, 2, 1, RB[i]);          // Mähne
    },
    tap(S, o, r) {
      const s = o.state;
      s.wiggle = 1;
      s._hop = S.time;
      sfx(K_NEIGH, { at: o });
      const cx = r ? r.x + 12 : o.x + 12, y = r ? r.y : 170;
      for (let i = 0; i < 3; i++) puff(S, o.loc, T_GLITZER, cx - 8 + i * 8, y + 2, 2, { spread: 4, vy: -18, color: RB[i * 2] });
    },
    tick(S, o, dt) {                                                // trabt langsam durch den Garten
      const s = o.state;
      if (o.held || o.fallY != null || s._reiter || (o.occ && o.occ[0])) { s._lauf = false; return; }
      s._warte = (s._warte == null ? 2 : s._warte) - dt;
      if (s._warte > 0) return;
      const L = PS.Loc.of(o), maxX = Math.min(L.width, GARTEN_X) - 24;
      if (s._ziel == null) {
        let z = U.clamp(Math.round(o.x + U.rand(-40, 40)), 0, maxX);
        if (L.isOutdoor && !L.isOutdoor(z + 12, L.floorY(o.level) - 4)) z = U.clamp(Math.round(2 * o.x - z), 0, maxX);
        if (L.isOutdoor && !L.isOutdoor(z + 12, L.floorY(o.level) - 4)) { s._warte = 3; return; }
        s._ziel = z;
      }
      const d = s._ziel - o.x, step = TUNE.ponyTempo * dt;
      if (Math.abs(d) <= step) {
        o.x = s._ziel; s._ziel = null; s._lauf = false; s._warte = U.rand(2, 6);
      } else {
        o.x = U.clamp(o.x + (d > 0 ? step : -step), 0, maxX);
        s.dir = d > 0 ? 1 : -1;
        s._lauf = true;
      }
    },
    use: {
      ads: { fun: 14 }, dur: 7, pose: P_REITEN, slots: [11], sitY: 9, stages: ALLE, sfx: K_NEIGH,
      appeal() { return 1.5; },
      start(S, c, o) { o.state._reiter = true; o.state._lauf = false; },
      end(S, c, o, interrupted) {
        o.state._reiter = false;
        if (interrupted) return;
        freude(S, c, 'aufgeregt', 3);
        puff(S, o.loc, T_GLITZER, c.x, c.y - 4, 6, { spread: 10, vy: -16, color: C.pink });
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Render-Hooks: Riesenblumen, Regenbogen, Funkeln (45), Leuchten bei Nacht (75), Fee (77)
  function blumeZeichnen(e, S, L) {
    const o = e.ref, t = typDef(o.type);
    if (!t || o.held) return;
    const g = Math.min(1, (S.time - e.t0) / 0.6, (e.bis - S.time) / 0.6);
    if (g <= 0) return;
    const by = L.floorY(o.level) + (o.fallY != null ? o.fallY : 0), H = Math.round(6 + 20 * g);
    for (let k = 0; k < 3; k++) {
      const fx = Math.round(o.x + (t.w * (k + 1)) / 4), hh = H - (k === 1 ? 0 : 5), ci = ((k + o.x) | 0) % RIESEN.length;
      R(fx, by - hh, 1, hh, C.grassDark);                             // Stängel wächst: Code
      // Blatt (Pivot = fx+1, Stängelmitte) und Blütenkopf (Pivot = Stängelspitze) als Bild, sonst Rechtecke
      if (!bild(S_BLATT, fx + 1, by - Math.round(hh / 2))) R(fx + 1, by - Math.round(hh / 2), 3, 2, C.green);
      if (bild(S_RIESEN[ci], fx, by - hh)) continue;
      const col = RIESEN[ci];
      R(fx - 2, by - hh - 3, 5, 3, col); R(fx - 1, by - hh - 4, 3, 5, col);
      P(fx, by - hh - 2, C.yellow); P(fx - 1, by - hh - 3, C.white);
    }
  }
  function bogenZeichnen(e, S) {
    const a = Math.min(1, (S.time - e.t0) / 0.5, (e.bis - S.time) / 0.8);
    if (a <= 0) return;
    const g = A.g();
    g.globalAlpha = 0.85 * a;
    if (!bild(S_BOGEN, e.x, e.y)) {                                    // Pivot = Mitte der Grundlinie
      for (let i = 0; i < BOGEN.length; i += 4) R(e.x + BOGEN[i], e.y - BOGEN[i + 1], 2, BOGEN[i + 2], RB[BOGEN[i + 3]]);
    }
    g.globalAlpha = 1;
  }
  function funkeln(x, y, S, k0, col) {
    for (let k = 0; k < 4; k++) {
      const a = S.time * 2 + k * 1.57;
      const px = Math.round(x + Math.cos(a) * 9), py = Math.round(y + Math.sin(a) * 9);
      P(px, py, col);
      if (Math.floor(S.time * 4 + k + k0) % 2) { P(px - 1, py, col); P(px + 1, py, col); }
    }
  }
  function zaubereiZeichnen(A2, S, view) {
    const z = S._zauber;
    if (!z || !z.liste.length) return;
    const vl = view.loc || home(), L = PS.Loc.get(vl);
    if (!L) return;
    for (let i = 0; i < z.liste.length; i++) {
      const e = z.liste[i];
      if (e.loc !== vl) continue;
      if (e.art === 'blume' && e.ref) blumeZeichnen(e, S, L);
      else if (e.art === 'bogen') bogenZeichnen(e, S);
      else if (e.art === 'schein' && e.ref) funkeln(e.ref.x, e.ref.y - 12, S, 0, TRANK_H[e.x % TRANK_H.length]);
      else if (e.art === 'figur' && e.ref) { P(e.ref.x - 3, e.ref.y + 1, LICHT); P(e.ref.x + 3, e.ref.y, GLOW_A); P(e.ref.x, e.ref.y + 2, C.pink); }
      else if (e.art === 'tier' && e.ref) funkeln(e.ref.x, e.ref.y - 6, S, 1, LICHT);
    }
  }

  // Schein-Bild eines leuchtenden Dings (art: <typ>.schein[.<zustand>]); das Pony leuchtet als Ganzes (leuchtenZeichnen)
  function scheinBild(o, ty, fee) {
    const s = o.state;
    if (ty === TUER) return fee ? S_TUER_SCHEIN.leer : s.open > 0 ? S_TUER_SCHEIN.offen : S_TUER_SCHEIN.zu;
    if (ty === MOND) return S_MOND_SCHEIN;
    if (ty === PILZ) return S_PILZ_SCHEIN;
    if (ty === KESSEL) return S_KESSEL_SCHEIN[((s.farbe | 0) % TRANK.length + TRANK.length) % TRANK.length];
    return S_BRUNNEN_SCHEIN;
  }

  // Selbstleuchtendes bei Nacht über dem Nachtschleier (03 §1.8), weich nach Dunkelheit überblendet
  function leuchtenZeichnen(A2, S, view) {
    const nf = 1 - PS.Cal.daylight(S);
    if (nf < 0.05) return;
    const vl = view.loc || home(), L = PS.Loc.get(vl);
    if (!L) return;
    const g = A.g(), fee = feeZeit(S);
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.held || ortVon(o) !== vl) continue;
      const ty = o.type;
      if (ty !== TUER && ty !== MOND && ty !== PILZ && ty !== KESSEL && ty !== PONY && ty !== BRUNNEN) continue;
      const t = typDef(ty), x = o.x, y = L.floorY(o.level) - t.h + (o.fallY != null ? o.fallY : 0);
      g.globalAlpha = 0.1 * nf;                                      // Schein in zwei Stufen
      if (ty === TUER) { R(x - 3, y - 2, 16, 12, C.lightWarm); R(x - 1, y, 12, 10, C.lightWarm); }
      else if (ty === MOND) { R(x - 2, y - 2, 14, 8, LICHT); R(x, y - 1, 10, 6, LICHT); }
      else if (ty === PILZ) R(x + 1, y + 2, 28, 4, C.lightWarm);
      g.globalAlpha = nf;
      // HD: leuchtende Teile als Schein-Bild (Anker unten links bzw. Pivot), weich überblendet wie bisher
      if (ty === PONY) {                                             // genau über dem Pony: Spiegeln, Hüpfer, Wackeln
        g.globalAlpha = 0.85 * nf;
        const s = o.state, lage = ponyLage(s, S);
        const wv = s.wiggle > 0 ? Math.round(Math.sin(S.time * 30) * Math.min(1, s.wiggle) * 3) / 2 : 0;
        if (bild(ponyBild(s, S), x + wv, y + t.h + lage.dy, lage.flip)) continue;
      } else if (bild(scheinBild(o, ty, fee), x, y + t.h)) continue;
      if (ty === TUER) {
        if (fee || o.state.open > 0) { R(x + 2, y + 2, 6, 7, C.lightWarm); R(x + 3, y + 3, 4, 5, LICHT); } else R(x + 4, y + 2, 2, 2, LICHT);
      } else if (ty === MOND) {
        R(x + 3, y, 4, 5, LICHT); R(x + 1, y + 1, 8, 3, LICHT); R(x + 4, y + 1, 2, 2, C.yellow);
      } else if (ty === PILZ) {
        for (let k = 0; k < 5; k++) { const top = y + 6 - PH[k]; P(x + PX[k] + 2, top + 1, LICHT); P(x + PX[k] + 1, top, C.lightWarm); }
      } else if (ty === KESSEL) {
        R(x + 2, y + 2, 10, 1, TRANK_H[(o.state.farbe | 0) % TRANK_H.length]);
      } else if (ty === PONY) {                                      // Zauberpony leuchtet selbst
        g.globalAlpha = 0.85 * nf;
        TYPES[PONY].draw(x, y, 24, 18, o.state, S);
      } else if (ty === BRUNNEN) {
        R(x + 2, y + 15, 16, 1, GLOW_B);
      }
    }
    g.globalAlpha = 1;
  }

  // Fee: 6 px, fliegt um ihre Tür, Glitzerspur aus früheren Bahnpunkten (ohne Zustand, ohne Zufall)
  let FX = 0, FY = 0;
  function bahn(bx, by, t, tw) {
    FX = bx + Math.round(Math.sin(t * 0.9) * 26 + Math.sin(t * 2.3) * 5);
    FY = by - 12 + Math.round(Math.sin(t * 1.7) * 7);
    if (tw >= 0 && tw < 2) { FX += Math.round(Math.cos(tw * 6) * 8); FY += Math.round(Math.sin(tw * 6) * 6); }
  }
  function feeZeichnen(A2, S, view) {
    if (!feeZeit(S)) return;
    const vl = view.loc || home(), L = PS.Loc.get(vl);
    if (!L) return;
    let tuer = null;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.type === TUER && !o.held && ortVon(o) === vl) { tuer = o; break; }
    }
    if (!tuer) return;
    const z = S._zauber, bx = tuer.x + 5, by = L.floorY(tuer.level) - 10;
    const raus = z ? Math.min(1, Math.max(0, (S.time - z.feeT0) / 1.5)) : 1;
    const tw = z ? S.time - z.twirl : -1, g = A.g();
    for (let k = 6; k >= 1; k--) {                                    // Glitzerspur
      bahn(bx, by, S.time - k * 0.12, tw - k * 0.12);
      g.globalAlpha = 0.9 - k * 0.12;
      P(Math.round(bx + (FX - bx) * raus), Math.round(by + 4 + (FY - by - 4) * raus) + 1, TRAIL[k % TRAIL.length]);
    }
    bahn(bx, by, S.time, tw);
    const x = Math.round(bx + (FX - bx) * raus), y = Math.round(by + 4 + (FY - by - 4) * raus);
    g.globalAlpha = 0.16;
    R(x - 2, y - 6, 5, 8, LICHT); R(x - 3, y - 4, 7, 4, LICHT);
    g.globalAlpha = 1;
    if (bild(S_FEE[Math.floor(S.time * 4) % 2 ? 1 : 0], x, y)) return;   // Flügel oben/unten, Pivot = (x, y)
    if (Math.floor(S.time * 4) % 2) { R(x - 3, y - 4, 2, 2, FLUEGEL); R(x + 2, y - 4, 2, 2, FLUEGEL); }
    else { R(x - 3, y - 2, 2, 1, FLUEGEL); R(x + 2, y - 2, 2, 1, FLUEGEL); }
    P(x - 1, y - 6, HAAR); P(x, y - 6, HAAR);
    R(x - 1, y - 5, 2, 2, HAUT);
    R(x - 1, y - 3, 2, 2, KLEID); R(x - 2, y - 1, 4, 1, KLEID);
    P(x + 2, y - 3, LICHT);
  }

  // ---------------------------------------------------------------------------
  // Posen
  const poses = {};
  poses[P_TANZ] = {
    face: 'happy',
    arms(t) { return ARMS[Math.floor(t * 3) % 2 ? 3 : 0]; },
    bob(t) { return Math.round(Math.sin(t * 6)); },
    fx: { every: 0.9, run(S, c, o) {
      if (!o) return;
      o.state._glow = S.time;
      puff(S, o.loc, U.chance(0.5) ? 'note' : T_GLITZER, c.x, c.y - 22, 1, { vy: -16, color: LICHT });
    } },
  };
  poses[P_WUNSCH] = {
    face: 'happy',
    arms(t) { return t > 2.6 ? ARMS[3] : ARMS[0]; },
    fx: { every: 1.2, run(S, c, o) { if (o) puff(S, o.loc, T_GLITZER, c.x, c.y - 20, 2, { spread: 3, vy: -12, color: GLOW_A }); } },
  };
  poses[P_RUEHREN] = {
    face: 'happy',
    arms(t) { return ARMS[Math.floor(t * 3) % 2 ? 2 : 0]; },
    overlay(S, c, F) {                                              // Rührlöffel, Pivot = F.handR
      if (F && F.handR && !bild(S_O_RUEHREN, F.handR.x, F.handR.y, c.dir < 0)) R(F.handR.x, F.handR.y, 1, 6, HOLZ_D);
    },
    fx: { every: 1.1, run(S, c, o) {
      if (!o) return;
      const L = PS.Loc.of(o);
      puff(S, o.loc, 'bubble', o.x + 7, L.floorY(o.level) - 11, 2, { spread: 4, vy: -12 });
      if (U.chance(0.4)) sfx(K_BUBBLE, { volume: 0.5, at: o });
    } },
  };
  poses[P_ZAUBERN] = {
    face: 'happy',
    arms() { return ARMS[2]; },
    overlay(S, c, F) {
      if (c.item || !F || !F.handR) return;
      const x = F.handR.x, y = F.handR.y;
      if (bild(S_O_ZAUBERN, x, y, c.dir < 0)) return;                  // Zauberstab, Pivot = F.handR
      R(x, y - 5, 1, 5, C.white); P(x, y - 8, C.yellow); R(x - 1, y - 7, 3, 1, C.yellow); P(x, y - 6, C.yellow);
    },
    fx: { every: 0.8, run(S, c, o) { puff(S, c.loc, T_GLITZER, c.x + 5, c.y - 28, 2, { spread: 3, vy: -10, color: LICHT }); } },
  };
  poses[P_SCHWEBEN] = {
    face: 'wow',
    arms(t) { return ARMS[Math.floor(t * 1.5) % 2 ? 3 : 1]; },
    bob(t) { return -5 + Math.round(Math.sin(t * 3)); },
  };
  poses[P_STAUNEN] = {
    face: 'wow',
    arms(t) { return Math.floor(t) % 3 === 2 ? ARMS[3] : ARMS[0]; },
  };
  poses[P_REITEN] = {
    sitting: true, face: 'happy',
    arms(t) { return Math.floor(t * 1.5) % 4 === 0 ? ARMS[3] : ARMS[0]; },
    bob(t) { return Math.round(Math.sin(t * 6)); },
    fx: { every: 0.7, run(S, c, o) { if (o) puff(S, o.loc, T_GLITZER, c.x - 10 * (o.state.dir || 1), c.y + 6, 1, { vy: -6, color: RB[Math.floor(S.time * 2) % RB.length] }); } },
  };
  poses[P_TRINKEN] = {
    face: 'happy',
    arms(t) { return ARMS[Math.floor(t * 2) % 2 ? 2 : 0]; },
  };

  // ---------------------------------------------------------------------------
  // Klänge (Spitze ≤ 0,20, weiche Einsätze, C-Dur-Pentatonik)
  const sounds = {};
  sounds[K_CHIMES] = function (A2, c, d, t, p, v) {
    const fs = [1047, 1175, 1319, 1568, 1760];
    let end = t;
    for (let i = 0; i < fs.length; i++) end = A2.T(c, d, t + i * 0.07, { f: fs[i] * p, a: 0.004, r: 0.35, v: 0.08 * v });
    A2.T(c, d, t + 0.3, { f: 3520 * p, a: 0.003, r: 0.25, v: 0.02 * v });
    return end;
  };
  sounds[K_WAND] = function (A2, c, d, t, p, v) {
    A2.T(c, d, t, { w: 'triangle', f: 600 * p, f2: 1800 * p, gl: 0.25, a: 0.01, r: 0.3, v: 0.07 * v });
    A2.N(c, d, t + 0.05, { f: 3000 * p, q: 2, a: 0.02, r: 0.3, v: 0.07 * v });
    A2.T(c, d, t + 0.18, { f: 2093 * p, a: 0.003, r: 0.25, v: 0.06 * v, vib: [12, 10] });
    return A2.T(c, d, t + 0.26, { f: 2637 * p, a: 0.003, r: 0.3, v: 0.05 * v, vib: [12, 10] });
  };
  sounds[K_BUBBLE] = function (A2, c, d, t, p, v) {
    A2.T(c, d, t, { f: 300 * p, f2: 700 * p, gl: 0.06, a: 0.004, r: 0.08, v: 0.16 * v });
    A2.T(c, d, t + 0.09, { f: 380 * p, f2: 880 * p, gl: 0.06, a: 0.004, r: 0.08, v: 0.13 * v });
    return A2.T(c, d, t + 0.2, { f: 270 * p, f2: 620 * p, gl: 0.06, a: 0.004, r: 0.1, v: 0.12 * v });
  };
  sounds[K_SONG] = function (A2, c, d, t, p, v) {
    const fs = [784, 880, 1047, 880, 1175, 1047];
    let end = t;
    for (let i = 0; i < fs.length; i++) end = A2.T(c, d, t + i * 0.16, { w: 'triangle', f: fs[i] * p, a: 0.01, h: 0.05, r: 0.3, v: 0.09 * v });
    return end;
  };
  sounds[K_NEIGH] = function (A2, c, d, t, p, v) {
    return A2.T(c, d, t, { w: 'triangle', fc: [[0, 520 * p], [0.15, 740 * p], [0.45, 440 * p]], a: 0.03, h: 0.15, r: 0.3,
      v: 0.12 * v, vib: [9, 22], lp: 2200 });
  };

  // ---------------------------------------------------------------------------
  // Aktionen
  const actions = {};
  actions[A_FEE] = {   // Kinder schauen in der Dämmerung der Fee zu
    band: 'wunsch', stages: KINDER, cooldown: 240,
    plan(S, c, ctx) {
      if (!feeZeit(S)) return null;
      const o = ctx.nearest(c, istTuer, { free: false });
      return o ? { score: 28, target: o.id } : null;
    },
    run(S, c, plan) {
      const o = PS.Sim.findObj(S, plan.target);
      return !!o && PS.Sim.walkTo(S, c, o, { action: A_FEE, obj: o.id });
    },
    arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 5, pose: P_STAUNEN, action: A_FEE, data: { obj: goal.obj } }); },
    done(S, c, data, interrupted) {
      if (interrupted) return;
      mehrSpass(c, 12);
      freude(S, c, 'aufgeregt', 2);
      PS.Sim.say(c, 'excited', 2);
      puff(S, c.loc, T_GLITZER, c.x, c.y - 24, 4, { spread: 6, vy: -14, color: LICHT });
    },
  };
  function zielFigur(S, c, ctx) {
    for (const b of ctx.chars) if (b !== c && ortVon(b) === ortVon(c) && b.level === c.level && Math.abs(b.x - c.x) < 80 && frei(b)) return b;
    return null;
  }
  actions[A_VERZ] = {  // Figur lässt eine andere schweben (Rad: Zauberstab)
    band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 120,
    ring: { icon: I_ICON_STAB, on: 'char', when: (S, a) => a.item === I_STAB },
    plan(S, c, ctx) {
      if (c.item !== I_STAB) return null;
      const b = zielFigur(S, c, ctx);
      return b ? { score: 22, target: b.id } : null;
    },
    run(S, c, plan) {
      const b = PS.Sim.findChar(S, plan.target);
      if (!b) return false;
      c.dir = b.x >= c.x ? 1 : -1;
      sfx(K_WAND, { at: c });
      if (PS.Sim.busy(S, c, { dur: 1.6, pose: P_ZAUBERN, action: A_VERZ, data: { ziel: b.id } })) return true;
      return plan.fromUser ? schweben(S, b) : false;
    },
    done(S, c, data, interrupted) {
      if (interrupted) return;
      if (schweben(S, PS.Sim.findChar(S, data.ziel))) freude(S, c, 'verspielt', 2);
    },
  };
  actions[A_TIER] = {  // Figur macht ein Tier regenbogenbunt (Rad am Tier)
    band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 180,
    ring: { icon: I_ICON_BUNT, on: 'pet', when: (S, a) => a.item === I_STAB },
    plan(S, c, ctx) {
      if (c.item !== I_STAB) return null;
      for (const p of ctx.pets) if (ortVon(p) === ortVon(c) && Math.abs(p.x - c.x) < 60 && !verzaubert(S, p.id)) return { score: 18, target: p.id };
      return null;
    },
    run(S, c, plan) {
      const p = PS.Pets.find(S, plan.target);
      if (!p) return false;
      sfx(K_WAND, { at: c });
      if (PS.Sim.busy(S, c, { dur: 1.6, pose: P_ZAUBERN, action: A_TIER, data: { tier: p.id } })) return true;
      return plan.fromUser ? tierBunt(S, p) : false;
    },
    done(S, c, data, interrupted) { if (!interrupted && tierBunt(S, PS.Pets.find(S, data.tier))) freude(S, c, 'verspielt', 2); },
  };
  actions[A_SCHWEBEN] = {   // nur für busy beim Schweben: nie autonom
    plan() { return null; },
    run() { return false; },
    done(S, c) {
      sfx('land', { pitch: 1.3, volume: 0.6 });
      puff(S, c.loc, T_GLITZER, c.x, c.y, 4, { spread: 6, vy: -10, color: GLOW_A });
    },
  };

  // ---------------------------------------------------------------------------
  // Hand-Dinge, Partikel, Symbole
  const items = {};
  // Hand-Dinge: sprite für die HD-Figuren (hd/figuren: Name oder Funktion (c, F), Pivot = F.handR); draw zeichnet
  // bis dahin dasselbe Bild über A.spr, sonst Rechtecke
  items[I_STAB] = {
    sprite: S_I_STAB,
    draw(x, y, dir) {
      if (bild(S_I_STAB, x, y, dir < 0)) return;
      R(x, y - 5, 1, 5, C.white); P(x, y - 8, C.yellow); R(x - 1, y - 7, 3, 1, C.yellow); P(x, y - 6, C.yellow); P(x + 1, y - 8, LICHT);
    },
    use: { ads: { fun: 10 }, dur: 1.5, pose: P_ZAUBERN },
    wert: 2, objType: STAB, stages: ALLE,
  };
  items[I_TRANK] = {
    // Farbe des gemischten Tranks (c.itemData.f); draw kennt die Figur nicht und bleibt beim lila Trank
    sprite(c) {
      const f = c && c.itemData && typeof c.itemData.f === 'number' ? c.itemData.f | 0 : -1;
      return f >= 0 && f < S_I_TRANK_F.length ? S_I_TRANK_F[f] : S_I_TRANK;
    },
    draw(x, y, dir) {
      if (bild(S_I_TRANK, x, y, dir < 0)) return;
      P(x, y - 6, HOLZ_D); R(x, y - 5, 1, 1, C.white); R(x - 1, y - 4, 3, 4, C.purple); P(x - 1, y - 4, C.pink);
    },
    use: { ads: { fun: 12 }, dur: 2, pose: P_TRINKEN, consume: true },
    wert: 1, stages: ALLE,
  };
  // Partikel: Bild je Farbe (Pivot = Partikelpunkt, Halbpixel), sonst wie bisher
  const particles = {};
  particles[T_GLITZER] = function (A2, p, x, y) {
    const col = p.color || C.yellow;
    if (bild(anim(glitzerName(col), p.t), p.x, p.y)) return;          // Punkt / Kreuz (6 Hz)
    A2.P(x, y, col);
    if (Math.floor(p.t * 6) % 2) { A2.P(x - 1, y, col); A2.P(x + 1, y, col); }
  };
  particles[T_DAMPF] = function (A2, p, x, y) {
    const g = A2.g();
    g.globalAlpha *= 0.7;
    if (bild(dampfName(p.color), p.x, p.y)) return;
    A2.R(x, y, 3, 2, p.color || C.white);
  };
  particles[T_STERN] = function (A2, p, x, y) {
    if (bild(S_P_STERN, p.x, p.y)) return;                            // gelbes Sternchen (alle Aufrufe: C.yellow)
    const col = p.color || C.yellow;
    A2.R(x - 1, y, 3, 1, col); A2.R(x, y - 1, 1, 3, col);
  };
  const icons = {};
  icons[I_ICON_STAB] = { rows: ['.....y.', '....yyy', '.....y.', '....w..', '...w...', '..w....', '.w.....'], pal: { y: C.yellow, w: C.purple } };
  icons[I_ICON_TRANK] = { rows: ['..kkk..', '...p...', '..ppp..', '.ppwpp.', '.ppppp.', '.ppppp.', '..ppp..'], pal: { k: C.woodDark, p: C.pink, w: C.white } };
  icons[I_ICON_BUNT] = { rows: ['..rrr..', '.ryyyr.', 'rybbbyr', 'yb...by', 'b.....b', '.......', '.......'], pal: { r: C.red, y: C.yellow, b: C.blue } };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, title: 'Feengarten',
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['zauber:fee', 'zauber:regenbogen', 'zauber:riesenblume'],
    coreApi: 2,
    requires: ['grundhaus'], optional: ['wetter', 'album'], canDisable: true,
    types: TYPES, poses, sounds, actions, items, particles, icons,
    render: [
      { id: N('zauberei'), z: 45, loc: null, draw: zaubereiZeichnen },
      { id: N('leuchten'), z: 75, loc: null, draw: leuchtenZeichnen },
      { id: N('fee'), z: 77, loc: null, draw: feeZeichnen },
    ],
    on: {
      itemUsed(e) {
        if (!e || !e.c) return;
        if (e.item === I_TRANK) trinken(e.S, e.c, e.c.itemData ? e.c.itemData.f : 0);
        else if (e.item === I_STAB) zaubern(e.S, ortVon(e.c), e.c.x + (e.c.dir || 1) * 20, e.c.level, e.c);
      },
      weatherChange(e) {   // nach dem Regen (Pack wetter): Regenbogen über der Feentür
        if (!e || e.prev !== 'regen' || e.weather === 'regen') return;
        for (const o of e.S.objects) {
          if (o.type !== TUER || o.held) continue;
          const r = rect(o);
          regenbogen(e.S, ortVon(o), r.x + 5, r.y - 2);
          break;
        }
      },
      beforeSave(e) {   // bunte Tiere mit ihrer echten Farbe speichern; tick färbt danach weiter
        const z = e && e.S && e.S._zauber;
        if (!z) return;
        for (let i = 0; i < z.liste.length; i++) {
          const x = z.liste[i];
          if (x.art === 'tier' && x.ref && x.ref.ext && x.ref.ext[ID]) { fellSet(x.ref, x.ref.ext[ID].farbe); x.k = -1; }
        }
      },
    },
    tick(S) { tickZauber(S); },
    tickSlow(S) { daten(S); feeTakt(S); ponyTakt(S); },
    newGame(S) { daten(S); amBaum(S); },
    added(S) { daten(S); amBaum(S); },
    loaded(S) {
      daten(S);
      const pets = PS.Pets.list(S);
      for (let i = 0; i < pets.length; i++) fellZurueck(pets[i]);   // Verwandlungen enden beim Laden
    },
    ui: {
      settings: {
        fee: { label: 'Fee kommt in der Dämmerung', type: 'toggle', default: true },
        pony: { label: 'Regenbogenpony kommt', type: 'choice', default: 'sommer',
          choices: [['sommer', 'In Sommernächten'], ['immer', 'Jede Nacht'], ['aus', 'Nie']] },
        muenzen: { label: 'Wunschbrunnen schenkt manchmal eine Münze', type: 'toggle', default: true },
      },
    },
    save: { sanitize },
    tune: TUNE,
    api: { zaubern, verzaubert, feeDa: feeZeit, trinken, wunsch, schweben, tierBunt },
  });
})(globalThis.PS = globalThis.PS || {});
