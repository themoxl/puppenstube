// Pack „Eigenschaften, Können & Wünsche“ (charakter, 01 §3 Block 15). Ordner-Pack:
//   00-pack.js   Daten, Logik, Dienst PS.Skills, Ereignisse, Filter, Aktionen, Spielstand, API (diese Datei)
//   10-bild.js   Symbole, Plaketten, Sterne, Wunschblasen, Anzeige oben links, Sternenglas, Turnmatte, Posen
//   20-ton.js    Klänge
//
// Tut: Jede Figur hat 2 von 10 Eigenschaften (lieb, schlau, sportlich, kreativ, verspielt, ordentlich, frech,
//      verschmust, tierlieb, musikalisch). Sie übt 7 Fähigkeiten (kochen, malen, musik, sport, lernen,
//      gaertnern, basteln) und bekommt je bis zu 5 Sterne (Stufe n braucht n·3 Spielminuten, Sterne sinken nie).
//      Neuer Stern: Figur hüpft, Stern über dem Kopf, „stolz“, Ton skill_star. Ab und zu zeigt eine Figur eine
//      Wunschblase mit Bild (passend zu ihren Eigenschaften). Ist der Wunsch erfüllt, egal wie: Sternenregen,
//      glücklich, 1 bis tune.wunschMuenzen Münzen (PS.Wallet; Standard 3, 99-abstimmung setzt 1, weil Wünsche
//      sonst die größte Münzquelle sind), ein Wunschstern fürs Sternenglas und ein Sticker im Familienbuch,
//      wenn album da ist (Wunschbild 14×14 mit Stanzrand, grau bis gefunden).
//      Unerfüllte Wünsche verschwinden still. Keine Zahlen, kein Druck.
// tune: lernTempo, wunschDauer, wunschPauseMin/-Max, maxWuensche, erstesWarten, maxFaktor, wunschMuenzen.
// Bietet: Dienst PS.Skills (provides.skills: level, has, practice), API hat, stufe, ueben, wunsch, eigenschaften,
//      setzeEigenschaften, wuerfeln, aktuellerWunsch, erfuellen, Zeichen-Helfer für das Familienbuch
//      (zeichnePlakette, zeichneKoennen, zeichneSterne, zeichneSeite, symbol), Listen EIGENSCHAFTEN/FAEHIGKEITEN.
//      Ereignisse 'charakter:stern' { S, c, skill, stufe } und 'charakter:wunschErfuellt' { S, c, wunsch }.
// Nutzt: objectUseEnd (Übung für Grundhaus-Möbel ohne skill, Wünsche), practice, itemUsed, itemGiven,
//      locationEnter, petPetted, chatEnd, relChanged, objectAdded, charSpawned, 'party:geburtstag';
//      Filter actionScore (Eigenschaften, Wunsch), walkSpeed (sportlich, Sport ab 3 Sternen), itemValue (Können);
//      PS.Feelings (stolz, glücklich), PS.Wallet.earn, PS.Sim.busy/puff/sfx/say, PS.Sim.Autonomy.runAction,
//      PS.Packs.api('album') (registriere, gefunden) – alles optional.
// Offene Kern-Wünsche (siehe Rückmeldung des Pack-Agenten): Bedürfnis-Gedankenblase zugunsten eines Wunsches
//      ausblenden können; Ziel-Objekt im Filter actionScore (e.target) für kern:objekt (Feature-Abfrage unten).
(function (PS) {
  'use strict';
  const U = PS.U;
  const ID = 'charakter';

  // ---------------------------------------------------------------------------
  // Eigenschaften und Fähigkeiten (Reihenfolge = Anzeige; nur anhängen)
  const EIGENSCHAFTEN = ['lieb', 'schlau', 'sportlich', 'kreativ', 'verspielt', 'ordentlich', 'frech', 'verschmust',
    'tierlieb', 'musikalisch'];
  const FAEHIGKEITEN = ['kochen', 'malen', 'musik', 'sport', 'lernen', 'gaertnern', 'basteln'];
  const IST_EIG = {}, IST_F = {};
  for (const e of EIGENSCHAFTEN) IST_EIG[e] = true;
  for (const f of FAEHIGKEITEN) IST_F[f] = true;

  // Startfamilie mit festen, freundlichen Paaren; alle anderen „würfelt“ ihre id (ohne Spielzufall)
  const START = { mama: ['lieb', 'kreativ'], papa: ['sportlich', 'musikalisch'], kind: ['verspielt', 'tierlieb'] };
  // Übung: Stufe n braucht n·3 Spielminuten (Summen)
  const BRAUCHT = [0, 180, 540, 1080, 1800, 2700];
  // Eigenschaft → Fähigkeiten, die sie schneller lernt
  const EIG_LERNT = { sportlich: ['sport'], kreativ: ['malen', 'basteln'], musikalisch: ['musik'] };
  // Möbel anderer Packs ohne skill: so übt man trotzdem (der Kern übt Typen mit skill / Tag skill:* selbst)
  const ERSATZ_TAG = { herd: 'kochen', staffelei: 'malen', regal: 'lernen', buch: 'lernen', radio: 'musik',
    instrument: 'musik', schaukel: 'sport', trampolin: 'sport', beet: 'gaertnern', basteln: 'basteln' };

  const GEHEN = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const GROSS = ['teen', 'erwachsen', 'senior'];
  const KLEIN = ['kleinkind', 'kind', 'teen'];

  // Wünsche: icon = Symbol in der Blase; eig = Gewichte je Eigenschaft; Erfüllung über
  //   types/tags/skill/need/teil (Objekt benutzt oder Ding aufgestellt), loc (dort angekommen),
  //   sozial ('tier' | 'chat' | 'rel' | 'geschenk'), ev (Pack-Ereignisse), sonst: Bedingungen für das Angebot.
  const WUENSCHE = {
    malen: { icon: 'palette', eig: { kreativ: 3, schlau: 1 }, skill: 'malen', tags: ['staffelei', 'malen'] },
    musik: { icon: 'note', eig: { musikalisch: 3, verspielt: 1 }, skill: 'musik', tags: ['radio', 'instrument', 'musik'] },
    toben: { icon: 'ball', eig: { sportlich: 3, verspielt: 1 }, skill: 'sport', tags: ['schaukel', 'schaukelpferd', 'trampolin', 'sport'] },
    lesen: { icon: 'buch', eig: { schlau: 3 }, skill: 'lernen', tags: ['buch', 'buecher', 'regal'] },
    kochen: { icon: 'topf', eig: { ordentlich: 1, lieb: 1 }, skill: 'kochen', tags: ['herd'], stages: GROSS },
    essen: { icon: 'pfannkuchen', eig: { verschmust: 1 }, types: ['kochen:pfannkuchen'] },
    baden: { icon: 'ente', eig: { verspielt: 1, ordentlich: 2 }, tags: ['wanne'] },
    spielen: { icon: 'kreisel', eig: { verspielt: 3, frech: 1 }, tags: ['spielzeug'], stages: KLEIN },
    putzen: { icon: 'besen', eig: { ordentlich: 3 }, tags: ['putzen'] },
    basteln: { icon: 'flieger', eig: { kreativ: 2 }, skill: 'basteln', tags: ['basteln'] },
    garten: { icon: 'giesskanne', eig: { tierlieb: 1, ordentlich: 1 }, skill: 'gaertnern', tags: ['beet', 'garten'] },
    staunen: { icon: 'wunschstern', eig: { schlau: 1, verschmust: 1 }, types: [ID + ':sternenglas'] },
    tier: { icon: 'pfote', eig: { tierlieb: 3, verschmust: 1 }, sozial: 'tier' },
    freund: { icon: 'freund', eig: { lieb: 2, frech: 1, verspielt: 1 }, sozial: 'chat' },
    umarmen: { icon: 'herz', eig: { verschmust: 3, lieb: 2 }, sozial: 'rel' },
    geschenk: { icon: 'geschenk', eig: { lieb: 1 }, sozial: 'geschenk' },
    schneemann: { icon: 'schneemann', eig: { verspielt: 2, sportlich: 1 }, teil: 'schneemann', tags: ['schneemann'], wetter: 'schnee' },
    spielplatz: { icon: 'rutsche', eig: { sportlich: 1, verspielt: 2 }, loc: 'spielplatz' },
    strand: { icon: 'muschel', eig: { verspielt: 1, sportlich: 1 }, loc: 'strand' },
    geburtstag: { icon: 'torte', eig: { lieb: 1, frech: 1 }, pack: 'party', ev: ['party:geburtstag'], alle: true },
  };
  const WUNSCH_IDS = Object.keys(WUENSCHE);

  // Freiwillige Geschichten: drei vorhandene Spielhandlungen, keine Punkte, keine Pflicht, kein Ablaufen.
  // Nur anbieten, wenn alle beteiligten Packs aktiv sind. Fortschritt ist klein und spielstandgebunden.
  const GESCHICHTEN = {
    picknick: { packs: ['ausflug', 'album'], icons: ['ausflug:huegel', 'hunger', 'album:kamera'] },
    pfannkuchen: { packs: ['kochen'], icons: [ID + ':topf', ID + ':freund', ID + ':pfannkuchen'] },
  };

  // Eigenschaften gewichten Aktionen (Filter actionScore): Teil der Aktions-id → Faktor
  const EIG_AKTION = {
    lieb: [/umarm|troest|trost/, 2], schlau: [/lies|lese|buch|lern|vorles|teleskop/, 1.5],
    sportlich: [/sport|trampolin|kletter|turn|rutsch|schaukel|fangen|ball/, 1.5], kreativ: [/malen|:mal|bastel|zeichn/, 1.5],
    verspielt: [/spiel|kitzel|toben/, 1.5], ordentlich: [/putz|aufraeum|wasch|spuel|saug/, 2],
    frech: [/neck|witz|kitzel/, 1.5], verschmust: [/umarm|kuschel|knuddel/, 2],
    tierlieb: [/tier|streichel|fuetter|hund|katze|pony|huhn/, 2], musikalisch: [/musik|tanz|sing|instrument|trommel|gitarre/, 1.5],
  };
  // Fähigkeit eines Objekts → Eigenschaft, die es lieber benutzt (für kern:objekt, falls der Kern das Ziel mitgibt)
  const F_EIG = { malen: 'kreativ', basteln: 'kreativ', musik: 'musikalisch', sport: 'sportlich', lernen: 'schlau' };
  // Eigenart-Aktion: kleine Szene je Eigenschaft (Pose aus 10-bild.js, Partikel, Ton, Gefühl)
  const EIGENART = {
    sportlich: { pose: 'huepfen', puff: 'star', sfx: ID + ':mat_bounce', gef: 'verspielt' },
    verspielt: { pose: 'huepfen', puff: 'star', sfx: 'toys', gef: 'verspielt' },
    musikalisch: { pose: 'summen', puff: 'note', say: 'happy', gef: 'gluecklich' },
    frech: { pose: 'kichern', puff: 'heart', sfx: 'giggle', gef: 'verspielt' },
    kreativ: { pose: 'staunen', puff: 'sparkle', gef: 'inspiriert' },
    schlau: { pose: 'staunen', puff: ID + ':stern', gef: 'inspiriert' },
    lieb: { pose: 'kichern', puff: 'heart', say: 'happy', gef: 'gluecklich' },
    verschmust: { pose: 'kichern', puff: 'heart', say: 'happy', gef: 'gluecklich' },
    ordentlich: { pose: 'staunen', puff: 'sparkle', gef: 'stolz' },
    tierlieb: { pose: 'staunen', puff: 'heart', gef: 'gluecklich' },
  };

  // maxFaktor: Deckel für den Faktor im Filter actionScore (Eigenschaften × Fähigkeit × Wunsch), 99-abstimmung regelt nach.
  // wunschMuenzen: ein erfüllter Wunsch bringt 1 bis so viele Münzen (größte Münzquelle, 99-abstimmung regelt nach).
  const tune = { lernTempo: 1, wunschDauer: 240, wunschPauseMin: 90, wunschPauseMax: 200, maxWuensche: 2, erstesWarten: 40,
    maxFaktor: 2.5, wunschMuenzen: 3 };

  // ---------------------------------------------------------------------------
  // Hilfen
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const num = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? U.clamp(v, a, b) : d);
  const now = (S) => PS.Sim.gameNow(S);
  const stage = (c) => PS.Life.stage(c);
  const idOf = (x) => (x && typeof x === 'object' ? x.id : x);
  const typDef = (t) => PS.R.types[t] || null;
  const visible = (S, c) => PS.Sim.isVisible(S, PS.Sim.locOf(c));
  const familie = (c) => PS.Regie.isFamily(c);

  function hash(s) {
    let h = 2166136261;
    s = String(s);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // Eigenschaften aus der id (ohne Spielzufall: Laden und Prüfstand bleiben unberührt)
  function startEig(c) {
    if (START[c.id]) return START[c.id].slice();
    const h = hash(c.id), a = h % 10, b = (a + 1 + ((h >>> 8) % 9)) % 10;
    return [EIGENSCHAFTEN[a], EIGENSCHAFTEN[b]];
  }

  // Höhe der Figur (Lebensphase), für Effekte über dem Kopf
  function hoehe(c) { return PS.Sim.metricsOf(c).h || 24; }

  // Fähigkeiten eines Typs: type.skill (Text oder Liste) und Tags 'skill:<f>'
  function typSkills(t) {
    const out = [];
    if (!t) return out;
    if (typeof t.skill === 'string') out.push(t.skill);
    else if (Array.isArray(t.skill)) for (const s of t.skill) out.push(s);
    if (Array.isArray(t.tags)) for (const tag of t.tags) if (tag.indexOf('skill:') === 0) out.push(tag.slice(6));
    return out;
  }

  // ---------------------------------------------------------------------------
  // Daten je Figur (c.ext.charakter) und packweit (S.ext.charakter)
  //   eig: [2 Eigenschaften], ueb: { f: Sekunden }, st: { f: Sterne 0..5 }, w: Wunsch | null, wT: nächster Wunsch ab
  //   (Spielzeit), letzter: id des letzten Wunsches. Wunsch: { id, seit, bis, icon?, ev? }.
  function neueFigur(c) { return { eig: startEig(c), ueb: {}, st: {}, w: null, wT: null, letzter: null }; }

  /** Daten einer Figur lesen, ohne anzulegen (für Zeichnen und Filter): Objekt oder null */
  function peek(c) { return (c && c.ext && c.ext[ID]) || null; }
  /** Daten einer Figur, legt sie bei Bedarf an */
  function daten(S, c) {
    if (!c.ext) c.ext = {};
    return c.ext[ID] || (c.ext[ID] = neueFigur(c));
  }
  function packDaten(S) {
    if (!S.ext) S.ext = {};
    const d = S.ext[ID];
    return isObj(d) && typeof d.glas === 'number' ? d : (S.ext[ID] = sanitize(d));
  }

  function stufeAus(sek) {
    let n = 0;
    while (n < 5 && sek >= BRAUCHT[n + 1]) n++;
    return n;
  }

  // Unsinn säubern; gleiches Ergebnis bei zweimal Säubern (Spielstand hin und zurück)
  function saeubereFigur(raw, c) {
    const d = isObj(raw) ? raw : {};
    const out = { eig: [], ueb: {}, st: {}, w: null, wT: null, letzter: null };
    if (Array.isArray(d.eig)) for (const e of d.eig) if (IST_EIG[e] && out.eig.indexOf(e) < 0 && out.eig.length < 2) out.eig.push(e);
    for (const e of startEig(c).concat(EIGENSCHAFTEN)) if (out.eig.length < 2 && out.eig.indexOf(e) < 0) out.eig.push(e);
    const ueb = isObj(d.ueb) ? d.ueb : {}, st = isObj(d.st) ? d.st : {};
    for (const f of FAEHIGKEITEN) {
      const s = num(ueb[f], 0, 1e6, 0);
      const n = Math.max(Math.floor(num(st[f], 0, 5, 0)), stufeAus(s));   // Sterne sinken nie
      if (s > 0) out.ueb[f] = Math.round(s * 10) / 10;
      if (n > 0) out.st[f] = n;
    }
    const w = d.w;
    if (isObj(w) && (WUENSCHE[w.id] || (w.id === 'eigen' && typeof w.icon === 'string'))) {
      const seit = num(w.seit, -1e9, 1e12, 0);
      out.w = { id: w.id, seit, bis: num(w.bis, seit, seit + 1e5, seit + tune.wunschDauer) };
      if (typeof w.ziel === 'string' && w.ziel.length <= 80) out.w.ziel = w.ziel;
      if (w.id === 'eigen') {
        out.w.icon = w.icon;
        out.w.ev = Array.isArray(w.ev) ? w.ev.filter((n) => typeof n === 'string' && PS.Events.isEvent(n)).slice(0, 4) : [];
      }
    }
    out.wT = typeof d.wT === 'number' && isFinite(d.wT) ? d.wT : null;
    out.letzter = typeof d.letzter === 'string' && WUENSCHE[d.letzter] ? d.letzter : null;
    return out;
  }

  /** S.ext.charakter: Wunschsterne und hoechstens eine freiwillige Geschichte. */
  function sanitize(raw) {
    const d = isObj(raw) ? raw : {};
    const out = { glas: Math.floor(num(d.glas, 0, 9999, 0)) }, g = d.geschichte;
    if (isObj(g) && Object.prototype.hasOwnProperty.call(GESCHICHTEN, g.id)) {
      out.geschichte = { id: g.id, schritt: Math.floor(num(g.schritt, 0, GESCHICHTEN[g.id].icons.length, 0)) };
      if (typeof g.figur === 'string' && g.figur.length <= 80) out.geschichte.figur = g.figur;
    }
    return out;
  }

  function alleFiguren(S) {
    for (const c of S.chars) c.ext = Object.assign(c.ext || {}, { [ID]: saeubereFigur(c.ext && c.ext[ID], c) });
    packDaten(S);
  }

  // ---------------------------------------------------------------------------
  // Eigenschaften
  function hat(S, c, eig) { const d = peek(c); return !!d && d.eig.indexOf(eig) >= 0; }
  function eigenschaften(S, c) { const d = peek(c); return (d ? d.eig : startEig(c)).slice(); }
  /** Eigenschaften setzen (Familienbuch): genau 2 verschiedene aus EIGENSCHAFTEN. @returns {boolean} */
  function setzeEigenschaften(S, c, list) {
    if (!Array.isArray(list) || list.length !== 2 || !IST_EIG[list[0]] || !IST_EIG[list[1]] || list[0] === list[1]) return false;
    daten(S, c).eig = [list[0], list[1]];
    return true;
  }
  /** neu würfeln (Spielzufall; Familienbuch-Würfel, Elternmenü) */
  function wuerfeln(S, c) {
    const a = U.randi(0, 9), b = (a + U.randi(1, 9)) % 10;
    daten(S, c).eig = [EIGENSCHAFTEN[a], EIGENSCHAFTEN[b]];
    return daten(S, c).eig.slice();
  }

  // ---------------------------------------------------------------------------
  // Können
  function stufe(S, c, f) { const d = peek(c); return d && d.st[f] ? d.st[f] : 0; }

  function lernFaktor(d, f) {
    let m = 1;
    if (d.eig.indexOf('schlau') >= 0) m *= f === 'lernen' ? 1.5 : 1.25;   // lernt schneller
    for (const e of d.eig) if (EIG_LERNT[e] && EIG_LERNT[e].indexOf(f) >= 0) m *= 1.25;
    return m;
  }

  // Übung gutschreiben (Anbieter-Seite von PS.Skills.practice; das Ereignis 'practice' sendet der Dienst)
  function uebenIntern(S, c, f, sek) {
    if (!c || !IST_F[f]) return false;
    sek = Number(sek);
    if (!(sek > 0) || !isFinite(sek) || stage(c) === 'baby') return false;
    const d = daten(S, c);
    const alt = d.ueb[f] || 0;
    d.ueb[f] = Math.min(1e6, Math.round((alt + Math.min(sek, 600) * lernFaktor(d, f) * tune.lernTempo) * 10) / 10);
    const vorher = d.st[f] || 0, n = Math.max(vorher, stufeAus(d.ueb[f]));
    if (n <= vorher) return false;
    d.st[f] = n;
    sternNeu(S, c, f, n);
    return true;
  }

  // Neuer Stern: hüpfen, Stern über dem Kopf, stolz, Ton
  function sternNeu(S, c, f, n) {
    c._charakterStern = { f, n, t: S.time || 0 };          // Laufzeit: Anzeige über dem Kopf (10-bild.js)
    const y = c.y - hoehe(c);
    if (visible(S, c)) {
      PS.Sim.puff(S, c.loc || null, ID + ':stern', c.x, y - 4, 3, { spread: 4, vy: -26, life: 1.6 });
      PS.Sim.puff(S, c.loc || null, 'sparkle', c.x, y - 2, 4, { spread: 6, color: '#f7d354' });
    }
    PS.Sim.sfx(ID + ':skill_star', { at: c });
    jubeln(S, c);
    PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
    PS.emit(ID + ':stern', { S, c, skill: f, stufe: n });
  }

  // Hüpfen vor Freude: Pose über busy (wenn die Figur gerade nichts tut), sonst nur ein Hopser
  function jubeln(S, c) {
    if (c.mode === 'idle' && PS.Sim.busy(S, c, { dur: 1.4, pose: ID + ':jubel', action: ID + ':jubeln' })) return;
    c.bounce = 1;
    if (c.mode !== 'held' && c.mode !== 'travel') c.emote = { kind: 'happy', t: 0, dur: 1.2 };
  }

  // ---------------------------------------------------------------------------
  // Wünsche
  const tests = {};          // Laufzeit: Prüffunktionen eigener Wünsche (wunsch(..., { doneOn: { test } })) je Figur
  const abos = {};           // Laufzeit: zusätzlich abonnierte Pack-Ereignisse

  function objPasst(o, w) {
    if (!o || o.held) return false;
    const t = typDef(o.type);
    if (!t) return false;
    if (w.types && (w.types.indexOf(o.type) >= 0 || (o.base && w.types.indexOf(o.base) >= 0))) return true;
    if (w.tags && Array.isArray(t.tags)) for (const tag of w.tags) if (t.tags.indexOf(tag) >= 0) return true;
    if (w.skill && typSkills(t).indexOf(w.skill) >= 0) return true;
    if (w.need && t.use && ((t.use.ads && t.use.ads[w.need] > 0) || t.use.need === w.need)) return true;
    if (w.teil && o.type.indexOf(w.teil) >= 0) return true;
    return false;
  }
  const istObjektWunsch = (w) => !!(w.types || w.tags || w.skill || w.need || w.teil);

  // Kann die Figur diesen Wunsch gerade bekommen?
  function angebot(S, c, w) {
    if ((w.stages || GEHEN).indexOf(stage(c)) < 0) return false;
    if (w.pack && !PS.Packs.has(w.pack)) return false;
    // Ein Geburtstag beginnt nach Kalender, nicht durch einen Wunsch der Figur; das Party-Pack bietet
    // am passenden Tag selbst an. Kein zufaelliger Tortenwunsch ohne erreichbaren Anlass.
    if (w.pack === 'party' && w.ev) return false;
    if (w.wetter && PS.Env.weather(S) !== w.wetter) return false;
    if (w.loc || w.sozial || istObjektWunsch(w)) return !!zielFuer(S, c, w);
    return true;
  }

  // Ein Wunsch zeigt etwas, das die Figur hier wirklich benutzen, besuchen oder von jemandem bekommen kann.
  // Keine unsichtbaren Gegenstaende auf anderen Karten, kein Baby als Plauderpartner, kein blosses Register-Item.
  const nichtDa = (e) => !e || ['travel', 'held', 'fall', 'carried'].includes(e.mode);
  function zielFuer(S, c, w, ziel) {
    const loc = PS.Sim.locOf(c), L = PS.Loc.of(c);
    const best = (list, test) => {
      let out = null, dist = Infinity;
      for (const e of list) {
        if (e === c || (ziel && e.id !== ziel) || PS.Sim.locOf(e) !== loc || !test(e)) continue;
        const d = L.distance(c.level, c.x, e.level, e.x);
        if (d < dist) { out = e; dist = d; }
      }
      return out;
    };
    if (w.loc) {
      if (!PS.Loc.get(w.loc) || loc === w.loc || !PS.Loc.path(loc, w.loc, S) || !PS.Loc.canEnter(S, c, w.loc)) return null;
      return { kind: 'loc', loc: w.loc };
    }
    let e = null, kind = 'char';
    if (w.sozial === 'tier') {
      kind = 'pet'; e = best(PS.Pets.list(S), (p) => !nichtDa(p));
    } else if (w.sozial) {
      e = best(S.chars, (p) => !nichtDa(p) && stage(p) !== 'baby' && !PS.Sim.isSleeping(p) &&
        !PS.Sim.poseDef(PS.Sim.poseName(p)).hidden && (w.sozial !== 'geschenk' || !!p.item));
    } else if (istObjektWunsch(w)) {
      kind = 'obj';
      e = best(S.objects, (o) => {
        const t = typDef(o.type);
        if (!objPasst(o, w) || !t || !t.use || (t.use.stages && !t.use.stages.includes(stage(c)))) return false;
        const owner = PS.Packs.owner('types', o.type);
        return !(owner && PS.Packs.blocked(owner)) && PS.filter('objectAvailable', true, { S, c, o });
      });
      if (!e && w.types && c.item && w.types.includes(c.item)) return { kind: 'char', loc, e: c, x: c.x, y: c.y - hoehe(c) };
    }
    if (!e) return null;
    if (kind === 'obj') {
      const r = L.objRect(e);
      return { kind, loc, e, x: r.cx, y: r.y + r.h / 2 };
    }
    return { kind, loc, e, x: e.x, y: e.y - (kind === 'char' ? hoehe(e) : 9) };
  }

  function waehle(S, c, d) {
    let sum = 0;
    const cand = [];
    for (const id of WUNSCH_IDS) {
      if (id === d.letzter) continue;
      const w = WUENSCHE[id];
      if (!angebot(S, c, w)) continue;
      let g = 1;
      for (const e of d.eig) if (w.eig[e]) g += w.eig[e];
      cand.push(id, g);
      sum += g;
    }
    if (!sum) return null;
    let r = U.random() * sum;
    for (let i = 0; i < cand.length; i += 2) { r -= cand[i + 1]; if (r < 0) return cand[i]; }
    return cand[cand.length - 2];
  }

  function wunschPause() { return U.rand(tune.wunschPauseMin, tune.wunschPauseMax); }

  function neuerWunsch(S, c, d, w) {
    const def = WUENSCHE[w.id];
    if (def && def.sozial) {
      const z = zielFuer(S, c, def);
      if (z && z.e) w.ziel = z.e.id;
    }
    d.w = w;
    if (WUENSCHE[w.id]) d.letzter = w.id;
    if (visible(S, c)) {
      PS.Sim.sfx(ID + ':wish_pop', { at: c, volume: 0.8 });
      if (U.chance(0.5)) PS.Sim.say(c, 'happy', 2);
    }
  }

  /** Eigener Wunsch eines anderen Packs: { icon, doneOn: 'pack:ereignis' | [..] | { event, test(e, c) }, dauer } */
  function wunsch(S, c, opts) {
    opts = opts || {};
    if (!c || typeof opts.icon !== 'string' || stage(c) === 'baby') return false;
    if (!familie(c) || !visible(S, c) || PS.Settings.get(ID, 'wuensche') === false ||
        (peek(c) && peek(c).w) || aktiveSichtbare(S) >= tune.maxWuensche) return false;
    const ev = [];
    let test = null;
    const on = opts.doneOn;
    if (typeof on === 'string') {
      ev.push(on);
    } else if (Array.isArray(on)) {
      for (const n of on) if (typeof n === 'string') ev.push(n);
    } else if (isObj(on) && typeof on.event === 'string') {
      ev.push(on.event);
      if (typeof on.test === 'function') test = on.test;
    }
    const ok = ev.filter((n) => PS.Events.isEvent(n)).slice(0, 4);
    for (const n of ok) abonniere(n);
    const d = daten(S, c), t = now(S);
    neuerWunsch(S, c, d, { id: 'eigen', icon: opts.icon, ev: ok, seit: t, bis: t + num(opts.dauer, 30, 480, tune.wunschDauer) });
    if (test) tests[c.id] = test; else delete tests[c.id];
    return true;
  }

  function aktuellerWunsch(S, c) {
    const d = peek(c);
    if (!d || !d.w) return null;
    const w = WUENSCHE[d.w.id];
    return { id: d.w.id, icon: w ? ID + ':' + w.icon : d.w.icon };
  }

  function wunschHinweis(S, c) {
    const d = peek(c), w = d && d.w && WUENSCHE[d.w.id];
    let z = w && zielFuer(S, c, w, d.w.ziel);
    // Ein Partner ist gerade weggegangen: beim freiwilligen Nachfragen ein erreichbares Ersatz-Ziel zeigen.
    if (!z && w && w.sozial && d.w.ziel) {
      z = zielFuer(S, c, w);
      if (z && z.e) d.w.ziel = z.e.id;
    }
    if (z && z.kind !== 'loc') PS.Sim.puff(S, z.loc, 'sparkle', z.x, z.y, 8, { spread: 10, vy: -12, life: 1.8 });
    return z || null;
  }
  function aktiveSichtbare(S) {
    return S.chars.filter((c) => familie(c) && visible(S, c) && !nichtDa(c) && !PS.Sim.isSleeping(c) && peek(c) && peek(c).w).length;
  }
  // Freiwillige Idee per Tipp: eine Gelegenheit anbieten, bestehende Wuensche nicht ueberschreiben.
  function idee(S, c, id) {
    if (!S || !c || !familie(c) || !visible(S, c) || nichtDa(c) || PS.Sim.isSleeping(c) ||
        PS.Settings.get(ID, 'wuensche') === false) return null;
    const d = daten(S, c);
    if (d.w && (!id || id === d.w.id)) return aktuellerWunsch(S, c);
    const t = now(S);
    if (id) {
      if (!WUENSCHE[id] || !angebot(S, c, WUENSCHE[id])) return null;
      // Das Kind hat bewusst einen Vorschlag gewaehlt. Der darf eine spontane Blase ablösen,
      // damit auf kleinen Displays nur eine Idee um Aufmerksamkeit bittet.
      for (const p of S.chars) {
        const pd = peek(p);
        if (p === c || !familie(p) || !visible(S, p) || !pd || !pd.w) continue;
        if (aktiveSichtbare(S) < tune.maxWuensche) break;
        pd.w = null; pd.wT = t + wunschPause(); delete tests[p.id];
      }
    } else {
      if (aktiveSichtbare(S) >= tune.maxWuensche) return null;
      id = waehle(S, c, d);
      if (!id) return null;
    }
    delete tests[c.id];
    neuerWunsch(S, c, d, { id, seit: t, bis: t + tune.wunschDauer });
    return aktuellerWunsch(S, c);
  }

  /** Flacher Bild-Reiter fuer den Figurenkompass: freiwillig einen Vorschlag waehlen, nichts starten. */
  function ideenReiter(S, c) {
    if (!S || PS.Settings.get(ID, 'wuensche') === false) return null;
    const eignet = (p) => p && familie(p) && visible(S, p) && !nichtDa(p) && stage(p) !== 'baby' && !PS.Sim.isSleeping(p);
    if (!eignet(c)) c = S.chars.find(eignet);
    if (!c) return null;
    const d = daten(S, c), keys = WUNSCH_IDS.filter((id) => angebot(S, c, WUENSCHE[id]));
    if (!keys.length) return null;
    // Lieblingsbeschaeftigungen zuerst; stabile Reihenfolge beim Zeichnen, kein Verbrauch von Spielzufall.
    const gewicht = (id) => d.eig.reduce((sum, e) => sum + (WUENSCHE[id].eig[e] || 0), 0);
    keys.sort((a, b) => gewicht(b) - gewicht(a));
    const items = keys.map((id) => ({
      id: ID + ':idee-' + id,
      draw(A, x, y, w, h) {
        A.bigIcon(ID + ':' + WUENSCHE[id].icon, x + Math.round((w - 28) / 2), y + Math.round((h - 28) / 2), 4);
      },
      tap(st) {
        if (!st.chars.includes(c) || !idee(st, c, id)) return false;
        PS.Sim.Cmd.select(st, c);
        if (PS.UI && PS.UI.panel) PS.UI.panel.close();
        return true;
      },
    }));
    return { icon: ID + ':wunschstern', items };
  }

  // ---------------------------------------------------------------------------
  // Kleine freiwillige Geschichten: nur echte Ereignisse aus den beteiligten Packs schalten weiter.
  const daheim = (e) => PS.Life.groupOf(PS.Sim.locOf(e)) === PS.Life.groupOf(PS.Loc.home);
  const imOrt = (S, loc) => S.chars.some((c) => familie(c) && !nichtDa(c) && PS.Sim.locOf(c) === loc);
  const imSpiel = (S, c) => !!c && S.chars.includes(c) && familie(c);
  function geschichteMoeglich(S, id) {
    if (!S || !Object.prototype.hasOwnProperty.call(GESCHICHTEN, id)) return false;
    const def = GESCHICHTEN[id];
    if (!def || !def.packs.every((p) => PS.Packs.has(p) && !PS.Packs.blocked(p))) return false;
    if (id === 'picknick') return !!PS.Loc.get('ausflug') && S.objects.some((o) => o.type === 'ausflug:picknick' && PS.Sim.locOf(o) === 'ausflug');
    if (id === 'pfannkuchen') return S.objects.some((o) => daheim(o) && PS.World.hasTag(o, 'herd')) &&
      S.objects.some((o) => daheim(o) && PS.World.hasTag(o, 'essensglocke'));
    return false;
  }
  function aktuelleGeschichte(S) {
    const d = S && S.ext && S.ext[ID], g = d && d.geschichte;
    return g && geschichteMoeglich(S, g.id) ? Object.assign({}, g) : null;
  }
  function geschichteStarten(S, id) {
    if (!S || !geschichteMoeglich(S, id)) return null;
    // Ein Ausflug, auf dem die eigene Familie bereits ist, muss nicht erst wiederholt werden.
    const g = { id, schritt: id === 'picknick' && imOrt(S, 'ausflug') ? 1 : 0 };
    packDaten(S).geschichte = g;
    return Object.assign({}, g);
  }
  function geschichteAbbrechen(S) {
    if (!S || !S.ext || !S.ext[ID] || !S.ext[ID].geschichte) return false;
    delete S.ext[ID].geschichte;
    return true;
  }
  function geschichteEreignis(name, e) {
    const S = e && e.S, d = S && S.ext && S.ext[ID], g = d && d.geschichte;
    if (!g || !geschichteMoeglich(S, g.id) || g.schritt >= GESCHICHTEN[g.id].icons.length) return;
    let weiter = false;
    if (g.id === 'picknick') {
      if (g.schritt === 0 && name === 'locationEnter' && e.to === 'ausflug' && imSpiel(S, e.e)) weiter = true;
      if (g.schritt === 1 && name === 'objectUseEnd' && !e.interrupted && imSpiel(S, e.c) &&
          e.o && e.o.type === 'ausflug:picknick' && PS.Sim.locOf(e.o) === 'ausflug') {
        weiter = true; g.figur = e.c.id;
      }
      if (g.schritt === 2 && name === 'album:foto' && !e.auto && e.foto && e.foto.l === 'ausflug' &&
          e.foto.f && e.foto.f.length && imOrt(S, 'ausflug')) weiter = true;
    } else if (g.id === 'pfannkuchen') {
      if (g.schritt === 0 && name === 'kochen:gekocht' && e.gericht === 'pfannkuchen' &&
          e.o && daheim(e.o) && (e.ding || e.gegeben) && (imSpiel(S, e.c) || (!e.c && imOrt(S, PS.Sim.locOf(e.o))))) weiter = true;
      if (g.schritt === 1 && name === 'kochen:glocke' && e.o && daheim(e.o) && imOrt(S, PS.Sim.locOf(e.o))) weiter = true;
      if (g.schritt === 2 && name === 'kochen:gegessen' && e.gericht === 'pfannkuchen' && imSpiel(S, e.c) && daheim(e.c)) weiter = true;
    }
    // Kein zusaetzlicher Lohn, kein Abzeichen, keine automatische Aktion. Das Ergebnis ist das gespielte Erlebnis.
    if (weiter) g.schritt++;
  }
  function geschichteHinweis(S) {
    const g = aktuelleGeschichte(S);
    if (!g || g.schritt >= GESCHICHTEN[g.id].icons.length) return null;
    let o;
    if (g.id === 'picknick') {
      if (g.schritt === 0) return { kind: 'loc', loc: 'ausflug' };
      if (g.schritt === 1) o = S.objects.find((p) => p.type === 'ausflug:picknick' && PS.Sim.locOf(p) === 'ausflug');
      else {
        const c = S.chars.find((p) => p.id === g.figur && PS.Sim.locOf(p) === 'ausflug' && !nichtDa(p));
        return c ? { kind: 'char', loc: 'ausflug', x: c.x, y: c.y - hoehe(c) / 2 } : { kind: 'loc', loc: 'ausflug' };
      }
    } else if (g.id === 'pfannkuchen') {
      const herd = (p) => daheim(p) && PS.World.hasTag(p, 'herd');
      o = S.objects.find((p) => !p.held && (g.schritt === 0 ? herd(p) : g.schritt === 1 ?
        daheim(p) && PS.World.hasTag(p, 'essensglocke') : daheim(p) && p.type === 'kochen:pfannkuchen'));
      if (!o && g.schritt === 2) o = S.objects.find(herd);   // schon gegessen? Noch einmal backen geht immer.
    }
    if (!o) return null;
    const r = PS.Loc.of(o).objRect(o);
    return { kind: 'obj', loc: PS.Sim.locOf(o), x: r.cx, y: r.y + r.h / 2 };
  }
  function zeigeGeschichte(S, g) {
    if (!PS.UI || !PS.UI.panel) return;
    PS.UI.panel.close();
    const z = geschichteHinweis(S);
    if (!z) return;
    // Nur zeigen, nie eine Figur ungefragt in Bewegung setzen.
    if (g.id === 'picknick' && g.schritt === 0 && PS.UI.openMap) {
      const ids = S.chars.filter((c) => familie(c) && !nichtDa(c) && visible(S, c)).map((c) => c.id);
      PS.UI.openMap({ send: ids.length ? ids : null });
      return;
    }
    if (PS.UI.showLocation) PS.UI.showLocation(z.loc, { instant: true });
    if (typeof z.x === 'number') {
      if (PS.UI.centerWorld) PS.UI.centerWorld(z.x, z.y);
      PS.Sim.puff(S, z.loc, 'sparkle', z.x, z.y, 8, { spread: 10, vy: -12, life: 1.8 });
    }
  }
  function geschichtenReiter(S) {
    const ids = Object.keys(GESCHICHTEN).filter((id) => geschichteMoeglich(S, id));
    const aktuell = aktuelleGeschichte(S);
    if (!ids.length && !aktuell) return null;
    const items = ids.map((id) => ({ id: ID + ':geschichte-' + id,
      draw(A, x, y, w, h) {
        const g = aktuelleGeschichte(S), def = GESCHICHTEN[id], bx = x + Math.round((w - 44) / 2), by = y + Math.round((h - 14) / 2);
        for (let i = 0; i < def.icons.length; i++) {
          const xx = bx + i * 15;
          if (g && g.id === id && g.schritt === i) A.R(xx - 1, by - 3, 15, 20, '#fff3b0');
          A.bigIcon(def.icons[i], xx, by, 2);
          if (g && g.id === id && i < g.schritt) A.R(xx + 2, by + 17, 10, 2, PS.C.green);
        }
      },
      tap(st) {
        let g = aktuelleGeschichte(st);
        if (!g || g.id !== id || g.schritt >= GESCHICHTEN[id].icons.length) g = geschichteStarten(st, id);
        if (!g) return false;
        zeigeGeschichte(st, g);
        return true;
      },
    }));
    if (aktuell) items.push({ id: ID + ':geschichte-zurueck', draw(A, x, y, w, h) {
      A.bigIcon('back', x + Math.round((w - 28) / 2), y + Math.round((h - 28) / 2), 4);
    }, tap(st) { const ok = geschichteAbbrechen(st); if (PS.UI && PS.UI.panel) PS.UI.panel.close(); return ok; } });
    return { icon: ID + ':buch', items };
  }

  /** Wunsch der Figur erfüllen (von selbst über Ereignisse; andere Packs dürfen es auch). @returns {boolean} */
  function erfuellen(S, c) {
    const d = peek(c);
    if (!d || !d.w) return false;
    const w = d.w;
    d.w = null;
    d.wT = now(S) + wunschPause();
    delete tests[c.id];
    const g = packDaten(S);
    g.glas = Math.min(9999, g.glas + 1);
    const y = c.y - hoehe(c);
    if (visible(S, c)) {
      PS.Sim.puff(S, c.loc || null, ID + ':wunschstern', c.x, y - 10, 10, { spread: 12, vy: -6, g: 70, life: 1.7, floor: c.y });
      PS.Sim.puff(S, c.loc || null, 'sparkle', c.x, y - 4, 4, { spread: 8 });
      PS.Sim.say(c, 'excited', 3);
    }
    PS.Sim.sfx(ID + ':wish_done', { at: c });
    jubeln(S, c);
    PS.Feelings.cause(S, c, 'gluecklich', { staerke: 3, quelle: ID });
    PS.Wallet.earn(S, U.randi(1, Math.max(1, Math.round(num(tune.wunschMuenzen, 1, 9, 3)))), { at: c, why: 'wunsch' });
    const album = PS.Packs.api('album');
    if (album && typeof album.gefunden === 'function' && WUENSCHE[w.id]) album.gefunden(S, ID + ':wunsch-' + w.id);
    PS.emit(ID + ':wunschErfuellt', { S, c, wunsch: w.id });
    return true;
  }

  // Ereignis prüfen: art = 'objekt' | 'practice' | 'item' | 'geschenk' | 'ort' | 'tier' | 'chat' | 'rel' | 'neu'
  function trifft(S, c, w, art, e, ziel) {
    if (art === 'objekt') return idOf(e.c) === c.id && objPasst(e.o, w);
    if (art === 'neu') return !!w.teil && objPasst(e.o, w) && (!e.o.loc || !c.loc || e.o.loc === c.loc);
    if (art === 'practice') return idOf(e.c) === c.id && !!w.skill && w.skill === e.skill;
    if (art === 'item') {
      if (idOf(e.c) !== c.id) return false;
      const it = PS.R.items[e.item];
      if (!it) return false;
      if (w.types && w.types.includes(e.item)) return true;
      if (w.skill && (it.skill === w.skill || (Array.isArray(it.skill) && it.skill.indexOf(w.skill) >= 0))) return true;
      return !!(w.need && it.use && it.use.ads && it.use.ads[w.need] > 0);
    }
    if (art === 'geschenk') return w.sozial === 'geschenk' && idOf(e.to) === c.id && (!ziel || idOf(e.by) === ziel);
    if (art === 'ort') return !!w.loc && idOf(e.e) === c.id && e.to === w.loc;
    if (art === 'tier') return w.sozial === 'tier' && idOf(e.c) === c.id && (!ziel || idOf(e.pet) === ziel);
    const partner = idOf(e.a) === c.id ? idOf(e.b) : idOf(e.b) === c.id ? idOf(e.a) : null;
    if (art === 'chat') return w.sozial === 'chat' && !!partner && (!ziel || partner === ziel);
    if (art === 'rel') return (w.sozial === 'rel' || w.sozial === 'chat') && !!partner && (!ziel || partner === ziel) && !(e.f <= e.prev);
    return false;
  }

  function standardTest(e, c) {
    const keys = ['c', 'e', 'to', 'a', 'b', 'by'];
    for (const k of keys) if (e[k] != null && idOf(e[k]) === c.id) return true;
    return false;
  }

  function pruefe(S, art, e, evName) {
    if (!S || !S.chars) return;
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i], d = peek(c);
      if (!d || !d.w) continue;
      const w = WUENSCHE[d.w.id];
      let ok = false;
      if (w) {
        if (art && trifft(S, c, w, art, e, d.w.ziel)) ok = true;
        else if (evName && w.ev && w.ev.indexOf(evName) >= 0) ok = w.alle || standardTest(e, c);
      } else if (evName && d.w.ev && d.w.ev.indexOf(evName) >= 0) {
        const t = tests[c.id];
        try { ok = t ? !!t(e, c) : standardTest(e, c); } catch (err) { ok = false; }
      }
      if (ok) erfuellen(S, c);
    }
  }

  function abonniere(name) {
    if (abos[name] || HANDLED[name] || !PS.Events.isEvent(name)) return;
    abos[name] = true;
    PS.on(name, (e) => { if (e && e.S) pruefe(e.S, null, e, name); }, ID);
  }

  // Wünsche starten und ablaufen lassen (1× je Spielsekunde)
  function tickWuensche(S) {
    const t = now(S);
    for (const c of S.chars) {
      const d = peek(c);
      if (d && d.w) {
        if (t > d.w.bis) { d.w = null; d.wT = t + wunschPause(); delete tests[c.id]; }
      }
    }
    if (PS.Settings.get(ID, 'wuensche') === false) return;
    let aktiv = aktiveSichtbare(S);
    const figuren = S.chars.filter((c) => familie(c) && visible(S, c));
    figuren.sort((a, b) => Number(b.id === S.selectedId) - Number(a.id === S.selectedId));
    for (const c of figuren) {
      if (aktiv >= tune.maxWuensche) return;
      if (stage(c) === 'baby' || nichtDa(c) || PS.Sim.isSleeping(c)) continue;
      const d = daten(S, c);
      if (d.w) continue;
      if (d.wT == null) { d.wT = t + tune.erstesWarten + (hash(c.id) % 60); continue; }
      if (t < d.wT) continue;
      const id = waehle(S, c, d);
      if (!id) { d.wT = t + 60; continue; }
      neuerWunsch(S, c, d, { id, seit: t, bis: t + tune.wunschDauer });
      aktiv++;
    }
  }

  // ---------------------------------------------------------------------------
  // Filter
  const aktionsFaktoren = {};   // Laufzeit-Zwischenspeicher: Aktions-id → [[eig, faktor], …]
  function faktorenFuer(id) {
    let f = aktionsFaktoren[id];
    if (f) return f;
    f = [];
    for (const e of EIGENSCHAFTEN) if (EIG_AKTION[e][0].test(id)) f.push(e, EIG_AKTION[e][1]);
    aktionsFaktoren[id] = f;
    return f;
  }
  const WUNSCH_AKTION = { tier: /streichel|tier/, freund: /plauder|chat/, umarmen: /umarm|kuschel/ };

  function actionScore(v, e) {
    const c = e && e.c, d = peek(c);
    if (!d || typeof v !== 'number') return v;
    const id = e.action;
    if (typeof id !== 'string') return v;
    let m = 1;
    const f = faktorenFuer(id);
    for (let i = 0; i < f.length; i += 2) if (d.eig.indexOf(f[i]) >= 0) m *= f[i + 1];
    // Ziel-Objekt (Feature-Abfrage: core-v2 gibt es noch nicht mit): Fähigkeit passt zur Eigenschaft, Wunsch zum Objekt
    if (typeof e.target === 'string' && e.S && id === 'kern:objekt') {
      const o = PS.Sim.findObj(e.S, e.target);
      if (o) {
        const sk = typSkills(typDef(o.type));
        for (let i = 0; i < sk.length; i++) if (F_EIG[sk[i]] && d.eig.indexOf(F_EIG[sk[i]]) >= 0) { m *= 1.5; break; }
        if (d.w && WUENSCHE[d.w.id] && objPasst(o, WUENSCHE[d.w.id])) m *= 1.8;
      }
    }
    if (d.w && WUNSCH_AKTION[d.w.id] && WUNSCH_AKTION[d.w.id].test(id)) m *= 1.6;
    return v * Math.min(m, tune.maxFaktor);   // der Kern deckelt den Gesamtfaktor zusätzlich (Entscheidung 7)
  }

  function walkSpeed(v, e) {
    const d = peek(e && e.c);
    if (!d || typeof v !== 'number') return v;
    let m = 1;
    if (d.eig.indexOf('sportlich') >= 0) m *= 1.12;
    if ((d.st.sport || 0) >= 3) m *= 1.08;     // Freischaltung: schneller laufen
    return v * m;
  }

  function itemValue(v, e) {
    const it = e && PS.R.items[e.item];
    if (!it || !e.c || typeof v !== 'number') return v;
    const sk = typeof it.skill === 'string' ? [it.skill] : Array.isArray(it.skill) ? it.skill : [];
    let plus = 0;
    for (const f of sk) {
      const n = stufe(e.S, e.c, f);
      const p = f === 'kochen' ? (n >= 4 ? 2 : n >= 2 ? 1 : 0) : (n >= 5 ? 2 : n >= 3 ? 1 : 0);
      if (p > plus) plus = p;
    }
    return v + plus;
  }

  // ---------------------------------------------------------------------------
  // Ereignisse
  function nutzEnde(e) {
    const S = e.S, c = e.c, o = e.o;
    if (!S || !c || !o) return;
    // Übung für Möbel ohne skill (Grundhaus); Typen mit skill übt der Kern selbst
    const t = typDef(o.type);
    if (t && !typSkills(t).length) {
      let f = null;
      if (Array.isArray(t.tags)) for (const tag of t.tags) if (ERSATZ_TAG[tag]) { f = ERSATZ_TAG[tag]; break; }
      const sek = typeof e.t === 'number' && isFinite(e.t) ? e.t : (t.use && t.use.dur) || 5;
      if (f && sek > 0 && !(f === 'kochen' && GROSS.indexOf(stage(c)) < 0)) PS.Skills.practice(S, c, f, sek);
    }
    if (!e.interrupted || (e.t || 0) >= 2) pruefe(S, 'objekt', e, 'objectUseEnd');
    geschichteEreignis('objectUseEnd', e);
  }

  // Ereignisse, die diese Datei schon über def.on hört (abonniere überspringt sie)
  const HANDLED = {
    objectUseEnd: true, practice: true, itemUsed: true, itemGiven: true, locationEnter: true, petPetted: true,
    chatEnd: true, relChanged: true, objectAdded: true, charSpawned: true, 'party:geburtstag': true,
  };

  const on = {
    objectUseEnd: nutzEnde,
    practice(e) { pruefe(e.S, 'practice', e, 'practice'); },
    itemUsed(e) { pruefe(e.S, 'item', e, 'itemUsed'); },
    itemGiven(e) { pruefe(e.S, 'geschenk', e, 'itemGiven'); },
    locationEnter(e) { pruefe(e.S, 'ort', e, 'locationEnter'); geschichteEreignis('locationEnter', e); },
    petPetted(e) { pruefe(e.S, 'tier', e, 'petPetted'); },
    chatEnd(e) { pruefe(e.S, 'chat', e, 'chatEnd'); },
    relChanged(e) { pruefe(e.S, 'rel', e, 'relChanged'); },
    objectAdded(e) { if (e.o) pruefe(e.S, 'neu', e, 'objectAdded'); },
    charSpawned(e) { if (e.S && e.c) e.c.ext = Object.assign(e.c.ext || {}, { [ID]: saeubereFigur(e.c.ext && e.c.ext[ID], e.c) }); },
    'party:geburtstag'(e) { pruefe(e.S, null, e, 'party:geburtstag'); },
    'album:foto'(e) { geschichteEreignis('album:foto', e); },
    'kochen:gekocht'(e) { geschichteEreignis('kochen:gekocht', e); },
    'kochen:glocke'(e) { geschichteEreignis('kochen:glocke', e); },
    'kochen:gegessen'(e) { geschichteEreignis('kochen:gegessen', e); },
  };

  // ---------------------------------------------------------------------------
  // Aktionen (Autonomie). Eigenschaften gewichten nur über actionScore; eigene Aktionen für Wunsch und Eigenart.
  function suche(S, c, ctx, pred) {
    if (ctx && typeof ctx.nearest === 'function') return ctx.nearest(c, pred, { free: true });
    let best = null, bd = 1e9;
    for (const o of S.objects) {
      if ((o.loc || null) !== (c.loc || null) || !pred(o)) continue;
      const dist = Math.abs(o.x - c.x) + (o.level === c.level ? 0 : 120);
      if (dist < bd) { bd = dist; best = o; }
    }
    return best;
  }
  function nahePartner(S, c, petsToo) {
    let best = null, bd = 1e9;
    const list = petsToo ? PS.Pets.list(S) : S.chars;
    for (let i = 0; i < list.length; i++) {
      const x = list[i];
      if (x === c || (x.loc || null) !== (c.loc || null) || x.mode === 'travel') continue;
      const dist = Math.abs(x.x - c.x) + (x.level === c.level ? 0 : 120);
      if (dist < bd) { bd = dist; best = x; }
    }
    return best;
  }

  // B5 (alltag-3): Kleine (Kleinkind, Kind) machen einen Ausflugswunsch nur mit einer Großen ihres Zuhauses, die
  // gerade frei neben ihnen steht; der Kern lehnt Kleine allein ohnehin ab (PS.Loc.excursionOk).
  const KLEIN_W = ['baby', 'kleinkind', 'kind'], GROSS_W = ['teen', 'erwachsen', 'senior'];
  function begleitung(S, c) {
    if (KLEIN_W.indexOf(stage(c)) < 0) return null;
    const h = PS.Life.homeOf(c), g = h != null ? PS.Life.groupOf(h) : null;
    if (g == null) return false;
    for (let i = 0; i < S.chars.length; i++) {
      const x = S.chars[i];
      if (x === c || x.mode !== 'idle' || PS.Life.locOf(x) !== PS.Life.locOf(c) || GROSS_W.indexOf(stage(x)) < 0) continue;
      const hx = PS.Life.homeOf(x);
      if (hx != null && PS.Life.groupOf(hx) === g) return x;
    }
    return false;
  }

  const actions = {
    [ID + ':wunsch']: {     // Figur mit Wunsch kümmert sich selbst darum (Objekt, Freund, Tier, Ausflug)
      band: 'wunsch', stages: GEHEN, cooldown: 25,
      plan(S, c, ctx) {
        const d = peek(c);
        const w = d && d.w && WUENSCHE[d.w.id];
        if (!w) return null;
        let bonus = 0;
        for (const e of d.eig) if (w.eig[e]) bonus += w.eig[e] * 4;
        if (istObjektWunsch(w) && !w.sozial) {
          const o = suche(S, c, ctx, (x) => objPasst(x, w));
          return o ? { score: 38 + bonus, target: o.id } : null;
        }
        if (w.sozial === 'tier') { const z = zielFuer(S, c, w, d.w.ziel); return z ? { score: 34 + bonus, target: 'tier:' + z.e.id } : null; }
        if (w.sozial === 'chat' || w.sozial === 'rel') {
          const z = zielFuer(S, c, w, d.w.ziel), p = z && z.e;
          return p ? { score: 32 + bonus, target: (w.sozial === 'rel' ? 'umarmen:' : 'plaudern:') + p.id } : null;
        }
        // Ausflug nur mit dem zentralen Elternschalter des Kerns (weitere Regeln prüft PS.Loc.travel selbst), nur
        // tagsüber (B5) und für Kleine nur mit einer Großen ihres Zuhauses
        if (w.loc && PS.R.locations[w.loc] && PS.Settings.get('kern', 'ausfluege') !== false) {
          if ((ctx && ctx.phase ? ctx.phase : PS.Cal.phase(S)) !== 'tag' || begleitung(S, c) === false) return null;
          return { score: 22 + bonus, target: 'ort:' + w.loc };
        }
        return null;
      },
      run(S, c, plan) {
        const t = String(plan && plan.target);
        const A = PS.Sim.Autonomy;
        if (t.indexOf('tier:') === 0) return !!A.runAction(S, c, 'kern:streicheln', t.slice(5), {});
        if (t.indexOf('plaudern:') === 0) return !!A.runAction(S, c, 'kern:plaudern', t.slice(9), {});
        if (t.indexOf('umarmen:') === 0) return !!A.runAction(S, c, 'kern:umarmen', t.slice(8), {});
        if (t.indexOf('ort:') === 0) {
          const b = plan && plan.fromUser ? null : begleitung(S, c);       // Wunsch des Kindes: auch allein
          if (b === false) return false;
          return !!(b ? PS.Sim.travelGroup(S, [c.id, b.id], t.slice(4), {}) : PS.Sim.Cmd.travel(S, c, t.slice(4), {}));
        }
        return !!A.runAction(S, c, 'kern:objekt', t, {});
      },
    },
    [ID + ':eigenart']: {   // kleine Szene je Eigenschaft: hüpfen, summen, kichern, staunen
      band: 'wunsch', stages: GEHEN, cooldown: 150,
      plan(S, c) {
        const d = peek(c);
        if (!d) return null;
        for (const n in c.needs) if (c.needs[n] < 45) return null;
        const eig = d.eig[Math.floor(now(S) / 97) % 2] || d.eig[0];
        if (eig === 'tierlieb') { const p = nahePartner(S, c, true); if (p) return { score: 14, target: 'tier:' + p.id }; }
        return EIGENART[eig] ? { score: 12, target: eig } : null;
      },
      run(S, c, plan) {
        const t = String(plan && plan.target);
        if (t.indexOf('tier:') === 0) return !!PS.Sim.Autonomy.runAction(S, c, 'kern:streicheln', t.slice(5), {});
        const a = EIGENART[t];
        if (!a || !PS.Sim.busy(S, c, { dur: 2.6, pose: ID + ':' + a.pose, action: ID + ':eigenart', data: { eig: t } })) return false;
        if (visible(S, c)) {
          PS.Sim.puff(S, c.loc || null, a.puff, c.x, c.y - hoehe(c) - 4, 2, { vy: -16 });
          if (a.sfx) PS.Sim.sfx(a.sfx, { at: c, volume: 0.6 });
          if (a.say) PS.Sim.say(c, a.say, 2);
        }
        return true;
      },
      done(S, c, data, interrupted) {
        const a = data && EIGENART[data.eig];
        if (a && !interrupted) PS.Feelings.cause(S, c, a.gef, { staerke: 1, quelle: ID });
      },
    },
    [ID + ':jubeln']: {     // nur über busy (neuer Stern, Wunsch erfüllt), nie autonom
      band: 'wunsch',
      plan() { return null; },
      run() { return false; },
      done() {},
    },
  };

  // ---------------------------------------------------------------------------
  // Spielstand, Elternmenü, Dienst
  const provider = {
    level: (S, c, f) => stufe(S, c, f),
    has: (S, c, e) => hat(S, c, e),
    practice(S, c, f, sek) { uebenIntern(S, c, f, sek); },
  };

  /** Öffentlich: Übung gutschreiben (über den Dienst, damit das Ereignis 'practice' kommt) */
  function ueben(S, c, f, sek) { PS.Skills.practice(S, c, f, sek); return stufe(S, c, f); }

  const api = {
    EIGENSCHAFTEN: EIGENSCHAFTEN.slice(), FAEHIGKEITEN: FAEHIGKEITEN.slice(), WUENSCHE: WUNSCH_IDS.slice(),
    hat, stufe, ueben, wunsch, eigenschaften, setzeEigenschaften, wuerfeln, aktuellerWunsch, erfuellen, wunschHinweis, idee, ideenReiter,
    geschichtenReiter, aktuelleGeschichte, geschichteStarten, geschichteAbbrechen, geschichteHinweis,
    // nur für die Dateien dieses Packs (10-bild.js) und Tests
    intern: { ID, peek, daten, packDaten, hoehe, now, stage, objPasst, saeubereFigur, sanitize, uebenIntern,
      tickWuensche, WUENSCHE, EIG_LERNT, BRAUCHT, tune },
  };

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Eigenschaften, Können & Wünsche',
    requires: ['grundhaus'], optional: ['gefuehle', 'geld', 'familien-editor', 'album', 'miteinander', 'party', 'wetter', 'ausflug', 'kochen'],
    canDisable: true,
    provides: { skills: provider },
    actions, on,
    filters: { actionScore, walkSpeed, itemValue },
    newGame(S) { alleFiguren(S); },
    added(S) { alleFiguren(S); },
    loaded(S) {
      alleFiguren(S);
      for (const c of S.chars) { const d = peek(c); if (d && d.w && d.w.ev) for (const n of d.w.ev) abonniere(n); }
      const album = PS.Packs.api('album');
      if (album && typeof album.registriere === 'function' && !abos['album:registriert']) {
        abos['album:registriert'] = true;
        for (const id of WUNSCH_IDS) album.registriere({ id: ID + ':wunsch-' + id, draw: api.stickerZeichner ? api.stickerZeichner(id) : null });
      }
    },
    tickSlow(S) { tickWuensche(S); },
    save: { sanitize(d) { return sanitize(d); } },
    ui: {
      settings: { wuensche: { label: 'Wunschblasen (Figuren wünschen sich ab und zu etwas)', type: 'toggle', default: true } },
      parentMenu: [
        { id: ID + ':wuerfeln', label: 'Eigenschaften aller Figuren neu würfeln', order: 60, danger: true,
          confirm: 'Wirklich alle Eigenschaften neu würfeln? Noch einmal tippen',
          run(S) { for (const c of S.chars) wuerfeln(S, c); return 'Alle Figuren haben neue Eigenschaften.'; } },
        { id: ID + ':sterne-zurueck', label: 'Können-Sterne aller Figuren zurücksetzen', order: 61, danger: true,
          confirm: 'Wirklich alle Sterne zurücksetzen? Noch einmal tippen',
          run(S) { for (const c of S.chars) { const d = daten(S, c); d.ueb = {}; d.st = {}; } return 'Alle Können-Sterne sind zurückgesetzt.'; } },
      ],
    },
    api, tune,
  });
})(globalThis.PS = globalThis.PS || {});
