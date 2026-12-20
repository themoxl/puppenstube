// Pack „Krabbeltiere & Insektenhotel“ (krabbeltiere, Welle 5, Datei 28, M). Kein eigener Ort.
// Entwurf (01 hat keinen Block; nach 01 §1/§2 wie garten/zauber): Im Garten krabbelt, summt und flattert es.
// Dinge (draußen, Möbelkiste Reiter garten, keine festen Plätze) – Tippen | mit Figur (use):
//   insektenhotel 16×26 Häuschen auf Pfahl, 6 Fächer – Gäste schauen heraus, leer: erster Gast zieht sofort
//     ein; jeden Morgen ein neuer (max. 6, Winterschlaf) | genau hinsehen (lernen)
//   wildblumen 24×10 – Käfer fliegen auf, Blumen wackeln | hocken, Käfer krabbelt auf die Hand, Wurm grüßt
//   fliederbusch 18×22 – Schmetterlinge flattern hoch | staunen, Falter landet auf der Hand
//   ameisenhuegel 16×10 mit Ameisenstraße – Ameisen flitzen | Krümel streuen, die Ameisen holen sie dort ab
//   schnecke 12×10 kriecht mit Glitzerspur (tragbar) – zieht sich ins Haus zurück | zuschauen (sie hält an)
//   becherlupe 10×10 (Ding) – Durchwechseln: nächstes Tierchen im Becher | genau hinsehen; Hand-Ding
//     'krabbeltiere:lupe': Lupe ans Auge. Beim Hinsehen zeigt eine Blase das Tierchen groß.
// Freie Tierchen (Laufzeit S._krabbel, fester Vorrat 14, nur im angezeigten Ort, ohne Partikel): Marienkäfer
//   auf allem, was draußen blüht (Tags blumen/blume/beet/pflanze/busch), fliegen beim Antippen des Wirts weg
//   (eigene Typen direkt, fremde über objectTapped) und kommen später wieder; eine freundliche Biene ohne
//   Stachel summt von Blüte zu Blüte und wohnt im Hotel; Schmetterlinge begleiten Figuren und landen auf dem
//   Kopf; Regenwürmer nach Regen und nach dem Gießen (garten). Frühling/Sommer alles, Herbst weniger, Winter
//   nichts; nachts schlafen alle. Keine Spinnen, keine Wespen, niemand sticht, nichts wird gefangen.
// Autonomie: 'krabbeltiere:beobachten' (wunsch, lernen); Ring 'krabbeltiere:kaefer_zeigen' (on char).
// Bietet: Ereignisse 'krabbeltiere:eingezogen' {S, o, gaeste}, 'krabbeltiere:entdeckt' {S, c, art}; API
//   ARTEN, einziehen, aufscheuchen, blickArt, istWirt, gesehen, wurmBei, verwalten.
// Nutzt: PS.Cal, PS.Env, PS.Loc, PS.Sim (puff/sfx/walkTo/busy/isVisible/poseName/metricsOf), PS.World
//   (hasTag; moveObject per Feature-Abfrage, sonst o.x im type.tick), PS.Life.stage/bump, PS.Settings,
//   PS.Skills (lernen; ab 3 Sternen Rosenkäfer; tierlieb ×1,5), PS.Feelings (inspiriert, glücklich,
//   verspielt), PS.Wallet (catalog.price, items.wert); weich: album (Sticker je Tierchen), garten
//   (garten:gegossen, Beete mit Tag beet sind Wirte), wetter. Ereignisse dayStart, weatherChange, objectTapped.
// Flattern läuft in echter Zeit (realDt je Teilschritt = Bildzeit / Teilschritte, auch in der Pause).
// Freie Tierchen kann man über worldTapped direkt entdecken: Großansicht und eigener Ton, auch ohne Figur.
// Stand HD (plan/04 §5, H2 Teil 2): Bilder aus 28-krabbeltiere/art/krabbeltiere.json. Jeder Typ hat sprite (Name je
//   Jahreszeit, Zustand, Nacht, Animation); Bewegtes zeichnet overlay mit A.spr (Hotelgäste, Falter am Flieder,
//   Ameisenstraße, Glitzerspur, Regenwurm). Freie Tierchen, Lupenblase, Großansicht, Sticker, Katalogbild,
//   Posen-Zusätze, Hand-Ding und Partikel zeichnen über A.spr, solange das Blatt geladen ist. Die alten
//   Rechteck-Zeichner bleiben Rückfall (Bild fehlt oder lädt noch) und fallen in H3 weg. Die Schnecke mit Blick nach
//   links spiegelt der Kern (type.spriteOpts). Ameisen am Hügelrand laufen hinter dem Hügel: das overlay zeichnet sie
//   und danach den Hügel noch einmal darüber (Kern-Wunsch underlay, dann entfällt das zweite Bild).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'krabbeltiere';
  const HOTEL = ID + ':insektenhotel', WIESE = ID + ':wildblumen', FLIEDER = ID + ':fliederbusch';
  const HUEGEL = ID + ':ameisenhuegel', SCHNECKE = ID + ':schnecke', LUPE = ID + ':becherlupe';
  const ITEM_LUPE = ID + ':lupe';
  const P_GUCKEN = ID + ':gucken', P_LUPE = ID + ':lupe', P_STAUNEN = ID + ':staunen', P_ZEIGEN = ID + ':zeigen';
  const ACT = ID + ':beobachten', ACT_ZEIGEN = ID + ':kaefer_zeigen';
  const SND_FLATTER = ID + ':bug_flutter', SND_SUMM = ID + ':bee_hum', SND_PLOPP = ID + ':snail_pop';
  const SND_TICK = ID + ':ant_tick', SND_LUPE = ID + ':lens_ding', SND_HOTEL = ID + ':hotel_knock';
  const SND_WURM = ID + ':worm_wiggle';
  const PT_KAEFER = ID + ':kaefer', PT_KRUEMEL = ID + ':kruemel', PT_GLITZER = ID + ':glitzer';
  const IC_KAEFER = ID + ':marienkaefer';

  // Arten (Großansicht, Sticker, Entdecken)
  const ARTEN = ['marienkaefer', 'biene', 'schmetterling', 'schnecke', 'ameise', 'regenwurm', 'rosenkaefer'];
  const A_MK = 0, A_BI = 1, A_SF = 2, A_SN = 3, A_AM = 4, A_RW = 5, A_RK = 6;
  const BECHER = [A_MK, A_AM, A_SN, A_RW, A_RK];          // was in der Becherlupe sitzt (Durchwechseln)
  const HOTELGAST = [A_BI, A_MK, A_BI, A_RK, A_MK, A_BI]; // wer in Fach 0..5 wohnt
  // Freie Tierchen im Vorrat (Laufzeit)
  const MK = 1, BI = 2, SF = 3, WURM = 4;
  const FLIEGT = 1, SITZT = 2, FLATTERT = 3, WEG = 4, BODEN = 5;
  const TEMPO = [0, 30, 26, 20, 0];                       // px/s je Art
  const VORRAT = 14, MAX_MK = 6, MAX_BI = 2, MAX_SF = 4, MAX_WURM = 3, MAX_GAESTE = 6, NASS = 240;
  const WIRT_TAGS = ['blumen', 'blume', 'beet', 'pflanze', 'busch'];
  const ESSEN_TAGS = ['essen', 'tisch', 'ernte', 'kuchen', 'obst'];

  const tune = { mk: MAX_MK, falter: MAX_SF, bienen: MAX_BI, schnecke: 1, ameisen: 6 };

  // --- Farben (einmal gemischt, nie pro Bild)
  const INK = C.ink, WEISS = C.white;
  const ROT = C.red, ROT_H = U.mix(C.red, C.white, 0.45);
  const GELB = C.yellow, GELB_H = U.mix(C.yellow, C.white, 0.45);
  const FLUEGEL = U.mix(C.glass, C.white, 0.55);
  const LILA = C.purple, LILA_H = U.mix(C.purple, C.white, 0.4), LILA_D = U.mix(C.purple, C.ink, 0.25);
  const HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_H = C.woodLight;
  const ERDE = C.soil, ERDE_D = C.soilDark, ERDE_H = U.mix(C.soil, C.white, 0.2);
  const NADEL = U.mix(C.woodLight, C.soil, 0.35);
  const SCHALE = U.mix(C.orange, C.brown, 0.45), SCHALE_D = U.mix(SCHALE, C.ink, 0.3), SCHALE_H = U.mix(SCHALE, C.white, 0.4);
  const HAUT = U.mix(C.woodLight, C.white, 0.45), HAUT_D = U.mix(HAUT, C.ink, 0.25);
  const SCHLEIM = U.mix(C.glass, C.white, 0.35);
  const WURMF = U.mix(C.pink, C.red, 0.2), WURM_H = U.mix(C.pink, C.white, 0.35), WURM_D = U.mix(WURMF, C.ink, 0.2);
  const GLAS = U.mix(C.glass, C.white, 0.25);
  const DECKEL = C.green, DECKEL_D = C.grassDark;
  const ROSEN = U.mix(C.green, C.teal, 0.5), ROSEN_H = U.mix(ROSEN, C.white, 0.5);
  const KRUEMEL = U.mix(C.woodLight, C.white, 0.5);
  const AMEISE = U.mix(C.brown, C.ink, 0.45), AMEISE_H = U.mix(C.brown, C.red, 0.25);
  const STROH = U.mix(C.yellow, C.woodLight, 0.45), STROH_D = U.mix(STROH, C.ink, 0.2);
  const ZAPFEN = U.mix(C.brown, C.woodDark, 0.4);
  const SCHNEE = C.white;
  const FALTER = [C.yellow, C.pink, C.blue, C.orange];
  const FALTER_H = FALTER.map((f) => U.mix(f, C.white, 0.45));
  const FALTER_D = FALTER.map((f) => U.mix(f, C.ink, 0.25));
  const GRAU = C.greyLight, GRAU_D = C.grey;
  const BLUETE = [C.white, C.blue, C.red, C.yellow, C.purple];
  const BLUETE_M = [C.yellow, C.white, C.ink, C.orange, C.yellow];
  const STICKER_GRUND = U.mix(C.glass, C.white, 0.6);
  const BLUETE_Y = [2, 0, 3, 1, 2];                       // Höhe der Blüten auf der Wiese
  const RISPE_X = [2, 6, 10, 14], RISPE_Y = [5, 1, 3, 6];  // Fliederrispen

  // --- HD-Bilder (Frame-Namen nach plan/04 §2.3, Blatt art/krabbeltiere.json)
  const FARBE = ['gelb', 'rosa', 'blau', 'orange'];      // FALTER[k] → Name im Blatt
  const FACH_X = [2, 6, 10], FACH_Y = [6.5, 10.5];       // Hotelfächer oben links, logisch (Blatt: x 4/12/20, y 13/21)
  const T_MK = 'tier.' + ID + ':marienkaefer', T_BI = 'tier.' + ID + ':biene', T_SF = 'tier.' + ID + ':schmetterling';
  const T_WURM = 'tier.' + ID + ':regenwurm.', T_AMEISE = 'tier.' + ID + ':ameise.';
  const N_SPUR = SCHNECKE + '.spur', N_ITEM = 'item.' + ITEM_LUPE, N_BLICK = ID + ':lupenblick';
  /** Blatt des Packs geladen (dann meldet ein falscher Name sich als fehlender Frame)? */
  const artDa = () => !!PS.Sprites && PS.Sprites.has(HOTEL);
  /** Bild zeichnen (A.spr: Anker nach Frame, flip spiegelt); false = kein Bild, der alte Code zeichnet */
  function bild(A, name, x, y, flip, anchor) {
    return artDa() && typeof A.spr === 'function' && A.spr(name, x, y, flip, anchor);
  }
  /** Frame eines frameTags zur Zeit t (Schleife); ohne PS.Sprites das erste Bild */
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');

  // --- Kleine Helfer
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const num = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);
  const int = (v, max) => { const n = Number(v); return isFinite(n) ? U.clamp(Math.floor(n), 0, max) : 0; };
  const locOf = (e) => (e && e.loc) || PS.Loc.home;
  const typ = (o) => (o && PS.R.types[o.type]) || null;
  function hatTag(o, list) {
    for (let i = 0; i < list.length; i++) if (PS.World.hasTag(o, list[i])) return true;
    return false;
  }
  function hashId(id) {
    let h = 11;
    const s = id || '';
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 1023;
    return h;
  }
  function rect(o) {
    const r = PS.Loc.of(o).objRect(o);
    r.cx = r.x + r.w / 2;
    return r;
  }
  function draussen(o) {
    const L = PS.Loc.of(o), r = L.objRect(o);
    return !!L.isOutdoor(r.x + r.w / 2, r.y + r.h - 1);
  }
  const draussenC = (c) => !!PS.Loc.of(c).isOutdoor(c.x, c.y - 4);   // Figur steht draußen
  const winter = (S) => PS.Cal.season(S) === 'winter';
  const nacht = (S) => PS.Cal.daylight(S) < 0.5;
  const regen = (S) => { const w = PS.Env.weather(S); return w === 'regen' || w === 'schnee'; };
  /** Tag, kein Winter, kein Regen: Zeit für Krabbeltiere */
  const draussenZeit = (S) => !winter(S) && !nacht(S) && !regen(S);
  const tiereAn = () => PS.Settings.get(ID, 'tiere') !== false;
  const sichtbar = (S, loc) => PS.Sim.isVisible(S, loc);
  const kopfHoehe = (c) => PS.Sim.metricsOf(c).h;
  function spass(c, n) {
    if (c && c.needs && typeof c.needs.fun === 'number') c.needs.fun = Math.min(100, c.needs.fun + n);
  }
  function kindlich(c) {
    const st = PS.Life.stage(c);
    return st === 'kleinkind' || st === 'kind' ? 1.5 : st === 'teen' ? 1.1 : 1;
  }
  function puff(S, loc, kind, x, y, n, opts) {
    if (sichtbar(S, loc)) PS.Sim.puff(S, loc, kind, x, y, n, opts);
  }
  function sfx(S, loc, name, opts) {
    if (sichtbar(S, loc)) PS.Sim.sfx(name, opts);
  }

  /** Blüht hier etwas, worauf Käfer krabbeln und Bienen landen? (Tags, auch Beete von garten) */
  const wirtTyp = {};                                    // Typ → Wirt? (Tags ändern sich nach dem Aktivieren nicht)
  function istWirt(o) {
    if (!o) return false;
    const v = wirtTyp[o.type];
    return v !== undefined ? v : (wirtTyp[o.type] = hatTag(o, WIRT_TAGS));
  }

  // --- Pack-Daten S.ext.krabbeltiere: { gesehen: { art: n }, nass: s, eingezogen: n }
  function sanitize(d) {
    d = isObj(d) ? d : {};
    const g = isObj(d.gesehen) ? d.gesehen : {};
    const gesehen = {};
    for (const a of ARTEN) { const n = int(g[a], 1e6); if (n) gesehen[a] = n; }
    return { gesehen, nass: U.clamp(num(d.nass), 0, NASS), eingezogen: int(d.eingezogen, 1e6) };
  }
  function daten(S) {
    const ext = S.ext || (S.ext = {});
    if (!isObj(ext[ID])) ext[ID] = sanitize(undefined);
    return ext[ID];
  }

  // --- Freie Tierchen: fester Vorrat im Laufzeitfeld S._krabbel (wird nie gespeichert, nach dem Laden neu)
  function neuerEintrag() { return { a: 0, m: 0, x: 0, y: 0, tx: 0, ty: 0, t: 0, w: 0, h: '', ci: -1, cw: 0, s: 0 }; }
  function vorrat(S) {
    let K = S._krabbel;
    if (!K || !Array.isArray(K.b) || K.b.length !== VORRAT) {
      K = S._krabbel = { loc: null, ruhe: false, b: [] };
      for (let i = 0; i < VORRAT; i++) K.b.push(neuerEintrag());
    }
    return K;
  }
  function frei(r) { r.a = 0; r.m = 0; r.h = ''; r.ci = -1; r.t = 0; r.w = 0; }
  function leeren(K) { for (let i = 0; i < K.b.length; i++) frei(K.b[i]); }
  function freierPlatz(K) {
    for (let i = 0; i < K.b.length; i++) if (!K.b[i].a) return K.b[i];
    return null;
  }
  // Wegfliegen: weit nach oben aus dem Bild, dann frei
  function wegfliegen(r) {
    if (!r.a || r.m === WEG) return;
    if (r.a === WURM) { frei(r); return; }
    r.m = WEG;
    r.t = 0;
    r.ci = -1;
    r.h = '';
    r.tx = r.x + (r.s < 0.5 ? -1 : 1) * U.rand(40, 80);
    r.ty = r.y - U.rand(90, 130);
  }
  function anzahl(K, art) {
    let n = 0;
    for (let i = 0; i < K.b.length; i++) if (K.b[i].a === art && K.b[i].m !== WEG) n++;
    return n;
  }

  // Bewegung eines Tierchens (jeder Tick, ohne Allokation). d = echte Zeit: Flattern ist Animation.
  function bewege(S, K, r, d) {
    r.t += d;
    if (r.ci >= 0) {                                   // folgt einer Figur
      const c = S.chars[r.ci];
      if (c && c.id === r.h) { r.tx = c.x; r.ty = c.y - kopfHoehe(c) - (r.m === SITZT ? 0 : 6); } else wegfliegen(r);
    }
    switch (r.m) {
      case FLIEGT:
      case WEG: {
        const zx = r.a === MK && r.m === FLIEGT ? r.tx + Math.sin(r.s * 6) * r.cw : r.tx;
        const dx = zx - r.x, dy = r.ty - r.y, dist = Math.sqrt(dx * dx + dy * dy), v = TEMPO[r.a] * d;
        if (dist <= v + 0.5) {
          r.x = zx;
          r.y = r.ty;
          r.t = 0;
          if (r.m === WEG) frei(r);
          else if (r.a === SF) r.m = FLATTERT;
          else { r.m = SITZT; if (r.a === BI) r.w = U.rand(2, 4.5); }
        } else {
          r.x += (dx / dist) * v;
          r.y += (dy / dist) * v;
        }
        break;
      }
      case SITZT:
        if (r.a === MK && !K.ruhe && r.ci < 0) r.x = r.tx + Math.sin(r.t * 0.6 + r.s * 6) * r.cw;   // krabbelt hin und her
        else if (r.ci >= 0) { r.x = r.tx; r.y = r.ty; }
        if (r.w > 0) r.w -= d;
        break;
      case FLATTERT: {
        const gx = r.tx + Math.sin(r.t * 1.1 + r.s * 6) * 9, gy = r.ty + Math.cos(r.t * 1.7 + r.s * 4) * 4;
        const k = Math.min(1, d * 3);
        r.x += (gx - r.x) * k;
        r.y += (gy - r.y) * k;
        if (r.w > 0) r.w -= d;
        break;
      }
      case BODEN:
        r.w -= d;
        if (r.w <= 0) frei(r);
        break;
      default:
        break;
    }
  }

  /** Tippen auf einen Wirt: Käfer und Bienen fliegen auf, Falter flattern hoch. @returns {number} wie viele */
  function aufscheuchen(S, o) {
    const K = S._krabbel;
    if (!K || !o || K.loc !== locOf(o)) return 0;
    let n = 0, biene = false;
    for (let i = 0; i < K.b.length; i++) {
      const r = K.b[i];
      if (!r.a || r.h !== o.id || r.ci >= 0) continue;
      if (r.a === MK || r.a === BI) {
        if (r.m !== SITZT && r.m !== FLIEGT) continue;
        if (r.a === BI) biene = true;
        wegfliegen(r);
        n++;
      } else if (r.a === SF) {
        r.ty -= 14;
        r.m = FLIEGT;
        r.t = 0;
        n++;
      }
    }
    if (biene) sfx(S, locOf(o), SND_SUMM, { pitch: U.rand(0.95, 1.1) });
    return n;
  }

  // Direkter Finger-Tipp auf das gezeichnete Tierchen. Kein Physik-Objekt nötig und keine
  // winzige Trefferfläche: die nächstliegende Krabbelfigur im Radius von 7 Pixeln gewinnt.
  function tierchenTippen(S, loc, x, y) {
    const K = S && S._krabbel;
    if (!K || K.loc !== loc || !tiereAn() || !Number.isFinite(x) || !Number.isFinite(y)) return false;
    let best = null, dd = 50;
    for (const r of K.b) {
      if (!r.a || r.m === WEG) continue;
      const d = (r.x - x) ** 2 + (r.y - 2 - y) ** 2;
      if (d < dd) { dd = d; best = r; }
    }
    if (!best) return false;
    const art = best.a === MK ? A_MK : best.a === BI ? A_BI : best.a === SF ? A_SF : A_RW;
    K.blick = { art, x: best.x, y: best.y, rest: 2.4 };     // nur ein kurzer Lupenblick, auch in der Pause
    const c = S.selectedId && PS.Sim.findChar(S, S.selectedId);
    if (c && locOf(c) === loc && Math.abs(c.x - best.x) < 70) entdeckt(S, c, art);
    else {
      const d = daten(S), name = ARTEN[art], erstes = !d.gesehen[name];
      d.gesehen[name] = Math.min(1e6, num(d.gesehen[name]) + 1);
      if (erstes) {
        PS.emit(ID + ':entdeckt', { S, c: null, art: name });
        const al = PS.Packs.api('album');
        if (al && typeof al.gefunden === 'function') al.gefunden(S, ID + ':' + name, { at: { loc, x: best.x, y: best.y } });
      }
    }
    puff(S, loc, 'sparkle', best.x, best.y - 4, 3, { spread: 5 });
    sfx(S, loc, best.a === BI ? SND_SUMM : best.a === WURM ? SND_WURM : SND_FLATTER, { volume: 0.6 });
    if (best.a === WURM) best.w = Math.max(6, best.w);
    else if (best.a === SF) { best.m = FLATTERT; best.t = 0; best.ty = best.y - 8; }
    else wegfliegen(best);
    return true;
  }

  // Wirte im Ort (1 Hz, darf Listen anlegen)
  function wirteIn(S, loc) {
    const out = [];
    for (const o of S.objects) {
      if (o.held || locOf(o) !== loc || !istWirt(o) || !draussen(o)) continue;
      const r = rect(o);
      out.push({ id: o.id, o, x: r.x, y: r.y, w: r.w, h: r.h, cx: r.cx, top: r.y + (o.type === FLIEDER ? 3 : 1) });
    }
    return out;
  }
  function wirtVon(list, id) {
    for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function landeAuf(r, w) {
    r.h = w.id;
    r.ci = -1;
    r.cw = Math.max(1, Math.floor(w.w / 2) - 3);
    r.tx = Math.round(w.cx);
    r.ty = w.top;
    r.m = FLIEGT;
    r.t = 0;
  }
  function neu(K, art, x, y) {
    const r = freierPlatz(K);
    if (!r) return null;
    r.a = art;
    r.x = x;
    r.y = y;
    r.s = U.random();
    r.t = 0;
    r.w = 0;
    r.ci = -1;
    r.h = '';
    return r;
  }
  function belegt(K, art, id) {
    let n = 0;
    for (let i = 0; i < K.b.length; i++) if (K.b[i].a === art && K.b[i].h === id && K.b[i].m !== WEG) n++;
    return n;
  }

  // Vorrat an die Lage anpassen (tickSlow, 1 Hz): wer kommt, wer geht, wer fliegt weiter
  function verwalten(S) {
    const K = vorrat(S);
    const loc = S._viewLoc || PS.Loc.home;
    if (K.loc !== loc) { leeren(K); K.loc = loc; K.blick = null; }
    const d = daten(S);
    if (PS.Env.weather(S) === 'regen') d.nass = NASS;
    else if (d.nass > 0) d.nass = Math.max(0, d.nass - 1);
    if (!tiereAn() || winter(S)) { for (let i = 0; i < K.b.length; i++) wegfliegen(K.b[i]); return K; }
    const tag = !nacht(S), nass = regen(S), herbst = PS.Cal.season(S) === 'herbst';
    K.ruhe = !tag || nass;
    const wirte = wirteIn(S, loc);
    let hotel = null, flieder = 0, wiesen = 0;
    for (let i = 0; i < wirte.length; i++) { const t = wirte[i].o.type; if (t === FLIEDER) flieder++; else if (t === WIESE) wiesen++; }
    for (const o of S.objects) if (o.type === HOTEL && !o.held && locOf(o) === loc && draussen(o)) hotel = o;
    // Figuren draußen (für Schmetterlinge)
    const leute = [];
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i];
      if (locOf(c) !== loc || c.mode === 'travel' || !draussenC(c)) continue;
      leute.push(i);
    }

    // Wirt weg, getragen oder verschoben: Käfer fliegen weiter, Anker folgt
    for (let i = 0; i < K.b.length; i++) {
      const r = K.b[i];
      if (!r.a || r.m === WEG || r.ci >= 0 || r.a === WURM) continue;
      const w = wirtVon(wirte, r.h);
      if (!w) { if (r.a === SF && r.h === '') continue; wegfliegen(r); continue; }
      if (r.m === SITZT && r.a === MK && Math.abs(w.cx - r.tx) > w.w / 2) { r.tx = Math.round(w.cx); r.cw = Math.max(1, Math.floor(w.w / 2) - 3); }
      r.ty = r.a === SF ? w.top - 6 : w.top;
    }

    // Wie viele sollen da sein?
    let wantMK = Math.min(tune.mk, wirte.length + (wiesen ? 1 : 0));
    if (herbst) wantMK = Math.ceil(wantMK / 2);
    let wantBI = tag && !nass && wirte.length ? (hotel || wiesen || flieder ? tune.bienen : 1) : 0;
    if (herbst) wantBI = Math.min(1, wantBI);
    let wantSF = 0;
    if (tag && !nass && !herbst) wantSF = Math.min(tune.falter, flieder * 2 + Math.min(2, leute.length) + (wirte.length ? 1 : 0));
    const wantW = d.nass > 0 && wirte.length ? Math.min(MAX_WURM, wirte.length) : 0;

    // zu viele: freundlich wegfliegen lassen
    abbauen(K, MK, wantMK);
    abbauen(K, BI, wantBI, hotel);
    abbauen(K, SF, wantSF);

    let neue = 0;
    // Marienkäfer: auf eine Blume ohne Käfer (Wiese darf zwei)
    if (wirte.length && anzahl(K, MK) < wantMK && neue < 2) {
      const start = U.randi(0, wirte.length - 1);
      for (let k = 0; k < wirte.length; k++) {
        const w = wirte[(start + k) % wirte.length];
        if (belegt(K, MK, w.id) >= (w.o.type === WIESE ? 2 : 1)) continue;
        const r = neu(K, MK, w.cx + U.rand(-50, 50), w.top - U.rand(40, 70));
        if (r) { landeAuf(r, w); neue++; }
        break;
      }
    }
    // Biene: aus dem Hotel oder vom Rand, landet auf einer Blüte; nach dem Sitzen fliegt sie weiter
    if (wirte.length && anzahl(K, BI) < wantBI && neue < 2) {
      let w = U.pick(wirte), x = w.cx + U.rand(-80, 80), y = w.top - U.rand(50, 70);
      if (hotel) { const hr = rect(hotel); x = hr.cx; y = hr.y + 9; w = nahWirt(wirte, { h: '', x }) || w; }
      const r = neu(K, BI, x, y);
      if (r) { landeAuf(r, w); r.cw = 0; neue++; }
    }
    for (let i = 0; i < K.b.length; i++) {
      const r = K.b[i];
      if (r.a === BI && r.m === SITZT && r.w <= 0) {
        const w = nahWirt(wirte, r);
        if (w) { landeAuf(r, w); r.cw = 0; } else r.w = U.rand(2, 4);
      }
    }
    // Schmetterlinge: begleiten Figuren draußen, sonst am Flieder oder an Blumen
    if (anzahl(K, SF) < wantSF && neue < 2) {
      let ci = -1;
      for (let k = 0; k < leute.length; k++) if (!folgt(K, S.chars[leute[k]].id)) { ci = leute[k]; break; }
      const ziel = ci < 0 ? faltWirt(wirte) : null;
      if (ci >= 0 || ziel) {
        const ref = ci >= 0 ? S.chars[ci] : null;
        const bx = ref ? ref.x : ziel.cx, by = ref ? ref.y - 30 : ziel.top;
        const r = neu(K, SF, bx + (U.chance(0.5) ? -1 : 1) * U.rand(60, 100), by - U.rand(20, 50));
        if (r) {
          r.m = FLIEGT;
          if (ref) { r.ci = ci; r.h = ref.id; r.tx = ref.x; r.ty = ref.y - kopfHoehe(ref) - 6; } else { r.h = ziel.id; r.tx = ziel.cx; r.ty = ziel.top - 6; }
          neue++;
        }
      }
    }
    // Falter auf dem Kopf: kurz sitzen, dann weiter flattern; manchmal landen
    for (let i = 0; i < K.b.length; i++) {
      const r = K.b[i];
      if (r.a !== SF || r.ci < 0) continue;
      if (r.m === SITZT && r.w <= 0) { r.m = FLATTERT; r.t = 0; } else if (r.m === FLATTERT && r.t > 4 && U.chance(0.12)) {
        r.m = SITZT;
        r.w = 3;
        const c = S.chars[r.ci];
        if (c) PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID });
      }
    }
    // Regenwürmer nach dem Regen am Fuß der Pflanzen
    if (anzahl(K, WURM) < wantW) {
      const w = U.pick(wirte);
      const fy = PS.Loc.of(w.o).floorY(w.o.level);
      const r = neu(K, WURM, Math.round(w.x + U.rand(-4, w.w + 4)), fy);
      if (r) { r.m = BODEN; r.w = U.rand(12, 30); r.h = w.id; }
    }
    return K;
  }
  // eine andere Blüte in der Nähe (≤ 140 px), damit niemand quer durchs Haus fliegt
  function nahWirt(list, r) {
    let n = 0;
    for (let i = 0; i < list.length; i++) if (list[i].id !== r.h && Math.abs(list[i].cx - r.x) <= 140) n++;
    if (!n) return null;
    let k = U.randi(0, n - 1);
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === r.h || Math.abs(list[i].cx - r.x) > 140) continue;
      if (k-- === 0) return list[i];
    }
    return null;
  }
  function folgt(K, id) {
    for (let i = 0; i < K.b.length; i++) if (K.b[i].a === SF && K.b[i].ci >= 0 && K.b[i].h === id) return true;
    return false;
  }
  function faltWirt(wirte) {
    for (let i = 0; i < wirte.length; i++) if (wirte[i].o.type === FLIEDER) return wirte[i];
    return wirte.length ? U.pick(wirte) : null;
  }
  function abbauen(K, art, want, hotel) {
    let n = anzahl(K, art);
    for (let i = K.b.length - 1; i >= 0 && n > want; i--) {
      const r = K.b[i];
      if (r.a !== art || r.m === WEG) continue;
      wegfliegen(r);
      if (hotel && art === BI) { const hr = PS.Loc.of(hotel).objRect(hotel); r.tx = hr.x + 8; r.ty = hr.y + 9; }   // Biene fliegt heim ins Hotel
      n--;
    }
  }
  /** Regenwurm am Fuß eines Objekts herausschauen lassen (Gießen, Wiese) */
  function wurmBei(S, o, dauer) {
    if (!o || !tiereAn() || winter(S)) return false;
    const K = vorrat(S);
    if (K.loc !== locOf(o) || anzahl(K, WURM) >= MAX_WURM) return false;
    const r = rect(o);
    const w = neu(K, WURM, Math.round(r.x + U.rand(0, r.w)), PS.Loc.of(o).floorY(o.level));
    if (!w) return false;
    w.m = BODEN;
    w.w = dauer || 15;
    w.h = o.id;
    sfx(S, locOf(o), SND_WURM, { pitch: U.rand(0.95, 1.1) });
    return true;
  }

  // --- Insektenhotel: Gäste ziehen ein (Tag für Tag; das erste Antippen bringt sofort einen)
  function einziehen(S, o) {
    if (!o || o.type !== HOTEL || winter(S)) return false;
    const s = o.state;
    if (num(s.gaeste) >= MAX_GAESTE) return false;
    s.gaeste = int(s.gaeste, MAX_GAESTE) + 1;
    daten(S).eingezogen++;
    const r = rect(o);
    puff(S, locOf(o), 'sparkle', r.cx, r.y + 9, 6, { spread: 7 });
    sfx(S, locOf(o), SND_HOTEL);
    PS.emit(ID + ':eingezogen', { S, o, gaeste: s.gaeste });
    return true;
  }

  // --- Genau hinsehen: welches Tierchen sieht die Figur? (Becherlupe, Hocken an einem Ding)
  function blickArt(S, c, o) {
    let a = -1;
    if (o) {
      const s = o.state || {};
      if (o.type === SCHNECKE) a = A_SN;
      else if (o.type === HUEGEL) a = A_AM;
      else if (o.type === FLIEDER) a = A_SF;
      else if (o.type === LUPE) a = BECHER[(num(s.v) | 0) % BECHER.length];
      else if (o.type === HOTEL) a = num(s.gaeste) > 0 ? HOTELGAST[(Math.floor(S.time / 4) + hashId(o.id)) % Math.max(1, num(s.gaeste) | 0)] : A_MK;
      else if (o.type === WIESE) a = num(s.wurm) > 0 || daten(S).nass > 0 ? A_RW : U.chance(0.3) ? A_BI : A_MK;
      else if (istWirt(o)) a = A_MK;
    }
    if (a < 0) {                                         // Lupe in der Hand: was krabbelt in der Nähe?
      const K = S._krabbel;
      let best = 60;
      if (K && K.loc === locOf(c)) {
        for (let i = 0; i < K.b.length; i++) {
          const r = K.b[i];
          if (!r.a || r.m === WEG) continue;
          const dd = Math.abs(r.x - c.x) + Math.abs(r.y - c.y) * 0.3;
          if (dd < best) { best = dd; a = r.a === MK ? A_MK : r.a === BI ? A_BI : r.a === SF ? A_SF : A_RW; }
        }
      }
      if (a < 0) {
        for (const x of S.objects) {
          if (x.held || locOf(x) !== locOf(c) || x.level !== c.level || Math.abs(x.x - c.x) > 50) continue;
          if (x.type === SCHNECKE) { a = A_SN; break; }
          if (x.type === HUEGEL) a = A_AM;
        }
      }
      if (a < 0) a = daten(S).nass > 0 ? A_RW : A_AM;
    }
    if (a === A_MK && PS.Skills.level(S, c, 'lernen') >= 3 && U.chance(0.25)) a = A_RK;
    return a;
  }
  /** Wie oft wurde diese Art schon entdeckt? */
  const gesehen = (S, art) => num(daten(S).gesehen[art]);

  // Entdecken: beim ersten Mal Funkeln, Sticker (album) und „inspiriert“
  function entdeckt(S, c, a) {
    const art = ARTEN[a];
    if (!art) return;
    const d = daten(S);
    const erstes = !d.gesehen[art];
    d.gesehen[art] = Math.min(1e6, num(d.gesehen[art]) + 1);
    PS.Feelings.cause(S, c, 'inspiriert', { staerke: erstes ? 2 : 1, quelle: ID });
    if (!erstes) return;
    PS.emit(ID + ':entdeckt', { S, c, art });
    puff(S, locOf(c), 'sparkle', c.x, c.y - kopfHoehe(c) - 10, 8, { spread: 9 });
    sfx(S, locOf(c), 'sparkle');
    const al = PS.Packs.api('album');
    if (al && typeof al.gefunden === 'function') al.gefunden(S, ID + ':' + art, { c });
  }
  // fx der Guck-Posen: Blase aktualisieren, beim Wechsel entdecken
  function blick(S, c, o) {
    if (!c) return;
    const a = blickArt(S, c, o);
    const neuerBlick = c._kblick !== a || !(S.time - num(c._kblickT) < 3);
    c._kblick = a;
    c._kblickT = S.time;
    if (neuerBlick) entdeckt(S, c, a);
  }

  // --- Zeichnen: Großansicht 16×10 (Blase, Sticker); g = grau (Sticker noch nicht gefunden)
  // Bild: krabbeltiere:gross.<art>[.grau], Biene/Falter mit Flügelschlag, Falter wechselt die Farbe, Wurm schlängelt
  function grossName(a, t, g) {
    const art = ARTEN[a];
    if (g) return ID + ':gross.' + art + '.grau';
    const flap = Math.floor(t * 3) % 2;
    if (a === A_BI) return ID + ':gross.biene.' + flap;
    if (a === A_SF) return ID + ':gross.schmetterling.' + FARBE[Math.floor(t * 0.5) % 4] + '.' + flap;
    if (a === A_RW) return ID + ':gross.regenwurm.' + (Math.floor(t * 2) % 2);
    return ID + ':gross.' + art;
  }
  function gross(A, a, x, y, t, g) {
    if (ARTEN[a] && bild(A, grossName(a, t, g), x, y + 10)) return;
    const R = A.R, P = A.P;
    const ink = g ? GRAU_D : INK, w = WEISS;
    const flap = Math.floor(t * 3) % 2;
    switch (a) {
      case A_MK:
      case A_RK: {
        const b = g ? GRAU : a === A_RK ? ROSEN : ROT, bh = g ? WEISS : a === A_RK ? ROSEN_H : ROT_H;
        R(x + 5, y + 8, 1, 2, ink); R(x + 8, y + 8, 1, 2, ink); R(x + 11, y + 8, 1, 2, ink);
        R(x + 5, y, 7, 1, ink); R(x + 3, y + 1, 11, 1, ink); R(x + 2, y + 2, 13, 6, ink);
        R(x + 5, y + 1, 7, 1, b); R(x + 3, y + 2, 11, 5, b);
        if (a === A_MK) { R(x + 5, y + 3, 2, 2, ink); R(x + 9, y + 2, 2, 2, ink); R(x + 11, y + 5, 2, 1, ink); R(x + 7, y + 5, 1, 1, ink); } else R(x + 8, y + 2, 1, 5, ink);
        R(x + 6, y + 1, 2, 1, bh); P(x + 4, y + 2, bh);
        R(x + 13, y + 4, 3, 3, ink); P(x + 14, y + 4, w); P(x + 15, y + 6, g ? GRAU : C.cheek);
        R(x + 15, y + 2, 1, 2, ink);
        break;
      }
      case A_BI: {
        const b = g ? GRAU : GELB;
        R(x + 5, y + flap, 3, 3, g ? WEISS : FLUEGEL); R(x + 8, y + 1 + flap, 3, 2, g ? WEISS : FLUEGEL);
        R(x + 3, y + 3, 10, 6, ink); R(x + 4, y + 4, 8, 4, b);
        R(x + 6, y + 4, 1, 4, ink); R(x + 9, y + 4, 1, 4, ink); P(x + 4, y + 4, g ? WEISS : GELB_H);
        R(x + 12, y + 3, 4, 5, ink); P(x + 13, y + 4, w); P(x + 14, y + 6, g ? GRAU : C.cheek);
        P(x + 14, y + 2, ink); P(x + 15, y + 1, ink);
        P(x + 6, y + 9, ink); P(x + 9, y + 9, ink);
        break;
      }
      case A_SF: {
        const k = Math.floor(t * 0.5) % 4, f = g ? GRAU : FALTER[k], fd = g ? GRAU_D : FALTER_D[k], o = flap ? 1 : 0;
        R(x + 1 + o, y, 6 - o, 6, ink); R(x + 9, y, 6 - o, 6, ink); R(x + 2, y + 6, 4, 3, ink); R(x + 10, y + 6, 4, 3, ink);
        R(x + 2 + o, y + 1, 4 - o, 4, f); R(x + 10, y + 1, 4 - o, 4, f); R(x + 3, y + 6, 2, 2, fd); R(x + 11, y + 6, 2, 2, fd);
        P(x + 3 + o, y + 2, w); P(x + 12 - o, y + 2, w);
        R(x + 7, y + 1, 2, 8, ink); P(x + 6, y, ink); P(x + 9, y, ink);
        break;
      }
      case A_SN: {
        const hs = g ? GRAU : HAUT, sc = g ? GRAU : SCHALE;
        R(x + 1, y + 6, 15, 4, ink); R(x + 2, y + 7, 13, 2, hs);
        R(x + 12, y + 3, 3, 4, ink); R(x + 13, y + 4, 1, 3, hs);
        R(x + 13, y + 1, 1, 2, g ? GRAU_D : HAUT_D); R(x + 15, y + 1, 1, 3, g ? GRAU_D : HAUT_D); P(x + 13, y, ink); P(x + 15, y, ink);
        R(x + 3, y + 1, 9, 7, ink); R(x + 4, y + 2, 7, 5, sc);
        R(x + 6, y + 3, 3, 3, g ? GRAU_D : SCHALE_D); P(x + 7, y + 4, g ? WEISS : SCHALE_H); R(x + 5, y + 2, 2, 1, g ? WEISS : SCHALE_H);
        P(x + 14, y + 5, g ? GRAU : C.cheek);
        break;
      }
      case A_AM: {
        const b = g ? GRAU : AMEISE_H;
        R(x + 1, y + 3, 5, 4, ink); R(x + 2, y + 4, 3, 2, b);
        R(x + 6, y + 4, 4, 2, ink); R(x + 10, y + 2, 4, 4, ink); R(x + 11, y + 3, 2, 2, b); P(x + 12, y + 3, w);
        R(x + 4, y + 7, 1, 2, ink); R(x + 7, y + 6, 1, 3, ink); R(x + 9, y + 6, 1, 3, ink);
        R(x + 13, y, 1, 2, ink); P(x + 14, y, ink);
        R(x + 14, y + 4, 2, 2, g ? WEISS : KRUEMEL);
        break;
      }
      case A_RW: {
        const b = g ? GRAU : WURMF, s = Math.floor(t * 2) % 2;
        R(x, y + 8, 16, 2, g ? GRAU_D : ERDE); R(x + 2, y + 8, 3, 1, g ? GRAU : ERDE_D);
        R(x + 1, y + 5 + s, 4, 2, b); R(x + 4, y + 4 - s + 1, 4, 2, b); R(x + 7, y + 5 + s, 4, 2, b); R(x + 10, y + 3, 4, 3, b);
        R(x + 5, y + 4 - s + 1, 1, 2, g ? GRAU_D : WURM_D); P(x + 11, y + 3, g ? WEISS : WURM_H);
        P(x + 12, y + 4, ink); P(x + 11, y + 5, g ? GRAU : C.cheek);
        break;
      }
      default:
        break;
    }
  }

  // Ein freies Tierchen als Bild (gleiche Bewegung wie die Rechtecke unten); false = Bild fehlt oder lädt noch
  function tierBild(A, r, x, y, t, flap) {
    if (r.a === MK) {
      const fl = r.m !== SITZT;
      const yy = fl ? y + Math.round(Math.sin(t * 5 + r.s * 6)) : y;
      return A.spr(fl ? T_MK + '.fliegt.' + flap : T_MK + '.sitzt', x, yy, Math.cos(r.t * 0.6 + r.s * 6) < 0);
    }
    if (r.a === BI) {
      const sitzt = r.m === SITZT;
      const yy = sitzt ? y : y + Math.round(Math.sin(t * 4 + r.s * 6) * 1.5);
      return A.spr(sitzt ? T_BI + '.sitzt' : T_BI + '.fliegt.' + flap, x, yy, r.tx < r.x);
    }
    if (r.a === SF) {
      const f = T_SF + '.' + FARBE[Math.floor(r.s * 4) % 4];
      return A.spr(r.m === SITZT ? f + '.sitzt' : f + '.fliegt.' + (flap ? 0 : 1), x, y);   // .0 offen, .1 zu
    }
    if (r.a === WURM) {
      const hh = 1 + Math.floor((Math.sin(t * 1.4 + r.s * 6) + 1) * 1.6);   // 1..4
      return A.spr(T_WURM + (Math.min(4, hh) - 1), x, y);
    }
    return false;
  }

  // Kleine Tierchen im Garten (zwei Render-Hooks): je Tierchen ein Bild tier.krabbeltiere:<art>.<zustand>[.<n>]
  // (Pivot = Platz des Tierchens, schaut nach rechts, links gespiegelt), ohne Bild ≤ 6 Rechtecke. Wer sitzt oder im
  // Boden steckt, liegt hinter den Figuren (vorn = false), wer fliegt oder einer Figur folgt, davor.
  function zeichneTierchen(A, S, view, vorn) {
    const K = S._krabbel;
    if (!K || K.loc !== ((view && view.loc) || PS.Loc.home)) return;
    const R = A.R, P = A.P, t = S.time, hd = artDa() && typeof A.spr === 'function';
    for (let i = 0; i < K.b.length; i++) {
      const r = K.b[i];
      if (!r.a || (r.ci >= 0 || (r.m !== SITZT && r.m !== BODEN)) !== vorn) continue;
      const x = Math.round(r.x), y = Math.round(r.y);
      const flap = Math.floor(t * 6 + r.s * 5) % 2;
      if (hd && tierBild(A, r, x, y, t, flap)) continue;
      if (r.a === MK) {
        const fl = r.m !== SITZT;
        const yy = fl ? y + Math.round(Math.sin(t * 5 + r.s * 6)) : y;
        const dir = Math.cos(r.t * 0.6 + r.s * 6) >= 0 ? 1 : -1;
        R(x - 1, yy - 2, 3, 2, ROT);
        P(x - (dir > 0 ? 1 : -1), yy - 1, INK);
        P(x + 2 * dir, yy - 1, INK);
        if (fl) { P(x - 1, yy - 3 - flap, FLUEGEL); P(x + 1, yy - 3 - flap, FLUEGEL); }
      } else if (r.a === BI) {
        const yy = r.m === SITZT ? y : y + Math.round(Math.sin(t * 4 + r.s * 6) * 1.5);
        const dir = r.tx >= r.x ? 1 : -1;
        R(x - 2, yy - 3, 4, 2, GELB);
        P(x, yy - 3, INK); P(x - dir, yy - 2, INK);
        P(x + (dir > 0 ? 2 : -3), yy - 3, INK);
        R(x - 1, yy - 5 + flap, 2, 2, FLUEGEL);
      } else if (r.a === SF) {
        const k = Math.floor(r.s * 4) % 4;
        if (flap && r.m !== SITZT) {
          R(x - 3, y - 4, 3, 3, FALTER[k]); R(x + 1, y - 4, 3, 3, FALTER[k]);
          P(x - 2, y - 3, FALTER_H[k]); P(x + 2, y - 3, FALTER_H[k]);
        } else {
          R(x - 1, y - 6, 3, 3, FALTER[k]); P(x, y - 5, FALTER_H[k]);
        }
        R(x, y - 4, 1, 3, INK);
      } else if (r.a === WURM) {
        const hh = 1 + Math.floor((Math.sin(t * 1.4 + r.s * 6) + 1) * 1.6);
        R(x - 1, y - 1, 3, 1, ERDE_D);
        R(x, y - hh - 1, 1, hh, WURMF);
        P(x, y - hh - 1, WURM_H);
        if (hh >= 3) P(x + 1, y - hh, INK);
      }
    }
  }

  // Große Ansicht in einer Blase über Figuren, die genau hinsehen (Render-Hook)
  function zeichneBlasen(A, S, view) {
    const loc = (view && view.loc) || PS.Loc.home;
    const R = A.R, P = A.P;
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i];
      if (locOf(c) !== loc || typeof c._kblick !== 'number' || !(S.time - num(c._kblickT) < 2.2)) continue;
      const p = PS.Sim.poseName(c);
      if (p !== P_GUCKEN && p !== P_LUPE) continue;
      const bx = Math.round(c.x) - 2, by = Math.round(c.y) - kopfHoehe(c) - 22;
      if (bild(A, N_BLICK, bx, by)) { gross(A, c._kblick, bx + 2, by + 2, S.time, false); continue; }   // Blase, Pivot (bx, by)
      R(bx - 1, by - 1, 22, 16, INK);
      R(bx, by, 20, 14, WEISS);
      R(bx + 1, by + 13, 18, 1, C.greyLight);
      P(bx + 1, by + 15, INK); P(bx + 1, by + 14, WEISS); P(bx, by + 17, INK);
      gross(A, c._kblick, bx + 2, by + 2, S.time, false);
    }
    const K = S._krabbel, b = K && K.loc === loc && K.blick;
    if (b && b.rest > 0) {
      const links = (view && view.camX) || 0, breite = (view && view.viewW) || 352;
      const bx = Math.round(U.clamp(b.x - 10, links + 2, links + breite - 22)), by = Math.max(5, Math.round(b.y - 25));
      if (!bild(A, N_BLICK, bx, by)) {
        R(bx - 1, by - 1, 22, 16, INK); R(bx, by, 20, 14, WEISS);
        P(bx + 1, by + 15, INK); P(bx + 1, by + 14, WEISS);
      }
      gross(A, b.art, bx + 2, by + 2, S.time, false);
    }
  }

  // --- Objekte zeichnen
  function hotelDraw(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    R(x + 7, y + 14, 2, 12, HOLZ_D); R(x + 5, y + 25, 6, 1, HOLZ_D);
    R(x + 5, y, 6, 1, INK); R(x + 3, y + 1, 10, 1, INK); R(x + 1, y + 2, 14, 1, INK); R(x, y + 3, 16, 2, INK);
    R(x + 5, y + 1, 6, 1, C.roofLight); R(x + 3, y + 2, 10, 1, C.roof); R(x + 1, y + 3, 14, 1, C.roofDark);
    const kalt = winter(S);
    if (kalt) { R(x + 4, y, 8, 1, SCHNEE); R(x + 1, y + 2, 4, 1, SCHNEE); R(x + 11, y + 2, 4, 1, SCHNEE); }
    A.box(x + 1, y + 5, 14, 10, HOLZ);
    R(x + 2, y + 6, 12, 1, HOLZ_H);
    // Fächer: Bambus | Zapfen | Bohrloch-Holz / Stroh | Bambus | Bohrloch-Holz
    const f0 = x + 2, f1 = x + 6, f2 = x + 10, r0 = y + 7, r1 = y + 11;
    R(f0, r0, 4, 4, HOLZ_D); P(f0 + 1, r0 + 1, INK); P(f0 + 2, r0 + 2, INK); P(f0 + 1, r0 + 3, HOLZ_H);
    R(f1, r0, 4, 4, ZAPFEN); P(f1 + 1, r0, HOLZ_H); P(f1 + 2, r0 + 2, HOLZ_H); P(f1 + 1, r0 + 3, HOLZ_D);
    R(f2, r0, 4, 4, HOLZ_H); P(f2 + 1, r0 + 1, ERDE_D); P(f2 + 2, r0 + 3, ERDE_D);
    R(f0, r1, 4, 3, STROH); R(f0, r1 + 1, 4, 1, STROH_D);
    R(f1, r1, 4, 3, HOLZ_D); P(f1 + 1, r1 + 1, INK); P(f1 + 3, r1 + 1, INK);
    R(f2, r1, 4, 3, HOLZ_H); P(f2 + 2, r1 + 1, ERDE_D);
    // Gäste schauen heraus (beim Antippen weiter vor); im Winter schlafen sie (nur Äuglein zu)
    const n = Math.min(MAX_GAESTE, num(s.gaeste) | 0), raus = s.open > 0 ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const gx = f0 + (i % 3) * 4 + 1, gy = (i < 3 ? r0 : r1) + 1 - raus * 2;
      const a = HOTELGAST[i];
      if (kalt) { R(gx, gy + 1, 2, 1, INK); continue; }
      const col = a === A_BI ? GELB : a === A_RK ? ROSEN : ROT;
      R(gx, gy, 2, 2, col);
      P(gx + (Math.floor(S.time * 0.7 + i) % 2), gy, INK);
      if (raus && a === A_BI) P(gx, gy - 1, FLUEGEL);
    }
  }

  function wieseDraw(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    const g = A.theme('gras', C.grass), gd = A.theme('grasDunkel', C.grassDark), gh = A.theme('grasHell', C.grassLight);
    R(x, y + 8, w, 2, gd);
    R(x + 1, y + 7, w - 2, 1, g);
    for (let i = 0; i < 6; i++) R(x + 1 + i * 4, y + 5 + (i % 2), 1, 3 - (i % 2), i % 2 ? gh : g);
    const kalt = winter(S);
    for (let i = 0; i < 5; i++) {
      const fx = x + 2 + i * 5, fy = y + BLUETE_Y[i];
      const sw = s.wiggle > 0 ? Math.round(Math.sin(S.time * 20 + i) * Math.min(1, s.wiggle)) : 0;
      R(fx + 1, fy + 3, 1, y + 7 - fy - 3, gd);
      if (kalt) { P(fx + 1 + sw, fy + 2, gh); continue; }    // im Winter nur grüne Knospen
      const b = BLUETE[i];
      P(fx + sw, fy + 1, b); P(fx + 2 + sw, fy + 1, b); P(fx + 1 + sw, fy, b); P(fx + 1 + sw, fy + 2, b);
      P(fx + 1 + sw, fy + 1, BLUETE_M[i]);
    }
    if (s.wurm > 0) {                                      // Regenwurm schaut heraus
      const hh = 1 + Math.floor((Math.sin(S.time * 2) + 1) * 1.2);
      R(x + 11, y + 8 - hh, 1, hh, WURMF); P(x + 11, y + 8 - hh, WURM_H);
      if (hh >= 2) P(x + 12, y + 9 - hh, INK);
    }
  }

  function fliederDraw(x, y, w, h, s, S, o) {
    const A = PS.Art, R = A.R, P = A.P;
    const l = A.theme('laub', C.green), ld = A.theme('laubDunkel', C.grassDark), lh = A.theme('laubHell', C.grassLight);
    const sw = s.wiggle > 0 ? Math.round(Math.sin(S.time * 18) * Math.min(1, s.wiggle) * 1.5) : Math.round(Math.sin(S.time * 0.8) * 0.6);
    R(x + 8, y + 15, 2, 7, HOLZ_D);
    R(x + 2 + sw, y + 7, 14, 9, ld);
    R(x + sw, y + 10, 18, 5, ld);
    R(x + 3 + sw, y + 8, 11, 6, l);
    R(x + 4 + sw, y + 8, 4, 2, lh);
    if (winter(S)) { R(x + 3 + sw, y + 7, 12, 1, SCHNEE); return; }
    const herbst = PS.Cal.season(S) === 'herbst';
    for (let i = 0; i < 4; i++) {
      if (herbst && i % 2) continue;
      const px = x + RISPE_X[i] + sw, py = y + RISPE_Y[i];
      R(px, py + 2, 3, 4, LILA); R(px + 1, py, 1, 2, LILA); P(px, py + 2, LILA_H); P(px + 2, py + 5, LILA_D);
    }
    // ein Falter ruht auf einer Rispe (tagsüber, Frühling und Sommer)
    if (!herbst && !nacht(S)) {
      const k = hashId(o && o.id) % 4, f = Math.floor(S.time * 1.5) % 2;
      if (f) { R(x + 5 + sw, y - 1, 2, 2, FALTER[k]); R(x + 8 + sw, y - 1, 2, 2, FALTER[k]); } else R(x + 6 + sw, y - 2, 3, 3, FALTER[k]);
      P(x + 7 + sw, y, INK);
    }
  }

  function huegelDraw(x, y, w, h, s, S, o) {
    huegelBild(PS.Art, x, y + 3, s, S.time, !winter(S) && !nacht(S) && !regen(S), winter(S),
      Math.round(U.clamp(num(s.ziel) || (hashId(o && o.id) % 2 ? 26 : -26), -44, 44)));
  }
  // Hügel (16×7 ab y) mit Kiefernzweig und Ameisenstraße zum Ziel (dx); Katalogbild mit kurzer Straße
  function huegelBild(A, x, y, s, time, aktiv, kalt, ziel) {
    const R = A.R, P = A.P, by = y + 7;
    const hx = x + 8, len = Math.max(6, Math.abs(ziel)), dir = ziel >= 0 ? 1 : -1;
    if (s.kruemel > 0 || aktiv) { P(hx + ziel, by - 1, KRUEMEL); P(hx + ziel + dir, by - 1, KRUEMEL); }
    if (aktiv) {
      const schnell = s.wiggle > 0 ? 3 : 1;
      for (let i = 0; i < tune.ameisen; i++) {
        let p = (time * 0.09 * schnell + i / tune.ameisen) % 1;
        const hin = p < 0.5;
        p = hin ? p * 2 : (1 - p) * 2;
        const ax = Math.round(hx + dir * p * len), ay = by - 1;
        R(ax - 1, ay, 2, 1, AMEISE);
        P(ax + (hin ? dir : -dir), ay, INK);
        if (!hin) P(ax, ay - 1, KRUEMEL);
      }
    }
    // Hügel mit Kiefernzweig
    R(x + 10, y - 3, 1, 4, HOLZ_D); P(x + 9, y - 2, C.grassDark); P(x + 11, y - 1, C.grassDark);
    R(x + 5, y + 1, 6, 1, ERDE_D);
    R(x + 3, y + 2, 10, 1, ERDE);
    R(x + 1, y + 3, 14, 2, ERDE);
    R(x, y + 5, 16, 2, ERDE_D);
    R(x + 4, y + 2, 3, 1, ERDE_H);
    P(x + 6, y + 3, NADEL); P(x + 10, y + 2, NADEL); P(x + 3, y + 4, NADEL); P(x + 12, y + 4, NADEL); P(x + 8, y + 1, NADEL);
    R(x + 7, y + 4, 2, 2, ERDE_D); P(x + 7, y + 4, INK);
    if (kalt) R(x + 4, y + 1, 8, 1, SCHNEE);
  }
  // Katalogbild: Hügel mit kurzer Ameisenstraße (Bild 24×12, unten links an der Unterkante der alten Fassung)
  function huegelThumb(x, y) {
    if (bild(PS.Art, HUEGEL + '.vorschau', x + 12, y + 13)) return;
    huegelBild(PS.Art, x + 12, y + 6, { ziel: 12, kruemel: 1, wiggle: 0 }, 1.5, true, false, 12);
  }

  // x-Position eines Teils der Schnecke, gespiegelt über Koordinaten (Blickrichtung d)
  function sx(x, w, d, dx, ww) { return d > 0 ? x + dx : x + w - dx - ww; }
  // Rückfall ohne Bild (das HD-Bild samt Spiegeln zeichnet drawObject über sprite/spriteOpts)
  function schneckeDraw(x, y, w, h, s, S) {
    const A = PS.Art, R = A.R, P = A.P;
    const d = s.dir < 0 ? -1 : 1;
    y += 2; h -= 2;                                       // Fühler ragen oben in die 10 px
    // Glitzerspur hinter der Schnecke (höchstens 24 px, verblasst, indem sie kürzer wird)
    if (s.spur >= 0 && Math.abs(s.spur - x) >= 1) {
      const len = Math.min(24, Math.round(Math.abs(s.spur - x)));
      const x0 = d > 0 ? x + 1 - len : x + w - 1;
      R(x0, y + h - 1, len, 1, SCHLEIM);
      for (let i = Math.floor(S.time * 1.5) % 5; i < len; i += 5) P(x0 + i, y + h - 1, WEISS);
    }
    const versteckt = s.open > 0 || winter(S);
    if (!versteckt) {
      // Körper und Fühler (Fühler wippen langsam)
      R(sx(x, w, d, 0, 12), y + 5, 12, 3, INK); R(sx(x, w, d, 1, 10), y + 6, 10, 1, HAUT);
      R(sx(x, w, d, 9, 3), y + 3, 3, 3, INK); R(sx(x, w, d, 10, 1), y + 4, 1, 2, HAUT);
      const wip = Math.floor(S.time * 1.2) % 2;
      R(sx(x, w, d, 10, 1), y + 1 + wip, 1, 2, HAUT_D); R(sx(x, w, d, 11, 1), y + wip, 1, 3, HAUT_D);
      P(sx(x, w, d, 10, 1), y + wip, INK); P(sx(x, w, d, 11, 1), y - 1 + wip, INK);
      P(sx(x, w, d, 11, 1), y + 5, C.cheek);
    } else {
      R(sx(x, w, d, 1, 9), y + 6, 9, 2, INK); R(sx(x, w, d, 2, 7), y + 6, 7, 1, SCHALE_D);
    }
    // Haus obenauf
    R(sx(x, w, d, 2, 7), y, 7, 6, INK); R(sx(x, w, d, 3, 5), y + 1, 5, 4, SCHALE);
    R(sx(x, w, d, 4, 3), y + 2, 3, 2, SCHALE_D); P(sx(x, w, d, 5, 1), y + 2, SCHALE_H); R(sx(x, w, d, 3, 2), y + 1, 2, 1, SCHALE_H);
    if (winter(S)) R(sx(x, w, d, 3, 4), y, 4, 1, SCHNEE);
  }

  function lupeDraw(x, y, w, h, s, S, o, night) {
    const A = PS.Art, R = A.R, P = A.P;
    R(x + 1, y + 3, 8, 7, INK);
    R(x + 2, y + 4, 6, 5, night ? C.glassNight : GLAS);
    if (night) P(x + 6, y + 5, '#fff6c8');
    R(x, y + 1, 10, 3, INK); R(x + 1, y + 2, 8, 1, DECKEL); P(x + 2, y + 2, C.grassLight);
    R(x + 3, y, 4, 1, DECKEL_D);
    // Tierchen im Becher krabbelt hin und her
    const a = BECHER[(num(s.v) | 0) % BECHER.length], k = Math.floor(S.time * 2) % 3;
    const tx = x + 3 + k, ty = y + 7;
    if (a === A_MK) { R(tx, ty, 2, 1, ROT); P(tx + 2, ty, INK); }
    else if (a === A_RK) { R(tx, ty, 2, 1, ROSEN); P(tx + 2, ty, INK); }
    else if (a === A_AM) { R(tx, ty, 2, 1, AMEISE); P(tx + 2, ty, INK); }
    else if (a === A_SN) { R(x + 3, ty - 1, 2, 2, SCHALE); R(x + 5, ty, 2, 1, HAUT); }
    else { R(tx, ty, 3, 1, WURMF); P(tx + 2, ty, WURM_H); }
    P(x + 2, y + 4, WEISS);                               // Glanz oben links
    if (s.wiggle > 0) P(x + 7, y + 4, WEISS);
  }

  // --- Objekte als HD-Bild (type.sprite, Name je Zustand) und Bewegtes darüber (type.overlay, A.spr/R2)
  // Insektenhotel: Sommer/Winter; Gäste je Fach (Blick wechselt, beim Antippen weiter heraus, im Winter schlafend)
  const hotelBild = (o, S) => (winter(S) ? HOTEL + '.winter' : HOTEL);
  function hotelGaeste(x, y, w, h, s, S) {
    const A = PS.Art, n = Math.min(MAX_GAESTE, num(s.gaeste) | 0);
    const kalt = winter(S), raus = s.open > 0 ? '.raus.' : '.';
    for (let i = 0; i < n; i++) {
      const name = kalt ? HOTEL + '.gast.schlaf' : HOTEL + '.gast.' + ARTEN[HOTELGAST[i]] + raus + (Math.floor(S.time * 0.7 + i) % 2);
      A.spr(name, x + FACH_X[i % 3], y + FACH_Y[i < 3 ? 0 : 1]);   // Pivot (0,4) = Fach oben links
    }
  }
  // Wildblumen: Winter nur Knospen; angetippt wiegen sie (frameTag …wackeln); der Regenwurm schaut bei x+11 heraus
  function wieseBild(o, S) {
    const base = winter(S) ? WIESE + '.winter' : WIESE;
    return o.state.wiggle > 0 ? anim(base + '.wackeln', S.time) : base;
  }
  function wieseWurm(x, y, w, h, s, S) {
    if (!(s.wurm > 0)) return;
    const hh = 1 + Math.floor((Math.sin(S.time * 2) + 1) * 1.2);   // 1..3 wie bisher
    PS.Art.spr(T_WURM + (hh - 1), x + 11, y + 9);
  }
  // Fliederbusch: Wiegen −1/0/+1 (Bilder .links/.rechts), Herbst zwei Rispen, Winter Schnee; ein Falter ruht obenauf
  function fliederSw(s, S) {
    const sw = s.wiggle > 0 ? Math.sin(S.time * 18) * Math.min(1, s.wiggle) * 1.5 : Math.sin(S.time * 0.8) * 0.6;
    const r = Math.round(sw);
    return r < 0 ? -1 : r > 0 ? 1 : 0;
  }
  function fliederBild(o, S) {
    const jz = PS.Cal.season(S), sw = fliederSw(o.state, S);
    return FLIEDER + (jz === 'winter' ? '.winter' : jz === 'herbst' ? '.herbst' : '') + (sw < 0 ? '.links' : sw > 0 ? '.rechts' : '');
  }
  function fliederFalter(x, y, w, h, s, S, o) {
    const jz = PS.Cal.season(S);
    if (jz === 'winter' || jz === 'herbst' || nacht(S)) return;
    const k = hashId(o && o.id) % 4, f = Math.floor(S.time * 1.5) % 2;    // .0 Flügel zu, .1 offen
    PS.Art.spr(FLIEDER + '.falter.' + FARBE[k] + '.' + f, x + 7 + fliederSw(s, S), y + 1);
  }
  // Ameisenhügel: Bild ohne Ameisen; Straße und Krümel aus dem Code (Ziel, Tempo). Die Ameisen laufen hinter dem
  // Hügel hinein: wer seinen Rand berührt, kommt zuerst, dann der Hügel noch einmal darüber (wie früher huegelBild:
  // erst Ameisen, dann Hügel), dann die übrigen. Ganz verdeckt (Bild 8 Sprite-px = Pivot ±2,5 logisch innerhalb der
  // Spalten 1–30, die ab Zeile 14 deckend sind) wird nicht gezeichnet.
  const huegelName = (o, S) => (winter(S) ? HUEGEL + '.winter' : HUEGEL);
  const AM_RAND = 2.5, AM_DECKT = 0.5;                   // halbe Ameisenbreite; deckender Hügel ab x + 0,5 bis x + w − 0,5
  function huegelStrasse(x, y, w, h, s, S, o) {
    const A = PS.Art, aktiv = !winter(S) && !nacht(S) && !regen(S);
    const ziel = Math.round(U.clamp(num(s.ziel) || (hashId(o && o.id) % 2 ? 26 : -26), -44, 44));
    const hx = x + 8, ay = y + 9, len = Math.max(6, Math.abs(ziel)), dir = ziel >= 0 ? 1 : -1;
    if (s.kruemel > 0 || aktiv) A.spr('p.' + PT_KRUEMEL, hx + ziel + dir * 0.5, ay);
    if (!aktiv) return;
    const schnell = s.wiggle > 0 ? 3 : 1, n = tune.ameisen;
    for (let vorn = 0; vorn < 2; vorn++) {
      let gemalt = 0;
      for (let i = 0; i < n; i++) {
        let p = (S.time * 0.09 * schnell + i / n) % 1;
        const hin = p < 0.5;
        p = hin ? p * 2 : (1 - p) * 2;
        const ax = Math.round(hx + dir * p * len), a = ax - x;
        if (a - AM_RAND >= AM_DECKT && a + AM_RAND <= w - AM_DECKT) continue;   // ganz im Hügel verdeckt
        if ((a - AM_RAND < w && a + AM_RAND > 0) === !!vorn) continue;      // Runde 0: am Rand, Runde 1: davor
        A.spr(anim(T_AMEISE + (hin ? 'hin' : 'zurueck'), S.time + i * 0.12), ax, ay + 1, (hin ? dir : -dir) < 0);
        gemalt++;
      }
      if (!vorn && gemalt) A.spr(huegelName(o, S), x, y + h);
    }
  }
  // Schnecke: kriecht (Fühler wippen), ins Haus zurückgezogen, Winter; getragen ruht sie
  function schneckeName(o, S) {
    if (winter(S)) return SCHNECKE + '.winter';
    if (o.state.open > 0) return SCHNECKE + '.versteckt';
    return o.held ? SCHNECKE : anim(SCHNECKE + '.kriecht', S.time);
  }
  // Blick nach links: der Kern spiegelt das Bild im eigenen Rechteck (Frames ohne Anker, wie vorher A.spr(…, flip))
  const LINKS = Object.freeze({ flip: true });
  const schneckeLage = (o) => (o.state.dir < 0 ? LINKS : null);
  function schneckeSpur(x, y, w, h, s) { spurBild(PS.Art, x, y, w, h, s, s.dir < 0 ? -1 : 1); }
  // Glitzerspur hinter der Schnecke (höchstens 24 px) aus Kacheln je 5 px, die letzte angeschnitten
  function spurBild(A, x, y, w, h, s, d) {
    if (!(s.spur >= 0) || Math.abs(s.spur - x) < 1) return;
    const len = Math.min(24, Math.round(Math.abs(s.spur - x))), by = y + h;
    for (let i = 0; i < len; i += 5) {
      const n = Math.min(5, len - i), sx = d > 0 ? x - i - n : x + w + i;
      if (n === 5) A.spr(N_SPUR, sx, by);
      else PS.Sprites.part(A.g(), N_SPUR, d > 0 ? 10 - 2 * n : 0, 0, 2 * n, 2, sx, by - 1, n, 1);
    }
  }
  // Becherlupe: Tierchen im Becher (krabbelt, k 0..2), nachts dunkles Glas; angetippt ein zweiter Glanz
  function lupeBild(o, S, night) {
    const L = BECHER.length, art = ARTEN[BECHER[(((num(o.state.v) | 0) % L) + L) % L]];
    return LUPE + (night ? '.nacht.' : '.') + art + (art === 'schnecke' ? '' : '.' + (Math.floor(S.time * 2) % 3));
  }
  function lupeGlanz(x, y, w, h, s) {
    if (s.wiggle > 0) PS.Art.R2(x + 7.5, y + 4, 0.5, 1, WEISS);
  }

  // --- Antippen
  function tapHotel(S, o, r) {
    const loc = locOf(o);
    o.state.open = 1.6;
    if (num(o.state.gaeste) < 1 && !winter(S)) { einziehen(S, o); return; }
    sfx(S, loc, SND_HOTEL, { volume: 0.8 });
    puff(S, loc, 'sparkle', r.cx, r.y + 8, 3, { spread: 6 });
    if (winter(S)) { puff(S, loc, 'zzz', r.cx + 3, r.y + 4, 1, { vx: 6, vy: -10, life: 2 }); return; }
    // eine Biene schaut heraus und summt los
    const K = vorrat(S);
    if (tiereAn() && K.loc === loc && !nacht(S) && anzahl(K, BI) < MAX_BI + 1) {
      const w = wirteIn(S, loc);
      const ziel = nahWirt(w, { h: '', x: r.cx });
      const b = ziel ? neu(K, BI, r.cx, r.y + 9) : null;
      if (b) { landeAuf(b, ziel); b.cw = 0; sfx(S, loc, SND_SUMM); }
    }
  }
  function tapWiese(S, o, r) {
    const loc = locOf(o);
    o.state.wiggle = 1.5;
    const n = aufscheuchen(S, o);
    sfx(S, loc, SND_FLATTER);
    puff(S, loc, PT_KAEFER, r.cx, r.y + 2, n ? 1 : 2, { spread: 8, vy: -26, life: 1.6 });
    puff(S, loc, 'flower', r.cx, r.y, 1, { spread: 6, vy: -16 });
  }
  function tapFlieder(S, o, r) {
    const loc = locOf(o);
    o.state.wiggle = 1.2;
    aufscheuchen(S, o);
    sfx(S, loc, SND_FLATTER, { pitch: 1.2 });
    const K = vorrat(S);
    let n = 0;
    if (tiereAn() && K.loc === loc && draussenZeit(S) && PS.Cal.season(S) !== 'herbst') {
      for (let i = 0; i < 2 && anzahl(K, SF) < tune.falter + 1; i++) {
        const b = neu(K, SF, r.cx + U.rand(-4, 4), r.y + 6);
        if (!b) break;
        b.h = o.id;
        b.tx = r.cx + U.rand(-10, 10);
        b.ty = r.y - 4;
        b.m = FLIEGT;
        n++;
      }
    }
    if (!n) puff(S, loc, 'flower', r.cx, r.y + 4, 2, { spread: 7, vy: -18 });
  }
  function tapHuegel(S, o, r) {
    const loc = locOf(o);
    o.state.wiggle = 2;
    sfx(S, loc, SND_TICK);
    puff(S, loc, PT_KRUEMEL, r.cx, r.y + 2, 3, { spread: 5, vy: -30, g: 160, life: 0.9, floor: r.y + r.h - 1 });
  }
  function tapSchnecke(S, o, r) {
    const loc = locOf(o);
    o.state.open = 2.5;                                  // ins Haus zurück, dann guckt sie wieder heraus
    sfx(S, loc, SND_PLOPP);
    puff(S, loc, PT_GLITZER, r.cx, r.y + 4, 3, { spread: 6, vy: -14, life: 1 });
  }
  function tapLupe(S, o, r) {
    const loc = locOf(o);
    o.state.v = ((num(o.state.v) | 0) + 1) % BECHER.length;   // Durchwechseln: nächstes Tierchen im Becher
    o.state.wiggle = 0.8;
    sfx(S, loc, SND_LUPE);
    puff(S, loc, 'sparkle', r.cx, r.y + 4, 3, { spread: 4 });
  }

  // --- Schnecke kriecht (type.tick, je Tick, ohne Allokation)
  function schneckeTick(S, o, dt) {
    const s = o.state;
    if (o.held || o.fallY != null) { s.spur = -1; s.k = 0; return; }
    if (!(dt > 0)) return;
    if (!(s.spur >= 0)) s.spur = o.x;
    if (s.spur !== o.x) {
      const back = 0.35 * dt;
      s.spur = s.spur < o.x ? Math.min(o.x, s.spur + back) : Math.max(o.x, s.spur - back);
    }
    if (s.open > 0 || winter(S) || !tiereAn()) return;
    if (o.occ) for (let i = 0; i < o.occ.length; i++) if (o.occ[i]) return;   // wer zuschaut, bekommt Ruhe
    const nass = PS.Env.weather(S) === 'regen' || (S.ext && S.ext[ID] && S.ext[ID].nass > 0);
    s.k = num(s.k) + (nass ? 1.8 : 0.9) * tune.schnecke * dt;
    if (s.k < 1) return;
    s.k -= 1;
    const L = PS.Loc.of(o), w = typ(o).w, mv = PS.World.moveObject;
    const nx = o.x + (s.dir < 0 ? -1 : 1);
    let ok = nx >= 0 && nx <= L.width - w && !!L.isOutdoor(s.dir < 0 ? nx : nx + w, L.floorY(o.level) - 2);
    if (ok && typeof mv === 'function') { mv(S, o.id, { loc: o.loc, level: o.level, x: nx }); ok = o.x === nx; }   // K7
    else if (ok) o.x = nx;
    if (!ok) s.dir = s.dir < 0 ? 1 : -1;
  }

  // --- Partikel: Bild p.krabbeltiere:<name>[.<n>] (Pivot = Partikelplatz), ohne Bild ≤ 3 Rechtecke
  const particles = {
    [PT_KAEFER](A, p, x, y) {
      if (bild(A, anim('p.' + PT_KAEFER, p.t + num(p.seed)), p.x, p.y)) return;   // Flügelschlag (frameTag)
      const f = Math.floor((p.t + p.seed) * 6) % 2;
      A.R(x - 1, y, 3, 2, ROT); A.P(x, y, INK); A.P(x - 1 + f * 2, y - 1, FLUEGEL);
    },
    [PT_KRUEMEL](A, p, x, y) { if (!bild(A, 'p.' + PT_KRUEMEL, p.x, p.y)) A.P(x, y, KRUEMEL); },
    [PT_GLITZER](A, p, x, y) {
      if (bild(A, anim('p.' + PT_GLITZER, p.t), p.x, p.y)) return;
      A.P(x, y, WEISS); A.P(x + 1, y + 1, SCHLEIM);
    },
  };

  // --- Töne (Spitzen nach 03 §4.2: Umgebung ≤ 0,15, Klick ≤ 0,25)
  const sounds = {
    [SND_FLATTER](A, c, d, t, p, v) {             // weiches Flattern, ≈ 0,1
      return A.N(c, d, t, { f: 2200 * p, q: 1.2, a: 0.02, h: 0.12, r: 0.15, v: 0.28 * v, trem: [26, 0.7] });
    },
    [SND_SUMM](A, c, d, t, p, v) {                // freundliches Summen, ≈ 0,1
      return A.T(c, d, t, { w: 'triangle', f: 230 * p, f2: 260 * p, gl: 0.3, a: 0.05, h: 0.25, r: 0.25, v: 0.2 * v, vib: [7, 9 * p], trem: [24, 0.35], lp: 1400 });
    },
    [SND_PLOPP](A, c, d, t, p, v) {               // Schnecke ins Haus: weiches Blopp, ≈ 0,2
      return A.T(c, d, t, { f: 420 * p, f2: 180 * p, gl: 0.12, a: 0.004, r: 0.16, v: 0.4 * v });
    },
    [SND_TICK](A, c, d, t, p, v) {                // Ameisen flitzen: drei winzige Klicks, ≈ 0,08
      let end = t;
      for (let i = 0; i < 3; i++) end = A.N(c, d, t + i * 0.07, { f: 2600 * p * A.rnd(0.9, 1.1), q: 3, a: 0.002, r: 0.03, v: 0.18 * v });
      return end;
    },
    [SND_LUPE](A, c, d, t, p, v) {                // Glas-Ding, ≈ 0,12
      A.T(c, d, t, { f: 1760 * p, a: 0.003, r: 0.35, v: 0.16 * v });
      return A.T(c, d, t + 0.05, { f: 2637 * p, a: 0.003, r: 0.3, v: 0.08 * v });
    },
    [SND_HOTEL](A, c, d, t, p, v) {               // Klopf-klopf und ein helles Tüdel (neuer Gast), ≈ 0,18
      A.T(c, d, t, { w: 'triangle', f: 520 * p, f2: 380 * p, gl: 0.04, a: 0.002, r: 0.06, v: 0.3 * v });
      A.T(c, d, t + 0.11, { w: 'triangle', f: 560 * p, f2: 400 * p, gl: 0.04, a: 0.002, r: 0.06, v: 0.28 * v });
      return A.T(c, d, t + 0.24, { f: 1318 * p, f2: 1568 * p, gl: 0.08, a: 0.004, r: 0.2, v: 0.18 * v });
    },
    [SND_WURM](A, c, d, t, p, v) {                // Regenwurm: lustiges Schlängeln, ≈ 0,1
      return A.T(c, d, t, { fc: [[0, 380 * p], [0.12, 620 * p], [0.26, 470 * p]], a: 0.01, h: 0.08, r: 0.18, v: 0.2 * v, vib: [11, 30 * p] });
    },
  };

  // --- Posen
  const poses = {
    // hocken und ganz genau hinsehen; ein Marienkäfer krabbelt auf die Hand
    [P_GUCKEN]: {
      sitting: true, face: 'wow',
      arms(t) { return [0, 1]; },
      bob(t) { return Math.floor(t * 1.5) % 2 ? 0 : 1; },
      overlay(S, c, F) {
        const A = PS.Art, hx = F.handR.x, hy = F.handR.y;
        if (c.item === ITEM_LUPE) return;                // die Lupe zeichnet der Kern als Hand-Ding
        const k = Math.floor(F.t * 2) % 2, l = F.dir < 0;
        // Bild pose.krabbeltiere:gucken.over.<k> (krabbelt), unten links an der Hand; links gespiegelt im eigenen Rechteck
        if (bild(A, 'pose.' + P_GUCKEN + '.over.' + k, l ? hx - 2 : hx, hy, l, 'unten')) return;
        A.R(hx + k, hy - 2, 2, 2, ROT); A.P(hx + k + (F.dir < 0 ? -1 : 2), hy - 1, INK); A.P(hx + k, hy - 1, INK);
      },
      fx: { every: 1.4, run(S, c, o) {
        blick(S, c, o);
        if (U.chance(0.4)) sfx(S, locOf(c), SND_TICK, { volume: 0.5, pitch: U.rand(0.9, 1.1) });
      } },
    },
    // Becherlupe ans Auge halten
    [P_LUPE]: {
      face: 'wow',
      arms(t) { return [0, 1]; },
      fx: { every: 1.4, run(S, c, o) { blick(S, c, o); } },
    },
    // staunen am Flieder: ein Falter sitzt auf der erhobenen Hand
    [P_STAUNEN]: {
      face: 'happy',
      arms(t) { return [1, 0]; },
      overlay(S, c, F) {
        const A = PS.Art, hx = F.handL.x, hy = F.handL.y - 3, f = Math.floor(F.t * 2) % 2;
        if (bild(A, 'pose.' + P_STAUNEN + '.over.' + (f ? 0 : 1), F.handL.x, F.handL.y)) return;   // .0 offen, Pivot = Hand
        if (f) { A.R(hx - 2, hy, 2, 2, FALTER[1]); A.R(hx + 1, hy, 2, 2, FALTER[1]); } else A.R(hx - 1, hy - 1, 3, 3, FALTER[1]);
        A.P(hx, hy + 1, INK);
      },
      fx: { every: 2.5, run(S, c, o) {
        puff(S, locOf(c), 'heart', c.x, c.y - kopfHoehe(c) - 6, 1, { vy: -12 });
      } },
    },
    // einen Marienkäfer auf der Hand zeigen (Miteinander-Rad)
    [P_ZEIGEN]: {
      face: 'happy',
      arms(t) { return [0, 1]; },
      overlay(S, c, F) {
        const A = PS.Art, hx = F.handR.x, hy = F.handR.y, l = F.dir < 0;
        if (bild(A, 'pose.' + P_ZEIGEN + '.over', l ? hx - 1 : hx, hy, l, 'unten')) return;
        A.R(hx, hy - 2, 2, 2, ROT); A.P(hx + (F.dir < 0 ? -1 : 2), hy - 1, INK);
      },
    },
  };

  // --- Möbel benutzen: Gemeinsames
  function appealDraussen(S, c, o, basis) {
    let f = basis;
    if (winter(S)) f *= 0.35;
    else if (nacht(S) || regen(S)) f *= 0.5;
    if (PS.Skills.has(S, c, 'tierlieb')) f *= 1.5;
    return f * kindlich(c);
  }
  const startBlick = (S, c, o) => blick(S, c, o);

  const types = {
    [HOTEL]: {
      w: 16, h: 26, movable: true, layer: PS.LAYER.FURN, place: 'aussen',
      state: { gaeste: 0 }, persist: ['gaeste'], tags: ['garten', 'natur', 'insekten'], skill: 'lernen',
      catalog: { group: 'garten', order: 60, price: 4 },
      sprite: hotelBild, overlay: hotelGaeste, draw: hotelDraw, tap: tapHotel,
      use: {
        ads: { fun: 9 }, dur: 6, pose: P_GUCKEN, slots: [-4, 20], sfx: SND_HOTEL,
        appeal(S, c, o) { return appealDraussen(S, c, o, 0.6 + 0.1 * num(o.state.gaeste)); },
        start: startBlick,
      },
    },
    [WIESE]: {
      w: 24, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'aussen',
      state: { wurm: 0 }, persist: [], tags: ['blumen', 'pflanze', 'garten', 'natur'],
      catalog: { group: 'garten', order: 61, price: 2 },
      sprite: wieseBild, overlay: wieseWurm, draw: wieseDraw, tap: tapWiese,
      tick(S, o, dt) { if (o.state.wurm > 0) o.state.wurm = Math.max(0, o.state.wurm - dt); },
      use: {
        ads: { fun: 10 }, dur: 6, pose: P_GUCKEN, slots: [4, 20], sfx: SND_FLATTER,
        appeal(S, c, o) { return appealDraussen(S, c, o, 1); },
        start: startBlick,
        end(S, c, o, interrupted) {
          if (interrupted) return;
          o.state.wurm = 6;                              // ein Regenwurm sagt Hallo
          sfx(S, locOf(o), SND_WURM);
          const r = rect(o);
          puff(S, locOf(o), PT_KAEFER, c.x, c.y - 10, 1, { vy: -28, life: 1.6 });
          puff(S, locOf(o), 'flower', r.cx, r.y, 1, { vy: -14 });
          PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID });
        },
      },
    },
    [FLIEDER]: {
      w: 18, h: 22, movable: true, layer: PS.LAYER.FURN, place: 'aussen',
      tags: ['busch', 'blumen', 'pflanze', 'garten', 'natur'],
      catalog: { group: 'garten', order: 62, price: 3 },
      sprite: fliederBild, overlay: fliederFalter, draw: fliederDraw, tap: tapFlieder,
      use: {
        ads: { fun: 9 }, dur: 6, pose: P_STAUNEN, slots: [-5, 23], sfx: SND_FLATTER,
        appeal(S, c, o) { return appealDraussen(S, c, o, 0.9); },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID });
          puff(S, locOf(o), 'sparkle', c.x, c.y - kopfHoehe(c), 4, { spread: 6, color: FALTER[1] });
        },
      },
    },
    [HUEGEL]: {
      w: 16, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'aussen',
      state: { ziel: 0, kruemel: 0 }, persist: [], tags: ['garten', 'natur', 'insekten'],
      catalog: { group: 'garten', order: 63, price: 1 },
      sprite: huegelName, overlay: huegelStrasse, draw: huegelDraw, thumb: huegelThumb, tap: tapHuegel,
      use: {
        ads: { fun: 8 }, dur: 5, pose: P_GUCKEN, slots: [-6, 22], sfx: SND_TICK,
        appeal(S, c, o) { return appealDraussen(S, c, o, 0.8); },
        start(S, c, o) {
          blick(S, c, o);
          puff(S, locOf(o), PT_KRUEMEL, c.x, c.y - 8, 3, { spread: 3, vy: -10, g: 160, life: 0.8, floor: c.y - 1 });
        },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          const r = rect(o);
          o.state.ziel = Math.round(U.clamp(c.x - r.cx, -44, 44)) || 20;   // Ameisen holen die Krümel bei der Figur ab
          o.state.kruemel = 40;
        },
      },
    },
    [SCHNECKE]: {
      w: 12, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'aussen',
      state: { dir: 1, spur: -1, k: 0 }, persist: ['dir'], tags: ['tier', 'garten', 'natur'],
      catalog: { group: 'garten', order: 64, price: 2 },
      sprite: schneckeName, spriteOpts: schneckeLage, overlay: schneckeSpur,
      draw: schneckeDraw, tap: tapSchnecke, tick: schneckeTick,
      use: {
        ads: { fun: 8 }, dur: 6, pose: P_GUCKEN, slots: [-6, 18], sfx: SND_PLOPP,
        appeal(S, c, o) { return appealDraussen(S, c, o, 0.8); },
        start: startBlick,
        end(S, c, o, interrupted) {
          if (interrupted) return;
          const r = rect(o);
          puff(S, locOf(o), PT_GLITZER, r.cx, r.y + 6, 4, { spread: 6, vy: -10, life: 1.2 });
        },
      },
    },
    [LUPE]: {
      w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
      tags: ['ding', 'spielzeug', 'lupe'], item: ITEM_LUPE, skill: 'lernen',
      catalog: { group: 'garten', order: 65, price: 2 },
      sprite: lupeBild, overlay: lupeGlanz, draw: lupeDraw, tap: tapLupe,
      use: {
        ads: { fun: 10 }, dur: 6, pose: P_GUCKEN, slots: [-5, 15], sfx: SND_LUPE,
        appeal(S, c, o) { return appealDraussen(S, c, o, 0.9); },
        start: startBlick,
      },
    },
  };

  // Hand-Ding Becherlupe (an F.handR): Bild item.krabbeltiere:lupe (Pivot = Hand; hd/figuren zeichnet sprite selbst),
  // draw zeichnet dasselbe Bild für den alten Figuren-Zeichner, ohne Bild ≤ 12 Rechtecke
  const items = {
    [ITEM_LUPE]: {
      sprite: N_ITEM,
      draw(x, y, dir) {
        const A = PS.Art, R = A.R;
        if (bild(A, N_ITEM, x, y, dir < 0)) return;
        R(x - 1, y - 5, 5, 5, INK); R(x, y - 4, 3, 3, GLAS);
        R(x - 1, y - 6, 5, 1, DECKEL); A.P(x + 1, y - 2, ROT); A.P(x, y - 4, WEISS);
      },
      use: { ads: { fun: 10 }, dur: 5, pose: P_LUPE },
      wert: 1, skill: 'lernen', objType: LUPE,
    },
  };

  // --- Autonomie
  const wirtDraussen = (o) => !o.held && istWirt(o) && draussen(o);

  const actions = {
    [ACT]: {
      band: 'wunsch', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 180, skill: 'lernen',
      plan(S, c, ctx) {
        if (!draussenZeit(S)) return null;
        const o = ctx.nearest(c, wirtDraussen, { free: false });
        if (!o) return null;
        const u = ctx.urgency(c, 'fun');
        const tier = PS.Skills.has(S, c, 'tierlieb') ? 1.5 : 1;
        return { score: Math.round((12 + 0.3 * u) * kindlich(c) * tier), target: o.id };
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        if (!o) return false;
        return PS.Sim.walkTo(S, c, o, { action: ACT, obj: o.id });
      },
      arrive(S, c, goal) {
        PS.Sim.busy(S, c, { dur: 5, pose: P_GUCKEN, action: ACT, data: { obj: goal.obj } });
      },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        spass(c, 12);
        const o = data && PS.Sim.findObj(S, data.obj);
        if (typeof c._kblick !== 'number') entdeckt(S, c, blickArt(S, c, o));
        puff(S, locOf(c), PT_KAEFER, c.x + 4, c.y - 12, 1, { vy: -30, life: 1.6 });   // der Käfer fliegt von der Hand
        sfx(S, locOf(c), SND_FLATTER, { volume: 0.7 });
      },
    },
    [ACT_ZEIGEN]: {
      band: 'wunsch', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 300,
      ring: { icon: IC_KAEFER, on: 'char', minHerzen: 0, when(S, a, b) { return !winter(S) && draussenC(a) && locOf(a) === locOf(b); } },
      plan(S, c, ctx) {
        if (!draussenZeit(S) || kindlich(c) < 1.4) return null;   // autonom zeigen nur Kinder
        const chars = ctx.chars;
        for (let i = 0; i < chars.length; i++) {
          const b = chars[i];
          if (b !== c && b.mode === 'idle' && locOf(b) === locOf(c) && b.level === c.level && Math.abs(b.x - c.x) < 80) {
            return { score: 8, target: b.id };
          }
        }
        return null;
      },
      run(S, a, plan) {
        const b = PS.Sim.findChar(S, plan.target);
        if (!b || b === a) return false;
        const x = b.x + (b.x > a.x ? -12 : 12);
        return PS.Sim.walkTo(S, a, { loc: locOf(b), level: b.level, x }, { action: ACT_ZEIGEN, b: b.id, fromUser: !!plan.fromUser });
      },
      arrive(S, a, goal) {
        const b = PS.Sim.findChar(S, goal.b);
        if (b) a.dir = b.x >= a.x ? 1 : -1;
        PS.Sim.busy(S, a, { dur: 3, pose: P_ZEIGEN, action: ACT_ZEIGEN, data: { b: goal.b } });
      },
      done(S, a, data, interrupted) {
        if (interrupted) return;
        const b = data && PS.Sim.findChar(S, data.b);
        spass(a, 8);
        puff(S, locOf(a), PT_KAEFER, a.x + 4 * (a.dir || 1), a.y - 14, 1, { vy: -30, life: 1.6 });
        if (!b) return;
        spass(b, 8);
        PS.Life.bump(S, a, b, 2);
        PS.Feelings.cause(S, b, 'gluecklich', { staerke: 1, quelle: ID });
        puff(S, locOf(a), 'heart', (a.x + b.x) / 2, a.y - kopfHoehe(a) - 4, 2, { vy: -14 });
      },
    },
  };

  // --- Sticker fürs Album (weich): 16×16 mit Rand, grau = noch nicht gefunden
  function stickerZeichner(a) {
    return function (x, y, grau) {
      const A = PS.Art;
      if (bild(A, ID + ':sticker.' + ARTEN[a] + (grau ? '.grau' : ''), x, y + 16)) return;   // 16×16, unten links
      A.R(x, y, 16, 16, grau ? C.greyLight : WEISS);
      A.R(x + 1, y + 1, 14, 14, grau ? WEISS : STICKER_GRUND);
      gross(A, a, x, y + 3, 0, !!grau);
    };
  }

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Krabbeltiere & Insektenhotel', canDisable: true,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['krabbeltiere:gross', 'krabbeltiere:lupenblick', 'krabbeltiere:sticker'],
    requires: ['grundhaus'], optional: ['wetter', 'garten', 'album', 'gefuehle', 'charakter', 'geld', 'einrichten', 'miteinander'],

    types, items, poses, actions, particles, sounds,
    icons: {
      [IC_KAEFER]: { rows: ['..k.k..', '...k...', '.rrkrr.', 'rkrkrkr', 'rrrkrrr', 'rkrkrkr', '.rrrrr.'], pal: { k: INK, r: ROT } },
    },

    render: [
      { id: ID + ':boden', z: PS.Z.OBJECTS + 5, loc: null, draw(A, S, v) { zeichneTierchen(A, S, v, false); } },
      { id: ID + ':tierchen', z: PS.Z.ACTORS + 3, loc: null, draw(A, S, v) { zeichneTierchen(A, S, v, true); } },
      { id: ID + ':lupenblick', z: PS.Z.BUBBLES + 1, loc: null, draw: zeichneBlasen },
    ],

    tick(S, dt, realDt) {
      const K = S._krabbel;
      if (!K) return;
      const d = realDt != null ? realDt : dt;           // Flattern ist Animation: läuft auch in der Pause weiter
      if (!(d > 0)) return;
      for (let i = 0; i < K.b.length; i++) if (K.b[i].a) bewege(S, K, K.b[i], d);
      if (K.blick && (K.blick.rest -= d) <= 0) K.blick = null;
    },

    tickSlow(S) {
      verwalten(S);
      // Ameisenhügel: Krümel werden abgeholt, danach suchen die Ameisen Essbares in der Nähe
      for (const o of S.objects) {
        if (o.type !== HUEGEL) continue;
        const s = o.state;
        if (s.kruemel > 0) { s.kruemel = Math.max(0, s.kruemel - 1); continue; }
        let best = 0, bd = 61;
        for (const x of S.objects) {
          if (x === o || x.held || locOf(x) !== locOf(o) || x.level !== o.level || !hatTag(x, ESSEN_TAGS)) continue;
          const dd = x.x + typ(x).w / 2 - (o.x + 8);
          if (Math.abs(dd) < bd) { bd = Math.abs(dd); best = Math.round(dd); }
        }
        s.ziel = best || (hashId(o.id) % 2 ? 26 : -26);
      }
    },

    on: {
      // Jeden Morgen zieht ins Insektenhotel ein neuer Gast ein (nicht im Winter, nur draußen)
      dayStart(e) {
        for (const o of e.S.objects) if (o.type === HOTEL && !o.held && draussen(o)) einziehen(e.S, o);
      },
      // Fremde Blumen antippen (Grundhaus, Garten): Käfer fliegen auf. Eigene Typen erledigen das selbst.
      objectTapped(e) { if (e && e.o && e.o.type.indexOf(ID + ':') !== 0) aufscheuchen(e.S, e.o); },
      worldTapped(e) { if (e && !e.handled && tierchenTippen(e.S, e.loc, e.x, e.y)) e.handled = true; },
      weatherChange(e) { if (e && e.weather === 'regen') daten(e.S).nass = NASS; },
      // Gießen (Pack garten) lockt einen Regenwurm heraus
      'garten:gegossen'(e) { if (e && e.S && e.o && U.chance(0.6)) wurmBei(e.S, e.o, 15); },
      // Sticker beim Album anmelden (weich)
      activated() {
        const al = PS.Packs.api('album');
        if (!al || typeof al.registriere !== 'function') return;
        for (let a = 0; a < ARTEN.length; a++) al.registriere({ id: ID + ':' + ARTEN[a], draw: stickerZeichner(a) });
      },
    },

    ui: {
      settings: {
        tiere: { label: 'Krabbeltiere fliegen und krabbeln im Garten', type: 'toggle', default: true },
      },
    },

    save: { sanitize(d) { return sanitize(d); } },

    api: { ARTEN: ARTEN.slice(), einziehen, aufscheuchen, tierchenTippen, blickArt: (S, c, o) => ARTEN[blickArt(S, c, o)], istWirt, gesehen, wurmBei, verwalten },
    tune,
  });
})(globalThis.PS = globalThis.PS || {});
