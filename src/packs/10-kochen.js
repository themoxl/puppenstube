// Pack „Kochmütze“ (kochen, 01 §3 Block 13): Aus Bildzutaten wird etwas Leckeres.
//
// Tut:
// - Kühlschrank (Tag 'kuehlschrank') antippen: Zutaten-Dinge rollen heraus. Der Vorrat füllt sich jeden Morgen
//   gratis (S.ext.kochen.vorrat).
// - Arbeitsplatte mit Rührschüssel: Zutaten-Dinge darauf ziehen (oder eine Figur mit Zutat in der Hand darauf
//   fallen lassen) → sie landen in der Schüssel. Antippen rührt, der Teig nimmt die Mischfarbe an. Noch einmal
//   antippen sticht Kekse aus, wenn der Teig dafür passt. Kinder rühren hier mit (am heißen Herd stehen nur
//   Große; eine Kind-Figur, die auf Herd oder Ofen fällt, rührt stattdessen an der Arbeitsplatte).
// - Backofen: Antippen backt den Teig aus der Schüssel (der Kuchen geht im Fenster auf), ohne Teig macht es
//   Licht. Herd (ersetzt das Grundhaus-Möbel mit Tag 'herd'): antippen schaltet ein, der Topf blubbert;
//   weiter antippen wendet den Pfannkuchen, nach drei Mal Wenden ist er fertig. Mixer macht Smoothie aus
//   Obst und Milch, Toaster: Hebel drücken, Toast springt.
// - Rezepttafel (Wand): antippen blättert durch 7 Bildrezepte. Was nicht passt, wird ein
//   Regenbogen-Überraschungskuchen (jede Kombination ergibt etwas).
// - Essensglocke (Wand): antippen → alle im Ort kommen an den Tisch (Tag 'tisch') und zu fertigen Gerichten.
// - Gerichte sind Dinge (Tag 'ding'): Figuren essen sie von selbst (use), das Kind kann sie einer Figur geben
//   (Hand-Ding mit use) oder am Verkaufsstand verkaufen (items.wert).
// - Große kochen von selbst, wenn jemand Hunger hat (Aktion kochen:kochen am Objekt mit Tag 'herd'), und
//   läuten bei Hunger die Glocke (kochen:glocke). Kinder rühren mit, wenn Große kochen (kochen:zusammen,
//   auch als Eintrag „zusammen kochen“ im Miteinander-Rad).
// - Wer kocht, trägt eine Kochmütze (charLayer, c.ext.kochen.muetze in Sekunden). Kopfbedeckungen schließen sich
//   aus (QA, der neueste Hut gewinnt): die Mütze nimmt Turban und Schaumfrisur von wasserspass ab (weich über
//   PS.Packs.api('wasserspass').kopfAb), wasserspass nimmt sie nach dem Bad ab (api muetzeAb). Wer das Zuhause
//   verlässt (travelStart in eine andere Ortsgruppe), legt die Mütze ab.
//
// Bietet: Ereignisse 'kochen:gekocht' {S, o, gericht, c?}, 'kochen:gegessen' {S, c, gericht},
//   'kochen:glocke' {S, o}. API (PS.Packs.api('kochen')): ZUTATEN, GERICHTE, REZEPTE, rezept(zutaten, geraet),
//   inDieSchuessel(S, o, zutat), kochen(S, o, gericht, c, q), laeuten(S, o, c), vorrat(S, zutat),
//   vorratDazu(S, zutat, n) (z. B. Ernte aus garten/bauernhof), zutatVon(id|o), istZutat(id|o), istGericht(id),
//   muetze(c) (trägt die Kochmütze?), muetzeAb(c) (für andere Kopfbedeckungen).
// Zutaten anderer Packs (garten, bauernhof, stadt, grosseltern): Namen apfel ei milch mehl moehre tomate kaese
//   beeren. Ein Typ ist Zutat mit Tag 'zutat:<name>', ein Hand-Ding mit Feld zutat: '<name>' (eigene: kochen:<name>).
// Nutzt: objectTapped, objectMoved, dayStart, travelStart; PS.World.addObject/removeObject/hasTag, PS.Sim.give/
//   take/walkTo/busy/puff/sfx/say/isSleeping, PS.Loc.of/groupOf, PS.Life.stage, PS.Feelings.cause (gefuehle,
//   optional), PS.Skills.level (charakter, optional), PS.Wallet über items.wert und catalog.price (geld, optional),
//   PS.Packs.api('wasserspass').kopfAb (optional).
// Offene Kern-Wünsche: eine Kopfbedeckungs-Regel im Kern (charLayers mit kopf: true, nur der neueste wird
//   gezeichnet) statt Absprachen zwischen den Packs; heute schließen sich nur kochen und wasserspass aus.
// Stil: Farben aus PS.C bzw. daraus gemischt (einmal beim Laden), Umriss über box(), kein Text.
// HD (plan/04 §5, H2 Teil 2): Alle 23 Typen haben sprite (Frames in 10-kochen/art/kochen.json), Code-Reste als
//   overlay (Mischfarbe von Teig und Smoothie, Zutaten in der Schüssel, Teig im Ofen, Pfannkuchen im Flug, R2/A.spr).
//   Hand-Dinge haben sprite (item.kochen:<x>) und zeichnen es auch selbst; Posen-Overlays, Kochmütze (charLayer mit
//   sprite für hd/figuren) und Partikel nehmen ihr Bild, sobald es zeichenbar ist. Die draw-Funktionen bleiben bis H3
//   als Rückfall. Symbole icon.kochen:loeffel/muetze zeichnet der Kern (A.icon), icons bleibt Rückfall.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'kochen';
  const N = (k) => ID + ':' + k;

  // ---------------------------------------------------------------------------
  // Namen
  const T_PLATTE = N('arbeitsplatte'), T_OFEN = N('backofen'), T_HERD = N('herd'), T_TOASTER = N('toaster');
  const T_MIXER = N('mixer'), T_GLOCKE = N('essensglocke'), T_TAFEL = N('rezepttafel');
  const P_RUEHREN = N('ruehren'), P_BACKEN = N('backen'), P_LAEUTEN = N('laeuten');
  const A_KOCHEN = N('kochen'), A_GLOCKE = N('glocke'), A_ZUSAMMEN = N('zusammen');
  const S_WHISK = N('cook_whisk'), S_PLOP = N('cook_plop'), S_SIZZLE = N('cook_sizzle'), S_FLIP = N('cook_flip');
  const S_TOAST = N('toaster_pop'), S_BELL = N('dinner_bell'), S_MIXER = N('mixer_hum');
  const PT_TEIG = N('teig'), PT_DUFT = N('duft'), PT_KRUME = N('krume'), PT_ZUTAT = N('zutat');
  const I_LOEFFEL = N('loeffel'), I_MUETZE = N('muetze');
  const TAP_KULLERN = N('kullern'), TAP_DUFTEN = N('duften');

  const ZUTATEN = ['apfel', 'ei', 'milch', 'mehl', 'moehre', 'tomate', 'kaese', 'beeren'];
  const GERICHTE = ['kuchen', 'pfannkuchen', 'suppe', 'pizza', 'kekse', 'smoothie', 'toast', 'regenbogenkuchen'];
  const ROH_ESSBAR = { apfel: 8, moehre: 7, tomate: 6, kaese: 7, beeren: 8, milch: 6 };   // Hunger je Sekunde
  const SATT = { kuchen: 14, pfannkuchen: 14, suppe: 15, pizza: 16, kekse: 10, smoothie: 11, toast: 12, regenbogenkuchen: 16 };
  const WERT = { kuchen: 4, pfannkuchen: 3, suppe: 3, pizza: 4, kekse: 2, smoothie: 2, toast: 1, regenbogenkuchen: 5 };

  // Bildrezepte in der Reihenfolge der Rezepttafel. stufe: Können-Sterne (charakter), ab denen die Tafel sie zeigt.
  const REZEPTE = [
    { id: 'kuchen', zutaten: ['ei', 'mehl', 'milch'], geraet: 'ofen', stufe: 0 },
    { id: 'pfannkuchen', zutaten: ['ei', 'mehl', 'milch'], geraet: 'herd', stufe: 0 },
    { id: 'suppe', zutaten: ['moehre', 'tomate'], geraet: 'herd', stufe: 0 },
    { id: 'smoothie', zutaten: ['beeren', 'milch'], geraet: 'mixer', stufe: 0 },
    { id: 'toast', zutaten: [], geraet: 'toaster', stufe: 0 },
    { id: 'kekse', zutaten: ['ei', 'mehl'], geraet: 'ofen', stufe: 2 },
    { id: 'pizza', zutaten: ['kaese', 'mehl', 'tomate'], geraet: 'ofen', stufe: 2 },
  ];
  const STANDARD = { ofen: 'kuchen', herd: 'pfannkuchen', mixer: 'smoothie', toaster: 'toast' };
  const OBST = { apfel: 1, beeren: 1, milch: 1, moehre: 1 };   // was in den Mixer darf

  const ERW = ['teen', 'erwachsen', 'senior'];
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const MAX_LOSE = 8;           // höchstens so viele lose Zutaten und Gerichte je Ort
  const VORRAT = 2;             // je Zutat und Morgen
  const BACKZEIT = 4;           // Sekunden im Ofen
  const TOASTZEIT = 2.5;
  const MUETZE = 18;            // so lange bleibt die Kochmütze auf (Sekunden)

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt, nie im Bild)
  const mix = U.mix;
  const WOOD = C.wood, WOOD_D = C.woodDark, WOOD_L = C.woodLight;
  const CREAM = '#f6ecd8', CREAM_D = mix(CREAM, C.ink, 0.22), CREAM_L = C.white;
  const STEEL = '#c9cbd6', STEEL_D = mix(STEEL, C.ink, 0.3), STEEL_L = mix(STEEL, C.white, 0.5);
  const TOP = '#e4d6c3', TOP_D = mix(TOP, C.ink, 0.25);
  const BOWL = '#9cc8e8', BOWL_D = mix(BOWL, C.ink, 0.3), BOWL_L = mix(BOWL, C.white, 0.45);
  const GLASS_OFF = mix(C.glassNight, C.grey, 0.35), GLOW = '#ffb45a', GLOW_L = C.lightWarm;
  const HOT = '#ff9a5a', POT = C.red, POT_D = mix(C.red, C.ink, 0.3), POT_L = mix(C.red, C.white, 0.35);
  const PAN = C.greyDark, PANCAKE = '#f2c46d', PANCAKE_D = mix(PANCAKE, C.ink, 0.25);
  const SOUP = C.orange, SOUP_L = mix(C.orange, C.white, 0.4);
  const BRASS = '#e7b84a', BRASS_D = mix(BRASS, C.ink, 0.3), BRASS_L = mix(BRASS, C.white, 0.45);
  const BOARD = '#4f7a5f', BOARD_D = mix(BOARD, C.ink, 0.3), CHALK = mix(C.white, BOARD, 0.15);
  const PLATE = C.white, PLATE_D = mix(C.white, C.grey, 0.45);
  const CAKE = '#d9a066', CAKE_D = mix(CAKE, C.ink, 0.3), ICING = C.pink, ICING_L = mix(C.pink, C.white, 0.45);
  const TOAST = '#e2b26a', TOAST_D = mix(TOAST, C.ink, 0.28), BUTTER = '#fff0a0';
  const RAINBOW = [C.red, C.orange, C.yellow, C.green, C.blue];
  const SMOOTHIE = mix(C.pink, C.purple, 0.35);

  // Farbe je Zutat: [Grundton, Licht, Akzent]
  const FARBE = {
    apfel: [C.red, mix(C.red, C.white, 0.4), C.green],
    ei: [C.white, '#ffffff', CREAM_D],
    milch: [C.white, '#ffffff', C.blue],
    mehl: ['#efe2c4', C.white, '#c9a96e'],
    moehre: [C.orange, mix(C.orange, C.white, 0.4), C.green],
    tomate: ['#e2463f', mix('#e2463f', C.white, 0.4), C.green],
    kaese: [C.yellow, mix(C.yellow, C.white, 0.45), mix(C.yellow, C.ink, 0.3)],
    beeren: [C.purple, mix(C.purple, C.white, 0.4), C.blue],
  };
  const DUNKEL = {};
  for (const z of ZUTATEN) DUNKEL[z] = mix(FARBE[z][0], C.ink, 0.35);
  // Farbe je Gericht (Partikel, Hand-Ding)
  const GFARBE = {
    kuchen: [CAKE, ICING], pfannkuchen: [PANCAKE, BUTTER], suppe: [SOUP, PLATE], pizza: ['#e7a948', C.red],
    kekse: ['#d8a35c', '#8a5a3c'], smoothie: [SMOOTHIE, C.white], toast: [TOAST, BUTTER], regenbogenkuchen: [C.yellow, C.blue],
  };

  // ---------------------------------------------------------------------------
  // Kleine Helfer (Logik)
  const A = () => PS.Art;
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const home = () => PS.Loc.home || 'zuhause';
  const locOf = (e) => (e && e.loc) || home();
  const sameLoc = (a, b) => locOf(a) === locOf(b);
  const L = (e) => PS.Loc.of(e);
  const rectOf = (o) => L(o).objRect(o);
  const typeOf = (o) => PS.R.types[o.type] || null;
  const visible = (S, e) => PS.Sim.isVisible(S, locOf(e));
  function puff(S, loc, kind, x, y, n, opts) { if (PS.Sim.isVisible(S, loc)) PS.Sim.puff(S, loc, kind, x, y, n, opts); }
  const stufe = (c) => PS.Life.stage(c);
  const istGross = (c) => ERW.indexOf(stufe(c)) >= 0;
  const zutatTyp = (z) => N(z);
  const eigen = (id) => typeof id === 'string' && id.indexOf(ID + ':') === 0;
  const istGericht = (id) => eigen(id) && GERICHTE.indexOf(id.slice(7)) >= 0;
  const kurz = (id) => id.slice(ID.length + 1);
  const hasTag = (o, tag) => PS.World.hasTag(o, tag);

  /**
   * Zutatenname eines Objekts, Typs oder Hand-Dings, auch aus anderen Packs: Typ mit Tag 'zutat:<z>', Hand-Ding mit
   * Feld zutat (ein Typ fragt auch sein Hand-Ding type.item). @returns {string|null} Name aus ZUTATEN oder null
   */
  function zutatVon(x) {
    const id = x && typeof x === 'object' ? x.type : x;
    if (typeof id !== 'string') return null;
    const t = PS.R.types[id];
    if (t && t.tags) for (const g of t.tags) if (g.indexOf('zutat:') === 0 && ZUTATEN.indexOf(g.slice(6)) >= 0) return g.slice(6);
    const it = PS.R.items[(t && t.item) || id];
    return it && ZUTATEN.indexOf(it.zutat) >= 0 ? it.zutat : null;
  }
  const istZutat = (x) => zutatVon(x) !== null;
  // Typen und Items der aktivierten Registry ändern ihre Zutaten-Tags nicht im Spiel.
  // Nur die Sekundensuche benutzt den Index; die öffentliche API bleibt dynamisch.
  let zutatIndex = null;
  function zutatImIndex(o) {
    if (!zutatIndex) {
      zutatIndex = Object.create(null);
      for (const id of Object.keys(PS.R.types)) zutatIndex[id] = zutatVon(id);
    }
    const z = zutatIndex[o.type];
    return z === undefined ? zutatVon(o) : z;
  }

  // Belegte Plätze (o.occ, Laufzeitfeld des Kerns)
  function besetzt(o) {
    const a = o.occ;
    if (!a) return false;
    for (let i = 0; i < a.length; i++) if (a[i]) return true;
    return false;
  }
  function freiePlaetze(o) {
    const t = typeOf(o);
    const n = (t && t.use && t.use.slots && t.use.slots.length) || 0;
    const a = o.occ;
    let frei = n;
    if (a) for (let i = 0; i < a.length; i++) if (a[i]) frei--;
    return frei;
  }

  // Pack-Daten (S.ext.kochen, legt der Kern über save.sanitize an)
  const daten = (S) => S.ext[ID];

  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const zahl = (v, a, b, std) => { const n = Number(v); return isFinite(n) ? U.clamp(Math.floor(n), a, b) : std; };
    const vorrat = {};
    const alt = d.vorrat && typeof d.vorrat === 'object' ? d.vorrat : {};
    for (const z of ZUTATEN) vorrat[z] = zahl(alt[z], 0, 9, VORRAT);
    return {
      vorrat,
      naechste: zahl(d.naechste, 0, ZUTATEN.length - 1, 0),
      gekocht: zahl(d.gekocht, 0, 1e6, 0),
      gegessen: zahl(d.gegessen, 0, 1e6, 0),
    };
  }

  // Kochmütze: c.ext.kochen.muetze = Restsekunden
  function muetzeAuf(c) {
    if (!c || !c.ext) return;
    const m = c.ext[ID] && typeof c.ext[ID] === 'object' ? c.ext[ID] : (c.ext[ID] = {});
    m.muetze = MUETZE;
    const w = PS.Packs.api('wasserspass');           // nur ein Hut: Turban und Schaumfrisur ab
    if (w && typeof w.kopfAb === 'function') w.kopfAb(c);
  }
  function traegtMuetze(c) { return !!(c && c.ext && c.ext[ID] && c.ext[ID].muetze > 0); }
  function muetzeAb(c) {
    if (!traegtMuetze(c)) return false;
    c.ext[ID].muetze = 0;
    return true;
  }
  function gruppe(loc) {
    if (loc == null) return null;
    return typeof PS.Loc.groupOf === 'function' ? PS.Loc.groupOf(loc) || loc : loc;
  }

  // Inhalt einer Schüssel (state.zutaten), gesäubert: nur bekannte Zutaten, höchstens 3
  function schuessel(o) {
    const z = o.state.zutaten;
    const out = [];
    if (!Array.isArray(z)) return out;
    for (let i = 0; i < z.length && out.length < 3; i++) if (ZUTATEN.indexOf(z[i]) >= 0) out.push(z[i]);
    return out;
  }

  // Welches Gericht wird aus diesen Zutaten in diesem Gerät? Jede Kombination ergibt etwas.
  // @returns {{ id: string, genau: boolean }} genau = ein Bildrezept passt
  function rezept(zutaten, geraet) {
    const z = (Array.isArray(zutaten) ? zutaten : []).filter((x) => ZUTATEN.indexOf(x) >= 0).sort();
    if (!z.length) return { id: STANDARD[geraet] || 'kuchen', genau: false };
    for (const r of REZEPTE) {
      if (r.geraet !== geraet || r.zutaten.length !== z.length) continue;
      let gleich = true;
      for (let i = 0; i < z.length; i++) if (z[i] !== r.zutaten[i]) gleich = false;
      if (gleich) return { id: r.id, genau: true };
    }
    if (geraet === 'mixer' && z.every((x) => OBST[x])) return { id: 'smoothie', genau: false };
    return { id: 'regenbogenkuchen', genau: false };
  }

  // Höchste Koch-Stufe in der Familie (ohne charakter: alle Rezepte frei)
  function kochStufe(S) {
    if (!PS.Packs.has('charakter')) return 5;
    let best = 0;
    for (const c of S.chars) best = Math.max(best, PS.Skills.level(S, c, 'kochen') || 0);
    return best;
  }
  function freieRezepte(S) {
    const st = kochStufe(S);
    return REZEPTE.filter((r) => r.stufe <= st);
  }

  // Wunschrezept für ein Gerät: die aufgeschlagene Seite der Rezepttafel im Ort, sonst abwechselnd
  function wunsch(S, loc, geraet) {
    for (const o of S.objects) {
      if (o.type !== T_TAFEL || locOf(o) !== loc) continue;
      const r = REZEPTE[(o.state.seite | 0) % REZEPTE.length];
      if (r && r.geraet === geraet) return r.id;
    }
    if (geraet === 'herd') return daten(S).gekocht % 2 ? 'suppe' : 'pfannkuchen';
    return STANDARD[geraet] || 'kuchen';
  }

  // Lose Zutaten und Gerichte dieses Packs in einem Ort
  function lose(S, loc) {
    let n = 0;
    for (const o of S.objects) if (locOf(o) === loc && eigen(o.type) && hasTag(o, 'ding')) n++;
    return n;
  }

  // Ein Ding in die Welt setzen. Grenze: MAX_LOSE je Ort. Ohne Platz → null.
  function neuesDing(S, typ, nahe, dx, state) {
    const loc = locOf(nahe);
    if (lose(S, loc) >= MAX_LOSE) return null;
    const t = typeOf({ type: typ });
    const Lo = L(nahe);
    const w = (t && t.w) || 10;
    const x = U.clamp(Math.round(nahe.x + dx), 0, Lo.width - w);
    const o = PS.World.addObject(S, { type: typ, loc, level: nahe.level | 0, x });
    if (!o) return null;
    if (state) for (const k in state) o.state[k] = state[k];
    o.state.wiggle = 0.8;
    return o;
  }

  // Ein Gericht ist fertig: als Ding neben das Gerät, sonst dem Koch in die Hand, sonst nur Funkeln.
  function kochen(S, geraet, gericht, c, q) {
    if (GERICHTE.indexOf(gericht) < 0) gericht = 'regenbogenkuchen';
    q = q === 2 || gericht === 'regenbogenkuchen' || (c && PS.Skills.level(S, c, 'kochen') >= 4) ? 2 : 1;
    const d = daten(S);
    d.gekocht++;
    const r = rectOf(geraet), cx = r.x + r.w / 2;
    const tw = (typeOf(geraet) || { w: 16 }).w;
    const o = neuesDing(S, N(gericht), geraet, (d.gekocht % 2 ? tw + 1 : -11), { q });
    let gegeben = false;
    if (!o && c) gegeben = PS.Sim.give(S, c, N(gericht), { data: { q } });
    puff(S, locOf(geraet), 'sparkle', cx, r.y, q === 2 ? 8 : 5, { spread: 7, color: GFARBE[gericht][1] });
    puff(S, locOf(geraet), PT_DUFT, cx, r.y - 2, 3, { spread: 4, vy: -10, life: 1.6, color: GFARBE[gericht][0] });
    if (visible(S, geraet)) sfx('sparkle');
    PS.emit(N('gekocht'), { S, o: geraet, gericht, c: c || null, ding: o || null, gegeben });
    return o || gegeben;
  }

  // Zutat (Name, Typ- oder Hand-Ding-Name) in eine Schüssel (Arbeitsplatte). @returns {boolean} angenommen
  function inDieSchuessel(S, o, zutat) {
    if (!o || o.type !== T_PLATTE) return false;
    const z = ZUTATEN.indexOf(zutat) >= 0 ? zutat : zutatVon(zutat);
    if (!z) return false;
    const inhalt = schuessel(o);
    const r = rectOf(o);
    if (inhalt.length >= 3) {
      o.state.wiggle = 1;   // voll: wackeln, kein Fehlerton
      return false;
    }
    inhalt.push(z);
    o.state.zutaten = inhalt;
    o.state.teig = 0;
    o.state.wiggle = 0.6;
    if (visible(S, o)) sfx(S_PLOP, { pitch: 0.9 + inhalt.length * 0.1 });
    puff(S, locOf(o), PT_TEIG, r.x + 7, r.y + 1, 3, { spread: 3, vy: -20, g: 120, life: 0.7, floor: r.y + 3, color: FARBE[z][0] });
    return true;
  }

  // Rühren: der Teig nimmt die Mischfarbe an. @returns {boolean} es gab etwas zu rühren
  function ruehren(S, o) {
    const inhalt = schuessel(o);
    const r = rectOf(o);
    o.state.wiggle = 1;
    if (visible(S, o)) sfx(S_WHISK);
    if (!inhalt.length) return false;
    let f = FARBE[inhalt[0]][0];
    for (let i = 1; i < inhalt.length; i++) f = mix(f, FARBE[inhalt[i]][0], 1 / (i + 1));
    o.state.farbe = mix(f, CREAM, 0.25);
    o.state.teig = 1;
    puff(S, locOf(o), PT_TEIG, r.x + 7, r.y + 1, 4, { spread: 3, vy: -26, g: 140, life: 0.8, floor: r.y + 3, color: o.state.farbe });
    return true;
  }

  // Schüssel leeren und ihr Rezept für ein Gerät liefern
  function nimmTeig(S, o, geraet) {
    const r = rezept(schuessel(o), geraet);
    o.state.zutaten = [];
    o.state.teig = 0;
    o.state.farbe = '';
    return r;
  }

  // Nächste Arbeitsplatte mit Inhalt im selben Ort (für Ofen, Herd, Mixer)
  function platteMitInhalt(S, nahe, nurTeig) {
    let best = null, bestD = 1e9;
    for (const o of S.objects) {
      if (o.type !== T_PLATTE || !sameLoc(o, nahe) || o.held) continue;
      const inhalt = schuessel(o);
      if (!inhalt.length || (nurTeig && !o.state.teig)) continue;
      const d = Math.abs(o.x - nahe.x) + (o.level === nahe.level ? 0 : 200);
      if (d < bestD) { bestD = d; best = o; }
    }
    return best;
  }

  // Zutat-Ding auf einer Arbeitsplatte losgelassen? Dann kommt es in die Schüssel.
  function pruefeAbgelegt(S, z, zutat = zutatVon(z)) {
    if (z.held || z.fallY != null || !zutat) return false;
    const rz = rectOf(z), cx = rz.x + rz.w / 2;
    for (const o of S.objects) {
      if (o.type !== T_PLATTE || o.held || !sameLoc(o, z) || o.level !== z.level) continue;
      if (cx < o.x - 2 || cx > o.x + typeOf(o).w + 2) continue;
      if (schuessel(o).length >= 3) { o.state.wiggle = 1; return false; }
      if (inDieSchuessel(S, o, zutat)) { PS.World.removeObject(S, z.id); return true; }
    }
    return false;
  }

  // Kühlschrank angetippt: zwei Zutaten aus dem Vorrat rollen heraus
  function ausDemKuehlschrank(S, f) {
    const d = daten(S);
    const r = rectOf(f), loc = locOf(f);
    let n = 0;
    const start = d.naechste;
    for (let k = 0; k < ZUTATEN.length && n < 2; k++) {
      const i = (start + k) % ZUTATEN.length, z = ZUTATEN[i];
      if (d.vorrat[z] <= 0) continue;
      const o = neuesDing(S, zutatTyp(z), f, -3 + n * 9);
      if (o) d.vorrat[z]--;
      else puff(S, loc, PT_ZUTAT, r.x + r.w / 2, r.y + 14, 2, { spread: 4, vy: -40, g: 200, life: 1.1, floor: r.y + r.h - 1, color: FARBE[z][0] });
      d.naechste = (i + 1) % ZUTATEN.length;
      n++;
    }
    if (n) puff(S, loc, 'sparkle', r.x + r.w / 2, r.y + 12, 3, { spread: 6 });
    return n;
  }

  // Essensglocke: alle im Ort kommen an den Tisch und zu fertigen Gerichten
  function laeuten(S, glocke, wer) {
    const loc = locOf(glocke), r = rectOf(glocke);
    glocke.state.open = 1.6;
    glocke.state.wiggle = 1.2;
    if (visible(S, glocke)) sfx(S_BELL);
    puff(S, loc, 'note', r.x + r.w / 2, r.y - 2, 2, { spread: 6, vy: -16 });
    // Essplätze: zuerst Tische, dann fertige Gerichte
    const orte = [];
    for (const o of S.objects) if (locOf(o) === loc && !o.held && hasTag(o, 'tisch') && freiePlaetze(o) > 0) orte.push(o);
    for (const o of S.objects) if (locOf(o) === loc && !o.held && istGericht(o.type) && freiePlaetze(o) > 0) orte.push(o);
    const frei = orte.map(freiePlaetze);
    let kommen = 0;
    for (const c of S.chars) {
      if (locOf(c) !== loc || c === wer) continue;
      if (['held', 'fall', 'travel', 'carried'].indexOf(c.mode) >= 0) continue;
      if (PS.Sim.isSleeping(c)) continue;                                     // Schlafende nicht wecken
      if (stufe(c) === 'baby') continue;
      let i = 0;
      while (i < orte.length && frei[i] <= 0) i++;
      if (i < orte.length && PS.Sim.Cmd.use(S, c, orte[i])) { frei[i]--; kommen++; }
      else { c.emote = { kind: 'happy', t: 0, dur: 1 }; PS.Sim.say(c, 'happy', 2); }
    }
    PS.emit(N('glocke'), { S, o: glocke, kommen });
    return kommen;
  }

  // Ofen: Backen beginnen (mit Teig aus der nächsten Schüssel oder einem Wunschrezept)
  function backen(S, o, gericht, genau) {
    const s = o.state;
    s.backen = 0.01;
    s.rezept = GERICHTE.indexOf(gericht);
    s.genau = genau ? 1 : 0;
    s.on = true;
    if (visible(S, o)) sfx(S_PLOP, { pitch: 0.8 });
  }

  // Ein Gericht gegessen (Ding benutzt oder Hand-Ding)
  function gegessen(S, c, gericht) {
    daten(S).gegessen++;
    PS.Feelings.cause(S, c, 'zufrieden', { staerke: 2, quelle: ID });
    PS.emit(N('gegessen'), { S, c, gericht });
  }

  // ---------------------------------------------------------------------------
  // Zeichnen (nur R, P, box; ganze Pixel; kein Zufall)
  function R(x, y, w, h, col) { PS.Art.R(x, y, w, h, col); }
  function P(x, y, col) { PS.Art.P(x, y, col); }
  function box(x, y, w, h, fill) { PS.Art.box(x, y, w, h, fill); }
  const farbeOk = (f) => typeof f === 'string' && f.length === 7 && f[0] === '#';

  // Arbeitsplatte 20×17: Schüssel und Schneebesen oben, Holzschrank darunter
  function drawPlatte(x, y, w, h, s, S) {
    // Schrank
    box(x, y + 5, w, h - 5, WOOD);
    R(x + 1, y + 6, w - 2, 1, WOOD_L);
    R(x, y + 4, w, 2, TOP_D); R(x, y + 4, w, 1, TOP);                // Arbeitsfläche
    R(x + 9, y + 7, 1, h - 9, WOOD_D);                                 // zwei Türen
    P(x + 7, y + 10, C.ink); P(x + 11, y + 10, C.ink);                 // Knöpfe
    R(x + 1, y + h - 2, w - 2, 1, WOOD_D);
    // Schüssel
    R(x + 2, y, 10, 1, C.ink); R(x + 2, y + 1, 1, 3, C.ink); R(x + 11, y + 1, 1, 3, C.ink); R(x + 3, y + 4, 8, 1, C.ink);
    R(x + 3, y + 1, 8, 3, BOWL); R(x + 3, y + 1, 2, 1, BOWL_L); R(x + 9, y + 3, 2, 1, BOWL_D);
    const z = s.zutaten;
    if (s.teig && farbeOk(s.farbe)) {
      const bump = s.wiggle > 0 ? (Math.floor(S.time * 6) % 2) : 0;
      R(x + 3, y + 1 - bump, 8, 2, s.farbe); P(x + 5, y + 1 - bump, C.white);
    } else if (Array.isArray(z)) {
      for (let i = 0; i < z.length && i < 3; i++) {
        const f = FARBE[z[i]];
        if (f) { R(x + 3 + i * 3, y + 1, 2, 2, f[0]); P(x + 3 + i * 3, y + 1, f[1]); }
      }
    }
    // Schneebesen (klappert beim Rühren)
    const wob = s.wiggle > 0 ? (Math.floor(S.time * 8) % 2) : 0;
    R(x + 15 + wob, y - 2, 3, 3, STEEL_D); R(x + 16 + wob, y - 1, 1, 1, STEEL_L);
    R(x + 16, y + 1, 1, 3, WOOD_D);
  }

  // Backofen 18×17: Bedienleiste, Glasfenster, darin geht der Kuchen auf
  function drawOfen(x, y, w, h, s, S, o, night) {
    box(x, y, w, h, CREAM);
    R(x + 1, y + 1, w - 2, 1, CREAM_L);
    R(x + 1, y + 4, w - 2, 1, CREAM_D);
    P(x + 3, y + 2, C.ink); P(x + 6, y + 2, C.ink); R(x + 11, y + 2, 4, 1, s.backen > 0 ? C.red : CREAM_D);   // Knöpfe, Uhr
    R(x + 4, y + 6, 10, 1, STEEL_D);                                    // Griff
    const lit = s.on || s.backen > 0;
    box(x + 3, y + 8, 12, 7, lit ? GLOW : (night ? C.glassNight : GLASS_OFF));
    if (lit) R(x + 4, y + 9, 10, 1, GLOW_L);
    if (s.backen > 0) {
      const hgt = 1 + Math.floor(Math.min(1, s.backen) * 3);
      const g = GERICHTE[s.rezept | 0] || 'kuchen';
      const col = g === 'regenbogenkuchen' ? RAINBOW[Math.floor(S.time * 1.5) % 5] : GFARBE[g][0];
      R(x + 6, y + 14 - hgt, 6, hgt, col); R(x + 6, y + 14 - hgt, 6, 1, mix(col, C.white, 0.3));
      R(x + 5, y + 14, 8, 1, STEEL_D);                                   // Blech
    } else if (!lit) {
      P(x + 5, y + 10, night ? C.white : STEEL_L);
    }
    R(x + 2, y + h, 2, 1, C.ink); R(x + w - 4, y + h, 2, 1, C.ink);    // Füßchen
  }

  // Herd 18×17 (ersetzt das Grundhaus-Möbel): Topf links, Pfanne rechts, Ofentür unten
  function drawHerd(x, y, w, h, s, S, o, night) {
    const on = !!s.on;
    box(x, y + 5, w, h - 5, C.white);
    R(x + 1, y + 6, w - 2, 1, CREAM_L);
    R(x, y + 5, w, 1, C.ink);
    R(x + 2, y + 4, 5, 1, on ? HOT : C.greyDark); R(x + 11, y + 4, 5, 1, on ? HOT : C.greyDark);   // Platten
    // Topf (blubbert, wenn an)
    const lid = on ? Math.floor(S.time * 3) % 2 : 0;
    box(x + 1, y, 7, 5, POT); R(x + 2, y + 1, 2, 1, POT_L); R(x, y + 2, 1, 1, POT_D); R(x + 8, y + 2, 1, 1, POT_D);
    R(x + 2, y - 1 - lid, 5, 1, POT_D); P(x + 4, y - 2 - lid, C.ink);
    // Pfanne mit Pfannkuchen (fliegt beim Wenden hoch)
    R(x + 10, y + 3, 6, 1, PAN); R(x + 16, y + 3, 2, 1, C.ink);
    if (s.flip > 0) {
      const t = 1 - s.flip;                                             // 0 → 1
      const up = Math.round(Math.sin(t * Math.PI) * 9);
      const thin = Math.floor(t * 4) % 2;
      R(x + 10 + thin, y + 1 - up, 6 - thin * 2, thin ? 2 : 1, PANCAKE);
    } else if (on || (s.wende | 0) > 0) {
      R(x + 11, y + 2, 4, 1, (s.wende | 0) > 1 ? PANCAKE_D : PANCAKE);
    }
    // Ofentür
    box(x + 3, y + 8, 12, 6, night ? C.glassNight : GLASS_OFF);
    R(x + 4, y + 9, 10, 1, night ? C.inkSoft : STEEL_L);
    R(x + 5, y + 7, 8, 1, STEEL_D);
    R(x + 2, y + h, 2, 1, C.ink); R(x + w - 4, y + h, 2, 1, C.ink);
  }

  // Toaster 12×10 an der Wand (Höhe Tischplatte); Toast springt beim Antippen
  function drawToaster(x, y, w, h, s, S) {
    const pop = s.open > 0 ? Math.round(Math.min(1, s.open) * 4) : 0;
    const drin = (s.toast || 0) > 0;
    if (!drin) { R(x + 2, y + 2 - pop, 3, 3, TOAST); R(x + 7, y + 2 - pop, 3, 3, TOAST); P(x + 2, y + 2 - pop, TOAST_D); P(x + 9, y + 2 - pop, TOAST_D); }
    box(x, y + 3, w, h - 3, STEEL);
    R(x + 1, y + 4, w - 2, 1, STEEL_L);
    R(x + 2, y + 3, 3, 1, C.ink); R(x + 7, y + 3, 3, 1, C.ink);           // Schlitze
    R(x + w - 1, y + (drin ? 7 : 5), 2, 1, C.red);                        // Hebel
    if (drin) R(x + 3, y + 6, 6, 1, HOT);
    R(x + 1, y + h - 1, w - 2, 1, STEEL_D);
  }

  // Mixer 10×14 an der Wand: Glaskanne mit Inhalt, wirbelt beim Antippen
  function drawMixer(x, y, w, h, s, S, o, night) {
    const lauf = s.open > 0;
    R(x + 2, y, 6, 1, C.ink);                                             // Deckel
    R(x + 1, y + 1, 1, 8, C.ink); R(x + 8, y + 1, 1, 8, C.ink);
    R(x + 2, y + 1, 6, 8, night ? C.glassNight : C.glass);
    const col = farbeOk(s.farbe) ? s.farbe : SMOOTHIE;
    if (s.voll || lauf) {
      const wob = lauf ? Math.floor(S.time * 8) % 2 : 0;
      R(x + 2, y + 4 + wob, 6, 5 - wob, col); P(x + 3 + wob * 3, y + 5, C.white);
    }
    P(x + 3, y + 2, C.white);
    box(x, y + 9, w, h - 9, C.red);
    R(x + 1, y + 10, w - 2, 1, mix(C.red, C.white, 0.35));
    P(x + 4, y + 11, lauf ? C.yellow : C.white);
  }

  // Essensglocke 10×10 an der Wand: Halter, Messingglocke, Klöppel
  function drawGlocke(x, y, w, h, s, S) {
    R(x + 1, y, 8, 2, WOOD_D); R(x + 4, y + 2, 2, 1, WOOD_D);
    const sw = s.open > 0 ? Math.round(Math.sin(S.time * 12) * 1) : 0;
    R(x + 3 + sw, y + 3, 4, 1, C.ink);
    R(x + 2 + sw, y + 4, 6, 4, C.ink);
    R(x + 1 + sw, y + 7, 8, 2, C.ink);
    R(x + 3 + sw, y + 4, 4, 3, BRASS); R(x + 2 + sw, y + 7, 6, 1, BRASS);
    P(x + 3 + sw, y + 4, BRASS_L); P(x + 3 + sw, y + 5, BRASS_L); R(x + 6 + sw, y + 5, 1, 2, BRASS_D);
    R(x + 4 - sw, y + 9, 2, 1, BRASS_D);                                  // Klöppel
  }

  // Mini-Bilder für Tafel und Hand (je höchstens 4 Rechtecke)
  function miniZutat(z, x, y) {
    const f = FARBE[z];
    if (!f) return;
    R(x, y, 3, 3, f[0]); P(x, y, f[1]);
    if (z === 'apfel' || z === 'tomate' || z === 'moehre') P(x + 1, y - 1, f[2]);
    else if (z === 'milch') P(x + 1, y + 1, f[2]);
    else if (z === 'ei' || z === 'mehl') P(x + 2, y + 2, f[2]);
    else if (z === 'kaese') P(x + 1, y + 1, f[2]);
    else P(x + 2, y + 1, f[2]);
  }
  function miniGericht(g, x, y) {
    const f = GFARBE[g] || GFARBE.kuchen;
    R(x, y + 3, 5, 1, PLATE);
    if (g === 'regenbogenkuchen') { R(x + 1, y, 3, 1, C.red); R(x + 1, y + 1, 3, 1, C.yellow); R(x + 1, y + 2, 3, 1, C.blue); return; }
    if (g === 'smoothie') { R(x + 1, y, 3, 3, f[0]); P(x + 3, y - 1, C.white); return; }
    R(x + 1, y + 1, 3, 2, f[0]); R(x + 1, y, 3, 1, f[1]);
  }

  // Rezepttafel 16×14 an der Wand: Zutaten-Bildchen → Gericht
  function drawTafel(x, y, w, h, s) {
    box(x, y, w, h, BOARD);
    R(x, y, w, 1, WOOD_D); R(x, y + h - 1, w, 1, WOOD_D); R(x, y, 1, h, WOOD_D); R(x + w - 1, y, 1, h, WOOD_D);
    R(x + 1, y + 1, w - 2, 1, BOARD_D);
    const r = REZEPTE[(s.seite | 0) % REZEPTE.length];
    for (let i = 0; i < r.zutaten.length; i++) miniZutat(r.zutaten[i], x + 2 + i * 4, y + 3);
    if (!r.zutaten.length) { R(x + 3, y + 3, 7, 3, TOAST); R(x + 3, y + 3, 7, 1, TOAST_D); }   // nur Brot
    R(x + 4, y + 8, 3, 1, CHALK); P(x + 6, y + 7, CHALK); P(x + 6, y + 9, CHALK);   // Pfeil
    miniGericht(r.id, x + 9, y + 7);
    // Seitenpunkte: Gerät als Farbpunkt
    const g = r.geraet === 'ofen' ? GLOW : r.geraet === 'herd' ? POT : r.geraet === 'mixer' ? C.red : STEEL;
    P(x + 2, y + 11, g); P(x + 3, y + 11, g);
  }

  // Zutaten als Dinge (10×10)
  function drawZutat(z) {
    const f = FARBE[z], dk = DUNKEL[z];
    return function (x, y, w, h, s, S) {
      const roll = s.wiggle > 0 ? Math.floor(S.time * 8) % 2 : 0;
      switch (z) {
        case 'apfel':
          box(x + 2, y + 3, 7, 7, f[0]); P(x + 3, y + 4, f[1]); R(x + 7, y + 7, 1, 2, dk);
          R(x + 5, y + 1, 1, 2, C.brown); R(x + 6, y + 1, 2, 1, f[2]);
          break;
        case 'tomate':
          box(x + 1, y + 3, 8, 7, f[0]); P(x + 2, y + 4, f[1]); R(x + 7, y + 7, 1, 2, dk);
          R(x + 3, y + 2, 4, 1, f[2]); P(x + 5, y + 1, f[2]);
          break;
        case 'ei':
          R(x + 3, y + 2, 4, 1, C.ink); R(x + 2, y + 3, 6, 7, C.ink);
          R(x + 3, y + 3, 4, 6, f[0]); P(x + 4, y + 4, f[1]); R(x + 6, y + 6, 1, 2, f[2]);
          break;
        case 'milch':
          box(x + 2, y + 2, 6, 8, f[0]); R(x + 3, y, 4, 2, C.blue); R(x + 3, y + 5, 4, 2, f[2]); P(x + 3, y + 3, f[1]);
          break;
        case 'mehl':
          box(x + 1, y + 3, 8, 7, f[0]); R(x + 3, y + 1, 4, 2, f[0]); R(x + 3, y + 3, 4, 1, f[2]);
          P(x + 4, y + 6, f[2]); P(x + 5, y + 5, f[2]); P(x + 6, y + 6, f[2]); R(x + 2, y + 4, 1, 4, f[1]);
          break;
        case 'moehre':
          R(x + 1 + roll, y + 3, 8, 4, C.ink); R(x + 2 + roll, y + 4, 6, 2, f[0]); R(x + 2 + roll, y + 4, 4, 1, f[1]);
          R(x + 8 + roll, y + 4, 2, 2, C.ink); R(x + 9 + roll, y + 2, 1, 2, f[2]); R(x + 8 + roll, y + 1, 1, 2, f[2]);
          R(x + 4 + roll, y + 5, 1, 1, dk);
          break;
        case 'kaese':
          R(x + 1, y + 4, 8, 6, C.ink); R(x + 2, y + 5, 6, 4, f[0]); R(x + 2, y + 5, 6, 1, f[1]);
          P(x + 4, y + 6, f[2]); P(x + 6, y + 7, f[2]); R(x + 5, y + 3, 4, 1, C.ink);
          break;
        default:   // beeren: Schälchen mit Beeren
          R(x + 1, y + 6, 8, 4, C.ink); R(x + 2, y + 7, 6, 2, C.white);
          box(x + 1, y + 3, 4, 4, f[0]); box(x + 5, y + 3, 4, 4, f[2]); box(x + 3, y + 1, 4, 4, f[0]);
          P(x + 4, y + 2, f[1]); P(x + 2, y + 4, f[1]);
      }
    };
  }

  // Gerichte als Dinge (10×10) auf einem Teller; q = 2 glänzt (Funkelpunkt, 1 Hz)
  function drawGericht(gid) {
    return function (x, y, w, h, s, S) {
      R(x, y + 8, 10, 2, PLATE_D); R(x + 1, y + 8, 8, 1, PLATE);
      switch (gid) {
        case 'kuchen':
          box(x + 1, y + 3, 8, 6, CAKE); R(x + 2, y + 4, 6, 1, ICING); R(x + 1, y + 2, 8, 2, ICING_L);
          R(x + 4, y, 2, 2, C.red); R(x + 2, y + 6, 6, 1, CAKE_D);
          break;
        case 'regenbogenkuchen':
          R(x + 1, y + 2, 8, 7, C.ink);
          for (let i = 0; i < 5; i++) R(x + 2, y + 3 + i, 6, 1, RAINBOW[i]);
          R(x + 3, y + 1, 4, 1, C.white); P(x + 4, y, C.pink);
          break;
        case 'pfannkuchen':
          R(x + 1, y + 6, 8, 2, PANCAKE_D); R(x + 1, y + 4, 8, 2, PANCAKE); R(x + 2, y + 3, 6, 1, PANCAKE_D);
          R(x + 2, y + 2, 6, 1, PANCAKE); R(x + 4, y + 1, 2, 1, BUTTER); R(x + 7, y + 4, 1, 3, C.brown);
          break;
        case 'suppe':
          R(x + 1, y + 4, 8, 5, C.ink); R(x + 2, y + 4, 6, 4, C.white); R(x + 2, y + 4, 6, 2, SOUP); P(x + 3, y + 4, SOUP_L);
          P(x + 4, y + 2 - (Math.floor(S.time * 1.5) % 2), C.white); P(x + 6, y + 1 + (Math.floor(S.time * 1.5) % 2), C.white);
          break;
        case 'pizza':
          R(x, y + 5, 10, 3, C.ink); R(x + 1, y + 5, 8, 2, '#e7a948'); R(x + 1, y + 5, 8, 1, C.yellow);
          P(x + 2, y + 5, C.red); P(x + 5, y + 6, C.red); P(x + 7, y + 5, C.red); P(x + 4, y + 5, C.green);
          break;
        case 'kekse':
          box(x, y + 5, 4, 4, '#d8a35c'); box(x + 5, y + 5, 4, 4, '#d8a35c'); box(x + 2, y + 2, 4, 4, '#e3b671');
          P(x + 1, y + 6, C.brown); P(x + 7, y + 6, C.brown); P(x + 3, y + 3, C.brown);
          break;
        case 'smoothie': {
          const col = farbeOk(s.farbe) ? s.farbe : SMOOTHIE;
          R(x + 2, y + 1, 6, 8, C.ink); R(x + 3, y + 2, 4, 6, C.glass); R(x + 3, y + 3, 4, 5, col);
          P(x + 3, y + 3, mix(C.white, SMOOTHIE, 0.2)); R(x + 6, y - 1, 1, 3, C.red);
          break;
        }
        default:   // toast
          box(x + 1, y + 1, 8, 8, TOAST_D); R(x + 2, y + 2, 6, 6, TOAST); R(x + 3, y + 3, 3, 2, BUTTER);
      }
      if (s.q >= 2 && Math.floor(S.time * 2) % 2) P(x + 8, y + 1, '#ffffff');
    };
  }

  // Hand-Dinge (an F.handR, höchstens 5 Rechtecke)
  function handZutat(z) {
    return function (x, y) { miniZutat(z, Math.round(x) - 1, Math.round(y) - 3); };
  }
  function handGericht(g) {
    return function (x, y) { miniGericht(g, Math.round(x) - 2, Math.round(y) - 4); };
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5, Frames in 10-kochen/art/kochen.json, Herkunft im Kopf von art-src/kochen.mjs).
  // Je Typ sprite(o, S, night) → Frame-Name; was sich fließend ändert (Mischfarbe von Teig und Smoothie, Zutaten in
  // der Schüssel, Teig im Ofenfenster, fliegender Pfannkuchen) zeichnet overlay mit A.spr bzw. R2 (Halbpixel).
  // Hand-Dinge, Posen-Overlays, Kochmütze und Partikel nehmen ihr Bild, sobald es zeichenbar ist, sonst zeichnen
  // sie wie bisher. Die draw-Funktionen oben bleiben bis H3 als Rückfall (Bild fehlt oder lädt noch).
  const kannBild = (name) => !!PS.Sprites && PS.Sprites.drawable(name);
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);
  function R2(x, y, w, h, col) { PS.Art.R2(x, y, w, h, col); }
  function spr(name, x, y, flip) { return PS.Art.spr(name, x, y, flip); }

  // Schatten- und Lichtton einer Mischfarbe (Teig, Smoothie): einmal je Farbe gemischt, höchstens 64 gemerkt
  const TON = Object.create(null);
  let tonN = 0;
  function ton(f) {
    let t = TON[f];
    if (!t) {
      if (tonN >= 64) { for (const k in TON) delete TON[k]; tonN = 0; }
      t = TON[f] = [mix(f, C.ink, 0.25), mix(f, C.white, 0.45)];
      tonN++;
    }
    return t;
  }
  // Zutat zur Partikelfarbe (puff übergibt nur color); gleiche Farbe bei zwei Zutaten (ei, milch: weiß) → ''
  const ZUTAT_VON_FARBE = Object.create(null);
  for (const z of ZUTATEN) { const f = FARBE[z][0]; ZUTAT_VON_FARBE[f] = f in ZUTAT_VON_FARBE ? '' : z; }

  // Frame-Namen (einmal gebildet, nicht im Bild)
  const B_TEIG = 'p.' + PT_TEIG, B_DUFT = 'p.' + PT_DUFT, B_KRUME = 'p.' + PT_KRUME;
  const B_TEIG_Z = {}, B_ZUTAT_Z = {};
  for (const z of ZUTATEN) { B_TEIG_Z[z] = B_TEIG + '.' + z; B_ZUTAT_Z[z] = 'p.' + PT_ZUTAT + '.' + z; }
  const B_LOEFFEL = 'pose.' + P_RUEHREN + '.over', B_HANDSCHUH = 'pose.' + P_BACKEN + '.over';
  const B_MUETZE = { 8: 'fig.kopf.k8.' + I_MUETZE, 9: 'fig.kopf.k9.' + I_MUETZE, 10: 'fig.kopf.k10.' + I_MUETZE };
  const B_INHALT = {};
  for (const g of GERICHTE) B_INHALT[g] = [1, 2, 3].map((n) => T_OFEN + '.inhalt.' + g + '.' + n);
  const B_TAFEL = REZEPTE.map((r) => T_TAFEL + '.' + r.id);
  const B_DUFT0 = B_DUFT + '.0';
  const F_PLATTE_RUEHREN = T_PLATTE + '.ruehren', F_PLATTE_TEIG = T_PLATTE + '.teig';
  const F_OFEN_BACKEN = T_OFEN + '.backen', F_OFEN_AN = T_OFEN + '.an', F_OFEN_NACHT = T_OFEN + '.nacht';
  const F_HERD_AN = T_HERD + '.an', F_HERD_AN_NACHT = T_HERD + '.an.nacht', F_HERD_NACHT = T_HERD + '.nacht';
  const F_PFANNKUCHEN = T_HERD + '.pfannkuchen';
  const F_PFANNKUCHEN_BRAUN = F_PFANNKUCHEN + '.braun', F_PFANNKUCHEN_KANTE = F_PFANNKUCHEN + '.kante';
  const F_TOASTER_AN = T_TOASTER + '.an', F_TOASTER_OFFEN = T_TOASTER + '.offen', F_TOASTER_HALB = T_TOASTER + '.offen.halb';
  const F_MIXER_AN = T_MIXER + '.an', F_MIXER_AN_NACHT = T_MIXER + '.an.nacht', F_MIXER_VOLL = T_MIXER + '.voll';
  const F_MIXER_VOLL_NACHT = T_MIXER + '.voll.nacht', F_MIXER_NACHT = T_MIXER + '.nacht', F_GLOCKE_AN = T_GLOCKE + '.an';

  // Arbeitsplatte: Schneebesen klappert beim Rühren (Tag), Teig als eigener Frame; Mischfarbe und Zutaten = overlay
  function spritePlatte(o, S) {
    const s = o.state;
    if (s.wiggle > 0) return anim(F_PLATTE_RUEHREN, S.time);
    return s.teig ? F_PLATTE_TEIG : T_PLATTE;
  }
  // Teighügel in der Mischfarbe über der Schüssel (Frame-Zeilen 3–6 = logisch y−0,5 … y+1,5), hüpft beim Rühren;
  // ohne Teig bis drei Zutaten-Brocken p.kochen:teig.<z> nebeneinander
  function overlayPlatte(x, y, w, h, s, S) {
    if (s.teig) {
      if (!farbeOk(s.farbe) && !(s.wiggle > 0)) return;          // Teig-Frame in Creme reicht
      const col = farbeOk(s.farbe) ? s.farbe : CREAM, tn = ton(col);
      const b = s.wiggle > 0 ? (Math.floor(S.time * 6) % 2) * 0.5 : 0;
      R2(x + 4.5, y - 0.5 - b, 4.5, 0.5, tn[1]);
      R2(x + 3.5, y - b, 7, 0.5, col);
      R2(x + 3, y + 0.5 - b, 8, 1 + b, col);
      R2(x + 3.5, y + 1, 7, 0.5, tn[0]);
      R2(x + 4.5, y - b, 1.5, 0.5, tn[1]);
      return;
    }
    const z = s.zutaten;
    if (!Array.isArray(z)) return;
    for (let i = 0; i < z.length && i < 3; i++) {
      const f = FARBE[z[i]];
      if (f && !spr(B_TEIG_Z[z[i]], x + 3.5 + i * 3, y + 0.5)) R2(x + 3.5 + i * 3, y + 0.5, 2, 1.5, f[0]);
    }
  }

  // Backofen: aus/Nacht/Licht/backt; der aufgehende Teig (Stufe 1–3) liegt als overlay auf dem Blech
  function spriteOfen(o, S, night) {
    const s = o.state;
    if (s.backen > 0) return F_OFEN_BACKEN;
    if (s.on) return F_OFEN_AN;
    return night ? F_OFEN_NACHT : T_OFEN;
  }
  function overlayOfen(x, y, w, h, s) {
    if (!(s.backen > 0)) return;
    const n = Math.min(3, 1 + Math.floor(Math.min(1, s.backen) * 3));
    const list = B_INHALT[GERICHTE[s.rezept | 0]] || B_INHALT.kuchen;
    spr(list[n - 1], x + 6, y + 13.5);
  }

  // Herd: Topfdeckel hüpft (Tag, Tag/Nacht); Pfannkuchen in der Pfanne bzw. im Flug (Höhe sin·9) = overlay
  function spriteHerd(o, S, night) {
    if (o.state.on) return anim(night ? F_HERD_AN_NACHT : F_HERD_AN, S.time);
    return night ? F_HERD_NACHT : T_HERD;
  }
  function overlayHerd(x, y, w, h, s) {
    if (s.flip > 0) {
      const t = 1 - s.flip;                                             // 0 → 1
      const name = Math.floor(t * 4) % 2 ? F_PFANNKUCHEN_KANTE : F_PFANNKUCHEN;
      spr(name, x + 10, y + 3 - Math.sin(t * Math.PI) * 9);
    } else if (s.on || (s.wende | 0) > 0) {
      spr((s.wende | 0) > 1 ? F_PFANNKUCHEN_BRAUN : F_PFANNKUCHEN, x + 10, y + 3);
    }
  }

  // Toaster: Toast steckt, Hebel unten (toastet), Toast springt halb bzw. ganz (s.open, gerundet wie drawToaster)
  function spriteToaster(o) {
    const s = o.state;
    if ((s.toast || 0) > 0) return F_TOASTER_AN;
    const pop = s.open > 0 ? Math.round(Math.min(1, s.open) * 4) : 0;
    return pop >= 4 ? F_TOASTER_OFFEN : pop > 0 ? F_TOASTER_HALB : T_TOASTER;
  }

  // Mixer: leer/voll/wirbelt, je Tag und Nacht; die Smoothie-Mischfarbe (s.farbe) = overlay über dem rosa Inhalt
  function spriteMixer(o, S, night) {
    const s = o.state;
    if (s.open > 0) return anim(night ? F_MIXER_AN_NACHT : F_MIXER_AN, S.time);
    if (s.voll) return night ? F_MIXER_VOLL_NACHT : F_MIXER_VOLL;
    return night ? F_MIXER_NACHT : T_MIXER;
  }
  function overlayMixer(x, y, w, h, s, S) {
    if (!(s.voll || s.open > 0) || !farbeOk(s.farbe)) return;
    const wob = s.open > 0 ? Math.floor(S.time * 8) % 2 : 0;          // gleich dem Frame von kochen:mixer.an
    const tn = ton(s.farbe), top = y + 4 + wob;
    R2(x + 2, top, 6, 5 - wob, s.farbe);
    R2(x + 2, top, 6, 0.5, tn[1]);
    R2(x + 7.5, top + 0.5, 0.5, 4.5 - wob, tn[0]);
    R2(x + 2, y + 8, 5.5, 1, tn[0]);
    R2(x + 3 + wob * 3, top + 1, 0.5, 1, tn[1]);
  }

  const spriteGlocke = (o, S) => (o.state.open > 0 ? anim(F_GLOCKE_AN, S.time) : T_GLOCKE);
  function spriteTafel(o) {
    const n = B_TAFEL.length;
    return B_TAFEL[(((o.state.seite | 0) % n) + n) % n];
  }

  // Zutaten: ein Bild je Zutat; die Möhre rollt beim Wackeln (Tag kochen:moehre.rollen)
  function spriteZutat(z) {
    const name = zutatTyp(z), roll = name + '.rollen';
    return z === 'moehre' ? function (o, S) { return o.state.wiggle > 0 ? anim(roll, S.time) : name; } : name;
  }
  // Gerichte: Funkeln bei q 2 (1 Hz), die Suppe dampft (Tag); Smoothie-Mischfarbe = overlay
  function spriteGericht(gid) {
    const name = N(gid), glanz = name + '.glanz', dampf = name + '.dampf';
    return function (o, S) {
      if (o.state.q >= 2 && Math.floor(S.time * 2) % 2) return glanz;
      return gid === 'suppe' ? anim(dampf, S.time) : name;
    };
  }
  function overlaySmoothie(x, y, w, h, s) {
    if (!farbeOk(s.farbe)) return;
    const tn = ton(s.farbe);
    R2(x + 3, y + 3, 4, 5, s.farbe);
    R2(x + 3, y + 3, 4, 0.5, tn[1]);
    R2(x + 6.5, y + 3.5, 0.5, 4.5, tn[0]);
    R2(x + 3.5, y + 3, 0.5, 1, '#ffffff');
    R2(x + 4, y + 4.5, 0.5, 0.5, tn[1]);
  }

  // Hand-Ding: Bild item.<name> (Pivot = Handpunkt, gespiegelt wie hd/figuren), sonst die Mini-Zeichnung
  function handBild(name, alt) {
    return function (x, y, dir) {
      if (kannBild(name)) { spr(name, x, y, dir < 0); return; }
      alt(x, y, dir);
    };
  }
  // Kochmütze je Kopfklasse (k8–k10, Pivot = Kopfmitte oben wie hd/figuren partAt)
  function muetzeBild(F) {
    const hw = F && F.hw ? Math.max(8, Math.min(10, F.hw | 0)) : 10;
    return B_MUETZE[hw];
  }

  // ---------------------------------------------------------------------------
  // Tipp-Reaktionen (ohne ausgewählte Figur)
  function tapPlatte(S, o) {
    const inhalt = schuessel(o);
    if (o.state.teig && rezept(inhalt, 'ofen').id === 'kekse') {
      // Kekse ausstechen
      nimmTeig(S, o, 'ofen');
      if (visible(S, o)) sfx(S_PLOP, { pitch: 1.3 });
      kochen(S, o, 'kekse', null, 2);
      return;
    }
    ruehren(S, o);
  }

  function tapOfen(S, o) {
    const s = o.state;
    if (s.backen > 0) {   // backt schon: Fenster glüht kurz auf
      s.wiggle = 0.6;
      if (visible(S, o)) sfx('tap');
      return;
    }
    const platte = platteMitInhalt(S, o, false);
    if (platte) {
      const r = nimmTeig(S, platte, 'ofen');
      backen(S, o, r.id, r.genau);
      return;
    }
    s.on = !s.on;   // ohne Teig: Licht im Fenster
    if (visible(S, o)) sfx('lamp');
  }

  function tapHerd(S, o, r) {
    const s = o.state;
    const loc = locOf(o);
    if (!s.on) {
      s.on = true;
      s.wende = 0;
      if (visible(S, o)) sfx(S_SIZZLE);
      puff(S, loc, 'steam', r.x + 4, r.y - 2, 2, { vy: -14, life: 1.3 });
      return;
    }
    if (s.flip > 0) return;   // fliegt gerade
    s.flip = 1;
    s.wende = (s.wende | 0) + 1;
    if (visible(S, o)) sfx(S_FLIP);
    if (s.wende >= 3) {
      // fertig: aus der Schüssel (falls da), sonst Pfannkuchen
      const platte = platteMitInhalt(S, o, false);
      const rz = platte ? nimmTeig(S, platte, 'herd') : { id: 'pfannkuchen', genau: false };
      s.wende = 0;
      s.on = false;
      kochen(S, o, rz.id, null, rz.genau ? 2 : 1);
    }
  }

  function tapToaster(S, o) {
    const s = o.state;
    if ((s.toast || 0) > 0) { s.wiggle = 0.6; if (visible(S, o)) sfx('tap'); return; }
    s.toast = 0.01;   // Hebel runter
    if (visible(S, o)) sfx('tap', { pitch: 0.8 });
  }

  function tapMixer(S, o) {
    const s = o.state;
    s.open = 1.4;
    if (visible(S, o)) sfx(S_MIXER);
    const platte = platteMitInhalt(S, o, false);
    if (platte && rezept(schuessel(platte), 'mixer').id === 'smoothie') {
      const inhalt = schuessel(platte);
      let f = FARBE[inhalt[0]][0];
      for (let i = 1; i < inhalt.length; i++) f = mix(f, FARBE[inhalt[i]][0], 0.5);
      s.farbe = mix(f, C.white, 0.2);
      s.voll = 1;
      const rz = nimmTeig(S, platte, 'mixer');
      const d = kochen(S, o, 'smoothie', null, rz.genau ? 2 : 1);
      if (d && d.state) d.state.farbe = s.farbe;
      return;
    }
    const r = rectOf(o);
    puff(S, locOf(o), PT_TEIG, r.x + 5, r.y + 3, 3, { spread: 2, vy: -14, life: 0.6, color: farbeOk(s.farbe) ? s.farbe : SMOOTHIE });
  }

  function tapTafel(S, o) {
    const frei = freieRezepte(S);
    const jetzt = REZEPTE[(o.state.seite | 0) % REZEPTE.length];
    let i = frei.indexOf(jetzt);
    i = (i + 1) % frei.length;
    o.state.seite = REZEPTE.indexOf(frei[i]);
    o.state.wiggle = 0.5;
    if (visible(S, o)) sfx('letter', { volume: 0.6 });
    const r = rectOf(o);
    puff(S, locOf(o), 'sparkle', r.x + r.w / 2, r.y + 2, 2, { spread: 5 });
  }

  function tapGlocke(S, o) { laeuten(S, o, null); }

  // Bibliothek: Zutat kullert, Gericht duftet (andere Packs dürfen sie benutzen)
  function kullern(S, o, r) {
    o.state.wiggle = 1.4;
    const z = zutatVon(o);
    if (visible(S, o)) sfx(S_PLOP, { pitch: 0.9 + (ZUTATEN.indexOf(z) % 4) * 0.1 });
    puff(S, locOf(o), 'sparkle', r.cx, r.y, 2, { spread: 4, color: FARBE[z] ? FARBE[z][1] : null });
  }
  function duften(S, o, r) {
    o.state.wiggle = 0.8;
    const g = kurz(o.type);
    if (visible(S, o)) sfx('pop', { pitch: 1.4, volume: 0.6 });
    puff(S, locOf(o), PT_DUFT, r.cx, r.y - 1, 3, { spread: 3, vy: -10, life: 1.6, color: GFARBE[g] ? GFARBE[g][0] : null });
  }

  // ---------------------------------------------------------------------------
  // Benutzen (Figuren)
  function offWhenFree(S, c, o) { if (!besetzt(o)) o.state.on = false; }

  const USE_PLATTE = {
    need: 'fun', rate: 10, dur: 6, pose: P_RUEHREN, slots: [7], sfx: S_WHISK, stages: ALLE, prefer: ['kind', 'kleinkind'],
    start(S, c) { muetzeAuf(c); },
    end(S, c, o, interrupted) {
      if (interrupted) return;
      if (ruehren(S, o)) PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
    },
  };

  const USE_OFEN = {
    need: 'hunger', rate: 8, dur: 6, pose: P_BACKEN, slots: [9], sfx: S_PLOP, stages: ERW,
    start(S, c, o) {
      muetzeAuf(c);
      if (o.state.backen > 0) return;
      const platte = platteMitInhalt(S, o, false);
      const r = platte ? nimmTeig(S, platte, 'ofen') : { id: wunsch(S, locOf(o), 'ofen'), genau: false };
      backen(S, o, r.id, r.genau);
      o.state.koch = c.id;
    },
  };

  const USE_HERD = {
    need: 'hunger', rate: 9, dur: 6, pose: 'cook', slots: [9], sfx: 'stove', turnOn: true, stages: ERW,
    start(S, c) { muetzeAuf(c); },
    end(S, c, o, interrupted) {
      offWhenFree(S, c, o);
      if (interrupted) return;
      // Wer am Herd isst, kocht für alle: ein Gericht, solange höchstens zwei fertige herumstehen
      let fertig = 0;
      for (const x of S.objects) if (istGericht(x.type) && sameLoc(x, o)) fertig++;
      if (fertig >= 3) return;
      const platte = platteMitInhalt(S, o, true);
      const rz = platte ? nimmTeig(S, platte, 'herd') : { id: wunsch(S, locOf(o), 'herd'), genau: false };
      kochen(S, o, rz.id, c, rz.genau ? 2 : 1);
      PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
    },
  };

  const USE_TOASTER = {
    need: 'hunger', rate: 10, dur: 4, pose: 'eat', slots: [6], sfx: S_TOAST, stages: ALLE,
    start(S, c, o) { o.state.open = 1.4; },
  };

  const USE_MIXER = {
    need: 'hunger', rate: 8, dur: 4, pose: 'eat', slots: [5], sfx: S_MIXER, stages: ALLE,
    start(S, c, o) { o.state.open = 1.4; o.state.voll = 1; },
  };

  // Gericht-Ding essen: am Ende ist es weg (Funkeln), Anlass „zufrieden“
  function useGericht(gid) {
    return {
      need: 'hunger', rate: SATT[gid], dur: 4, pose: 'eat', slots: [5], sfx: 'eat', stages: ALLE,
      end(S, c, o, interrupted) {
        if (interrupted) return;
        const r = rectOf(o);
        puff(S, locOf(o), 'sparkle', r.x + 5, r.y + 2, 5, { spread: 5, color: GFARBE[gid][0] });
        PS.World.removeObject(S, o.id);
        gegessen(S, c, gid);
      },
    };
  }
  function useZutat(z) {
    if (!ROH_ESSBAR[z]) return null;
    return {
      need: 'hunger', rate: ROH_ESSBAR[z], dur: 3, pose: 'eat', slots: [5], sfx: 'eat', stages: ALLE,
      end(S, c, o, interrupted) {
        if (interrupted) return;
        PS.World.removeObject(S, o.id);
        PS.Feelings.cause(S, c, 'zufrieden', { staerke: 1, quelle: ID });
      },
    };
  }

  // Kind-Figur auf Herd oder Ofen fallen gelassen: rührt stattdessen an der Arbeitsplatte (03 §5.2)
  function receiveHeiss(S, o, c) {
    if (istGross(c)) return false;
    let platte = null, bestD = 1e9;
    for (const p of S.objects) {
      if (p.type !== T_PLATTE || !sameLoc(p, o) || p.held) continue;
      const d = Math.abs(p.x - o.x) + (p.level === o.level ? 0 : 200);
      if (d < bestD) { bestD = d; platte = p; }
    }
    if (platte && PS.Sim.Cmd.use(S, c, platte)) return true;
    const tisch = S.objects.find((p) => sameLoc(p, o) && hasTag(p, 'tisch') && !p.held);
    if (tisch && PS.Sim.Cmd.use(S, c, tisch)) return true;
    c.emote = { kind: 'happy', t: 0, dur: 1 };
    return true;   // nicht an den heißen Herd: freundlich daneben stehen bleiben
  }

  // Figur mit Zutat in der Hand auf die Arbeitsplatte: Zutat in die Schüssel
  function receivePlatte(S, o, c) {
    if (!istZutat(c.item)) return false;
    if (schuessel(o).length >= 3) { o.state.wiggle = 1; return true; }
    const it = PS.Sim.take(S, c);
    if (!it) return false;
    inDieSchuessel(S, o, it.id);
    return false;   // danach rührt die Figur (use)
  }

  // ---------------------------------------------------------------------------
  // Typen
  const types = {};
  types[T_PLATTE] = {
    w: 20, h: 17, movable: true, layer: PS.LAYER.FURN, place: 'innen', skill: 'kochen',
    tags: ['arbeitsplatte', 'ruehrschuessel', 'kueche'],
    state: { zutaten: [], teig: 0, farbe: '' }, persist: ['zutaten', 'teig', 'farbe'],
    catalog: { group: 'essen', order: 40, price: 4 },
    sprite: spritePlatte, spriteStates: ['teig', 'ruehren'], overlay: overlayPlatte,
    draw: drawPlatte, tap: tapPlatte, use: USE_PLATTE, receive: receivePlatte,
  };
  types[T_OFEN] = {
    w: 18, h: 17, movable: true, layer: PS.LAYER.FURN, place: 'innen', skill: 'kochen',
    tags: ['ofen', 'kueche', 'essen'],
    state: { backen: 0, rezept: 0, genau: 0, koch: '' }, persist: ['on', 'backen', 'rezept', 'genau'],
    catalog: { group: 'essen', order: 41 },
    sprite: spriteOfen, spriteStates: ['nacht', 'an', 'backen'], overlay: overlayOfen,
    draw: drawOfen, tap: tapOfen, use: USE_OFEN, receive: receiveHeiss,
    tick(S, o, dt) {
      const s = o.state;
      if (!(s.backen > 0)) return;
      s.backen += dt / BACKZEIT;
      if (s.backen < 1) return;
      s.backen = 0;
      s.on = false;
      const koch = s.koch ? PS.Sim.findChar(S, s.koch) : null;
      s.koch = '';
      if (visible(S, o)) sfx('ding', { volume: 0.7 });
      kochen(S, o, GERICHTE[s.rezept | 0] || 'kuchen', koch, s.genau ? 2 : 1);
    },
  };
  types[T_HERD] = {
    w: 18, h: 17, movable: true, layer: PS.LAYER.FURN, place: 'innen', skill: 'kochen',
    tags: ['herd', 'kueche', 'essen', 'pfanne', 'topf'],
    state: { flip: 0, wende: 0, dampf: 0 }, persist: ['wende'], resetOnLoad: { on: false, flip: 0 },
    catalog: { group: 'essen', order: 20 },
    sprite: spriteHerd, spriteStates: ['nacht', 'an', 'an.nacht'], overlay: overlayHerd,
    draw: drawHerd, tap: tapHerd, use: USE_HERD, receive: receiveHeiss,
    tick(S, o, dt) {
      const s = o.state;
      if (s.flip > 0) s.flip = Math.max(0, s.flip - dt / 0.8);
      if (!s.on) return;
      s.dampf = (s.dampf || 0) + dt;
      if (s.dampf < 1.6) return;
      s.dampf = 0;
      const r = rectOf(o);
      puff(S, locOf(o), 'steam', r.x + 4, r.y - 2, 1, { vy: -12, life: 1.3 });
      if (U.chance(0.5)) puff(S, locOf(o), 'bubble', r.x + 4, r.y, 1, { vy: -8, life: 0.6 });
    },
  };
  types[T_TOASTER] = {
    w: 12, h: 10, wall: 12, movable: true, layer: PS.LAYER.WALL, place: 'innen', tags: ['toaster', 'kueche', 'essen'],
    state: { toast: 0 }, persist: [], resetOnLoad: { toast: 0 },
    catalog: { group: 'essen', order: 42 },
    sprite: spriteToaster, spriteStates: ['an', 'offen.halb', 'offen'],
    draw: drawToaster, tap: tapToaster, use: USE_TOASTER,
    tick(S, o, dt) {
      const s = o.state;
      if (!(s.toast > 0)) return;
      s.toast += dt / TOASTZEIT;
      if (s.toast < 1) return;
      s.toast = 0;
      s.open = 1.6;
      if (visible(S, o)) sfx(S_TOAST);
      const r = rectOf(o);
      puff(S, locOf(o), PT_KRUME, r.x + 6, r.y + 1, 4, { spread: 4, vy: -30, g: 160, life: 0.9, floor: r.y + r.h });
      kochen(S, o, 'toast', null, 1);
    },
  };
  types[T_MIXER] = {
    w: 10, h: 14, wall: 12, movable: true, layer: PS.LAYER.WALL, place: 'innen', tags: ['mixer', 'kueche', 'essen'],
    state: { farbe: '', voll: 0 }, persist: ['farbe', 'voll'],
    catalog: { group: 'essen', order: 43 },
    sprite: spriteMixer, spriteStates: ['nacht', 'voll', 'voll.nacht', 'an', 'an.nacht'], overlay: overlayMixer,
    draw: drawMixer, tap: tapMixer, use: USE_MIXER,
  };
  types[T_GLOCKE] = {
    w: 10, h: 10, wall: 36, movable: true, layer: PS.LAYER.WALL, place: 'beides', tags: ['essensglocke', 'kueche'],
    catalog: { group: 'essen', order: 44, price: 3 },
    sprite: spriteGlocke, spriteStates: ['an'],
    draw: drawGlocke, tap: tapGlocke,
  };
  types[T_TAFEL] = {
    w: 16, h: 14, wall: 30, movable: true, layer: PS.LAYER.WALL, place: 'innen', tags: ['rezepttafel', 'kueche', 'deko'],
    state: { seite: 0 }, persist: ['seite'],
    catalog: { group: 'essen', order: 45, price: 2 },
    sprite: spriteTafel, spriteStates: REZEPTE.map((r) => r.id),
    draw: drawTafel, tap: tapTafel,
  };
  for (const z of ZUTATEN) {
    const t = {
      w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      tags: ['ding', 'zutat', 'essen', 'zutat:' + z], catalog: { group: 'essen', order: 60 + ZUTATEN.indexOf(z) },
      sprite: spriteZutat(z),
      draw: drawZutat(z), tap: TAP_KULLERN,
    };
    if (z === 'moehre') t.spriteStates = ['rollen'];
    const u = useZutat(z);
    if (u) t.use = u;
    types[zutatTyp(z)] = t;
  }
  for (const gid of GERICHTE) {
    types[N(gid)] = {
      w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      tags: ['ding', 'gericht', 'essen'], state: { q: 1, farbe: '' }, persist: ['q', 'farbe'],
      sprite: spriteGericht(gid), spriteStates: gid === 'suppe' ? ['glanz', 'dampf'] : ['glanz'],
      draw: drawGericht(gid), tap: TAP_DUFTEN, use: useGericht(gid),
    };
    if (gid === 'smoothie') types[N(gid)].overlay = overlaySmoothie;
  }

  // Hand-Dinge (gleiche Namen wie die Ding-Typen)
  const items = {};
  for (const z of ZUTATEN) {
    const bild = 'item.' + zutatTyp(z);
    const it = { sprite: bild, draw: handBild(bild, handZutat(z)), wert: 1, objType: zutatTyp(z), stages: ALLE, zutat: z };
    if (ROH_ESSBAR[z]) it.use = { ads: { hunger: ROH_ESSBAR[z] }, dur: 3, pose: 'eat', consume: true };
    items[zutatTyp(z)] = it;
  }
  for (const gid of GERICHTE) {
    items[N(gid)] = { sprite: 'item.' + N(gid), draw: handBild('item.' + N(gid), handGericht(gid)), wert: WERT[gid], objType: N(gid), stages: ALLE, skill: null,
      use: { ads: { hunger: SATT[gid] }, dur: 4, pose: 'eat', consume: true } };
  }

  // ---------------------------------------------------------------------------
  // Posen
  const poses = {};
  poses[P_RUEHREN] = {
    face: 'happy',
    arms(t) { return [0, Math.floor(t * 3) % 2]; },
    overlay(S, c, F) {
      if (!F || !F.handR) return;
      if (kannBild(B_LOEFFEL)) { spr(B_LOEFFEL, F.handR.x, F.handR.y); return; }   // Pivot = Handpunkt
      const x = Math.round(F.handR.x), y = Math.round(F.handR.y);
      R(x, y - 4, 1, 4, WOOD_D); R(x - 1, y - 5, 2, 1, WOOD);
    },
    fx: { every: 1.4, run(S, c, o) {
      if (!o) return;   // fx ohne Objekt (Kern-Wunsch K9)
      const r = rectOf(o);
      puff(S, locOf(o), PT_TEIG, r.x + 7, r.y, 2, { spread: 3, vy: -22, g: 140, life: 0.7, floor: r.y + 3, color: farbeOk(o.state.farbe) ? o.state.farbe : CREAM });
      if (U.chance(0.5)) sfx(S_WHISK, { volume: 0.6, pitch: U.rand(0.9, 1.1), at: o });
    } },
  };
  poses[P_BACKEN] = {
    face: 'happy',
    arms() { return [1, 1]; },
    overlay(S, c, F) {
      if (!F || !F.handR || !F.handL) return;
      if (kannBild(B_HANDSCHUH)) {
        // rechts wie gezeichnet, links gespiegelt (um die Mitte der 2×2-Hand: Anker 2 px weiter rechts)
        spr(B_HANDSCHUH, F.handR.x, F.handR.y);
        spr(B_HANDSCHUH, F.handL.x + 2, F.handL.y, true);
        return;
      }
      R(Math.round(F.handR.x) - 1, Math.round(F.handR.y) - 1, 2, 2, C.red);
      R(Math.round(F.handL.x) - 1, Math.round(F.handL.y) - 1, 2, 2, C.red);
    },
    fx: { every: 1.8, run(S, c, o) {
      if (!o) return;
      const r = rectOf(o);
      puff(S, locOf(o), PT_DUFT, r.x + 9, r.y - 1, 1, { vy: -10, life: 1.6, color: CAKE });
    } },
  };
  poses[P_LAEUTEN] = {
    face: 'happy',
    arms(t) { return [0, 1]; },
    bob(t) { return Math.floor(t * 4) % 2; },
  };

  // ---------------------------------------------------------------------------
  // Aktionen (02 §4.7)
  function hungrige(ctx, c, grenze) {
    let n = 0, dringend = 0;
    const list = ctx.chars || [];
    for (let i = 0; i < list.length; i++) {
      const x = list[i];
      if (!x.needs || x.needs.hunger == null) continue;
      if (x.needs.hunger < grenze) n++;
      dringend = Math.max(dringend, ctx.urgency ? ctx.urgency(x, 'hunger') : 0);
    }
    return { n, dringend };
  }
  function gerichteIm(ctx) {
    let n = 0;
    const list = ctx.objects || [];
    for (let i = 0; i < list.length; i++) if (istGericht(list[i].type)) n++;
    return n;
  }
  function kochtGerade(S, c) { return traegtMuetze(c); }

  const actions = {};
  actions[A_KOCHEN] = {
    band: 'routine', stages: ERW, cooldown: 150, skill: 'kochen',
    plan(S, c, ctx) {
      if (ctx.phase === 'nacht') return null;
      const h = hungrige(ctx, c, 55);
      if (!h.n || gerichteIm(ctx) >= 2) return null;
      const herd = ctx.nearest(c, (o) => hasTag(o, 'herd'), { free: true });
      return herd ? { score: 30 + h.dringend * 0.4, target: herd.id } : null;
    },
    run(S, c, plan) {
      const o = PS.Sim.findObj(S, plan.target);
      return !!o && PS.Sim.walkTo(S, c, o, { action: A_KOCHEN, obj: o.id });
    },
    arrive(S, c, goal) {
      const o = PS.Sim.findObj(S, goal.obj);
      if (!o) return;
      o.state.on = true;
      muetzeAuf(c);
      if (visible(S, o)) sfx(S_SIZZLE);
      PS.Sim.busy(S, c, { dur: 6, pose: 'cook', action: A_KOCHEN, data: { obj: o.id } });
    },
    done(S, c, data, interrupted) {
      const o = data && PS.Sim.findObj(S, data.obj);
      if (!o) return;
      if (!besetzt(o)) o.state.on = false;
      if (interrupted) return;
      const platte = platteMitInhalt(S, o, true);
      const rz = platte ? nimmTeig(S, platte, 'herd') : { id: wunsch(S, locOf(o), 'herd'), genau: false };
      kochen(S, o, rz.id, c, rz.genau ? 2 : 1);
      PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
    },
  };
  actions[A_GLOCKE] = {
    band: 'routine', stages: ERW, cooldown: 300,
    plan(S, c, ctx) {
      if (ctx.phase === 'nacht') return null;
      const h = hungrige(ctx, c, 45);
      if (h.n < 2) return null;
      const g = ctx.nearest(c, (o) => hasTag(o, 'essensglocke'), { free: false });
      return g ? { score: 35 + h.dringend * 0.3, target: g.id } : null;
    },
    run(S, c, plan) {
      const o = PS.Sim.findObj(S, plan.target);
      return !!o && PS.Sim.walkTo(S, c, o, { action: A_GLOCKE, obj: o.id });
    },
    arrive(S, c, goal) {
      PS.Sim.busy(S, c, { dur: 1.4, pose: P_LAEUTEN, action: A_GLOCKE, data: { obj: goal.obj } });
    },
    done(S, c, data, interrupted) {
      const o = data && PS.Sim.findObj(S, data.obj);
      if (o && !interrupted) laeuten(S, o, c);
    },
  };
  // Zusammen kochen: autonom rühren Kinder mit, wenn Große kochen; im Rad gehen beide in die Küche
  actions[A_ZUSAMMEN] = {
    band: 'wunsch', stages: ALLE, cooldown: 200, skill: 'kochen',
    // im Rad nur tagsüber und wo es einen Herd oder eine Arbeitsplatte gibt
    ring: { icon: I_LOEFFEL, on: 'char', minHerzen: 0, when(S, a, b) {
      return stufe(b) !== 'baby' && PS.Cal.phase(S) !== 'nacht' &&
        S.objects.some((o) => sameLoc(o, a) && !o.held && (o.type === T_PLATTE || hasTag(o, 'herd')));
    } },
    plan(S, c, ctx) {
      if (istGross(c) || ctx.phase === 'nacht') return null;
      let koch = false;
      const list = ctx.chars || [];
      for (let i = 0; i < list.length; i++) if (list[i] !== c && kochtGerade(S, list[i])) koch = true;
      if (!koch) return null;
      const p = ctx.nearest(c, (o) => o.type === T_PLATTE || hasTag(o, 'tisch'), { free: true });
      return p ? { score: 30, target: p.id } : null;
    },
    run(S, c, plan) {
      const wer = plan.fromUser ? [c, PS.Sim.findChar(S, plan.target)] : [c];
      let ok = false;
      for (const x of wer) {
        if (!x) continue;
        let ziel = null;
        if (!plan.fromUser) ziel = PS.Sim.findObj(S, plan.target);
        else {
          let bestD = 1e9;
          for (const o of S.objects) {
            if (!sameLoc(o, x) || o.held) continue;
            const passt = istGross(x) ? hasTag(o, 'herd') : (o.type === T_PLATTE || hasTag(o, 'tisch'));
            if (!passt) continue;
            const d = Math.abs(o.x - x.x) + (o.level === x.level ? 0 : 200);
            if (d < bestD) { bestD = d; ziel = o; }
          }
        }
        if (!ziel) continue;
        const gross = istGross(x) && hasTag(ziel, 'herd');
        if (PS.Sim.walkTo(S, x, ziel, { action: gross ? A_KOCHEN : A_ZUSAMMEN, obj: ziel.id })) ok = true;
      }
      return ok;
    },
    arrive(S, c, goal) {
      muetzeAuf(c);
      PS.Sim.busy(S, c, { dur: 5, pose: P_RUEHREN, action: A_ZUSAMMEN, data: { obj: goal.obj } });
    },
    done(S, c, data, interrupted) {
      const o = data && PS.Sim.findObj(S, data.obj);
      if (interrupted || !o) return;
      if (o.type === T_PLATTE) ruehren(S, o);
      c.needs.fun = Math.min(100, (c.needs.fun || 0) + 12);
      PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
    },
  };

  // ---------------------------------------------------------------------------
  // Klänge (03 §4.2: Gerät ≤ 0,30, Höhepunkt ≤ 0,20; erzeugt, kurz, weich)
  const sounds = {};
  sounds[S_WHISK] = function (A, c, d, t, p, v) {
    let end = t;
    for (let i = 0; i < 4; i++) {
      const s = t + i * 0.075, q = p * A.rnd(0.92, 1.08);
      A.N(c, d, s, { f: 3200 * q, q: 3, a: 0.003, r: 0.03, v: 0.35 * v });
      end = A.T(c, d, s, { w: 'triangle', f: 1900 * q, f2: 1500 * q, gl: 0.03, a: 0.002, r: 0.04, v: 0.05 * v });
    }
    return end;
  };
  sounds[S_PLOP] = function (A, c, d, t, p, v) {
    A.N(c, d, t, { ft: 'lowpass', f: 500 * p, a: 0.003, r: 0.05, v: 0.3 * v });
    return A.T(c, d, t, { f: 520 * p, f2: 190 * p, gl: 0.07, a: 0.003, r: 0.12, v: 0.3 * v });
  };
  sounds[S_SIZZLE] = function (A, c, d, t, p, v) {
    const end = A.N(c, d, t, { f: 3000 * p, q: 0.8, a: 0.08, h: 0.35, r: 0.3, v: 0.16 * v, trem: [17, 0.45] });
    for (let i = 0; i < 5; i++) A.N(c, d, t + A.rnd(0.05, 0.6), { f: A.rnd(2400, 3200) * p, q: 2, a: 0.002, r: 0.02, v: 0.12 * v });
    return end;
  };
  sounds[S_FLIP] = function (A, c, d, t, p, v) {
    A.N(c, d, t, { f: 700 * p, f2: 1700 * p, gl: 0.18, q: 1.2, a: 0.02, r: 0.16, v: 0.3 * v });
    A.T(c, d, t, { w: 'triangle', f: 330 * p, f2: 660 * p, gl: 0.16, a: 0.01, r: 0.12, v: 0.12 * v });
    A.N(c, d, t + 0.42, { ft: 'lowpass', f: 420 * p, a: 0.003, r: 0.08, v: 0.35 * v });
    return A.T(c, d, t + 0.42, { f: 220 * p, f2: 120 * p, gl: 0.08, a: 0.003, r: 0.1, v: 0.18 * v });
  };
  sounds[S_TOAST] = function (A, c, d, t, p, v) {
    A.N(c, d, t, { f: 2200 * p, q: 2, a: 0.002, r: 0.03, v: 0.3 * v });
    return A.T(c, d, t + 0.01, { w: 'triangle', f: 300 * p, f2: 780 * p, gl: 0.12, a: 0.004, r: 0.18, v: 0.2 * v, vib: [18, 30 * p] });
  };
  sounds[S_BELL] = function (A, c, d, t, p, v) {
    function schlag(s, f) {
      A.T(c, d, s, { f: f * 2.76, a: 0.002, r: 0.25, v: 0.025 * v });
      A.T(c, d, s, { f: f * 2, a: 0.003, r: 0.4, v: 0.04 * v });
      return A.T(c, d, s, { f: f, a: 0.004, r: 0.8, v: 0.15 * v });
    }
    schlag(t, 880 * p);
    schlag(t + 0.22, 880 * p);
    return schlag(t + 0.44, 1047 * p);
  };
  sounds[S_MIXER] = function (A, c, d, t, p, v) {
    A.N(c, d, t, { ft: 'lowpass', f: 600 * p, a: 0.08, h: 0.6, r: 0.25, v: 0.25 * v, trem: [11, 0.3] });
    return A.T(c, d, t, { w: 'sawtooth', f: 150 * p, f2: 190 * p, gl: 0.3, a: 0.08, h: 0.6, r: 0.25, v: 0.05 * v, lp: 700 });
  };

  // ---------------------------------------------------------------------------
  // Partikel (je höchstens 3 Rechtecke) und Symbole (7×7). HD: Bild p.kochen:<name>[.<zutat>], wenn die Farbe zu
  // einem Frame passt (Creme bzw. Zutatenfarbe); Mischfarben und Gerichtfarben (Duft) bleiben Code.
  const particles = {};
  particles[PT_TEIG] = function (A, p, x, y) {
    const z = p.color && p.color !== CREAM ? ZUTAT_VON_FARBE[p.color] : null;
    const name = z ? B_TEIG_Z[z] : z === null ? B_TEIG : null;      // Pivot 0,0 = links oben wie R(x, y, 2, 2)
    if (name && kannBild(name)) { A.spr(name, x, y); return; }
    A.R(x, y, 2, 2, p.color || CREAM);
  };
  particles[PT_DUFT] = function (A, p, x, y) {
    if (!p.color && kannBild(B_DUFT0)) { A.spr(anim(B_DUFT, p.t), x, y); return; }   // Kringel in Creme
    const col = p.color || CREAM_D, w = Math.floor(p.t * 3) % 2;
    A.P(x + w, y, col); A.P(x + 1 - w, y - 1, col); A.P(x + w, y - 2, col);
  };
  particles[PT_KRUME] = function (A, p, x, y) {
    if (kannBild(B_KRUME)) { A.spr(B_KRUME, x, y); return; }
    A.P(x, y, TOAST_D);
  };
  particles[PT_ZUTAT] = function (A, p, x, y) {
    const z = p.color ? ZUTAT_VON_FARBE[p.color] : '';
    if (z && kannBild(B_ZUTAT_Z[z])) { A.spr(B_ZUTAT_Z[z], x, y); return; }   // Pivot = Mitte des 3×3-Bröckchens
    A.R(x - 1, y - 1, 3, 3, p.color || C.red); A.P(x - 1, y - 1, C.white);
  };

  const icons = {};
  icons[I_LOEFFEL] = { rows: ['....ww.', '...wwww', '...wwww', '....ww.', '...w...', '..w....', '.w.....'], pal: { w: WOOD_D } };
  icons[I_MUETZE] = { rows: ['.wwwww.', 'wwwwwww', 'wwwwwww', '.wwwww.', '..www..', '.iiiii.', '.wwwww.'], pal: { w: C.white, i: CREAM_D } };

  // Kochmütze (über dem Kopf, solange gekocht wird und kurz danach)
  const charLayers = [{
    id: N('muetze'), z: 'ueber',
    when(c) { return traegtMuetze(c); },
    // HD-Figuren (hd/figuren): Frame fig.kopf.<k>.kochen:muetze, Bezugspunkt Kopfmitte oben
    sprite(c, S, F) { return muetzeBild(F); },
    draw(S, c, F) {
      if (!F || F.headTop == null) return;
      const name = muetzeBild(F);
      if (kannBild(name)) {
        const hw = F.hw || 10;
        spr(name, F.x - Math.floor(hw / 2) + hw / 2, F.headTop);
        return;
      }
      const x = Math.round(F.x), y = Math.round(F.headTop);
      R(x - 4, y - 7, 9, 4, C.ink); R(x - 3, y - 6, 7, 3, C.white);
      R(x - 3, y - 3, 7, 2, C.ink); R(x - 2, y - 3, 5, 1, CREAM_D);
      P(x - 2, y - 6, '#ffffff');
    },
  }];

  // Nachtglanz: leuchtendes Ofenfenster und heiße Platten bleiben nachts warm (03 §1.8)
  const render = [{
    id: N('glut'), z: 75, loc: null,
    draw(Ar, S, view) {
      const g = Ar.g();
      if (!view || !view.night) return;
      const objs = S.objects;
      for (let i = 0; i < objs.length; i++) {
        const o = objs[i];
        if (o.held || (view.loc && locOf(o) !== view.loc)) continue;
        const ofen = o.type === T_OFEN && (o.state.on || o.state.backen > 0);
        const herd = o.type === T_HERD && o.state.on;
        if (!ofen && !herd) continue;
        const r = rectOf(o);
        if (!besetzt(o)) {   // steht jemand davor, verdeckt die Figur das Leuchten
          g.globalAlpha = 0.85;
          // HD-Bild: Fenster und Platten liegen auf Halbpixeln (Frames kochen:backofen.an, kochen:herd.an.*)
          if (kannBild(o.type)) {
            if (ofen) Ar.R2(r.x + 3.5, r.y + 9, 11, 5.5, GLOW);
            else { Ar.R2(r.x + 1.5, r.y + 4, 6, 1, HOT); Ar.R2(r.x + 10.5, r.y + 4, 6, 1, HOT); }
          } else if (ofen) Ar.R(r.x + 4, r.y + 9, 10, 5, GLOW);
          else { Ar.R(r.x + 2, r.y + 4, 5, 1, HOT); Ar.R(r.x + 11, r.y + 4, 5, 1, HOT); }
        }
        g.globalAlpha = 0.15;
        Ar.R(r.x - 3, r.y + 2, r.w + 6, r.h, GLOW_L);
        g.globalAlpha = 1;
      }
    },
  }];

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Kochmütze',
    requires: ['grundhaus'], optional: ['geld', 'gefuehle', 'charakter', 'miteinander', 'einrichten'],
    canDisable: true,

    types, items, poses, actions, sounds, particles, icons, charLayers, render,
    taps: {
      [TAP_KULLERN]: kullern,
      [TAP_DUFTEN]: duften,
    },

    placements: [
      { replace: 'herd', type: T_HERD },
      // Küchenwand (Belegungsplan): Tafel neben dem Fenster, Glocke rechts oben; Toaster und Mixer auf dem
      // Esstisch (Platte 96–120) links und rechts der Obstschale (104–112), der Mixer nicht unter dem Fenster
      { id: T_TAFEL, type: T_TAFEL, loc: 'zuhause', level: 0, x: 76, ifFree: true },
      { id: T_GLOCKE, type: T_GLOCKE, loc: 'zuhause', level: 0, x: 118, ifFree: true },
      { id: T_TOASTER, type: T_TOASTER, loc: 'zuhause', level: 0, x: 94, ifFree: true },
      { id: T_MIXER, type: T_MIXER, loc: 'zuhause', level: 0, x: 112, ifFree: true },
    ],

    on: {
      // Wer das Zuhause (die Ortsgruppe) verlässt, legt die Kochmütze ab
      travelStart(e) {
        if (e.e && e.to && gruppe(e.from) !== gruppe(e.to)) muetzeAb(e.e);
      },
      // Kühlschrank (fremdes Möbel, Tag) angetippt: Zutaten rollen heraus
      objectTapped(e) {
        if (e.S && e.o && hasTag(e.o, 'kuehlschrank')) ausDemKuehlschrank(e.S, e.o);
      },
      // Zutat auf eine Arbeitsplatte gezogen: in die Schüssel
      objectMoved(e) {
        if (e.S && e.o) pruefeAbgelegt(e.S, e.o);
      },
      // Morgens ist der Kühlschrank wieder voll (gratis)
      dayStart(e) {
        const d = daten(e.S);
        for (const z of ZUTATEN) d.vorrat[z] = Math.max(d.vorrat[z], VORRAT);
      },
      // Hand-Gericht gegessen
      itemUsed(e) {
        if (e.S && e.c && istGericht(e.item) && e.consumed !== false) gegessen(e.S, e.c, kurz(e.item));
      },
    },

    // 1× je Spielsekunde: Mütze ablegen, liegengebliebene Zutaten auf der Arbeitsplatte einsammeln
    tickSlow(S) {
      for (const c of S.chars) {
        const m = c.ext && c.ext[ID];
        if (m && m.muetze > 0) m.muetze = Math.max(0, m.muetze - 1);
      }
      for (let i = S.objects.length - 1; i >= 0; i--) {
        const o = S.objects[i];
        if (o && !o.held && o.fallY == null) {
          const z = zutatImIndex(o);
          if (z) pruefeAbgelegt(S, o, z);
        }
      }
    },

    save: { sanitize },

    api: {
      ZUTATEN, GERICHTE, REZEPTE,
      rezept(zutaten, geraet) { return rezept(zutaten, geraet); },
      inDieSchuessel, kochen(S, o, gericht, c, q) { return kochen(S, o, gericht, c, q); },
      laeuten(S, o, c) { return laeuten(S, o, c || null); },
      vorrat(S, z) { return daten(S).vorrat[z] | 0; },
      vorratDazu(S, z, n) {
        if (ZUTATEN.indexOf(z) < 0) return false;
        const d = daten(S);
        d.vorrat[z] = U.clamp((d.vorrat[z] | 0) + (n | 0 || 1), 0, 9);
        return true;
      },
      zutatVon, istZutat, istGericht,
      /** Trägt die Figur die Kochmütze? */
      muetze(c) { return traegtMuetze(c); },
      /** Kochmütze ab (eine andere Kopfbedeckung kommt). @returns {boolean} war eine auf */
      muetzeAb,
    },
  });
})(globalThis.PS = globalThis.PS || {});
