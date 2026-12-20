// Pack „Münzen & Sparschwein“ (01 §3 Nr. 2, Welle 1a): sanftes Geld für die Puppenstube.
// Tut: Münzstapel oben Mitte (wächst sichtbar: Stapel, Säckchen-Haufen, Truhe; kleine Zahl für die Eltern),
//      Sparschwein (grunzt, Münzen hüpfen, Münze einwerfen), Verkaufsstand (Ding ablegen, Passanten kaufen),
//      Wunschzettel am Kühlschrank (was nicht reicht, wartet dort; funkelt, sobald es reicht; Tippen kauft),
//      Fundmünzen (unter dem Sofa, im Garten; höchstens 5 am Tag), Münzflüge zum Stapel, Münzregen,
//      Rad-Eintrag „Münze schenken“ (miteinander), Figuren heben Münzen auf und werfen sie ins Sparschwein.
// Bietet: Dienst PS.Wallet (provides.wallet, 02 §4.22) und PS.Packs.api('geld'): stand, verdienen, kannZahlen,
//      bezahlen, wert, wunsch, wuensche, kaufen, fund, zeichnePreis, aktiv.
//      Ereignisse 'geld:verdient', 'geld:bezahlt', 'geld:gekauft' (Wunschzettel-Kauf: für einrichten), 'geld:verkauft'.
// Regeln (03 §6.1, E11): nie negativ, keine Schulden, kein Verlustklang, kein „Nein“; „Geld aus“ macht alles gratis.
// Aufräumen (plan/07, Entscheidung der Eltern): Fundmünzen kommen nie in die Spielzeugkiste. Am Kern-Filter
//      'aufraeumen' liefert geld für sie 'weg'; wird eine so weggeräumt (objectRemoved, reason 'aufraeumen'), fliegt
//      sie funkelnd in den Stapel (+1). Zieht das Kind eine Münze auf die Kiste (kisteDrauf), ebenso.
// Verkaufsstand (Eltern, Lücke dinge-1): verkauft wird nur, was das Kind hingelegt hat (Figur mit Ding auf den Stand
//      ziehen oder hinschicken); Figuren legen nie von selbst etwas hin. Antippen mit Ware: sie hüpft zurück (in die
//      Hand, sonst als Ding neben den Stand). Die Daten des Dings (Bild, Kartenmotiv) reisen mit (state.wareData).
// Wunschzettel (dinge-3): was einrichten schon gekauft hat, kostet nichts mehr und fällt vom Zettel.
// Passanten (wuerfel-12): Aussehen über familien-editor.zufallsFigur (Alterstabelle), sonst grau nur für Senioren.
// Nutzt: PS.Life.spawn/leave (Passanten), PS.Sim.take/give, PS.World.addObject/removeObject/hasTag/isFree,
//      PS.Feelings.cause, PS.Settings. Startplatz nur für den Wunschzettel (Küche, am Kühlschrank); Sparschwein und
//      Verkaufsstand gibt es über die Kiste (Belegungsplan der Vorprüfung: Haustür-Hotspot und Garten bleiben frei).
// HD (plan/04 H2 Teil 2): alle vier Typen mit sprite (Sparschwein leer/halb/voll/funkeln, Stand ruhig/klingeln/
//      Päckchen, Zettel mit Bildchen-Overlay, Fundmünze mit Funkeln), Hand-Ding item.geld:muenze, Partikel
//      p.geld:muenze, Symbol icon.geld:muenze(.gross) über den Kern, Anzeige und Preis aus ui.geld:*. Ziffern
//      bleiben Code. Die alten draw-Wege bleiben als Rückfall, bis H3 sie löscht.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'geld';
  const SCHWEIN = ID + ':sparschwein', STAND = ID + ':verkaufsstand', ZETTEL = ID + ':wunschzettel';
  const MUENZE = ID + ':muenze';                         // Typ (Fundstück), Hand-Ding, Partikel und Symbol
  const CLINK = ID + ':coin_clink', RAIN = ID + ':coin_rain', OINK = ID + ':piggy_oink', BELL = ID + ':stand_bell';
  const AUFHEBEN = ID + ':aufheben', EINWERFEN = ID + ':einwerfen', ANBIETEN = ID + ':anbieten', KAUFEN = ID + ':kaufen';
  const SCHENKEN = ID + ':schenken';

  // Farben (03 §5.11): Gold C.yellow, Glanz #fff3b0, Kante #d9a93a; alles andere aus PS.C gemischt
  const GOLD = C.yellow, GLANZ = '#fff3b0', KANTE = '#d9a93a', INK = C.ink;
  const pale = (col) => U.mix(col, C.white, 0.55);
  const GOLD_P = pale(GOLD), GLANZ_P = pale(GLANZ), KANTE_P = pale(KANTE), INK_P = pale(INK);
  const PINK = C.pink, PINK_D = '#d97aa3', PINK_L = U.mix(C.pink, C.white, 0.4);
  const BROWN = C.brown, BROWN_D = U.mix(C.brown, C.ink, 0.3), BROWN_L = U.mix(C.brown, C.white, 0.35);
  const BROWN_P = pale(C.brown), WOOD_P = pale(C.wood);
  const RED_D = U.mix(C.red, C.ink, 0.3), SCHALE = U.mix(C.teal, C.white, 0.35);
  const BILD = [C.red, C.blue, C.green, C.purple, C.orange, C.teal, C.pink];

  const MAX = 99999;                // Obergrenze des Stands (Anzeige höchstens 9999)
  const MAX_WUENSCHE = 6;           // Wunschzettel: so viele merkt er sich, 3 Bildchen sind zu sehen
  const FUND_TAG = 5;               // Fundmünzen je Spieltag (01 geld)
  const FLUG = 0.7, STAFFEL = 0.1;  // Münzflug: Dauer je Münze, Abstand zwischen den Münzen (Sekunden)

  // ---------------------------------------------------------------------------
  // Daten: S.ext.geld = { muenzen, wuensche: [{type}|{item, preis?}], fundTag, fundHeute }
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const int = (v, lo, hi, d) => { const n = Number(v); return isFinite(n) ? U.clamp(Math.floor(n), lo, hi) : d; };
  const name = (s) => typeof s === 'string' && /^[a-z0-9_:~.-]{1,60}$/i.test(s);

  function startGuthaben() { return int(PS.Settings.get(ID, 'start'), 0, 1000, 10); }

  function sanitize(d, fromVersion, S) {
    if (!isObj(d)) return { muenzen: startGuthaben(), wuensche: [], fundTag: 0, fundHeute: 0 };
    const wuensche = [];
    for (const w of Array.isArray(d.wuensche) ? d.wuensche : []) {
      if (wuensche.length >= MAX_WUENSCHE || !isObj(w)) continue;
      if (name(w.type)) wuensche.push({ type: w.type });
      else if (name(w.item)) wuensche.push(w.preis != null ? { item: w.item, preis: int(w.preis, 0, MAX, 1) } : { item: w.item });
    }
    return { muenzen: int(d.muenzen, 0, MAX, 0), wuensche, fundTag: int(d.fundTag, -1e6, 1e9, 0), fundHeute: int(d.fundHeute, 0, FUND_TAG, 0) };
  }

  // Eigene Daten; der Kern legt sie über sanitize an (neues Spiel, Laden)
  const D = (S) => S.ext[ID] || (S.ext[ID] = sanitize());
  // nur lesen (Zeichnen darf nichts anlegen)
  const peek = (S) => (S && S.ext && S.ext[ID]) || null;
  const stand = (S) => { const d = peek(S); return d ? d.muenzen : 0; };
  const an = () => PS.Settings.get(ID, 'modus') !== 'aus';

  // Laufzeit (nie gespeichert): Münzflüge zur Anzeige, Hüpfen nach Antippen
  function rt(S) { return S._geld || (S._geld = { flights: [], hopT: -99 }); }

  // ---------------------------------------------------------------------------
  // Orte und Effekte
  const typeOf = (t) => PS.R.types[t] || null;
  const locOf = (e) => PS.Sim.locOf(e);
  // at: Objekt, Figur oder { loc, level, x, y } → { loc, x, y, floor } oder null
  function where(at) {
    if (!at || typeof at !== 'object') return null;
    if (typeof at.type === 'string' && at.state) {
      const r = PS.Loc.of(at).objRect(at);
      return { loc: locOf(at), x: r.x + r.w / 2, y: r.y, floor: r.y + r.h };
    }
    if (typeof at.x !== 'number') return null;
    const loc = locOf(at), floor = PS.Loc.of(at).floorY(at.level || 0);
    if (at.needs || at.voice) return { loc, x: at.x, y: (typeof at.y === 'number' ? at.y : floor) - 22, floor };
    return { loc, x: at.x, y: typeof at.y === 'number' ? at.y : floor - 10, floor };
  }
  const visible = (S, loc) => PS.Sim.isVisible(S, loc);
  const klein = (c) => { const st = PS.Life.stage(c); return st === 'kind' || st === 'kleinkind'; };

  function regen(S, w, n) {   // Münzregen an der Quelle (Weltkoordinaten)
    if (!w || !visible(S, w.loc)) return;
    PS.Sim.puff(S, w.loc, MUENZE, w.x, w.y - 6, Math.min(8, Math.max(1, n)), { spread: 7, vy: -55, g: 300, life: 1.2, floor: w.floor - 1 });
    PS.Sim.puff(S, w.loc, 'sparkle', w.x, w.y - 4, 3, { spread: 6, color: GLANZ });
  }
  function funkeln(S, w, n) {
    if (w && visible(S, w.loc)) PS.Sim.puff(S, w.loc, 'sparkle', w.x, w.y, n || 4, { spread: 6, color: GLANZ });
  }
  function klingeln(n) {
    if (n >= 3) PS.Sim.sfx(RAIN, { pitch: U.rand(0.95, 1.05) });
    else PS.Sim.sfx(CLINK, { pitch: U.rand(0.92, 1.08) });
  }
  function flug(S, n, w, out) {
    const r = rt(S), t = S.time;
    r.flights = r.flights.filter((f) => t < f.t0 + (f.k - 1) * STAFFEL + FLUG + 0.2);
    if (r.flights.length > 12) r.flights.shift();
    r.flights.push({ n, k: Math.min(8, n), t0: t, out: !!out, loc: w ? w.loc : null, x: w ? w.x : 0, y: w ? w.y : 0, src: !!w });
  }

  // ---------------------------------------------------------------------------
  // Geld bewegen (intern ohne Prüfung auf „aus“; der Dienst PS.Wallet prüft das)
  function gutschreiben(S, n, opts) {
    n = int(n, 0, MAX, 0);
    if (n <= 0) return 0;
    const d = D(S);
    const vorher = d.muenzen;
    d.muenzen = Math.min(MAX, d.muenzen + n);
    const got = d.muenzen - vorher;
    if (got <= 0) return 0;
    const w = where(opts && opts.at);
    flug(S, got, w, false);
    regen(S, w, got);
    klingeln(got);
    PS.emit(ID + ':verdient', { S, n: got, at: (opts && opts.at) || null, why: (opts && opts.why) || null });
    return got;
  }
  function abbuchen(S, n, opts) {
    n = int(n, 0, MAX, 0);
    if (n <= 0) return true;
    const d = D(S);
    if (d.muenzen < n) return false;          // reicht nicht: nichts abgebucht, der Aufrufer nimmt den Wunschzettel
    d.muenzen -= n;
    const w = where(opts && opts.at);
    flug(S, n, w, true);
    PS.Sim.sfx('pop');
    funkeln(S, w, 5);
    PS.emit(ID + ':bezahlt', { S, n, why: (opts && opts.why) || null });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Wunschzettel
  // schon gekauft (einrichten.besitzt): gehört der Familie und kostet nichts mehr, wie preisFuer im Katalog (dinge-3).
  // Nur lesen (auch beim Zeichnen): ohne Daten von einrichten nichts gekauft.
  function besitzt(S, type) {
    const ein = PS.Packs.api('einrichten');
    return !!(ein && typeof ein.besitzt === 'function' && S && ein.besitzt(S, type));   // besitzt legt nichts an
  }
  function preisVon(S, w) {
    if (w.type) return besitzt(S, w.type) ? 0 : PS.Wallet.price(w.type);
    if (w.preis != null) return w.preis;
    return Math.max(1, PS.Wallet.value(S, w.item, null) || 1);
  }
  const bekannt = (w) => (w.type ? !!typeOf(w.type) : !!PS.R.items[w.item]);
  const reicht = (S, w) => bekannt(w) && (!an() || stand(S) >= preisVon(S, w));   // nur lesen, für draw

  function wunschDazu(S, what) {
    if (!isObj(what)) return false;
    const w = name(what.type) ? { type: what.type } : name(what.item) ? { item: what.item } : null;
    if (!w) return false;
    if (w.item && what.preis != null) w.preis = int(what.preis, 0, MAX, 1);
    const d = D(S);
    if (d.wuensche.some((x) => (w.type ? x.type === w.type : x.item === w.item))) return true;
    if (d.wuensche.length >= MAX_WUENSCHE) d.wuensche.shift();   // der älteste rutscht vom Zettel
    d.wuensche.push(w);
    PS.Sim.sfx('pop');
    PS.Sim.sfx('letter', { volume: 0.5 });   // Papierrascheln statt Fehlerton
    for (const o of S.objects) if (o.type === ZETTEL) o.state.wiggle = 1.2;
    return true;
  }

  // Bodenstelle [x, x + w) auf Ebene 0 von L: passend drinnen/draußen, nicht auf einem Hotspot (Haustür), am
  // liebsten frei, sonst wenigstens nicht auf einer Münze. x: die nächste zu x, sonst (x null) eine zufällige. → x|null
  function bodenStelle(S, L, x, w, aussen) {
    const fy = L.floorY(0), walk = L.levels[0].walk, frei = [], geht = [];
    const draussen = (a) => !!L.isOutdoor(a, fy - 2);
    for (let a = walk[0]; a + w <= walk[1]; a += 3) {
      if (aussen != null && (draussen(a + 1) !== aussen || draussen(a + w - 1) !== aussen)) continue;
      if (L.hotspots.some((h) => h.level === 0 && a < h.x1 + 2 && a + w > h.x0 - 2)) continue;
      if (PS.World.isFree(L.id, 0, a, w, S)) frei.push(a);
      else if (!S.objects.some((o) => o.type === MUENZE && o.level === 0 && locOf(o) === L.id && o.x < a + w && o.x + 10 > a)) geht.push(a);
    }
    const list = frei.length ? frei : geht;
    if (!list.length) return null;
    if (x == null) return U.pick(list);
    let best = list[0];
    for (const a of list) if (Math.abs(a - x) < Math.abs(best - x)) best = a;
    return best;
  }

  // Ding aus dem Wunschzettel bringen: Typ als Objekt (über einrichten, sonst selbst beim Zettel bzw. im Garten),
  // Hand-Ding an eine Figur
  function liefern(S, w, z) {
    if (w.type) {
      const t = typeOf(w.type), L = PS.Loc.of(z), mitte = z.x + 5;
      const ein = PS.Packs.api('einrichten');
      if (ein && typeof ein.aufstellen === 'function') {
        const o = ein.aufstellen(S, w.type, { loc: L.id, level: z.level, x: mitte });
        return o ? { o } : null;
      }
      const lv = t.wall || t.ceiling || t.place === 'beides' ? z.level : 0;
      let x = Math.round(mitte - t.w / 2);
      if (lv === 0 && !t.wall && !t.ceiling) x = bodenStelle(S, L, x, t.w, t.place === 'aussen' ? true : t.place === 'innen' ? false : null);
      const o = x == null ? null : PS.World.addObject(S, { type: w.type, loc: L.id, level: lv, x });
      return o ? { o } : null;
    }
    const sel = S.selectedId ? PS.Sim.findChar(S, S.selectedId) : null;
    const leute = (sel ? [sel] : []).concat(S.chars.filter((c) => c !== sel && locOf(c) === locOf(z)));
    for (const c of leute) if (!c.item && PS.Sim.give(S, c, w.item, {})) return { c };
    const it = PS.R.items[w.item];
    if (it && it.objType && typeOf(it.objType)) {
      const o = PS.World.addObject(S, { type: it.objType, loc: locOf(z), level: z ? z.level : 0, x: z ? z.x : 100 });
      if (o) return { o };
    }
    return null;
  }

  // Tippen auf den Zettel: der erste Wunsch, für den es reicht, wird gekauft. Sonst hüpfen die Bildchen.
  function zettelKaufen(S, z) {
    const d = D(S);
    for (let i = 0; i < d.wuensche.length; i++) {
      const w = d.wuensche[i];
      if (!bekannt(w)) continue;
      const preis = preisVon(S, w);
      if (!PS.Wallet.canPay(S, preis)) continue;
      const got = liefern(S, w, z);
      if (!got) continue;                      // kein Platz o. Ä.: Wunsch bleibt, nichts bezahlt
      PS.Wallet.pay(S, preis, { why: 'wunschzettel', at: got.o || got.c || z });
      d.wuensche.splice(i, 1);
      const pos = where(got.o || got.c);
      funkeln(S, pos, 8);
      PS.Sim.sfx('sparkle');
      PS.emit(ID + ':gekauft', { S, type: w.type || null, item: w.item || null, o: got.o || null, c: got.c || null });
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // Fundmünzen
  function fundHeute(S) {
    const d = D(S), tag = PS.Cal.day(S);
    if (d.fundTag !== tag) { d.fundTag = tag; d.fundHeute = 0; }
    return d;
  }
  function fundStelle(S, wo) {
    if (wo && typeof wo === 'object' && typeof wo.x === 'number') return { loc: locOf(wo), level: wo.level || 0, x: Math.round(wo.x) };
    if (wo === 'sofa') {
      const sofas = S.objects.filter((o) => !o.held && PS.World.hasTag(o, 'sofa'));
      if (sofas.length) {
        const o = U.pick(sofas), t = typeOf(o.type);
        return { loc: locOf(o), level: o.level, x: Math.round(o.x + U.rand(2, Math.max(3, t.w - 12))) };
      }
    }
    const L = PS.Loc.get(PS.Loc.home);
    const x = bodenStelle(S, L, null, 10, true);   // irgendwo im Garten, nicht vor der Haustür
    return x == null ? null : { loc: L.id, level: 0, x };
  }
  // Münze verstecken (für Packs wie haushalt, ausbau): höchstens 5 je Spieltag und 5 gleichzeitig herumliegend
  function fund(S, wo) {
    if (!an()) return null;
    const d = fundHeute(S);
    if (d.fundHeute >= FUND_TAG) return null;
    let liegen = 0;
    for (const o of S.objects) if (o.type === MUENZE) liegen++;
    if (liegen >= FUND_TAG) return null;
    const p = fundStelle(S, wo || (U.chance(0.5) ? 'sofa' : 'garten'));
    if (!p) return null;
    const o = PS.World.addObject(S, { type: MUENZE, loc: p.loc, level: p.level, x: p.x });
    if (!o) return null;
    d.fundHeute++;
    funkeln(S, where(o), 3);
    return o;
  }
  // Fundmünze einsammeln: sie fliegt in den Stapel (nur wenn sie wirklich weg ist, sonst doppelt)
  function sammeln(S, o, by) {
    const w = where(o);
    if (!PS.World.removeObject(S, o.id)) return false;
    funkeln(S, w, 4);
    if (an()) PS.Wallet.earn(S, 1, { at: w, why: 'fund' });
    else PS.Sim.sfx(CLINK, { at: o });
    if (by) { PS.Sim.say(by, 'happy', 2); PS.Feelings.cause(S, by, 'gluecklich', { staerke: 1, quelle: ID }); }
    return true;
  }

  // ---------------------------------------------------------------------------
  // Sparschwein
  function einwerfen(S, o, c) {
    if (c.item !== MUENZE) return false;
    const t = PS.Sim.take(S, c);
    if (!t) return false;
    o.state.wiggle = 1;
    PS.Sim.sfx(OINK, { at: o });
    if (an()) PS.Wallet.earn(S, 1, { at: o, why: 'sparschwein' });
    funkeln(S, where(o), 5);
    PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
    return true;
  }
  function schweinHuepfen(S, o) {
    o.state.wiggle = 1.2;
    const w = where(o);
    if (w && visible(S, w.loc)) PS.Sim.puff(S, w.loc, MUENZE, w.x, w.y, 4, { spread: 4, vy: -60, g: 260, life: 1, floor: w.floor - 1 });
  }

  // ---------------------------------------------------------------------------
  // Verkaufsstand: Ding ablegen → Passant kommt → kauft → Münzen fliegen in den Stapel
  function anbieten(S, o, c) {
    if (o.state.ware || !c.item || c.item === MUENZE) return false;
    const t = PS.Sim.take(S, c);
    if (!t || !t.id) return false;
    o.state.ware = t.id;
    o.state.wareData = wareKopie(t.data);
    o.state.verkaeufer = c.id;
    o.state.warte = U.randi(5, 12);
    o.state.open = 1.5;                        // Glocke schwingt
    PS.Sim.sfx(BELL, { at: o });
    funkeln(S, where(o), 4);
    PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
    return true;
  }
  function verkaufen(S, o, kaeufer) {
    const item = o.state.ware;
    if (!item) return false;
    const seller = o.state.verkaeufer ? PS.Sim.findChar(S, o.state.verkaeufer) : null;
    const n = Math.max(1, PS.Wallet.value(S, item, seller) || 0);
    const data = wareKopie(o.state.wareData);
    o.state.ware = null;
    o.state.wareData = null;
    o.state.verkaeufer = null;
    o.state.open = 1.5;
    PS.Sim.sfx(BELL, { volume: 0.8, at: o });
    if (kaeufer) { PS.Sim.give(S, kaeufer, item, { data }); PS.Sim.say(kaeufer, 'happy', 3); }
    if (an()) PS.Wallet.earn(S, n, { at: o, why: 'verkauf' });
    else funkeln(S, where(o), 6);
    if (seller) PS.Feelings.cause(S, seller, 'stolz', { staerke: 3, quelle: ID });
    PS.emit(ID + ':verkauft', { S, o, item, n, c: kaeufer || null });
    return true;
  }

  // Ware zurückholen (Eltern: alles umkehrbar, dinge-1). Daten des Dings als JSON-Kopie (null = keine).
  function wareKopie(d) {
    if (d == null) return null;
    try { return JSON.parse(JSON.stringify(d)); } catch (err) { return null; }
  }
  // Ware als Ding neben den Stand stellen (objType des Hand-Dings), am liebsten rechts daneben. → Objekt|null
  function alsDing(S, o, item, data) {
    const it = PS.R.items[item], t = it && typeof it.objType === 'string' ? typeOf(it.objType) : null;
    if (!t || t.wall || t.ceiling) return null;
    const L = PS.Loc.of(o), rechts = o.x + typeOf(o.type).w + 2;
    const x = o.level ? U.clamp(rechts, 0, Math.max(0, L.width - t.w)) : bodenStelle(S, L, rechts, t.w, null);
    if (x == null) return null;
    const spec = { type: it.objType, loc: locOf(o), level: o.level || 0, x: Math.round(x), reason: 'abgestellt' };
    if (data != null) spec.state = { itemData: data };
    return PS.World.addObject(S, spec) || null;
  }
  // Antippen mit Ware: sie hüpft funkelnd zurück, zuerst in die freie Hand der Figur, die sie hingelegt hat (wenn sie
  // hier ist), sonst als Ding neben den Stand, sonst in eine freie Hand der Familie hier. → true, wenn zurück
  function zurueckholen(S, o) {
    const s = o.state, item = s.ware;
    if (!item) return false;
    const data = wareKopie(s.wareData), loc = locOf(o);
    const hand = (c) => !!c && locOf(c) === loc && !c.item && c.mode !== 'held' && !(c.ext && c.ext[ID] && c.ext[ID].passant) &&
      PS.Sim.give(S, c, item, { data });
    const seller = s.verkaeufer ? PS.Sim.findChar(S, s.verkaeufer) : null;
    let wo = hand(seller) ? seller : alsDing(S, o, item, data);
    if (!wo) wo = S.chars.find((c) => PS.Life.atHome(S, c) && hand(c)) || null;
    if (!wo) return false;
    s.ware = null;
    s.wareData = null;
    s.verkaeufer = null;
    s.warte = 0;
    funkeln(S, where(o), 5);
    funkeln(S, where(wo), 5);
    PS.Sim.sfx('pop', { at: o });
    if (wo.needs) PS.Sim.say(wo, 'happy', 2);
    return true;
  }

  // Aussehen eines Passanten (wuerfel-12): über das Familienbuch (zufallsFigur, Alterstabelle ALTER), sonst eigene
  // Listen, graues Haar nur für Senioren. → { look, voice }
  const LOOK = {
    skin: ['#f6d0b1', '#e2a982', '#c68a5e', '#8d5a3b'],
    hair: ['#3b2a2a', '#8a4b2a', '#f2c14e', '#c4512b'], grau: '#a3a3ad',
    hairStyle: ['short', 'long', 'pigtails'],
  };
  function passantAussehen(S, stage) {
    const fe = PS.Packs.api('familien-editor');
    if (fe && typeof fe.zufallsFigur === 'function') {
      let z = null;
      try { z = fe.zufallsFigur(S, { stage }); } catch (err) { z = null; }
      if (z && isObj(z.look) && typeof z.look.skin === 'string' && typeof z.look.hair === 'string') {
        const p = isObj(z.voice) ? z.voice.pitch : null;
        return { look: z.look, voice: { pitch: typeof p === 'number' && isFinite(p) ? p : U.randi(150, 260) } };
      }
    }
    const hair = stage === 'senior' ? U.pick(LOOK.hair.concat([LOOK.grau, LOOK.grau])) : U.pick(LOOK.hair);
    return { look: { skin: U.pick(LOOK.skin), hair, hairStyle: U.pick(LOOK.hairStyle), outfit: U.randi(0, 9) }, voice: { pitch: U.randi(150, 260) } };
  }
  // Ein Passant kommt (kurzer Gast, Grenzen des Kerns). Geht das nicht, kauft „jemand von der Straße“ direkt.
  function kundeKommt(S, o, kauft) {
    if (o._kunde && PS.Sim.findChar(S, o._kunde)) return true;
    o._kunde = null;
    const e = PS.Loc.of(o).entry;
    const stage = U.pick(['erwachsen', 'erwachsen', 'teen', 'senior']), aussehen = passantAussehen(S, stage);
    const spec = { stage, home: null, look: aussehen.look, voice: aussehen.voice };
    const c = PS.Life.spawn(S, spec, { loc: locOf(o), level: e.level, x: e.x, reason: 'besuch' });
    if (c) {
      c.ext[ID] = { passant: o.id, kauft: !!kauft, bis: Math.round(PS.Sim.gameNow(S) + 90) };
      if (PS.Sim.walkTo(S, c, o, { action: KAUFEN, obj: o.id })) { o._kunde = c.id; return true; }
      PS.Life.remove(S, c.id, 'besuch-ende');
    }
    if (kauft) return verkaufen(S, o, null);
    funkeln(S, where(o), 3);
    return false;
  }

  // ---------------------------------------------------------------------------
  // Zeichnen. HD (plan/04 §5): Typen über sprite (Frames aus src/packs/55-geld/art/geld.json, Namen und Anker im
  // Kopf von art-src/geld.mjs), Bewegtes als overlay mit A.spr; Anzeige, Preis, Hand-Ding und Partikel nehmen die
  // ui./item./p.-Frames, sobald sie zeichenbar sind. Die alten R/P-Wege bleiben als Rückfall (Mischbetrieb, bis H3).
  const A = () => PS.Art;
  const GLANZ_TAG = 'p.' + ID + ':glanz';                 // eigenes Funkeln (klein, groß, mittel)
  const P_MUENZE = 'p.' + MUENZE;                          // Partikel: Münze dreht sich (4 Frames)
  // Frame eines frameTags zur Zeit t; ohne Laufzeit das erste Bild (dann zeichnet ohnehin draw)
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');
  // Bild mit der linken oberen Ecke an (x, y), falls zeichenbar (Oberfläche, Overlays); sonst false (Rückfall)
  function bild(Ar, name, x, y) {
    const Sp = PS.Sprites;
    if (!Sp || typeof Ar.spr !== 'function' || !Sp.drawable(name)) return false;
    Ar.spr(name, x, y, false, 'oben');
    return true;
  }
  // Münze im Stapel (7×3) mit Umriss; top: oberste Münze bekommt die Oberkante. Bild: jede Münze hat die
  // Oberkante, die nächste (1 px höher) deckt sie zu; Ecke bei (x, y - 1)
  function stapelMuenze(Ar, x, y, top, p) {
    if (bild(Ar, p ? 'ui.geld:muenze.stapel.blass' : 'ui.geld:muenze.stapel', x, y - 1)) return;
    Ar.R(x, y, 7, 3, p ? INK_P : INK);
    Ar.R(x + 1, y, 5, 2, p ? GOLD_P : GOLD);
    Ar.P(x + 1, y, p ? GLANZ_P : GLANZ);
    Ar.R(x + 1, y + 2, 5, 1, p ? KANTE_P : KANTE);
    if (top) Ar.R(x + 1, y - 1, 5, 1, p ? INK_P : INK);
  }
  function saeckchen(Ar, x, y, p) {     // 9×9, braun mit Goldrand oben
    if (bild(Ar, p ? 'ui.geld:saeckchen.blass' : 'ui.geld:saeckchen', x, y)) return;
    const ink = p ? INK_P : INK, b = p ? BROWN_P : BROWN;
    Ar.R(x + 2, y, 5, 1, ink);
    Ar.R(x + 1, y + 1, 7, 1, ink); Ar.R(x + 2, y + 1, 5, 1, p ? GOLD_P : GOLD); Ar.P(x + 2, y + 1, p ? GLANZ_P : GLANZ);
    Ar.R(x + 3, y + 2, 3, 1, ink);
    Ar.R(x + 1, y + 3, 7, 6, ink); Ar.R(x, y + 4, 9, 4, ink);
    Ar.R(x + 2, y + 4, 5, 4, b); Ar.R(x + 1, y + 5, 7, 2, b);
    Ar.P(x + 2, y + 4, p ? b : BROWN_L); Ar.R(x + 2, y + 7, 5, 1, p ? b : BROWN_D);
    Ar.P(x + 4, y + 5, p ? KANTE_P : KANTE);
  }
  function truhe(Ar, x, y, p) {         // 13×10, Holz mit Goldglanz
    if (bild(Ar, p ? 'ui.geld:truhe.blass' : 'ui.geld:truhe', x, y)) return;
    const ink = p ? INK_P : INK, wood = p ? WOOD_P : C.wood;
    Ar.R(x + 1, y, 11, 1, ink); Ar.R(x, y + 1, 13, 9, ink);
    Ar.R(x + 1, y + 1, 11, 2, p ? wood : C.woodLight);
    Ar.R(x + 1, y + 3, 11, 1, p ? GOLD_P : GOLD); Ar.P(x + 2, y + 3, p ? GLANZ_P : GLANZ);
    Ar.R(x + 1, y + 4, 11, 5, wood); Ar.R(x + 1, y + 8, 11, 1, p ? wood : C.woodDark);
    Ar.R(x + 3, y + 1, 1, 8, p ? KANTE_P : KANTE); Ar.R(x + 9, y + 1, 1, 8, p ? KANTE_P : KANTE);
    Ar.R(x + 6, y + 4, 1, 2, ink);
  }
  // Säckchen-Haufen der Anzeige: n kleine Säckchen 7×7 (1–9, je ein voller Zehner), unten bündig bei yb,
  // Breite HAUFEN_W[n], 13 hoch. Reihen wie im Bild (art-src): von unten, jede mittig auf der untersten, Abstand
  // 4 (bis 3 Säckchen in der untersten Reihe) bzw. 3, Reihen 3 höher. Breite und Höhe wachsen nie zurück.
  const HAUFEN = [null, [1], [2], [2, 1], [3, 1], [3, 2], [3, 2, 1], [4, 2, 1], [4, 3, 1], [4, 3, 2]];
  const haufenD = (n) => (HAUFEN[n][0] > 3 ? 3 : 4);
  const HAUFEN_W = HAUFEN.map((rows, n) => (rows ? 7 + haufenD(n) * (rows[0] - 1) : 0));
  function haufen(Ar, x, yb, n) {
    if (bild(Ar, 'ui.geld:saecke.' + n, x, yb - 13)) return;
    const w = HAUFEN_W[n], d = haufenD(n);
    HAUFEN[n].forEach((c, r) => {
      const x0 = x + Math.floor((w - (7 + d * (c - 1))) / 2), y0 = yb - 7 - 3 * r;
      for (let i = 0; i < c; i++) {
        const sx = x0 + d * i;
        Ar.R(sx + 1, y0, 5, 7, INK); Ar.R(sx, y0 + 3, 7, 3, INK);
        Ar.R(sx + 2, y0 + 1, 3, 1, GOLD); Ar.R(sx + 1, y0 + 3, 5, 3, BROWN); Ar.R(sx + 2, y0 + 2, 3, 1, BROWN);
        Ar.P(sx + 3, y0 + 4, KANTE);
      }
    });
  }
  function schale(Ar, x, yb) {          // 9×3: null Münzen, nie rot, nie traurig
    if (bild(Ar, 'ui.geld:schale', x, yb - 3)) return;
    Ar.R(x, yb - 3, 9, 2, INK); Ar.R(x + 1, yb - 2, 7, 1, SCHALE); Ar.R(x + 1, yb - 1, 7, 1, INK);
  }
  function flugMuenze(Ar, x, y) {
    if (bild(Ar, 'ui.geld:muenze.flug', x - 1, y - 1)) return;
    Ar.R(x - 1, y - 1, 3, 3, KANTE); Ar.R(x - 1, y - 1, 2, 2, GOLD); Ar.P(x - 1, y - 1, GLANZ);
  }

  // Wunschzettel: Bildchen je Wunsch (Farbe aus dem Namen, 7 = unbekannt), Plätze logisch, Hüpfen beim Wackeln
  const SPOTS = [[2, 3], [6, 3], [4, 7]];
  function bildNr(wv) {
    if (!bekannt(wv)) return BILD.length;
    const key = wv.type || wv.item || '';
    let hsh = 0;
    for (let j = 0; j < key.length; j++) hsh = (hsh * 31 + key.charCodeAt(j)) % 997;
    return hsh % BILD.length;
  }
  const hupf = (s, S, i) => (s.wiggle > 0 ? -(Math.floor(S.time * 8 + i) % 2) : 0);

  // Ware auf dem Stand: Frame-Name des Hand-Dings (sprite als Name), '' = seine alte draw, null = Päckchen
  function wareBild(id) {
    const it = PS.R.items[id];
    if (!it) return null;
    if (typeof it.sprite === 'string' && PS.Sprites && PS.Sprites.has(it.sprite)) return it.sprite;
    return typeof it.draw === 'function' ? '' : null;
  }

  // 3×5-Pixelziffern für die Eltern (03 §5.11), als waagerechte Läufe vorberechnet
  const FONT = ['111101101101111', '010110010010111', '111001111100111', '111001011001111', '101101111001001',
    '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
  const RUNS = FONT.map((bits) => {
    const out = [];
    for (let r = 0; r < 5; r++) {
      let c = 0;
      while (c < 3) {
        if (bits[r * 3 + c] !== '1') { c++; continue; }
        let e = c;
        while (e < 3 && bits[r * 3 + e] === '1') e++;
        out.push([c, r, e - c]);
        c = e;
      }
    }
    return out;
  });
  function zahl(Ar, xm, y, n) {          // zentriert um xm
    const s = String(Math.min(9999, n));
    let x = Math.round(xm - (s.length * 4 - 1) / 2);
    for (let i = 0; i < s.length; i++, x += 4) for (const r of RUNS[s.charCodeAt(i) - 48]) Ar.R(x + r[0], y + r[1], r[2], 1, C.inkSoft);
  }

  // Preis als Münzstapel (für Kacheln anderer Packs): unten links bei (x, yb); 1–5 Münzen, ab 10 Säckchen,
  // ab 100 Truhe; blass, wenn haben < preis. Liefert die Breite. Zeichnet nichts bei 0 oder „Geld aus“.
  function zeichnePreis(x, y, preis, haben) {
    const Ar = A();
    preis = int(preis, 0, MAX, 0);
    if (!preis || !an()) return 0;
    const p = haben != null && haben < preis;
    x = Math.round(x); y = Math.round(y);
    if (preis >= 100) { truhe(Ar, x, y - 10, p); return 13; }
    if (preis >= 10) { saeckchen(Ar, x, y - 9, p); return 9; }
    const k = Math.min(5, preis);
    for (let i = 0; i < k; i++) stapelMuenze(Ar, x, y - 3 - i, i === k - 1, p && i >= Math.min(5, haben || 0));
    return 7;
  }

  // Anzeige oben Mitte (KW11, 28 px): Stapel mit 1–10 Münzen, links daneben je vollem Zehner darunter ein
  // kleines Säckchen im Haufen (11–100: 1–9 Säckchen), ab 101 die Truhe; darunter die Zahl für die Eltern.
  // QA (HD-Fix): vorher zeigte der Stapel nur den Rest unter 10 neben einem einzigen Säckchen, bei 20 stand das
  // Säckchen ohne eine Münze da und 10, 20, 30 sahen gleich aus. Jetzt ist der Stapel nie leer, und wird er voll,
  // wandert er beim nächsten Klinger als Säckchen in den Haufen, der dabei hüpft. Münzflüge laufen in
  // Bildschirmkoordinaten über allem.
  const HUD_W = 28;
  const CREME = C.white, SCHATTEN = '#e0d2c2';   // wie die Knöpfe des Kerns
  // Unterlage (QA): heller Kasten mit weichen Ecken hinter Stapel und Zahl, sonst verschwinden Säckchen und Ziffern
  // je nach Kamera auf Dach, Schornstein oder Nachthimmel. Innen x + 2 … x + 25, also in der eigenen Breite
  // (die Uhr steht direkt links daneben); h: 24 mit Zahl (bis y + 23), 17 ohne.
  function unterlage(Ar, x, y, h) {
    const w = HUD_W - 2;
    Ar.R(x + 2, y, w - 2, h, INK); Ar.R(x + 1, y + 1, w, h - 2, INK);
    Ar.R(x + 2, y + 1, w - 2, h - 2, CREME);
    Ar.R(x + 2, y + h - 2, w - 2, 1, SCHATTEN);
  }
  // Stufe zu n Münzen: k Münzen im Stapel (1–10, 0 nur bei 0), saecke im Haufen (je voller Zehner unter dem
  // Stapel, 0–9) oder ab 101 die Truhe. stufeNr wächst genau dann, wenn der volle Stapel in den Haufen wandert.
  function stufe(n) {
    if (n <= 0) return { k: 0, saecke: 0, truhe: false };
    const k = ((n - 1) % 10) + 1;
    return n > 100 ? { k, saecke: 0, truhe: true } : { k, saecke: (n - k) / 10, truhe: false };
  }
  const stufeNr = (n) => (n > 0 ? Math.floor((n - 1) / 10) : -1);
  // angezeigter Stand zur Zeit t: Stand minus Münzen, die noch fliegen (herein) bzw. noch nicht los sind (hinaus);
  // last = Zeit der letzten Ankunft bis t
  function angezeigt(S, r, t) {
    let shown = stand(S), last = -99;
    if (r) {
      for (const f of r.flights) {
        let done = 0;
        for (let i = 0; i < f.k; i++) {
          const ts = f.t0 + i * STAFFEL;
          if (f.out ? t >= ts : t >= ts + FLUG) { done++; if (!f.out) last = Math.max(last, ts + FLUG); }
        }
        const v = done >= f.k ? f.n : Math.floor((f.n * done) / f.k);
        shown += f.out ? f.n - v : -(f.n - v);
      }
    }
    return { shown: U.clamp(Math.round(shown), 0, MAX), last };
  }
  const HUEPF = 0.6;
  const huepf = (ht, i) => (ht >= 0 && ht < HUEPF ? Math.round(Math.abs(Math.sin(ht * 10 + i * 0.7)) * 2 * (1 - ht / HUEPF)) : 0);
  function hudDraw(Ar, S, V, x, y) {
    if (!an()) return;
    const mitZahl = PS.Settings.get(ID, 'zahl') !== false;
    unterlage(Ar, x, y, mitZahl ? 24 : 17);
    const t = S.time, r = S._geld;
    const jetzt = angezeigt(S, r, t), shown = jetzt.shown, lastArr = jetzt.last;
    const st = stufe(shown), k = st.k;
    const cw = st.truhe ? 13 : HAUFEN_W[st.saecke];
    const gap = cw >= 15 ? -1 : 1;                 // breiter Haufen: Stapel steht 1 px vor ihm, Rand bleibt frei
    const ox = x + Math.floor((HUD_W - (cw ? cw + gap : 0) - 7) / 2);
    const bump = t - lastArr < 0.12 ? 1 : 0;
    const ht = r ? t - r.hopT : 99;
    const hop = (i) => huepf(ht, i);
    // Umfüllen: hat die letzte Ankunft den vollen Stapel in den Haufen (bzw. die Truhe) geschoben, hüpft er
    const um = r && t - lastArr < HUEPF && stufeNr(shown) > stufeNr(angezeigt(S, r, lastArr - 1e-3).shown) ? t - lastArr : 99;
    const hopBox = Math.max(hop(9), huepf(um, 9));
    const base = y + 15 - bump;
    if (st.truhe) truhe(Ar, ox, base - 10 - hopBox, false);
    else if (st.saecke) haufen(Ar, ox, base - hopBox, st.saecke);
    const sx = ox + (cw ? cw + gap : 0);
    if (!shown) schale(Ar, ox - 1, base);
    for (let i = 0; i < k; i++) stapelMuenze(Ar, sx, base - 3 - i - hop(i), i === k - 1, false);
    if (mitZahl) zahl(Ar, x + HUD_W / 2, y + 17, shown);
    if (!r) return;
    // Münzflüge: herein von der Quelle (im angezeigten Ort) bzw. von oben, hinaus zum Ding bzw. nach unten
    const camX = (V && V.camX) || 0, ex = (V && V.extra) || 0, vloc = (V && V.loc) || PS.Loc.home || 'zuhause';
    const tx = sx + 3, ty = base - 4 - k;
    for (const f of r.flights) {
      const here = f.src && (f.loc || 'zuhause') === vloc;
      const fx = here ? f.x - camX : tx + (f.out ? 0 : 6), fy = here ? f.y + ex : (f.out ? ((V && V.H) || 216) * 0.6 : -6);
      for (let i = 0; i < f.k; i++) {
        const p = (t - f.t0 - i * STAFFEL) / FLUG;
        if (p < 0 || p >= 1) continue;
        const a = f.out ? p : 1 - p;          // 0 = am Stapel, 1 = an der Quelle
        const px = Math.round(U.lerp(tx, fx, a)), py = Math.round(U.lerp(ty, fy, a) - Math.sin(Math.PI * a) * 18);
        flugMuenze(Ar, px, py);
      }
    }
  }
  function hudTap(S) {
    rt(S).hopT = S.time;
    PS.Sim.sfx(OINK);
    PS.Sim.sfx(CLINK, { pitch: U.rand(0.92, 1.08), volume: 0.6 });
    for (const o of S.objects) if (o.type === SCHWEIN && visible(S, locOf(o))) { schweinHuepfen(S, o); break; }
  }

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Münzen & Sparschwein',
    requires: ['grundhaus'], canDisable: true,

    types: {
      [SCHWEIN]: {
        w: 12, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        tags: ['geld', 'sparschwein', 'spielzeug'], catalog: { group: 'spielen', order: 90 },
        // leer (< 5), halb (Münze im Schlitz), voll (≥ 30), voll alle 4 s kurz funkelnd (Bild ragt 4 px nach oben)
        spriteStates: ['leer', 'halb', 'voll'],
        sprite(o, S) {
          const n = stand(S);
          if (n < 5) return SCHWEIN + '.leer';
          if (n < 30) return SCHWEIN + '.halb';
          const ph = (S.time + o.x * 0.37) % 4;
          return ph < 0.35 ? anim(SCHWEIN + '.voll.funkeln', ph) : SCHWEIN + '.voll';
        },
        draw(x, y, w, h, s, S, o) {
          const Ar = A(), R = Ar.R, P = Ar.P, n = stand(S);
          P(x, y + 3, PINK_D); P(x, y + 4, PINK_D);                                   // Ringelschwanz
          R(x + 3, y + 8, 2, 1, PINK_D); R(x + 7, y + 8, 2, 1, PINK_D);                 // Beinchen
          R(x + 3, y + 9, 2, 1, INK); R(x + 7, y + 9, 2, 1, INK);
          R(x + 2, y + 2, 8, 1, INK); R(x + 1, y + 3, 10, 5, INK); R(x + 2, y + 8, 8, 1, INK);
          R(x + 2, y + 3, 8, 5, PINK); R(x + 3, y + 3, 5, 1, PINK_L); R(x + 2, y + 7, 8, 1, PINK_D);
          R(x + 7, y + 1, 2, 2, INK); P(x + 8, y + 2, PINK_D);                          // Ohr
          R(x + 10, y + 4, 2, 3, INK); P(x + 10, y + 5, PINK_L);                        // Rüssel
          P(x + 8, y + 4, INK); P(x + 9, y + 5, C.cheek);                               // Auge, Bäckchen
          R(x + 4, y + 3, 3, 1, INK);                                                   // Schlitz
          if (n >= 5) { R(x + 4, y + 1, 3, 2, GOLD); P(x + 4, y + 1, GLANZ); P(x + 6, y + 2, KANTE); }   // halb: Münze im Schlitz
          if (n >= 30) {                                                                // voll: alle 4 s ein Funkeln
            R(x + 5, y, 2, 1, GOLD);
            if ((S.time + o.x * 0.37) % 4 < 0.35) { P(x + 5, y - 3, GLANZ); P(x + 4, y - 2, GLANZ); P(x + 6, y - 2, GLANZ); P(x + 5, y - 2, C.white); P(x + 5, y - 1, GLANZ); }
          }
        },
        tap(S, o) {
          schweinHuepfen(S, o);
          rt(S).hopT = S.time;
          PS.Sim.sfx(OINK, { pitch: U.rand(0.92, 1.08) });
        },
        receive(S, o, c) { return einwerfen(S, o, c); },
        use: {
          ads: { fun: 9 }, dur: 4, pose: 'play', slots: [6], sfx: CLINK,
          end(S, c, o, interrupted) {
            if (interrupted) return;
            if (c.item === MUENZE) { einwerfen(S, o, c); return; }
            schweinHuepfen(S, o);                       // Münze einwerfen spielen: Funkeln, Grunzen
            PS.Sim.sfx(OINK, { volume: 0.8 });
            funkeln(S, where(o), 4);
            PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID });
          },
        },
      },

      [STAND]: {
        w: 24, h: 22, movable: true, layer: PS.LAYER.FURN, place: 'aussen',
        tags: ['geld', 'verkaufsstand', 'laden'], catalog: { group: 'draussen', order: 80 },
        state: { ware: null, wareData: null, verkaeufer: null, warte: 0 }, persist: ['ware', 'wareData', 'verkaeufer', 'warte'],
        // Glocke schwingt (s.open > 0): klingeln.0–3; Ware ohne eigenes Bild: Stand mit Päckchen
        spriteStates: ['paeckchen'],
        sprite(o, S) {
          const s = o.state;
          const base = s.ware && wareBild(s.ware) === null ? STAND + '.paeckchen' : STAND;
          return s.open > 0 ? anim(base + '.klingeln', S.time) : base;
        },
        // Ware mit eigenem Bild im Körbchen (Handpunkt x+11, y+10), dazu ihr Funkeln
        overlay(x, y, w, h, s, S) {
          if (!s.ware) return;
          const Ar = A(), name = wareBild(s.ware);
          if (name && PS.Sprites.drawable(name)) Ar.spr(name, x + 11, y + 10, false, 'griff');
          else if (name !== null) {
            const it = PS.R.items[s.ware];
            if (it && typeof it.draw === 'function') { try { it.draw(x + 11, y + 10, 1); } catch (err) { /* fremdes Hand-Ding: nur ohne Ware */ } }
          }
          if (Math.floor(S.time * 1.5) % 3 === 0) Ar.spr(anim(GLANZ_TAG, S.time), x + 16, y + 9);
        },
        draw(x, y, w, h, s, S) {
          const Ar = A(), R = Ar.R, P = Ar.P;
          R(x + 2, y + 7, 2, 15, C.woodDark); R(x + 20, y + 7, 2, 15, C.woodDark);     // Pfosten
          Ar.box(x, y + 2, 24, 6, C.red);                                                // Markise
          for (let i = 0; i < 5; i++) R(x + 3 + i * 4, y + 3, 2, 4, C.white);
          R(x + 1, y + 3, 22, 1, U.mix(C.red, C.white, 0.3));
          for (let i = 0; i < 6; i++) R(x + 1 + i * 4, y + 8, 2, 1, RED_D);              // Bogenkante
          const sw = s.open > 0 ? Math.round(Math.sin(S.time * 9)) : 0;                   // Glocke
          P(x + 18, y + 8, C.inkSoft);
          R(x + 17 + sw, y + 9, 3, 2, GOLD); P(x + 17 + sw, y + 9, GLANZ); R(x + 17 + sw, y + 11, 3, 1, KANTE); P(x + 18 + sw, y + 12, INK);
          Ar.box(x + 2, y + 15, 20, 7, C.wood);                                          // Theke
          R(x + 3, y + 16, 18, 1, C.woodLight); R(x + 3, y + 19, 18, 1, C.woodDark);
          Ar.box(x + 1, y + 13, 22, 3, C.woodLight);
          R(x + 7, y + 11, 8, 2, BROWN); R(x + 7, y + 11, 8, 1, BROWN_L);                // Körbchen
          if (s.ware) {
            const it = PS.R.items[s.ware];
            let ok = false;
            if (it && typeof it.draw === 'function') { try { it.draw(x + 11, y + 10, 1); ok = true; } catch (err) { ok = false; } }
            if (!ok) { Ar.box(x + 8, y + 7, 6, 5, C.lightWarm); R(x + 10, y + 7, 2, 5, C.red); }   // Päckchen
            if (Math.floor(S.time * 1.5) % 3 === 0) P(x + 16, y + 9, GLANZ);
          }
        },
        tap(S, o) {
          o.state.open = 1.5;
          if (o.state.ware) {                        // dinge-1: Ware hüpft zurück; geht das nicht, wackelt der Stand
            if (!zurueckholen(S, o)) { o.state.wiggle = 1; PS.Sim.sfx(BELL, { volume: 0.5 }); }
            return;
          }
          PS.Sim.sfx(BELL);
          if (S.time - (o._passantT || -99) > 20) { o._passantT = S.time; kundeKommt(S, o, false); }
        },
        receive(S, o, c) { return anbieten(S, o, c); },
        tick(S, o, dt) {
          const s = o.state;
          if (!s.ware) return;
          s.warte = (s.warte || 0) - dt * (o._haendler ? 2 : 1);   // mit Figur hinter der Theke kommt schneller jemand
          if (s.warte > 0) return;
          s.warte = 8;
          kundeKommt(S, o, true);
        },
        use: {
          ads: { fun: 8 }, dur: 6, pose: 'cook', slots: [12], sfx: BELL,
          // Ware legt nur hin, wen das Kind geschickt hat (on.objectUseStart mit fromUser, dinge-1)
          start(S, c, o) { o._haendler = c.id; },
          end(S, c, o, interrupted) {
            o._haendler = null;
            if (!interrupted && !o.state.ware && S.time - (o._passantT || -99) > 20) { o._passantT = S.time; kundeKommt(S, o, false); }
          },
        },
      },

      // 03: Wand 24 am Kühlschrank. Der Kühlschrank (30 hoch, Ebene TALL) verdeckte ihn dort zur Hälfte,
      // darum hängt er knapp darüber (wie die Bilder des Grundhauses bei Wand 30).
      [ZETTEL]: {
        w: 10, h: 12, wall: 31, movable: true, layer: PS.LAYER.WALL, place: 'innen',
        tags: ['geld', 'wunschzettel', 'wand'], catalog: { group: 'deko', order: 90 },
        // leer: rosa Herz; mit Wünschen: Zettel, die Bildchen (bild.0–7) und das Glitzern kommen aus overlay
        spriteStates: ['leer'],
        sprite(o, S) {
          const d = peek(S);
          return d && d.wuensche.length ? ZETTEL : ZETTEL + '.leer';
        },
        overlay(x, y, w, h, s, S) {
          const Ar = A(), d = peek(S), list = d ? d.wuensche : [];
          let glitzer = false;
          for (let i = 0; i < 3 && i < list.length; i++) {
            Ar.spr(ZETTEL + '.bild.' + bildNr(list[i]), x + SPOTS[i][0], y + SPOTS[i][1] + hupf(s, S, i), false, 'oben');
            if (reicht(S, list[i])) glitzer = true;
          }
          if (glitzer && Math.floor(S.time * 2) % 2 === 0) Ar.spr(anim(GLANZ_TAG, S.time), x + 9, y);   // reicht: 1 Hz
        },
        draw(x, y, w, h, s, S) {
          const Ar = A(), R = Ar.R, P = Ar.P, d = peek(S), list = d ? d.wuensche : [];
          Ar.box(x, y + 1, 10, 11, C.white);
          P(x + 8, y + 10, C.greyLight);
          R(x + 4, y, 2, 2, C.red); P(x + 4, y, U.mix(C.red, C.white, 0.4));            // Magnet
          let glitzer = false;
          for (let i = 0; i < 3 && i < list.length; i++) {
            const wv = list[i], dy = hupf(s, S, i), nr = bildNr(wv);
            const col = nr < BILD.length ? BILD[nr] : C.greyLight;
            R(x + SPOTS[i][0], y + SPOTS[i][1] + dy, 3, 3, col);
            P(x + SPOTS[i][0], y + SPOTS[i][1] + dy, U.mix(col, C.white, 0.5));
            if (reicht(S, wv)) glitzer = true;
          }
          if (!list.length) { P(x + 3, y + 5, C.pink); P(x + 5, y + 5, C.pink); R(x + 3, y + 6, 3, 1, C.pink); P(x + 4, y + 7, C.pink); }
          if (glitzer && Math.floor(S.time * 2) % 2 === 0) {                              // reicht: funkelt (1 Hz)
            P(x + 9, y - 1, GLANZ); P(x + 8, y, GLANZ); P(x + 10, y, GLANZ); P(x + 9, y, C.white); P(x + 9, y + 1, GLANZ);
          }
        },
        tap(S, o) {
          if (zettelKaufen(S, o)) return;
          o.state.wiggle = 1.2;
          PS.Sim.sfx('letter', { volume: 0.6 });
        },
      },

      [MUENZE]: {
        w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        tags: ['ding', 'geld', 'muenze'], item: MUENZE,
        // Fundmünze, funkelt jede 2 s für 2/3 s (funkeln.0–2 über dieses Fenster)
        sprite(o, S) {
          const v = S.time * 1.5 + (o.x % 7), k = Math.floor(v);
          return k % 3 === 0 ? anim(MUENZE + '.funkeln', (v - k) / 1.5) : MUENZE;
        },
        draw(x, y, w, h, s, S, o) {
          const Ar = A(), R = Ar.R, P = Ar.P;
          R(x + 3, y + 2, 4, 8, INK); R(x + 2, y + 3, 6, 6, INK); R(x + 1, y + 4, 8, 4, INK);
          R(x + 3, y + 3, 4, 6, GOLD); R(x + 2, y + 4, 6, 4, GOLD);
          R(x + 3, y + 8, 4, 1, KANTE); R(x + 7, y + 5, 1, 2, KANTE);
          R(x + 3, y + 4, 1, 2, GLANZ); P(x + 4, y + 3, GLANZ);
          if (Math.floor(S.time * 1.5 + (o.x % 7)) % 3 === 0) { P(x + 8, y - 1, GLANZ); P(x + 7, y, GLANZ); P(x + 9, y, GLANZ); P(x + 8, y, C.white); P(x + 8, y + 1, GLANZ); }
        },
        tap(S, o) { if (!sammeln(S, o, null)) { o.state.wiggle = 1; PS.Sim.sfx(CLINK); } },
      },
    },

    // Belegungsplan Zuhause (Vorprüfung): nur der Wunschzettel am Kühlschrank (der Platz ist ihm vorbehalten; ohne
    // ifFree, weil core-v2 Wanddinge noch gegen Bodenmöbel prüft); Sparschwein und Stand gibt es über die Kiste
    placements: [{ id: ZETTEL, type: ZETTEL, loc: 'zuhause', level: 0, x: 50 }],

    items: {
      [MUENZE]: {
        sprite: 'item.' + MUENZE,   // 3×3 an der Hand, Pivot = Handpunkt (kommt mit dem Figurensystem, hd/figuren)
        draw(x, y) { const Ar = A(); Ar.R(x - 1, y - 2, 3, 3, KANTE); Ar.R(x - 1, y - 2, 2, 2, GOLD); Ar.P(x - 1, y - 2, GLANZ); },
        wert: 1, objType: MUENZE,
      },
    },

    particles: {
      // Münze dreht sich (Vorderseite, schräg, Kante, schräg; 0,5 s), jede Münze mit eigener Phase (p.seed).
      // Funktion statt Frame-Name, damit die Phasen verschieden bleiben und ohne Bild der alte Weg läuft.
      [MUENZE](Ar, p, x, y) {
        const Sp = PS.Sprites;
        if (Sp && typeof Ar.spr === 'function') {
          const n = Sp.anim(P_MUENZE, p.t + p.seed);
          if (Sp.drawable(n)) { Ar.spr(n, p.x, p.y); return; }
        }
        if (Math.floor((p.t + p.seed) * 4) % 2) { Ar.R(x, y - 1, 1, 3, KANTE); Ar.P(x, y - 1, GOLD); }
        else { Ar.R(x - 1, y - 1, 3, 3, KANTE); Ar.R(x - 1, y - 1, 2, 2, GOLD); Ar.P(x - 1, y - 1, GLANZ); }
      },
    },

    icons: {
      [MUENZE]: { rows: ['..ooo..', '.oyyyo.', 'oywyyyo', 'oywyyyo', 'oyyyyyo', '.oyyyo.', '..ooo..'], pal: { o: KANTE, y: GOLD, w: GLANZ } },
    },

    sounds: {
      [CLINK](sy, c, d, t, p, v) {      // 2 Teiltöne um 2 kHz, 0,15 s
        sy.T(c, d, t, { f: 2093 * p, a: 0.002, r: 0.15, v: 0.16 * v });
        return sy.T(c, d, t + 0.004, { f: 2637 * p, a: 0.002, r: 0.09, v: 0.09 * v });
      },
      [RAIN](sy, c, d, t, p, v) {       // 6 Klinger in 0,6 s, leicht fallend
        let end = t;
        for (let i = 0; i < 6; i++) {
          const f = (2500 - i * 90) * p * (i % 2 ? 1.04 : 1);
          sy.T(c, d, t + i * 0.1, { f, a: 0.002, r: 0.13, v: 0.13 * v });
          end = sy.T(c, d, t + i * 0.1 + 0.004, { f: f * 1.26, a: 0.002, r: 0.08, v: 0.05 * v });
        }
        return end;
      },
      [OINK](sy, c, d, t, p, v) {       // weicher Vokal-Grunzer um 180 Hz, zweimal
        sy.VO(c, d, t, { fc: [[0, 165 * p], [0.07, 200 * p], [0.16, 150 * p]], F: [[0, 520, 1050], [0.12, 420, 900]],
          q: 3, a: 0.012, h: 0.06, r: 0.1, v: 0.8 * v, lp: 1500 });
        return sy.VO(c, d, t + 0.2, { fc: [[0, 175 * p], [0.06, 210 * p], [0.14, 160 * p]], F: [[0, 520, 1050], [0.1, 430, 920]],
          q: 3, a: 0.012, h: 0.05, r: 0.1, v: 0.6 * v, lp: 1500 });
      },
      [BELL](sy, c, d, t, p, v) {       // Glöckchen, leiser als ding
        const bell = (s, f) => { sy.T(c, d, s, { f: f * 2.76, a: 0.002, r: 0.2, v: 0.03 * v }); return sy.T(c, d, s, { f, a: 0.003, r: 0.5, v: 0.17 * v }); };
        bell(t, 1319 * p);
        return bell(t + 0.16, 1175 * p);
      },
    },

    actions: {
      // Kinder und Große heben herumliegende Münzen auf (sie fliegen in den Stapel)
      [AUFHEBEN]: {
        stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 30,
        plan(S, c, ctx) {
          if (!an()) return null;
          const o = ctx.nearest(c, (x) => x.type === MUENZE && !x.held, { free: false });
          return o ? { score: c.stage === 'kind' ? 34 : 22, target: o.id } : null;
        },
        run(S, c, plan) { const o = PS.Sim.findObj(S, plan.target); return !!o && PS.Sim.walkTo(S, c, o, { action: AUFHEBEN, obj: o.id }); },
        arrive(S, c, goal) { const o = PS.Sim.findObj(S, goal.obj); if (o && o.type === MUENZE && !o.held) sammeln(S, o, c); },
      },
      // Wer eine Münze in der Hand hat, bringt sie zum Sparschwein
      [EINWERFEN]: {
        stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 20,
        plan(S, c, ctx) {
          if (c.item !== MUENZE) return null;
          const o = ctx.nearest(c, (x) => x.type === SCHWEIN && !x.held, { free: false });
          return o ? { score: 40, target: o.id } : null;
        },
        run(S, c, plan) { const o = PS.Sim.findObj(S, plan.target); return !!o && PS.Sim.walkTo(S, c, o, { action: EINWERFEN, obj: o.id }); },
        arrive(S, c, goal) { const o = PS.Sim.findObj(S, goal.obj); if (o) einwerfen(S, o, c); },
      },
      // Ware auf den Verkaufsstand legen: nur, wenn das Kind es will (Eltern, dinge-1: nie von selbst, sonst gingen
      // Teddy, Bilder und Karten weg). Bleibt für Wege, die das Kind angestoßen hat (fromUser), und alte Spielstände.
      [ANBIETEN]: {
        stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 90,
        plan() { return null; },
        run(S, c, plan) {
          const o = PS.Sim.findObj(S, plan.target);
          return !!o && PS.Sim.walkTo(S, c, o, { action: ANBIETEN, obj: o.id, fromUser: !!plan.fromUser });
        },
        arrive(S, c, goal) { const o = goal.fromUser && PS.Sim.findObj(S, goal.obj); if (o) anbieten(S, o, c); },
      },
      // Miteinander-Rad (KW9): eine Münze aus dem Sparschwein schenken; wer sie bekommt, wirft sie wieder ein
      [SCHENKEN]: {
        cooldown: 20,
        plan() { return null; },
        run(S, a, plan) {
          const b = plan && PS.Sim.findChar(S, plan.target);
          if (!b || b === a || b.item || !PS.Wallet.canPay(S, 1)) return false;
          if (!PS.Sim.give(S, b, MUENZE, { from: a })) return false;
          PS.Wallet.pay(S, 1, { at: b, why: 'schenken' });
          PS.Life.bump(S, a, b, 2);
          PS.Sim.say(a, 'happy', 2);
          PS.Sim.say(b, 'excited', 2);
          funkeln(S, where(b), 4);
          PS.Feelings.cause(S, b, 'gluecklich', { staerke: 2, quelle: ID });
          return true;
        },
        // eng (Vorprüfung Teil 2): nur von Großen an Kinder mit leerer Hand, nur wenn Münzen da sind
        ring: { icon: MUENZE, on: 'char', minHerzen: 0, when(S, a, b) { return an() && stand(S) >= 1 && !b.item && klein(b) && !klein(a); } },
      },
      // Nur für Passanten (nie von selbst): am Stand ankommen, kaufen oder winken, weitergehen
      [KAUFEN]: {
        cooldown: 0,
        plan() { return null; },
        run() { return false; },
        arrive(S, c, goal) {
          const o = PS.Sim.findObj(S, goal.obj), info = (c.ext && c.ext[ID]) || {};
          if (o) { o._kunde = null; if (info.kauft !== false && o.state.ware) verkaufen(S, o, c); else PS.Sim.say(c, 'happy', 2); }
          if (c.ext && c.ext[ID]) c.ext[ID].passant = null;
          PS.Life.leave(S, c, 'besuch-ende', {});
        },
      },
    },

    on: {
      dayStart(e) {
        const d = D(e.S);
        d.fundTag = e.day;
        d.fundHeute = 0;
        if (U.chance(0.6)) fund(e.S, 'sofa');
      },
      // aufgeräumte Fundmünze (Kern 52-kiste.js, Filter 'weg'): funkelt und fliegt in den Stapel
      objectRemoved(e) {
        if (!e || e.reason !== 'aufraeumen' || !e.o || e.o.type !== MUENZE) return;
        const w = where(e.o);
        funkeln(e.S, w, 4);
        if (an()) PS.Wallet.earn(e.S, 1, { at: w, why: 'fund' });
      },
      // Münze auf die Spielzeugkiste gezogen (übernehmbar): sie kommt in den Stapel statt in die Kiste
      kisteDrauf(e) {
        const o = e && e.o;
        if (!o || e.handled || o.type !== MUENZE || !e.box) return;
        const war = { held: o.held, level: o.level };
        o.held = false;
        o.level = e.box.level;
        if (sammeln(e.S, o, null)) e.handled = true;
        else Object.assign(o, war);
      },
      // dinge-1: Das Kind hat eine Figur mit Ding an den Stand geschickt oder darauf gezogen → das Ding ist Ware
      objectUseStart(e) {
        const c = e && e.c, o = e && e.o;
        if (e && e.fromUser && o && o.type === STAND && c && c.item && c.item !== MUENZE) anbieten(e.S, o, c);
      },
      // dinge-3: über die Möbelkiste gekauft (oder Gekauftes aufgestellt) → der Wunsch ist erfüllt, weg vom Zettel
      'einrichten:aufgestellt'(e) {
        if (!e || !e.S || !name(e.type) || !(e.preis > 0 || besitzt(e.S, e.type))) return;
        const d = D(e.S), i = d.wuensche.findIndex((w) => w.type === e.type);
        if (i >= 0) d.wuensche.splice(i, 1);
      },
      objectUseEnd(e) {   // Wer lange auf dem Sofa saß, findet manchmal eine Münze in der Ritze
        if (!e.interrupted && e.o && PS.World.hasTag(e.o, 'sofa') && U.chance(0.1)) fund(e.S, { loc: locOf(e.o), level: e.o.level, x: e.o.x + U.randi(4, 20) });
      },
    },

    // Kern-Filter 'aufraeumen' (plan/07): Fundmünzen nie in die Kiste, sondern in den Stapel (objectRemoved oben)
    filters: { aufraeumen(v, e) { return e && e.o && e.o.type === MUENZE ? 'weg' : v; } },

    tickSlow(S) {
      // ab und zu glitzert eine Münze im Garten (tagsüber, Grenze je Tag)
      if (an() && PS.Cal.daylight(S) > 0.5 && U.chance(1 / 300)) fund(S, 'garten');
      // Passanten gehen nach spätestens 90 s weiter
      const now = PS.Sim.gameNow(S);
      for (const c of S.chars) {
        const x = c.ext && c.ext[ID];
        if (x && x.passant && now > x.bis) { x.passant = null; PS.Life.leave(S, c, 'besuch-ende', {}); }
      }
    },

    ui: {
      hud: [{ id: ID + ':anzeige', area: 'mitte', w: HUD_W, order: 20, draw: hudDraw, tap: hudTap }],
      parentMenu: [{
        id: ID + ':schenken', label: 'Zehn Münzen schenken', order: 40,
        run(S) { gutschreiben(S, 10, { why: 'eltern' }); return 'Zehn Münzen sind im Sparschwein.'; },
      }],
      settings: {
        modus: { label: 'Geld', type: 'choice', choices: [['sanft', 'Sanft (Münzen sammeln und ausgeben)'], ['aus', 'Aus (alles gratis)']], default: 'sanft' },
        zahl: { label: 'Münzzahl für Eltern zeigen', type: 'toggle', default: true },
        start: { label: 'Startguthaben bei neuem Spiel', type: 'choice', choices: [['0', '0'], ['10', '10'], ['25', '25'], ['50', '50']], default: '10' },
      },
    },

    // Dienst PS.Wallet (02 §4.22). undefined = neutraler Kernwert.
    provides: {
      wallet: {
        enabled() { return an(); },
        balance(S) { return D(S).muenzen; },
        canPay(S, n) { return int(n, 0, MAX, 0) <= D(S).muenzen; },
        pay(S, n, opts) { return abbuchen(S, n, opts); },
        earn(S, n, opts) { gutschreiben(S, n, opts); return true; },
        price() { return an() ? undefined : 0; },
        wish(S, what) { wunschDazu(S, what); return true; },
      },
    },

    save: { sanitize },

    api: {
      stand: (S) => PS.Wallet.balance(S),
      verdienen(S, n, at) { PS.Wallet.earn(S, n, { at: at || null }); },
      kannZahlen: (S, n) => PS.Wallet.canPay(S, n),
      bezahlen: (S, n, at) => PS.Wallet.pay(S, n, { at: at || null }),
      wert: (S, item, c) => PS.Wallet.value(S, item, c),
      wunsch(S, what) { PS.Wallet.wish(S, what); },
      wuensche: (S) => D(S).wuensche.map((w) => Object.assign({}, w)),
      // kaufen: bezahlen, sonst auf den Wunschzettel. what = { type } oder { item, preis }; liefert true, wenn bezahlt
      kaufen(S, what, at) {
        const preis = what && what.type ? PS.Wallet.price(what.type) : int(what && what.preis, 0, MAX, 0);
        if (PS.Wallet.pay(S, preis, { at: at || null, why: 'kauf' })) return true;
        PS.Wallet.wish(S, what);
        return false;
      },
      fund,
      zeichnePreis,
      aktiv: (S) => PS.Wallet.enabled(S),
    },
  });
})(globalThis.PS = globalThis.PS || {});
