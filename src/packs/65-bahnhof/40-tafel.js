// Pack „Bahnhof“, Teil 5: Zieltafel (Landkarte im Zug-Gewand, plan/09) und Ablage-Hinweis beim Tragen.
// Zieltafel (zug-2, zug-11): alle Ziele als Kacheln der Landkarte (A.mapTile: Ortsbild, Köpfe, Pfötchen; Zuhause zuerst,
// Reihenfolge der Landkarte, ohne Bahnhof). Das Ziel des Zuges ist gelb umrandet und trägt das Zug-Abzeichen (rotes
// Zugfenster mit dem Kopf der Figur, die einsteigt). Geht auf beim Ziehen auf den Zug, beim Antippen des Zuges mit
// ausgewählter Figur und der Anzeigetafel. Kachel: Ziel des Zuges (gilt für alle, die drin sitzen); beiWahl: die
// Figur steigt erst dann ein. Zumachen: Eingestiegene fahren zum gelben Ziel. Kein Text (03 §5).
// Ablage-Hinweis (zug-8): Hängt am Bahnhof eine Figur oder ein Tier am Finger, wird der Zug gerufen, der Schaffner
// pfeift leise, die Türen leuchten sanft (A.glowSoft; ohne Zug das Gleis), über dem Zug funkelt es an der Tür.
(function (PS) {
  'use strict';
  const C = PS.C;
  const ID = 'bahnhof', ORT = 'bahnhof';
  const API = (PS.Packs.def(ID) || {}).api || {};
  const K = API._ || {};
  const T = API.T, PH = API.PHASE, SND = K.SND, TAFEL = API.TAFEL;
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const ZUG = C.red, GLAS = C.glass, LICHT = '#fff3b0';

  // ---------------------------------------------------------------------------
  // Zieltafel
  /** Ziele in der Reihenfolge der Landkarte (Zuhause zuerst), danach weitere Ziele; nie der Bahnhof */
  function tafelZiele(S) {
    const out = [];
    const k = PS.UI && PS.UI.karte ? PS.UI.karte() : null;
    if (k && Array.isArray(k.tiles)) for (const t of k.tiles) if (K.istZiel(t.main) && out.indexOf(t.main) < 0) out.push(t.main);
    for (const id of API.ziele(S)) if (out.indexOf(id) < 0) out.push(id);
    return out;
  }
  // wer an einem Ziel ist (Figuren mit einem Zuhause, nicht unterwegs; wie die Landkarte), Zahl der Tiere dort
  function koepfeIn(S, id, out) {
    out.length = 0;
    const g = PS.Loc.groupOf(id);
    for (const c of S.chars) {
      if (c.mode !== 'travel' && PS.Life.homeOf(c) != null && PS.Loc.groupOf(K.locOf(c)) === g) out.push(c);
    }
    return out;
  }
  function tiereIn(S, id) {
    const l = PS.Pets ? PS.Pets.list(S) : [], g = PS.Loc.groupOf(id);
    let n = 0;
    for (let i = 0; i < l.length; i++) if (l[i].mode !== 'travel' && PS.Loc.groupOf(K.locOf(l[i])) === g) n++;
    return n;
  }
  // Hausfarbe des Spiels für das Zuhause (wie die Landkarte); null = wie gemalt
  function dach(S) {
    const api = PS.Packs.api('grundhaus');
    const i = api && api.hausfarbe ? api.hausfarbe(S) : 0;
    return (i && api.FARBTON && api.FARBTON[i]) || null;
  }
  // Zug-Abzeichen oben rechts: rotes Zugfenster mit Kopf bzw. Pfötchen; ohne Fahrgast weißes Schild mit kleinem Zug
  function abzeichen(A, x, y, w, S, info) {
    const c = info.fahrer ? K.findChar(S, info.fahrer) : null;
    if (c && c.look && typeof A.drawHead === 'function') {
      const m = PS.Sim.metricsOf(c);
      const bw = m.hw + 6, bh = m.hh + 6, bx = x + w - bw - 2, by = y + 2;
      A.box(bx, by, bw, bh, ZUG);
      A.R(bx + 2, by + 2, bw - 4, bh - 4, GLAS);
      A.drawHead(c, bx + 3, by + 3, m.hw, m.hh, A.faceFor(c, c.mode), c.look);
      return;
    }
    if (info.tier && PS.Sprites && PS.Sprites.drawable('ui.landkarte.pfote')) {
      A.box(x + w - 15, y + 2, 13, 13, ZUG);
      A.R(x + w - 13, y + 4, 9, 9, GLAS);
      A.spr('ui.landkarte.pfote', x + w - 12, y + 5, false, 'oben');
      return;
    }
    A.box(x + w - 13, y + 2, 11, 11, C.white);
    A.uiIcon(K.IC.zug, x + w - 11, y + 4);
  }
  function zielKachel(A, x, y, w, h, id, koepfe, info) {
    const S = PS.state;
    if (!S || typeof A.mapTile !== 'function') return;
    const L = PS.Loc.get(id);
    const hier = id === API.zielJetzt(S);
    A.mapTile(x, y, w, h, ID + ':' + id, L && L.icon, L, hier, koepfeIn(S, id, koepfe), tiereIn(S, id),
      id === PS.Loc.home ? dach(S) : null);
    if (hier) abzeichen(A, x, y, w, S, info);
  }
  // Kachel angetippt: Ziel des Zuges; mit ausgewählter Figur steigt sie jetzt ein
  function gewaehlt(S, id, info) {
    if (!API.zielSetzen(S, id, true)) return false;
    sfx(SND.signal, { pitch: 1.2 });
    const o = info.zug ? K.findObj(S, info.zug) : API.zug(S);
    if (o) o.state._gruss = S.time;   // Fahrgäste winken
    const c = info.beiWahl && info.fahrer ? K.findChar(S, info.fahrer) : null;
    if (c && o && K.locOf(c) === K.locOf(o)) API.einsteigen(S, c, { zug: o.id, vomKind: true });
    return true;
  }
  let letzte = null;   // zuletzt geöffnete Tafel (Tests): { ziele, info }
  /** Zieltafel öffnen bzw. ersetzen; opts { zug, fahrer, tier, beiWahl }. Nicht ohne UI, mit einem Ziel, im Vollbild. */
  function zielTafel(S, opts) {
    opts = opts || {};
    const ui = PS.UI;
    if (!ui || !ui.panel || (ui.vollbild && ui.vollbild())) return false;
    const list = tafelZiele(S);
    if (list.length < 2) return false;
    const info = { zug: opts.zug || null, fahrer: opts.fahrer || null, tier: opts.tier || null, beiWahl: !!opts.beiWahl };
    const items = list.map((id) => {
      const koepfe = [];
      return {
        id,
        draw(A, x, y, w, h) { zielKachel(A, x, y, w, h, id, koepfe, info); },
        tap(S2) { return gewaehlt(S2, id, info); },
      };
    });
    // Reihen wie die Bildtafel des Kerns: zwei erst, wenn eine nicht reicht
    const spec = { id: TAFEL, pack: ID, tabs: [{ icon: K.IC.zug, items }] };
    letzte = { ziele: list, info };
    return ui.panel.isOpen(TAFEL) ? ui.panel.update(spec) : ui.panel.open(spec);
  }

  // ---------------------------------------------------------------------------
  // Ablage-Hinweis beim Tragen
  let lockt = null;    // { id, zug, ueber, funkT } solange am Bahnhof jemand am Finger hängt
  let pfiffT = -9;     // höchstens alle 2 s ein Pfiff
  function tragen(S) {
    const ui = PS.UI;
    const cur = ui && ui.carried ? ui.carried() : null;
    const e = cur && (cur.kind === 'char' || cur.kind === 'cat' || cur.kind === 'pet') ? cur.e : null;
    const ok = e && K.locOf(e) === ORT && (!ui.loc || ui.loc() === ORT) && !(cur.kind === 'char' && K.stufe(e) === 'baby');
    const o = ok ? API.zug(S) : null;
    if (!o) { lockt = null; return; }
    if (!lockt || lockt.id !== e.id) {
      lockt = { id: e.id, zug: o.id, ueber: false, funkT: -9 };
      if ((o.state.phase | 0) === PH.WEG) API.zugRufen(S, o);
      for (const s of S.objects) if (s.type === T.schaffner && !s.held && K.locOf(s) === ORT) s.state.open = 1.6;
      if (S.time - pfiffT > 2 || S.time < pfiffT) { pfiffT = S.time; sfx(SND.pfiff, { volume: 0.45 }); }
    }
    // über dem Zug? Es zählt der Finger wie beim Loslassen (4 px daneben, 12 px darüber)
    const r = PS.Loc.of(o).objRect(o), ph = o.state.phase | 0;
    const fy = e.y - (cur.kind === 'char' ? PS.Sim.metricsOf(e).h : 8) + 3;
    lockt.ueber = e.x >= r.x - 4 && e.x <= r.x + r.w + 4 && fy >= r.y - 12 && fy <= r.y + r.h + 4;
    if (lockt.ueber && (ph === PH.HALT) && S.time - lockt.funkT > 0.45) {
      lockt.funkT = S.time;
      K.puff(S, ORT, 'sparkle', K.tuerX(o), r.y + 16, 3, { spread: 5, vy: -10, life: 0.7 });
    }
  }
  // weicher Schein (wie Laternen, QA hd-1) in den Türen (ohne Zug: Gleis), pulsierend; über dem Zug heller
  function hinweis(A, S) {
    if (!lockt) return;
    const o = K.findObj(S, lockt.zug);
    if (!o || K.locOf(o) !== ORT) return;
    const r = PS.Loc.of(o).objRect(o), s = o.state, ph = s.phase | 0;
    const k = 0.5 + 0.5 * Math.sin((S.time || 0) * 5);
    if (ph === PH.HALT || ph === PH.EIN) {
      const dx = K.versatz ? K.versatz(s) : 0, a = (lockt.ueber ? 0.8 : 0.5) + 0.2 * k;
      for (let i = 0; i < 2; i++) A.glowSoft(r.x + dx + 73 + i * 52, r.y + 19, 10, 15, LICHT, a);
    } else {
      A.glowSoft(r.x + (r.w >> 1), r.y + r.h - 3, r.w >> 1, 6, LICHT, 0.45 + 0.2 * k);
    }
  }

  Object.assign(API, { zielTafel });
  Object.assign(K, { tafelZiele, tafelLetzte: () => letzte, lockt: () => lockt });

  PS.Packs.addTo(ID, {
    tick(S) { tragen(S); },
    render: [{ id: ID + ':ablage', z: PS.Z.OBJECTS + 1, loc: ORT, draw: hinweis }],
  });
})(globalThis.PS = globalThis.PS || {});
