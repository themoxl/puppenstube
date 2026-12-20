// Pack „einrichten“ – Möbelkiste & Malerrolle (01 §3 Block 5, Welle 1a).
// Tut: Knopf „Kiste“ (unten links) öffnet die Bildtafel mit allem, was Packs mit `catalog` anbieten (Reiter Neu,
//   Kiste, Schlafen, Essen, Bad, Spielen, Bewegen, Draußen, Deko, Stile, Malerrolle). Reiter nach Pack (Aktivierung),
//   dann catalog.order; Typen mit Feld `wohnstil` kommen unter „Stile“, Sport, Kegeln, Spielgeräte und
//   Kinderfahrzeuge unter „Bewegen“; Dubletten anderer Packs (DOPPELT, Ersatz, wenn das behaltene Pack aus ist) und
//   vom Paketdienst gesperrte Typen (besuch.gesperrt) fehlen. „Neu“ = besuch.neu(S) plus Dinge neuer Packs (3 Tage),
//   funkelt. Kachel antippen: kaufen (mit geld) bzw. gratis,
//   das Ding fällt funkelnd in die Bildmitte; reicht das Geld nicht: Wunschzettel, nie ein Nein. Ist der Ort voll
//   (auch nachdem addObject im Zuhause Kram in die Spielzeugkiste gelegt hat, plan/07 §4), wackelt die Kachel mit leisem „nein“ (einrichten:deco_no), keine
//   Münze geht weg. Ding beim Tragen
//   auf den Knopf ziehen: weggeräumt, bleibt mit id und Zustand im Reiter „Kiste“. Malerrolle: 10-tapeten.js,
//   eigene Deko: 20-deko.js. Figuren kommen Neues bestaunen (Aktion einrichten:bestaunen).
// Daten: S.ext.einrichten = { gekauft, kiste, tapeten, wunsch, neu, zuletzt }; sanitize ist der Initialisierer.
// Bietet api: oeffnen, tafel, kaufen, aufstellen, besitzt, schenken, wegraeumen, auspacken, kiste, daten, tapete,
//   malen, muster, malmodus, zimmer. Ereignisse: einrichten:aufgestellt {S,o,type,preis}, :weggeraeumt {S,rec},
//   :gewuenscht {S,type}, :gemalt {S,loc,room,muster}.
// Nutzt: PS.R.types, PS.World.addObject/removeObject/isFree, PS.UI.panel/pushMode/popMode/center, PS.Wallet,
//   PS.Feelings.cause, PS.Sim.walkTo/busy/puff/sfx/say/gameNow, PS.Sim.Cmd.pickObj/holdObj/dropObj, PS.Loc,
//   PS.Cal.day, PS.Packs.active/owner, packAdded, geld:gekauft (Wunschzettel gekauft = gehört der Familie),
//   optional besuch.neu/gesperrt.
// Kern-Wünsche: PS.Art.sprite mit Offscreen-Speicher (Tapeten), Wackeln des Knopfs bei voller Kiste.
// HD (plan/04 §5, §8, H2 Teil 2): Kacheln zeigen Typen mit sprite als Bild (Frame 1:1, sonst draw), Münzstapel,
// Säckchen, Truhe, Wunschzettel und Kistenzeichen kommen aus art/einrichten.json (ui.einrichten:*), Symbole als
// icon.einrichten:* (über A.icon im Kern). Ohne Bild zeichnet der alte Code (Rückfall bis H3).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'einrichten';
  const K = (n) => ID + ':' + n;
  const TAFEL = K('tafel'), MODUS = K('malen');
  // MAX_GEKAUFT (dinge-8): mehr als der ganze Katalog (366 Typen, 285 mit Preis), sonst kostete älteres Gekauftes
  // irgendwann wieder; 400 Namen sind rund 8 KB (Grenze je Pack 20 KB)
  const MAX_KISTE = 30, MAX_GEKAUFT = 400, MAX_WUNSCH = 24, MAX_NEU = 12, MAX_TAPETEN = 120, MAX_KUERZLICH = 16,
    MAX_FAVORITEN = 36, MAX_HIER = 24, EXT_MAX = 200;

  // Reiter der Bildtafel (01 Block 5). Fremde catalog.group-Namen werden zugeordnet, sonst nach place.
  const GRUPPEN = ['schlafen', 'essen', 'bad', 'spielen', 'bewegen', 'draussen', 'deko', 'stile'];
  const ALIAS = {};
  for (const e of ['schlafen schlafzimmer kinderzimmer baby bett', 'essen kueche kochen backen', 'bad badezimmer waschen wasser haushalt',
    'spielen spielzeug wohnen wohnzimmer musik basteln lernen kinder werkstatt', 'bewegen sport turnen spielplatz spielgeraet kegeln',
    'draussen garten aussen fahrzeuge tiere', 'deko wand licht pflanzen feste party']) { const w = e.split(' '); for (const n of w) ALIAS[n] = w[0]; }
  // Reiter „bewegen“ (Abstimmung 14): Sport, Kegeln, Spielgeräte, Kinderfahrzeuge, auch aus spielen und draussen
  const BEWEGEN = ['sport', 'skill:sport', 'spielgeraet', 'schaukel', 'trampolin', 'turnmatte', 'kegeln'];
  const bewegt = (tags) => Array.isArray(tags) &&
    (tags.some((x) => BEWEGEN.indexOf(x) >= 0) || (tags.indexOf('fahrzeug') >= 0 && tags.indexOf('spielzeug') >= 0));
  // Dubletten anderer Packs (Vorprüfung, Abstimmung 8 und 14): [behalten, ausblenden]. Ausgeblendet, solange einer
  // der Behalter da ist (Pack an); fehlen alle (Pack im Elternmenü aus), kommt die Dublette als Ersatz zurück, auch
  // wenn ihr Pack sie selbst mit catalog.hidden versteckt. '' = immer aus (die Landkarte ersetzt die Wegweiser).
  const DOPPELT = {};
  for (const [halten, weg] of [
    ['einrichten:laterne', 'grosseltern:laterne bauernhof:laterne spielplatz:laterne nachbarn:laterne strand:laterne ' +
      'ausflug:laterne wald:laterne bahnhof:laterne'],
    ['einrichten:gartenzwerg', 'grosseltern:gartenzwerg'], ['einrichten:sitzsack', 'ausbau:sitzsack'],
    ['einrichten:lichterkette', 'feste:lichterkette'], ['einrichten:gartenbank', 'ausflug:bank bahnhof:bank buecherei:bank'],
    ['einrichten:sessel', 'buecherei:sessel'], ['einrichten:teppich', 'buecherei:teppich'], ['lamp', 'buecherei:lampe'],
    ['gefuehle:kuschelkissen freunde:kissen', 'buecherei:kissen'], ['spielplatz:klettergeruest', 'kita:klettergeruest'],
    ['sport:turnmatte', 'charakter:turnmatte'], ['sport:turnmatte charakter:turnmatte', 'kita:turnmatte'],
    ['sport:trampolin', 'spielplatz:trampolin'], ['sport:ball haustiere:ball', 'besuch:ball'],
    ['wetter:drachen', 'feste:drachen'], ['wetter:drachen feste:drachen', 'ausflug:drachen_ding'],
    ['grosseltern:keksdose', 'feste:keksdose'], ['spielzeug:kreisel', 'post:kreisel'],
    ['wohnstile:himmelbett', 'schloss:himmelbett'], ['wohnstile:thron', 'schloss:thron'],
    ['sternenhimmel:spieluhr', 'schloss:spieluhr'], ['wetter:vogelhaus', 'wald:vogelhaus'],
    ['buehne:puppentheater', 'buecherei:buehne'], ['wasserspass:liegestuhl', 'schwimmbad:liege'],
    ['uhr:standuhr wohnstile:kuckucksuhr', 'bahnhof:uhr'],
    ['feste:lampions', 'jahrmarkt:lampions'], ['musik:rassel', 'wachsen:rassel'],
    ['', 'zoo:wegweiser jahrmarkt:wegweiser buecherei:wegweiser wald:wegweiser schwimmbad:wegweiser baustelle:wegweiser ' +
      'schloss:wegweiser'],
  ]) for (const n of weg.split(' ')) DOPPELT[n] = halten ? halten.split(' ') : [];

  // Münzen (03 §5.11), Farben lokal
  const GOLD = C.yellow, GLANZ = '#fff3b0', KANTE = '#d9a93a';
  const CREME = '#fffaf2';
  const GOLD_B = U.mix(GOLD, CREME, 0.6), GLANZ_B = U.mix(GLANZ, CREME, 0.6), KANTE_B = U.mix(KANTE, CREME, 0.6);
  const INK_B = U.mix(C.ink, CREME, 0.55);
  const SACK = C.brown, SACK_D = U.mix(C.brown, C.ink, 0.3);

  // Daten
  const jetzt = (S) => PS.Sim.gameNow(S);
  const tag = (S) => PS.Cal.day(S);
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const NAME = /^[A-Za-z0-9_:~.\-]{1,64}$/;
  const isName = (s) => typeof s === 'string' && NAME.test(s);

  // api dieses Packs (die anderen Dateien des Ordners ergänzen sie über addTo)
  const intern = () => { const d = PS.Packs.def(ID); return d && d.api; };

  function daten(S) {
    const e = S.ext || (S.ext = {});
    let d = e[ID];
    if (!isObj(d) || !Array.isArray(d.kiste)) d = e[ID] = sanitize(d, 0, S);
    if (!Array.isArray(d.kuerzlich)) d.kuerzlich = [];
    if (!Array.isArray(d.favoriten)) d.favoriten = [];
    return d;
  }

  // gespeicherte Zustandsfelder eines Objekts: nur einfache Werte (für die Kiste)
  function einfach(v) {
    return typeof v === 'boolean' || (typeof v === 'number' && isFinite(v)) || (typeof v === 'string' && v.length <= 40);
  }
  function zustandKopie(st) {
    const out = {};
    if (!isObj(st)) return out;
    let n = 0;
    for (const k of Object.keys(st)) {
      if (k[0] === '_' || k === 'on' || k === 'wiggle' || k === 't' || k === 'open' || !einfach(st[k])) continue;
      if (++n > 12) break;
      out[k] = st[k];
    }
    return out;
  }
  function extKopie(ext) {
    if (!isObj(ext)) return null;
    let s;
    try { s = JSON.stringify(ext); } catch (err) { return null; }
    return s && s.length > 2 && s.length <= EXT_MAX ? JSON.parse(s) : null;
  }

  function namen(list, max) {
    const out = [];
    if (!Array.isArray(list)) return out;
    for (const n of list) if (isName(n) && out.indexOf(n) < 0 && out.length < max) out.push(n);
    return out;
  }

  /** Säubern (auch Initialisierer: d ist bei neuem Spiel undefined). Unbekannte Typen bleiben (Waisen). */
  function sanitize(d) {
    d = isObj(d) ? d : {};
    const out = { gekauft: namen(d.gekauft, MAX_GEKAUFT), kiste: [], tapeten: {}, wunsch: namen(d.wunsch, MAX_WUNSCH), neu: [], zuletzt: null,
      kuerzlich: namen(d.kuerzlich, MAX_KUERZLICH), favoriten: namen(d.favoriten, MAX_FAVORITEN) };
    if (Array.isArray(d.kiste)) {
      for (const r of d.kiste) {
        if (!isObj(r) || !isName(r.type) || out.kiste.length >= MAX_KISTE) continue;
        const rec = { id: isName(r.id) ? r.id : null, type: r.type, state: zustandKopie(r.state) };
        const ext = extKopie(r.ext);
        if (ext) rec.ext = ext;
        if (isName(r.base)) rec.base = r.base;
        out.kiste.push(rec);
      }
    }
    const api = intern(), M = api && typeof api.muster === 'function' ? api.muster() : null;
    if (isObj(d.tapeten)) {
      let n = 0;
      for (const k of Object.keys(d.tapeten)) {
        const v = d.tapeten[k];
        if (n >= MAX_TAPETEN || !/^[A-Za-z0-9_:.\-]{1,64}\/[A-Za-z0-9_:.\-]{1,64}$/.test(k) || !isObj(v)) continue;
        if (typeof v.m !== 'string' || (M && M.indexOf(v.m) < 0)) continue;
        const f = Number(v.f);
        out.tapeten[k] = { m: v.m, f: isFinite(f) ? U.clamp(Math.floor(f), 0, 7) : 0 };
        n++;
      }
    }
    if (Array.isArray(d.neu)) {
      for (const e of d.neu) {
        if (!isObj(e) || typeof e.pack !== 'string' || !/^[a-z][a-z0-9-]{1,30}$/.test(e.pack) || out.neu.length >= MAX_NEU) continue;
        const b = Number(e.bis);
        out.neu.push({ pack: e.pack, bis: isFinite(b) ? Math.floor(U.clamp(b, -1, 1e7)) : 0 });
      }
    }
    const z = d.zuletzt;
    if (isObj(z) && typeof z.loc === 'string' && isFinite(Number(z.x)) && isFinite(Number(z.bis))) {
      out.zuletzt = { loc: z.loc.slice(0, 64), level: Math.max(0, Math.floor(Number(z.level) || 0)),
        x: Math.round(U.clamp(Number(z.x), -1e5, 1e5)), bis: U.clamp(Number(z.bis), 0, 1e9), wer: namen(z.wer, 24) };
    }
    // Größe: je Pack höchstens 20 KB (02 §4.14); notfalls ext in der Kiste weglassen
    if (JSON.stringify(out).length > 18000) for (const r of out.kiste) delete r.ext;
    // sehr lange Namen (dinge-8): notfalls die ältesten Gekauften, aber nie unter 200
    let laenge = JSON.stringify(out).length;
    while (laenge > 18000 && out.gekauft.length > 200) laenge -= out.gekauft.shift().length + 3;
    return out;
  }

  function merke(list, n, max) {
    const i = list.indexOf(n);
    if (i >= 0) list.splice(i, 1);
    list.push(n);
    while (list.length > max) list.shift();
  }
  function vergiss(list, n) { const i = list.indexOf(n); if (i >= 0) list.splice(i, 1); }

  // Katalog
  const typ = (n) => (PS.R.types && PS.R.types[n]) || null;

  function gruppeVon(t) {
    if (typeof t.wohnstil === 'string') return 'stile';
    const g = t.catalog.group;
    const r = typeof g === 'string' && ALIAS[g] ? ALIAS[g] : t.place === 'aussen' ? 'draussen' : 'deko';
    return (r === 'spielen' || r === 'draussen') && bewegt(t.tags) ? 'bewegen' : r;
  }

  // vom Paketdienst (besuch) noch gesperrt? Ohne besuch ist nichts gesperrt.
  function gesperrt(S, n) {
    const b = PS.Packs.api('besuch');
    return !!(b && typeof b.gesperrt === 'function' && b.gesperrt(S, n) === true);
  }
  // Dublette: ausblenden (true), als Ersatz zeigen (false, kein Behalter da) oder kein Eintrag (null)
  // zeichenbar: alte draw-Funktion oder HD-Bild (type.sprite)
  const malbar = (t) => typeof t.draw === 'function' || t.sprite != null;
  const daMitBild = (n) => { const t = typ(n); return !!t && isObj(t.catalog) && malbar(t); };
  function doppelt(n) {
    const h = Object.prototype.hasOwnProperty.call(DOPPELT, n) ? DOPPELT[n] : null;
    return h && (!h.length || h.some(daMitBild));
  }
  function zeigbar(S, n) {
    const t = typ(n);
    if (!t || !isObj(t.catalog) || !malbar(t) || gesperrt(S, n)) return false;
    const d = doppelt(n);
    return d === false || (!d && !t.catalog.hidden);
  }

  // alle zeigbaren Typen mit catalog, nach Reiter; je Reiter nach Pack (Aktivierung), catalog.order und Name
  function katalog(S) {
    const out = {};
    for (const g of GRUPPEN) out[g] = [];
    const T = PS.R.types;
    for (const n of Object.keys(T)) if (zeigbar(S, n)) out[gruppeVon(T[n])].push(n);
    const reihe = {};
    PS.Packs.active().forEach((id, i) => { reihe[id] = i; });
    const pk = (n) => { const i = reihe[PS.Packs.owner('types', n)]; return i == null ? 999 : i; };
    const ord = (n) => { const o = T[n].catalog.order; return typeof o === 'number' && isFinite(o) ? o : 50; };
    for (const g of GRUPPEN) out[g].sort((a, b) => pk(a) - pk(b) || ord(a) - ord(b) || (a < b ? -1 : a > b ? 1 : 0));
    return out;
  }

  // Merkliste ist je Spiel, unabhängig von Besitz/Münzen. Unbekannte Typen bleiben beim Pack-Abschalten erhalten.
  function favorit(S, type, on) {
    const d = daten(S), i = d.favoriten.indexOf(type);
    if (i >= 0) {
      if (on !== true) d.favoriten.splice(i, 1);
      return true;
    }
    if (on === false) return true;
    if (!zeigbar(S, type) || d.favoriten.length >= MAX_FAVORITEN) return false;
    d.favoriten.push(type);
    return true;
  }

  // „Hier passend“: ausgewählte sichtbare Figur (sonst Bildmitte) bestimmt Zimmer bzw. draußen.
  // Das ist eine Auswahlhilfe und keine neue Platzierbeschränkung; alle anderen Reiter bleiben verfügbar.
  function hierOrt(S, at) {
    at = at || PS.UI.center();
    if (!at) return null;
    const L = PS.Loc.get(at.loc);
    if (!L) return null;
    // Bei explizitem at (Tests/API) respektieren wir den gewünschten Punkt; der normale Aufruf nutzt die Figur.
    const p = { loc: L.id, level: at.level | 0, x: at.x, y: at.y };
    const r = L.roomAt(p.level, p.x);
    const draussen = !!L.isOutdoor(p.x, L.floorY(p.level) - 4);
    const n = r ? r.id : '';
    const g = draussen ? ['draussen', 'bewegen', 'deko'] : /kueche|essen/.test(n) ? ['essen', 'deko']
      : /bad|wasch/.test(n) ? ['bad', 'deko'] : /eltern|schlaf/.test(n) ? ['schlafen', 'deko', 'stile']
        : /kinder/.test(n) ? ['spielen', 'schlafen', 'bewegen', 'deko'] : /wintergarten/.test(n) ? ['deko', 'draussen', 'essen']
          : /keller/.test(n) ? ['bewegen', 'spielen', 'deko'] : ['spielen', 'deko', 'schlafen'];
    return { L, r, p, draussen, g };
  }
  function hierPunkt(S) {
    const at = PS.UI.center();
    if (!at) return null;
    const c = S.selectedId && PS.Sim.findChar(S, S.selectedId);
    if (c && (c.loc || PS.Loc.home) === at.loc && c.mode !== 'travel' && c.mode !== 'held') {
      const L = PS.Loc.get(at.loc);
      return { loc: at.loc, level: c.level, x: c.x, y: L.floorY(c.level) - 12 };
    }
    return at;
  }
  function hierListe(S, kat, at) {
    const ctx = hierOrt(S, at || hierPunkt(S));
    if (!ctx) return [];
    const { r, draussen, g } = ctx, d = daten(S), out = [];
    const passt = (n) => {
      const t = typ(n);
      return !(draussen ? t.place === 'innen' || t.wall || t.ceiling : t.place === 'aussen') && (!r || t.w <= r.x1 - r.x0);
    };
    // Mehrere Themen sichtbar, nicht nur die erste lange Kategorie. Favorisierte Gegenstände stehen vorn.
    const listen = g.map((k) => kat[k].filter(passt).sort((a, b) => Number(d.favoriten.includes(b)) - Number(d.favoriten.includes(a))));
    for (let i = 0; out.length < MAX_HIER && listen.some((l) => i < l.length); i++) {
      for (const l of listen) if (l[i] && out.length < MAX_HIER) out.push(l[i]);
    }
    return out;
  }

  // nur lesen (auch beim Zeichnen anderer Packs, z. B. geld): ohne Daten nichts gekauft, legt nichts an
  const besitzt = (S, type) => {
    const d = S && S.ext && S.ext[ID];
    return !!(isObj(d) && Array.isArray(d.gekauft) && d.gekauft.indexOf(type) >= 0);
  };
  function schenken(S, type) { if (isName(type)) merke(daten(S).gekauft, type, MAX_GEKAUFT); }

  /** Preis für das Kind jetzt: 0 bei Geld aus, gratis oder schon gekauft */
  function preisFuer(S, type) {
    if (!PS.Wallet.enabled(S) || besitzt(S, type)) return 0;
    const p = Number(PS.Wallet.price(type));
    return isFinite(p) && p > 0 ? Math.floor(p) : 0;
  }

  // Aufstellen, Kaufen, Wegräumen
  // Platz nach type.place: Gartendinge nach draußen, Zimmerdinge ins Haus (nächste passende Stelle)
  function platzFuer(S, L, t, at) {
    const levels = L.levels;
    const level = levels[at.level] ? at.level : 0;
    const want = t.place === 'aussen' ? true : t.place === 'innen' ? false : null;
    const grund = L.id === 'grundstueck:landhaus' && PS.Packs.api('grundstueck');
    if (!grund && (want === null || t.wall || t.ceiling)) return { level, x: at.x, moved: false };
    const ok = (lv, cx) => {
      if (grund && grund.platzErlaubt) {
        const x = Math.round(cx - t.w / 2);
        return !!PS.Packs.call('grundstueck', grund.platzErlaubt, S, L.id, lv, x, t.w, t.wall || t.ceiling ? 'innen' : t.place) &&
          PS.World.isFree(L.id, lv, x, t.w, S, null, t);
      }
      const y = L.floorY(lv) - 4, a = cx - t.w / 2, b = cx + t.w / 2;
      return !!L.isOutdoor(a, y) === want && !!L.isOutdoor(b, y) === want;
    };
    const tryLevels = want ? [0] : [level].concat(levels.map((x, i) => i).filter((i) => i !== level));
    for (const lv of tryLevels) {
      for (let d = 0; d <= L.width; d += 8) {
        for (const cx of d ? [at.x - d, at.x + d] : [at.x]) {
          if (cx - t.w / 2 < 0 || cx + t.w / 2 > L.width) continue;
          if (ok(lv, cx)) return { level: lv, x: cx, moved: d > 0 || lv !== level };
        }
      }
    }
    return grund ? null : { level, x: at.x, moved: false };
  }

  // Gratis aufstellen (Kauf, Geschenk, Kiste: rec mit id/state/ext/base), fällt funkelnd aus at.y. → Objekt|null
  function aufstellen(S, type, at, rec) {
    const t = typ(type);
    if (!t) return null;
    at = at || PS.UI.center();
    const L = PS.Loc.get(at.loc) || PS.Loc.get();
    const p = platzFuer(S, L, t, { level: at.level | 0, x: typeof at.x === 'number' ? at.x : L.width / 2 });
    if (!p) return null;
    const x = U.clamp(Math.round(p.x - t.w / 2), 0, Math.max(0, L.width - t.w));
    const spec = { type, loc: L.id, level: p.level, x };
    if (rec && rec.id && !PS.Sim.findObj(S, rec.id)) spec.id = rec.id;
    const o = PS.World.addObject(S, spec);
    if (!o) return null;
    if (rec) {
      if (rec.state) Object.assign(o.state, rec.state);
      if (rec.ext) Object.assign(o.ext || (o.ext = {}), JSON.parse(JSON.stringify(rec.ext)));
      if (rec.base && !o.base) o.base = rec.base;
    }
    // wie losgelassen: aus der Bildmitte herunterfallen (sonst knapp über dem Boden); der Kern rückt es ins Zimmer.
    // plain: nur landen, nie einer Figur darunter in die Hand
    const fy = typeof at.y === 'number' && !p.moved ? at.y : L.floorY(p.level) - 2;
    if (t.movable !== false) {
      const Cmd = PS.Sim.Cmd;
      Cmd.pickObj(S, o, true);
      Cmd.holdObj(S, o, p.x, fy);
      Cmd.dropObj(S, o, p.x, fy, { plain: true });
    }
    const r = PS.Loc.of(o).objRect(o);
    PS.Sim.puff(S, o.loc || L.id, 'sparkle', r.x + r.w / 2, r.y + r.h / 2, 8, { spread: Math.max(6, r.w / 2), vy: -14, life: 0.9 });
    const d = daten(S);
    d.zuletzt = { loc: o.loc || L.id, level: o.level, x: Math.round(r.x + r.w / 2), bis: jetzt(S) + 90, wer: [] };
    return o;
  }

  // Kaufen und aufstellen; reicht das Geld nicht: Wunschzettel, nichts abgebucht. → 'ok'|'wunsch'|'voll'|'nein'
  function kaufen(S, type, at) {
    const t = typ(type), d = daten(S);
    if (!t) return 'nein';
    const preis = preisFuer(S, type);
    if (preis > 0 && !PS.Wallet.canPay(S, preis)) {
      PS.Wallet.wish(S, { type });
      merke(d.wunsch, type, MAX_WUNSCH);
      PS.Sim.sfx(K('deco_wish'));
      PS.emit(K('gewuenscht'), { S, type });
      return 'wunsch';
    }
    // Ort voll (PS.LIMITS.objectsPerLoc): im Zuhause hat addObject schon Kram in die Spielzeugkiste gelegt
    const o = aufstellen(S, type, at);
    if (!o) return 'voll';
    if (preis > 0) PS.Wallet.pay(S, preis, { why: ID });   // reicht es doch nicht: geschenkt, nichts wird weggenommen
    if (preis > 0 || (t.catalog && t.catalog.price > 0)) merke(d.gekauft, type, MAX_GEKAUFT);
    merke(d.kuerzlich, type, MAX_KUERZLICH);
    vergiss(d.wunsch, type);
    PS.emit(K('aufgestellt'), { S, o, type, preis });
    return 'ok';
  }

  // In die Kiste räumen (bleibt Eigentum, mit id und Zustand). false: Kiste voll, unbeweglich, Kern lehnt ab
  function wegraeumen(S, o) {
    const t = o && typ(o.type);
    if (!t || t.movable === false) return false;
    const d = daten(S);
    if (d.kiste.length >= MAX_KISTE) { PS.Sim.sfx('tap', { volume: 0.5 }); return false; }
    const rec = { id: isName(o.id) ? o.id : null, type: o.type, state: zustandKopie(o.state) };
    const ext = extKopie(o.ext);
    if (ext) rec.ext = ext;
    if (isName(o.base)) rec.base = o.base;
    const loc = o.loc || PS.Loc.home, L = PS.Loc.of(o);
    const r = L.objRect(o);
    if (!PS.World.removeObject(S, o.id)) return false;
    o.held = false;                       // hängt nicht mehr am Finger: nicht wieder fallen lassen
    d.kiste.push(rec);
    if (t.catalog && t.catalog.price > 0) merke(d.gekauft, o.type, MAX_GEKAUFT);
    PS.Sim.sfx(K('deco_woosh'));
    PS.Sim.puff(S, loc, 'sparkle', r.x + r.w / 2, r.y + r.h / 2, 6, { spread: 6, vy: -18, life: 0.8 });
    PS.emit(K('weggeraeumt'), { S, rec });
    return true;
  }

  /** Eintrag i der Kiste wieder aufstellen. @returns {object|null} */
  function auspacken(S, i, at) {
    const d = daten(S), rec = d.kiste[i];
    if (!rec || !typ(rec.type)) return null;
    const o = aufstellen(S, rec.type, at, rec);
    if (!o) return null;
    d.kiste.splice(d.kiste.indexOf(rec), 1);
    if (zeigbar(S, rec.type)) merke(d.kuerzlich, rec.type, MAX_KUERZLICH);
    PS.emit(K('aufgestellt'), { S, o, type: rec.type, preis: 0 });
    return o;
  }

  // Elternmenü: alles aus der Kiste an freie Stellen im Zuhause
  function allesAuspacken(S) {
    const d = daten(S), L = PS.Loc.get(PS.Loc.home);
    let n = 0;
    for (let i = d.kiste.length - 1; i >= 0; i--) {
      const rec = d.kiste[i], t = typ(rec.type);
      if (!t) continue;
      let done = false;
      for (let lv = 0; lv < L.levels.length && !done; lv++) {
        const w = L.levels[lv].walk;
        for (let x = Math.max(0, w[0]); x + t.w <= Math.min(L.width, w[1]) && !done; x += 8) {
          if (!PS.World.isFree(L.id, lv, x, t.w, S)) continue;
          if (aufstellen(S, rec.type, { loc: L.id, level: lv, x: x + t.w / 2 }, rec)) {
            d.kiste.splice(i, 1);
            n++;
            done = true;
          }
        }
      }
    }
    return n;
  }

  // Bildtafel
  function probe(type, st) {
    const t = typ(type);
    return { id: K('probe~') + type, type, loc: PS.Loc.home, level: 0, x: 0, ext: {},
      state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0.5 }, (t && t.state) || {}, st || {}) };
  }

  // Bild eines Typs (HD): Frame-Name aus t.sprite (Name oder Funktion), nur wenn zeichenbar; sonst null
  function bildVon(t, o, S) {
    let n = t.sprite;
    if (typeof n === 'function') { try { n = n.call(t, o, S, false); } catch (err) { n = null; } }
    return typeof n === 'string' && n && PS.Sprites && PS.Sprites.drawable(n) ? n : null;
  }
  // Ding an (ox, oy) zeichnen: Bild (unten links bzw. Anker auf (ox, oy + h)), sonst draw, sonst graue Kiste
  function zeigeDing(A, t, o, S, ox, oy) {
    const n = t.sprite != null ? bildVon(t, o, S || {}) : null;
    if (n) { A.spr(n, ox, oy + t.h); return; }
    if (typeof t.draw === 'function') t.draw(ox, oy, t.w, t.h, o.state, S, o, false);
    else A.box(ox, oy, t.w, t.h, C.grey);
  }

  // Ding 1:1 in der Kachel (03 §5.5): unten mittig; zu groß → eigenes thumb, sonst abgeschnitten
  function zeigeTyp(A, t, o, x, y, w, h) {
    const S = PS.state;
    if (typeof t.thumb === 'function') { t.thumb(x, y, { w, h }); return; }
    const fits = t.w <= w - 2 && t.h <= h - 4;
    const ox = t.w <= w - 2 ? x + Math.floor((w - t.w) / 2) : x + 1;
    const oy = t.wall || t.ceiling ? y + Math.max(2, Math.floor((h - t.h) / 2)) : y + h - 4 - Math.min(t.h, h - 4);
    if (fits) { zeigeDing(A, t, o, S, ox, oy); return; }
    const g = A.g();
    g.save();
    g.beginPath();
    g.rect(x + 1, y + 1, w - 2, h - 2);
    g.clip();
    zeigeDing(A, t, o, S, ox, y + h - 4 - t.h);
    g.restore();
  }

  // Preis als Münzstapel unten rechts (1–5 Münzen, ab 10 Säckchen, ab 100 Truhe), blass wenn es nicht reicht
  function muenzen(A, x, y, preis, blass) {
    // HD: ein Bild je Stapel (Anker = Bezugspunkt x, y)
    const bn = (preis >= 100 ? 'ui.einrichten:truhe' : preis >= 10 ? 'ui.einrichten:sack' : 'ui.einrichten:muenzen.' + Math.max(1, Math.min(5, preis))) +
      (blass ? '.blass' : '');
    if (PS.Sprites && PS.Sprites.drawable(bn) && A.spr(bn, x, y)) return;
    const R = A.R;
    const gold = blass ? GOLD_B : GOLD, glanz = blass ? GLANZ_B : GLANZ, kante = blass ? KANTE_B : KANTE, ink = blass ? INK_B : C.ink;
    if (preis >= 100) {
      R(x - 4, y - 8, 13, 10, ink); R(x - 3, y - 7, 11, 4, blass ? GOLD_B : C.brown); R(x - 3, y - 3, 11, 4, blass ? GOLD_B : SACK_D);
      R(x - 3, y - 4, 11, 1, kante); R(x, y - 5, 3, 3, gold); P1(A, x + 1, y - 4, glanz);
      return;
    }
    if (preis >= 10) {
      R(x - 1, y - 7, 9, 9, ink); R(x, y - 6, 7, 7, blass ? GOLD_B : SACK); R(x + 1, y - 7, 5, 2, gold); R(x + 1, y - 5, 5, 1, blass ? KANTE_B : SACK_D);
      P1(A, x + 1, y - 4, glanz);
      return;
    }
    const n = Math.min(5, preis);
    for (let i = 0; i < n; i++) {
      const cy = y - 2 * i;
      R(x - 1, cy - 1, 9, 4, ink);
      R(x, cy, 7, 1, gold);
      R(x, cy + 1, 7, 1, kante);
      P1(A, x, cy, glanz);
    }
  }
  function P1(A, x, y, col) { A.R(x, y, 1, 1, col); }

  // Wunschzettel-Bildchen oben rechts in der Kachel
  function zettel(A, x, y) {
    if (PS.Sprites && PS.Sprites.drawable('ui.einrichten:zettel') && A.spr('ui.einrichten:zettel', x, y, false, 'oben')) return;
    A.R(x, y + 1, 7, 8, C.ink); A.R(x + 1, y + 2, 5, 6, CREME);
    A.R(x + 2, y + 4, 3, 1, C.greyLight); A.R(x + 2, y + 6, 3, 1, C.greyLight); A.R(x + 3, y, 1, 2, C.red);
  }
  // Kistenzeichen oben links (Dinge aus der Kiste)
  function kistchen(A, x, y) {
    if (PS.Sprites && PS.Sprites.drawable('ui.einrichten:kistchen') && A.spr('ui.einrichten:kistchen', x, y, false, 'oben')) return;
    A.R(x, y, 7, 5, C.ink); A.R(x + 1, y + 1, 5, 3, C.wood); A.R(x + 1, y + 2, 5, 1, C.woodDark);
  }

  // Große, separate Ecke (18×18 Trefferbereich im Kern): Herz merken/lösen, niemals kaufen.
  function herzEcke(A, x, y, an) {
    const bild = K(an ? 'herzecke.an' : 'herzecke.aus');
    if (PS.Sprites && PS.Sprites.drawable('ui.' + bild) && A.spr('ui.' + bild, x, y, false, 'oben')) return;
    A.R(x, y, 16, 16, an ? C.pink : C.inkSoft);
    A.R(x + 1, y + 1, 14, 14, CREME);
    A.icon(K(an ? 'favoriten' : 'herzLeer'), x + 4, y + 4);
  }

  function kachelTyp(S, type, ort) {
    const t = typ(type), o = probe(type), d = daten(S);
    const preis = preisFuer(S, type);
    const blass = preis > 0 && !PS.Wallet.canPay(S, preis);
    return {
      id: type, dim: blass,
      draw(A, x, y, w, h) {
        zeigeTyp(A, t, o, x, y, w, h);
        if (d.wunsch.indexOf(type) >= 0) zettel(A, x + 1, y + 1);
        // Auch wenn das Möbel wegen des Preises blass ist: Merken ist gratis, das Herz bleibt gut sichtbar.
        const ctx = A.g(), alpha = ctx.globalAlpha;
        ctx.globalAlpha = 1;
        try { herzEcke(A, x + w - 17, y + 1, d.favoriten.includes(type)); }
        finally { ctx.globalAlpha = alpha; }
      },
      badge: preis > 0 ? function (A, x, y, w, h) { muenzen(A, x + w - 10, y + h - 5, preis, blass); } : null,
      cornerTap(S2) {
        if (!favorit(S2, type)) { nein(); return false; }
        // Gleiche Tafel (Reiter/Seite bleiben), Merkliste und Herzen werden sofort neu aufgebaut.
        if (tafelOffen()) PS.UI.panel.update(tafel(S2));
        return true;
      },
      // voll (plan/07 §4, nie still scheitern): die Kachel wackelt (Kern), „nein“-Ton, keine Münzen weg
      tap(S2, at) { const r = kaufen(S2, type, ort || at); if (r === 'voll') nein(); return r === 'ok'; },
    };
  }
  const nein = () => PS.Sim.sfx(K('deco_no'), { volume: 0.8 });

  function kachelKiste(S, rec) {
    const t = typ(rec.type), o = probe(rec.type, rec.state);
    return {
      id: 'kiste~' + (rec.id || rec.type),
      draw(A, x, y, w, h) { zeigeTyp(A, t, o, x, y, w, h); kistchen(A, x + 2, y + 2); },
      tap(S2, at) {
        const i = daten(S2).kiste.indexOf(rec);
        const ok = i >= 0 && !!auspacken(S2, i, at);
        if (!ok) nein();
        return ok;
      },
    };
  }

  // Noch keine Lieblingsdinge: Bildanleitung zeigt ein Möbel mit leerem Herz und Finger/Pfeil.
  // Antippen öffnet einen normalen Reiter zum Stöbern, ohne etwas zu kaufen.
  function leereMerkliste(S, kat) {
    const g = GRUPPEN.find((k) => kat[k].length), type = g && kat[g][0];
    if (!type) return [];
    const t = typ(type), o = probe(type);
    return [{ id: K('merken-lernen'), draw(A, x, y, w, h) {
      zeigeTyp(A, t, o, x, y, w, h);
      herzEcke(A, x + w - 17, y + 1, false);
      // Auf das Herz deuten – der echte Reiter öffnet sich erst nach Antippen.
      A.R(x + w - 22, y + 16, 8, 3, C.ink); A.R(x + w - 17, y + 13, 3, 5, C.ink);
      A.R(x + w - 21, y + 17, 7, 1, C.yellow); A.R(x + w - 16, y + 14, 1, 4, C.yellow);
    }, tap(S2) { PS.UI.panel.close(); return oeffnen(S2, g); } }];
  }

  // Typ-Ids im Reiter „Neu“: zuerst, was der Paketdienst (besuch) brachte, dann Dinge neuer Packs (3 Spieltage)
  function neuListe(S, kat) {
    const d = daten(S), out = [];
    const b = PS.Packs.api('besuch');
    const paket = b && typeof b.neu === 'function' ? b.neu(S) : null;
    if (Array.isArray(paket)) for (const n of paket) if (isName(n) && out.indexOf(n) < 0 && zeigbar(S, n)) out.push(n);
    // B5 (alltag-5): Fehlen zu Hause Betten (PS.Sim.Autonomy.bettenFehlen), bietet „Neu“ zuerst Betten an:
    // Kinderbetten, dann die anderen aus dem Reiter Schlafen (ohne Schlafsack), höchstens drei
    const A = PS.Sim.Autonomy;
    if (A && typeof A.bettenFehlen === 'function' && A.bettenFehlen(S) > 0) {
      const tags = (n) => (typ(n) && typ(n).tags) || [];
      const betten = kat.schlafen.filter((n) => tags(n).indexOf('bett') >= 0 && tags(n).indexOf('schlafsack') < 0);
      betten.sort((a, b) => (tags(b).indexOf('kinderbett') >= 0) - (tags(a).indexOf('kinderbett') >= 0));
      for (const n of betten.slice(0, 3)) if (out.indexOf(n) < 0) out.push(n);
    }
    const heute = tag(S);
    d.neu = d.neu.filter((e) => e.bis >= heute);
    for (const g of GRUPPEN) for (const n of kat[g]) {
      const own = PS.Packs.owner('types', n);
      if (own && out.indexOf(n) < 0 && d.neu.some((e) => e.pack === own)) out.push(n);
    }
    return out;
  }

  // Reiter „Neu“ funkelt (zwei Symbole im Wechsel), solange etwas darin ist
  const funkelnd = (items) => ({ get icon() { return Math.floor((PS.state ? PS.state.time : 0) * 2.5) % 2 ? K('neu2') : K('neu'); }, items });

  // Inhalt der Bildtafel (02 §4.16); start: offener Reiter ('neu' | 'kiste' | Gruppe | 'malerrolle')
  function tafel(S, start) {
    const d = daten(S);
    const kat = katalog(S);
    const tabs = [], ids = [];
    const neu = neuListe(S, kat);
    if (neu.length) { tabs.push(funkelnd(neu.map((n) => kachelTyp(S, n)))); ids.push('neu'); }
    const kiste = [];
    for (const rec of d.kiste) if (typ(rec.type)) kiste.push(kachelKiste(S, rec));
    if (kiste.length) { tabs.push({ icon: K('kiste'), items: kiste.reverse() }); ids.push('kiste'); }
    const rec = d.kuerzlich.filter((n) => zeigbar(S, n)).reverse();
    if (rec.length) { tabs.push({ icon: K('kuerzlich'), items: rec.map((n) => kachelTyp(S, n)) }); ids.push('kuerzlich'); }
    const hier = hierPunkt(S), passend = hierListe(S, kat, hier);
    if (passend.length) { tabs.push({ icon: K('hier'), items: passend.map((n) => kachelTyp(S, n, hier)) }); ids.push('hier'); }
    const fav = d.favoriten.filter((n) => zeigbar(S, n));
    tabs.push({ icon: K('favoriten'), items: fav.length ? fav.map((n) => kachelTyp(S, n)) : leereMerkliste(S, kat) }); ids.push('favoriten');
    for (const g of GRUPPEN) {
      if (!kat[g].length) continue;
      tabs.push({ icon: K(g), items: kat[g].map((n) => kachelTyp(S, n)) });
      ids.push(g);
    }
    const api = intern();
    if (api && typeof api.malKacheln === 'function') { tabs.push({ icon: K('malerrolle'), items: api.malKacheln(S) }); ids.push('malerrolle'); }
    const i = start ? ids.indexOf(start) : -1;
    return { id: TAFEL, pack: ID, tabs, tab: i >= 0 ? i : ids[0] === 'favoriten' && ids.length > 1 ? 1 : 0, ids };
  }

  const tafelOffen = () => PS.UI.panel.isOpen(TAFEL);
  const malt = () => PS.UI.mode() === MODUS;

  /** Bildtafel öffnen (dieselbe Tafel noch einmal: zu). @returns {boolean} geöffnet */
  function oeffnen(S, start) {
    const spec = tafel(S, start);
    if (!spec.tabs.length) return false;
    return PS.UI.panel.open(spec) === true;
  }

  function knopf(S) {
    if (malt()) { PS.UI.popMode(); return oeffnen(S, 'malerrolle'); }
    if (tafelOffen()) { PS.UI.panel.close(); return false; }
    return oeffnen(S);
  }

  // Ablageziel Knopf: getragenes Ding in die Kiste (Figuren und Tiere nicht)
  const abgelegt = (S, was) => !!was && was.kind === 'obj' && !!was.e && wegraeumen(S, was.e);

  // Bestaunen: Figuren kommen neue Dinge und neue Tapeten anschauen (Band wunsch, selten)
  const BESTAUNEN = K('bestaunen'), STAUNEN = K('staunen');
  const actions = {
    [BESTAUNEN]: {
      band: 'wunsch', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 90,
      plan(S, c, ctx) {
        const z = daten(S).zuletzt;
        if (!z || jetzt(S) > z.bis || (c.loc || PS.Loc.home) !== z.loc || z.wer.indexOf(c.id) >= 0) return null;
        if (ctx && ctx.phase === 'nacht') return null;
        return { score: 45, target: { loc: z.loc, level: z.level, x: z.x } };
      },
      run(S, c, plan) {
        const z = daten(S).zuletzt, t = plan && plan.target;
        if (!t) return false;
        if (z && z.wer.indexOf(c.id) < 0) z.wer.push(c.id);
        const L = PS.Loc.get(t.loc) || PS.Loc.get();
        const x = L.clampX(t.level, t.x + (c.x < t.x ? -12 : 12));
        return PS.Sim.walkTo(S, c, { loc: t.loc, level: t.level, x }, { action: BESTAUNEN }) !== false;
      },
      arrive(S, c) { PS.Sim.busy(S, c, { dur: 2.4, pose: STAUNEN, action: BESTAUNEN, data: {} }); },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        PS.Sim.say(c, 'happy', 2);
        PS.Sim.puff(S, c.loc || PS.Loc.home, 'heart', c.x, c.y - 26, 2, { vy: -14 });
        PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
      },
    },
  };
  const poses = {
    [STAUNEN]: {
      face: 'happy',
      arms(t) { return [1, 1]; },
      bob(t) { return Math.floor(t * 3) % 2; },
      fx: { every: 1.2, run(S, c) { PS.Sim.puff(S, c.loc || PS.Loc.home, 'sparkle', c.x, c.y - 28, 2, { spread: 6, vy: -10, life: 0.8 }); } },
    },
  };

  // Symbole 7×7 (Knopf einfarbig ink, Reiter bis dreifarbig)
  const icons = {
    [K('kiste')]: { rows: ['.kk..k.', 'kkkk.k.', '.kk.kkk', 'kkkkkkk', 'k.....k', 'k.kkk.k', 'kkkkkkk'], pal: { k: C.ink } },
    [K('schlafen')]: { rows: ['.......', '.......', 'cc.....', 'ccppppp', 'bbbbbbb', 'b.....b', 'b.....b'], pal: { c: '#a9cdf0', p: C.pink, b: C.woodDark } },
    [K('essen')]: { rows: ['.s..s..', '..s..s.', '.......', 'rrrrrrr', 'rrrrr.r', '.rrrrr.', 'bbbbbbb'], pal: { s: '#9fb0cc', r: C.red, b: C.blue } },
    [K('bad')]: { rows: ['..yy...', '.yyky..', '.yyyyoo', 'y.yyyy.', 'yyyyyyy', '.yyyyy.', '.......'], pal: { y: C.yellow, k: C.ink, o: C.orange } },
    [K('spielen')]: { rows: ['..rrr..', '.rwrrr.', 'rrrrrrr', 'bbbbbbb', 'rrrrrrr', '.rrrrr.', '..rrr..'], pal: { r: C.red, w: CREME, b: C.blue } },
    [K('bewegen')]: { rows: ['.......', 'bb.....', 'bwb....', 'bbwb...', 'bbbwbbb', 'bbbbbbb', 'kkkkkkk'], pal: { b: C.blue, w: CREME, k: C.inkSoft } },   // Turnschuh
    [K('draussen')]: { rows: ['..ggg..', '.gghgg.', 'gghgggg', 'ggggggg', '.ggggg.', '...t...', '..ttt..'], pal: { g: C.green, h: C.grassLight, t: C.woodDark } },
    [K('deko')]: { rows: ['..ppp..', '.ppypp.', '..ppp..', '...g...', '.ggg...', '.bbbbb.', '..bbb..'], pal: { p: C.pink, y: C.yellow, g: C.green, b: C.blue } },
    [K('malerrolle')]: { rows: ['pqpqpk.', 'pqpqpk.', '.....k.', '..kkkk.', '..k....', '..k....', '.kkk...'], pal: { p: C.pink, q: C.yellow, k: C.inkSoft } },
    [K('neu')]: { rows: ['...y...', '.y.y.y.', '..yyy..', 'yyywyyy', '..yyy..', '.y.y.y.', '...y...'], pal: { y: C.yellow, w: GLANZ } },
    [K('neu2')]: { rows: ['y.....y', '...y...', '..yyy..', '.yywyy.', '..yyy..', '...y...', 'y.....y'], pal: { y: C.yellow, w: GLANZ } },
    [K('kuerzlich')]: { rows: ['..bbb..', '.bwwwb.', 'bwwkwkb', 'bwwkkwb', 'bwwwwwb', '.bwwwb.', '..bbb..'], pal: { b: C.blue, w: CREME, k: C.ink } },
    [K('favoriten')]: { rows: ['.rr.rr.', 'rrrwrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...', '.......'], pal: { r: C.red, w: CREME } },
    [K('herzLeer')]: { rows: ['.kk.kk.', 'kwkwwkk', 'kwwwwwk', '.kwwwk.', '..kwk..', '...k...', '.......'], pal: { k: C.inkSoft, w: CREME } },
    [K('hier')]: { rows: ['..r.r..', '.rrrrr.', 'rrrrrrr', '.wkwkw.', '.wwwww.', '.wbbb..', '.wbbb..'], pal: { r: C.red, w: CREME, k: C.ink, b: C.blue } },
    [K('stile')]: { rows: ['.......', 'y..y..y', 'yy.y.yy', 'yyyyyyy', 'ypyyypy', 'yyyyyyy', 'ooooooo'], pal: { y: C.yellow, p: C.pink, o: C.orange } },
  };

  // Klänge (03 §4: weich, kurz, Spitze ≤ 0,2 für Höhepunkte)
  const sounds = {
    // Wegräumen: weiches Wusch nach unten, dann ein kleiner Holz-Klopfer
    [K('deco_woosh')](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'bandpass', f: 1800 * p, f2: 500 * p, gl: 0.22, q: 1.2, a: 0.02, h: 0.05, r: 0.18, v: 0.35 * v });
      return A.T(c, d, t + 0.24, { w: 'triangle', f: 330 * p, f2: 220 * p, gl: 0.05, a: 0.003, r: 0.09, v: 0.3 * v });
    },
    // Malerrolle: zwei weiche Rollgeräusche hintereinander
    [K('deco_roll')](A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'lowpass', f: 700 * p, a: 0.05, h: 0.12, r: 0.12, v: 0.4 * v, trem: [14, 0.5] });
      return A.N(c, d, t + 0.3, { ft: 'lowpass', f: 800 * p, a: 0.05, h: 0.1, r: 0.14, v: 0.35 * v, trem: [14, 0.5] });
    },
    // Nein (kein Platz, plan/07 §4): zwei weiche, tiefer werdende Töne, leiser als jeder Höhepunkt
    [K('deco_no')](A, c, d, t, p, v) {
      A.T(c, d, t, { w: 'triangle', f: 523 * p, a: 0.01, r: 0.12, v: 0.12 * v });
      return A.T(c, d, t + 0.14, { w: 'triangle', f: 392 * p, a: 0.01, r: 0.18, v: 0.1 * v });
    },
    // Wunschzettel: Pinn – zwei helle, leise Töne
    [K('deco_wish')](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 1046 * p, a: 0.004, r: 0.18, v: 0.22 * v });
      return A.T(c, d, t + 0.09, { f: 1568 * p, a: 0.004, r: 0.26, v: 0.2 * v, vib: [10, 6] });
    },
  };

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Möbelkiste & Malerrolle',
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['tapete.einrichten:*'],
    requires: ['grundhaus'], optional: ['geld', 'gefuehle', 'ausbau', 'nachbarn'], canDisable: true,
    icons, sounds, actions, poses,

    on: {
      // Reiter „Neu“: 3 Spieltage lang
      packAdded(e) {
        if (!e || !e.S || typeof e.id !== 'string' || e.id === ID) return;
        const d = daten(e.S);
        d.neu = d.neu.filter((x) => x.pack !== e.id);
        d.neu.push({ pack: e.id, bis: tag(e.S) + 3 });
        while (d.neu.length > MAX_NEU) d.neu.shift();
      },
      // über den Wunschzettel gekauft (geld): gehört der Familie, kostet danach nichts mehr
      'geld:gekauft'(e) { if (e && e.S && e.type) schenken(e.S, e.type); },
    },

    ui: {
      buttons: [{
        id: K('kiste'), slot: 'unten-links', order: 10, icon: K('kiste'),
        visible() { return true; },
        active() { return tafelOffen() || malt(); },
        press(S) { knopf(S); },
        drop(S, V, was) { return abgelegt(S, was); },
      }],
      parentMenu: [
        { id: K('auspacken'), label: 'Alles aus der Möbelkiste wieder aufstellen', order: 40,
          run(S) {
            const n = allesAuspacken(S);
            return n ? n + ' Dinge stehen wieder im Haus.' : 'Die Möbelkiste ist leer (oder es ist kein Platz frei).';
          } },
        { id: K('tapeten'), label: 'Alle Tapeten wie am Anfang', order: 41, danger: true, confirm: 'Wirklich? Noch einmal tippen',
          run(S) {
            const api = intern();
            if (api && typeof api.allesOriginal === 'function') api.allesOriginal(S);
            return 'Alle Zimmer haben wieder ihre ersten Tapeten.';
          } },
      ],
    },

    save: { sanitize },

    // 10-tapeten.js ergänzt: tapete, malen, muster, malmodus, malKacheln, allesOriginal
    api: {
      oeffnen, tafel, kaufen, aufstellen, besitzt, schenken, wegraeumen, auspacken, daten,
      favorit, hierListe: (S, at) => hierListe(S, katalog(S), at),
      kiste: (S) => JSON.parse(JSON.stringify(daten(S).kiste)),
      tafelOffen, malt,
    },
  });
})(globalThis.PS = globalThis.PS || {});
