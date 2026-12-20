// Dauertest: Hält das Spiel 100, 200, 2000 Spielstunden durch, ohne schlechter zu werden?
//
// Rechnet die ganze Simulation mit ALLEN Packs in Node so schnell es geht (feste Schritte dt 0,1 s Echtzeit,
// Tempo 1 = 480 s je Spieltag, also 7,5 Spieltage je Spielstunde) und spielt dabei ein Kind nach:
//   aktive Phasen mit PS.Debug.fuzzer (antippen, Figuren/Tiere/Möbel ziehen, Reisen), Ruhephasen ohne Eingabe,
//   alle paar Spielminuten eine „große“ Handlung: Beruf wählen, verkleiden/schminken, Möbel verrücken, Reise (meist über
//   die Landkarte wie mit dem Finger, plan/09: Schick-Modus, Kachel antippen, auch blättern; sonst direkt, auch in
//   Unterorte), Ort ansehen über die Karte, Foto, Tag/Nacht, Tempo, Eltern-Menü (Aufräumen, Baby, Besuch, Fest …),
//   Eltern-Einstellungen (auch „Ortsleiste links zeigen“), Möbel-Schloss auf/zu, Musik-Knopf (Tafel, Kachel).
// Aufsicht (final-1): Kinder, die von selbst allein losgehen, Babys/Kleinkinder allein, Nächte ohne Bett.
// Je Spieltag: Spielstand → JSON → Laden in einem zweiten Kontext → wieder speichern (muss gleich sein),
//   Invarianten (PS.Debug.check), Zählungen (Objekte je Ort, Figuren, Tiere, Partikel, Ablage, S.ext je Pack,
//   Laufzeitfelder S._*, verwaiste Einträge), Spielstandgröße (roh und gzip), Heap, Rechenzeit je Spieltag,
//   Fehler und Quarantänen, größte Zahl im Spielstand (Zähler, die davonlaufen), ein Bild in den Zähl-Kontext.
// Sitzungen: Nach --sitzung Stunden wird „die App neu gestartet“: neuer Kontext, Spielstand von eben geladen
//   (wie Tablet zu und wieder auf). Manchmal schalten die Eltern dabei ein Pack ab oder wieder an.
//
// Aufruf (aus dem Projektordner; nicht Teil von npm test):
//   npm run dauertest -- --stunden 200 --seed 1 [--sitzung 1.5] [--aus <ordner>] [--still]
//   node --expose-gc tools/smoke/dauertest.mjs --stunden 2 --seed 3
// Ausgabe in --aus (Standard: dauer/ im Projektordner, von Git ausgenommen):
//   dauer-<seed>.csv (eine Zeile je Spieltag), dauer-<seed>.json (alles, auch ext je Pack), dauer-<seed>.md (Kurzfassung)
// Exit-Code 1, wenn Hin-und-zurück fehlschlägt, Invarianten verletzt sind oder ein Pack in Quarantäne geht.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const require = createRequire(import.meta.url);
const H = require('../../test/helpers/harness.js');

// ---------------------------------------------------------------------------
// Aufruf
const argv = process.argv.slice(2);
const arg = (name, def) => {
  const i = argv.indexOf('--' + name);
  if (i < 0) return def;
  const v = argv[i + 1];
  return v == null || v.startsWith('--') ? true : v;
};
const HOURS = Number(arg('stunden', 2));
const SEED = Number(arg('seed', 1));
const SESSION_H = Number(arg('sitzung', 1.5));          // 0 = nie neu starten (Tablet bleibt an)
const OUT = path.resolve(String(arg('aus', path.join(H.ROOT, 'dauer'))));
const QUIET = !!arg('still', false);
const DT = 0.1;
const TICKS_PER_H = Math.round(3600 / DT);
const FLUSH_TICKS = 10 * TICKS_PER_H;                     // alle 10 Spielstunden Zwischenstand schreiben

// ---------------------------------------------------------------------------
// Zufall des Tests (unabhängig vom Spielzufall)
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(SEED * 7919 + 13);
const rf = (a, b) => a + rnd() * (b - a);
const pick = (arr) => (arr.length ? arr[Math.floor(rnd() * arr.length)] : undefined);

// ---------------------------------------------------------------------------
// Konsole des Spiels: zählen statt ausgeben (die ersten Meldungen je Text merken)
const consoleLog = { error: 0, warn: 0, msgs: new Map() };
const note = (kind) => function () {
  consoleLog[kind]++;
  const m = kind + ': ' + Array.prototype.map.call(arguments, String).join(' ').slice(0, 200).replace(/[0-9]+(\.[0-9]+)?/g, '#');
  if (consoleLog.msgs.size < 200 || consoleLog.msgs.has(m)) consoleLog.msgs.set(m, (consoleLog.msgs.get(m) || 0) + 1);
};
const gameConsole = { log() {}, info() {}, debug() {}, warn: note('warn'), error: note('error') };

// ---------------------------------------------------------------------------
// Spiel laden; disabled = abgeschaltete Packs (Eltern)
let disabled = [];
function newGame(save) {
  const g = H.game({ seed: SEED, strict: false, console: gameConsole, exclude: disabled.slice(), save: save || undefined });
  g.PS.Debug.silence();
  return g;
}
// zweiter Kontext für das Hin und zurück (wie Spiel wechseln in derselben Seite: viele apply nacheinander)
let probe = null;
// Pack-Einstellungen gehören dem Gerät, nicht dem Spielstand (localStorage): Der Spielwechsel-Kontext bekommt die
// Einstellungen des laufenden Spiels, sonst rechnen loaded-Haken mit anderen Werten (z. B. feste: Sommerfest aus).
function syncSettings(from, to) {
  for (const id of Object.keys((from.R.ui && from.R.ui.settings) || {})) {
    const all = from.Settings.all(id);
    for (const k of Object.keys(all)) if (all[k] !== undefined) to.Settings.set(id, k, all[k]);
  }
}
function probeLoad(text, from) {
  if (!probe) probe = H.load({ strict: false, console: gameConsole, exclude: disabled.slice() });
  if (from) syncSettings(from, probe);
  const S2 = probe.Save.apply(JSON.parse(text));
  return JSON.stringify(probe.Save.serialize(S2));
}
const canonSave = (text) => { const d = JSON.parse(text); delete d.gespeichert; return H.canon(d, false); };

// ---------------------------------------------------------------------------
// Messungen
const jsonLen = (v) => { try { return JSON.stringify(v === undefined ? null : v).length; } catch (e) { return -1; } };

// größte Zahlen im Zustand (Zähler, die davonlaufen) und längste Zeichenketten (Ids, die wachsen)
function extremes(S) {
  const nums = [], strs = [];
  (function walk(v, p, depth) {
    if (typeof v === 'number') { if (Math.abs(v) > 1e5) nums.push([p, v]); return; }
    if (typeof v === 'string') { if (v.length > 60 && !v.startsWith('data:')) strs.push([p, v.length]); return; }
    if (!v || typeof v !== 'object' || depth > 14) return;
    if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) walk(v[i], p + '[' + i + ']', depth + 1); return; }
    for (const k in v) if (k !== 'particles') walk(v[k], p + '.' + k, depth + 1);
  })(S, 'S', 0);
  nums.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  strs.sort((a, b) => b[1] - a[1]);
  return { nums: nums.slice(0, 8), strs: strs.slice(0, 5) };
}

// Bekannte Figuren- und Tier-Ids (anwesend und in der Ablage)
function knownIds(PS, S) {
  const ids = new Set();
  for (const c of S.chars) ids.add(c.id);
  for (const p of PS.Pets.list(S)) ids.add(p.id);
  for (const e of PS.Life.away(S) || []) if (e && e.rec) ids.add(e.rec.id);
  return ids;
}

function counts(g) {
  const { PS, S } = g;
  const perLoc = {};
  for (const o of S.objects) { const l = o.loc || 'zuhause'; perLoc[l] = (perLoc[l] || 0) + 1; }
  let maxLoc = null;
  for (const l in perLoc) if (!maxLoc || perLoc[l] > perLoc[maxLoc]) maxLoc = l;
  const ext = {};
  for (const k in S.ext || {}) ext[k] = jsonLen(S.ext[k]);
  // ext an Figuren, Tieren und Objekten, je Pack summiert
  const cext = {}, oext = {};
  const addTo = (map, e) => { if (e && e.ext) for (const k in e.ext) map[k] = (map[k] || 0) + jsonLen(e.ext[k]); };
  for (const c of S.chars) addTo(cext, c);
  for (const p of PS.Pets.list(S)) addTo(cext, p);
  for (const o of S.objects) addTo(oext, o);
  const runtime = {};
  for (const k in S) if (k[0] === '_') runtime[k] = jsonLen(S[k]);
  // verwaist: Beziehungen zu Figuren, die es nicht mehr gibt; ext-Schlüssel abgeschalteter/unbekannter Packs
  const ids = knownIds(PS, S);
  let relOrphans = 0, relKeys = 0;
  if (S.rel && typeof S.rel === 'object') {
    for (const k in S.rel) {
      relKeys++;
      const parts = k.split(/[|:,>]/);
      if (parts.length >= 2 && parts.some((id) => !ids.has(id))) relOrphans++;
    }
  }
  const active = new Set(PS.Packs.active());
  const extOrphans = Object.keys(S.ext || {}).filter((k) => !active.has(k));
  const objOrphans = S.objects.filter((o) => o.loc && !PS.Loc.get(o.loc)).length;
  return {
    objects: S.objects.length, maxLoc, maxLocN: maxLoc ? perLoc[maxLoc] : 0, perLoc,
    chars: S.chars.length, pets: PS.Pets.list(S).length, particles: S.particles.length,
    away: (PS.Life.away(S) || []).length, relKeys, relOrphans, extOrphans, objOrphans,
    // Spielzeugkiste (plan/07): Dinge (Summe der n) und Einträge; Postkarten im Album
    kiste: (S.kiste || []).reduce((a, e) => a + (e.n || 1), 0), kisteE: (S.kiste || []).length,
    album: Object.values((S.ext && S.ext.post && S.ext.post.sammlung) || {}).reduce((a, b) => a + b, 0),
    ext, cext, oext, runtime,
  };
}

// ein Bild des aktuellen Orts (ganze Welt) in den Zähl-Kontext; Fehler, NaN, Spielzufall beim Zeichnen
function renderProbe(g) {
  const { PS, S } = g;
  try {
    const r0 = PS.U.rngCalls();
    const cc = PS.Debug.countingContext();
    PS.Render.frame(cc, S, Object.assign({}, H.VIEW), { maxZ: PS.Z.UI - 1 });
    return { fill: cc.counts.fillRect, img: cc.counts.drawImage || 0, nan: cc.counts.nan, rng: PS.U.rngCalls() - r0, err: null };
  } catch (e) {
    return { fill: 0, img: 0, nan: 0, rng: 0, err: String(e && e.stack || e).split('\n').slice(0, 3).join(' | ') };
  }
}

// ---------------------------------------------------------------------------
// Große Handlungen (Kind und Eltern). Jede liefert einen kurzen Namen für die Statistik.
const ACTIONS = [];
const act = (name, weight, fn) => ACTIONS.push({ name, weight, fn });
const adults = (PS, S) => S.chars.filter((c) => (PS.Life.stage ? PS.Life.stage(c) : c.stage) === 'erwachsen' && c.mode !== 'travel');
const free = (S) => S.chars.filter((c) => c.mode !== 'travel' && c.mode !== 'held' && c.mode !== 'carried');

act('beruf', 6, (g) => {
  const api = g.PS.Packs.api('berufe');
  const c = pick(adults(g.PS, g.S).concat(free(g.S)));
  if (!api || !c) return false;
  const job = rnd() < 0.15 ? null : pick(api.JOBS).id;
  return api.setzeBeruf(g.S, c, job);
});
act('verkleiden', 6, (g) => {
  const api = g.PS.Packs.api('verkleiden');
  const c = pick(free(g.S));
  if (!api || !c) return false;
  const r = rnd();
  if (r < 0.4) return api.anziehen(g.S, c, pick(api.kostueme()));
  if (r < 0.6) return api.ausziehen(g.S, c);
  if (r < 0.85) return api.schminken(g.S, c, pick(api.schminken_arten()));
  return api.abwaschen(g.S, c);
});
act('moebel', 8, (g) => {
  const { PS, S } = g;
  const loc = pick(S.chars).loc || 'zuhause';
  const list = S.objects.filter((o) => PS.TYPES[o.type] && PS.TYPES[o.type].movable && (o.loc || 'zuhause') === loc && !o.held);
  const o = pick(list);
  if (!o) return false;
  PS.Sim.Cmd.pickObj(S, o);
  const x = rf(0, PS.WORLD_W), y = rf(20, PS.H - 20);
  PS.Sim.Cmd.holdObj(S, o, x, y);
  PS.Sim.Cmd.dropObj(S, o, x, y);
  return true;
});
// Landkarte (plan/09) wie mit dem Finger: Karte öffnen (send: Schick-Modus wie nach dem Ziehen auf den Knopf), zur Seite
// der Kachel wischen, Kachel antippen. true = angenommen (die Karte ist dann zu); sonst wird sie geschlossen.
function perKarte(PS, key, send) {
  if (!PS.UI.openMap(send ? { send } : undefined)) return false;
  const keys = PS.UI.karte().tiles.map((t) => t.key), i = keys.indexOf(key), p = PS.UI.layout().panel;
  if (i < 0 || !p) { PS.UI.panel.close(); return false; }
  const k = i % p.per, y = p.tileY + 20;
  for (let n = PS.UI.panel.state().page; n < Math.floor(i / p.per); n++) {
    PS.UI.input.down(p.x + p.w - 40, y);
    PS.UI.input.move(p.x + p.w - 90, y);
    PS.UI.input.up(p.x + p.w - 140, y);
  }
  const x = p.tilesX + (k % p.cols) * 50 + 24, ty = p.tileY + Math.floor(k / p.cols) * 46 + 22;
  PS.UI.input.down(x, ty);
  PS.UI.input.up(x, ty);
  const ok = !PS.UI.panel.isOpen('kern:landkarte');
  PS.UI.panel.close();
  return ok;
}
const kacheln = (PS) => PS.UI.karte().tiles.map((t) => t.key);
act('reise', 2, (g) => {          // direkt, auch in Unterorte (wie durch eine Tür im Haus)
  const { PS, S } = g;
  const c = pick(free(S));
  const to = pick(PS.Loc.list().map((l) => (typeof l === 'string' ? l : l.id)));
  return !!(c && to && PS.Sim.Cmd.travel(S, c, to, { fromUser: true }));
});
act('karte-reise', 5, (g) => {    // Figur auf den Knopf Landkarte, Kachel einer Ortsgruppe
  const c = pick(free(g.S));
  return !!(c && perKarte(g.PS, pick(kacheln(g.PS)), c.id));
});
act('karte-ansehen', 3, (g) => perKarte(g.PS, pick(kacheln(g.PS))));
act('familienausflug', 2, (g) => {
  const { PS, S } = g;
  const ids = free(S).filter((c) => (c.loc || 'zuhause') === 'zuhause').map((c) => c.id);
  const to = pick(PS.Loc.list().map((l) => (typeof l === 'string' ? l : l.id)).filter((l) => l !== 'zuhause'));
  return !!(ids.length && to && PS.Sim.travelGroup(S, ids, to, { fromUser: true }));
});
act('heim', 3, (g) => {          // über die Karte: Kachel Zuhause (die erste)
  const { PS, S } = g;
  const c = pick(free(S).filter((c) => c.loc && c.loc !== 'zuhause'));
  return !!(c && perKarte(PS, kacheln(PS)[0], c.id));
});
act('foto', 3, (g) => {
  const b = (g.PS.R.ui.buttons || []).find((x) => x.id === 'album:kamera');
  if (!b) return false;
  const loc = (pick(g.S.chars) || {}).loc || 'zuhause';
  b.press(g.S, { loc, camX: rf(0, 200), viewW: 360 });
  return true;
});
act('tagnacht', 2, (g) => { g.PS.Sim.Cmd.toggleDay(g.S); return true; });
act('tempo', 1, (g) => g.PS.Time.set(g.S, rnd() < 0.5 ? 1 : pick([2, 3, 1, 1])));
act('eltern', 4, (g) => {
  const { PS } = g;
  // sichere Einträge oft, gefährliche (zwei Tipps) selten; Vollbild/Weiter brauchen das DOM
  const items = PS.Eltern.model().items.filter((it) => it.id !== 'kern:vollbild' && it.id !== 'kern:weiter');
  const safe = items.filter((it) => !it.danger), danger = items.filter((it) => it.danger);
  const it = rnd() < 0.08 && danger.length ? pick(danger) : pick(safe);
  if (!it) return false;
  PS.state = g.S;
  let r = PS.Eltern.act(it.id);
  if (it.danger) r = PS.Eltern.act(it.id);
  stats.eltern[it.id] = (stats.eltern[it.id] || 0) + 1;
  return r != null;
});
act('aufraeumen', 1, (g) => { g.PS.state = g.S; return g.PS.Eltern.act('kern:aufraeumen') != null; });
act('einstellung', 1, (g) => {
  const sets = g.PS.Eltern.model().settings || [];
  const s = pick(sets);
  if (!s) return false;
  const v = s.type === 'toggle' ? rnd() < 0.7 : pick((s.choices || []).map((c) => (Array.isArray(c) ? c[0] : c)));
  return g.PS.Eltern.set(s.pack, s.key, v) != null;
});
act('schloss', 1, (g) => g.PS.UI.schloss(!g.PS.UI.schloss(undefined, g.S), g.S));   // Möbel-Schloss (je Spiel im Stand)
act('musik', 2, (g) => {         // Musik-Knopf oben rechts (musik-ruhig): Tafel auf, eine Kachel, Tafel zu
  const { PS, S } = g;
  const api = PS.Packs.has('musik-ruhig') && PS.Packs.api('musik-ruhig');
  const b = (PS.R.ui.buttons || []).find((x) => x.id === 'musik-ruhig:knopf');
  if (!api || !b) return false;
  b.press(S, {});
  const k = pick(['stueck', 'stueck', 'weiter', 'aus', 'radio', 'vogel', 'lauter']);
  let r = true;
  if (k === 'stueck') r = api.waehlen(S, pick(api.reihe()));
  else if (k === 'weiter') r = api.weiter(S);
  else if (k === 'aus') r = api.aus(S);
  else if (k === 'radio') r = api.radio(S);
  else if (k === 'vogel') r = api.vogel();
  else r = api.lauter();
  if (PS.UI.panel.isOpen('musik-ruhig:tafel')) PS.UI.panel.close();
  return r !== false;
});

const stats = { actions: {}, actionsOk: {}, actionErr: {}, eltern: {}, fuzz: { taps: 0, drags: 0, travels: 0 }, restarts: 0, packToggles: [] };

// ---------------------------------------------------------------------------
// Aufsicht (Welle B, final-1): Kinder, die von selbst allein losgehen (soll 0 sein; tagsüber zu einer Großen der
// Familie, die schon am Ziel ist, ist erlaubt und zählt extra), Babys und Kleinkinder allein (Spielsekunden ohne Große
// in der Ortsgruppe, längste Strecke), Nächte ohne Bett (Stichprobe 3 Uhr je Nacht: Bewohner daheim im Bett, auf dem
// Notschlafplatz oder wach)
const KLEIN_ST = ['baby', 'kleinkind', 'kind'], GROSS_ST = ['teen', 'erwachsen', 'senior'];
const aufsicht = { kleinReisen: 0, allein: 0, alleinZuGrosser: 0, alleinBeispiele: [], babyAlleinS: 0, babyAlleinMax: 0,
  kkAlleinS: 0, kkAlleinMax: 0, alleinUeber120s: 0, ueber120Beispiele: [], regieS: 0, naechte: 0, bett: 0, notschlaf: 0, wach: 0,
  wachWie: {} };
const alleinSeit = new Map();
let aufsichtG = null, nachtTag = -1;
function aufsichtAbo(PS) {
  PS.on('travelStart', (e) => {
    try {
      const c = e && e.e, S = e && e.S;
      if (!c || !S || !Array.isArray(S.chars) || S.chars.indexOf(c) < 0 || e.fromUser) return;
      const st = PS.Life.stage(c);
      if (KLEIN_ST.indexOf(st) < 0 || PS.Life.groupOf(PS.Life.locOf(c)) === PS.Life.groupOf(e.to)) return;   // im Haus (Dachboden, Baumhaus)
      aufsicht.kleinReisen++;
      const gross = (x) => !!x && GROSS_ST.indexOf(PS.Life.stage(x)) >= 0;
      const ids = typeof e.group === 'string' ? e.group.split('>')[0].split('+') : [];
      if (ids.some((id) => gross(PS.Sim.findChar(S, id)))) return;
      const grp = (l) => PS.Life.groupOf(l), heim = (x) => (PS.Life.homeOf(x) == null ? null : grp(PS.Life.homeOf(x)));
      const zg = grp(e.to), hg = heim(c);
      const gNow = (x) => grp(x.mode === 'travel' && x.travel && x.travel.to ? x.travel.to : PS.Life.locOf(x));   // wie der Kern
      if (S.chars.some((x) => x !== c && gross(x) && !x._leave && gNow(x) === zg && hg != null && heim(x) === hg)) {
        aufsicht.alleinZuGrosser++;
        return;
      }
      aufsicht.allein++;
      if (aufsicht.alleinBeispiele.length < 12) {
        const u = PS.Cal.time(S);
        aufsicht.alleinBeispiele.push({ day: S.day, c: c.id, st, from: PS.Life.locOf(c), to: e.to, group: e.group || null,
          ziel: (c.goal && c.goal.action) || null, uhr: u.h + ':' + u.m,
          wo: String(new Error().stack).split('\n').slice(2, 9).map((l) => l.trim().replace(/^at /, '').replace(/\(.*[\\/]/, '(')).join(' < ') });
      }
    } catch (err) { /* die Messung stört das Spiel nie */ }
  });
}
function aufsichtProbe(PS, S) {
  const now = PS.Sim.gameNow(S);
  const dt = aufsichtG == null ? 0 : now - aufsichtG;
  aufsichtG = now;
  if (!(dt > 0) || dt > 120) { alleinSeit.clear(); return; }
  const grp = (l) => PS.Life.groupOf(l), da = new Set();
  // Regie (hd-7): Die eigene Familie wartet auf das Kind, auch die Aufsicht schickt niemanden los; danach beginnen ihre
  // Zeiten neu. Diese Zeit zählt nicht als „allein“ (eigene Summe regieS).
  const regie = !!(PS.Regie && PS.Regie.active && PS.Regie.active(S));
  if (regie) aufsicht.regieS += dt;
  for (const x of S.chars) if (GROSS_ST.indexOf(PS.Life.stage(x)) >= 0 && x.mode !== 'travel') da.add(grp(PS.Life.locOf(x)));
  for (const b of S.chars) {
    const st = PS.Life.stage(b);
    if ((st !== 'baby' && st !== 'kleinkind') || PS.Life.homeOf(b) == null) continue;
    if (regie && PS.Regie.isFamily(b)) { alleinSeit.delete(b.id); continue; }
    const getragen = b.mode === 'carried' && b.carrier && b.carrier.kind === 'char';
    if (b.mode === 'travel' || b.mode === 'held' || b.mode === 'fall' || getragen || da.has(grp(PS.Life.locOf(b)))) { alleinSeit.delete(b.id); continue; }
    const t = (alleinSeit.get(b.id) || 0) + dt;
    alleinSeit.set(b.id, t);
    if (st === 'baby') { aufsicht.babyAlleinS += dt; aufsicht.babyAlleinMax = Math.max(aufsicht.babyAlleinMax, t); }
    else { aufsicht.kkAlleinS += dt; aufsicht.kkAlleinMax = Math.max(aufsicht.kkAlleinMax, t); }
    if (t >= 120 && t - dt < 120) {
      aufsicht.alleinUeber120s++;
      if (aufsicht.ueber120Beispiele.length < 8) {
        const u = PS.Cal.time(S);
        aufsicht.ueber120Beispiele.push({ day: S.day, c: b.id, st, wo: PS.Life.locOf(b), mode: b.mode, uhr: u.h + ':' + u.m });
      }
    }
  }
  // Nacht: einmal je Spieltag um 3 Uhr
  const u = PS.Cal.time(S);
  if (u.h !== 3 || nachtTag === S.day) return;
  nachtTag = S.day;
  aufsicht.naechte++;
  for (const c of S.chars) {
    const h = PS.Life.homeOf(c);
    if (h == null || c.mode === 'travel' || grp(PS.Life.locOf(c)) !== grp(h)) continue;
    if (c.mode === 'busy' && c.busy && c.busy.action === 'kern:notschlaf') aufsicht.notschlaf++;
    else if (PS.Sim.isSleeping(c)) aufsicht.bett++;
    else {
      aufsicht.wach++;
      const k = PS.Life.stage(c) + ' ' + c.mode + (c.goal && c.goal.action ? ' ' + c.goal.action : '') + (c.busy && c.busy.action ? ' ' + c.busy.action : '');
      aufsicht.wachWie[k] = (aufsicht.wachWie[k] || 0) + 1;
    }
  }
}

function bigAction(g) {
  let total = 0;
  for (const a of ACTIONS) total += a.weight;
  let r = rnd() * total, a = ACTIONS[0];
  for (const x of ACTIONS) { r -= x.weight; if (r <= 0) { a = x; break; } }
  stats.actions[a.name] = (stats.actions[a.name] || 0) + 1;
  try {
    if (a.fn(g)) stats.actionsOk[a.name] = (stats.actionsOk[a.name] || 0) + 1;
  } catch (e) {
    const m = a.name + ': ' + String(e && e.message || e).slice(0, 160);
    stats.actionErr[m] = (stats.actionErr[m] || 0) + 1;
  }
}

// ---------------------------------------------------------------------------
// Lauf
function packErrors(PS) {
  const errs = PS.Packs.errors();
  const quarantined = PS.Packs.list().filter((p) => p.quarantined).map((p) => p.id);
  return { n: errs.length, quarantined, last: errs.slice(-5).map((e) => (e.id || e.pack || 'kern') + ' ' + (e.where || '') + ': ' + String(e.msg || e.message || '').slice(0, 160)) };
}

function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const gcAvail = typeof global.gc === 'function';
  const rows = [];
  const problems = { roundtrip: [], invariants: new Map(), render: new Map(), core: new Map(), packErrors: new Map(), quarantined: new Set() };
  let g = newGame(null);
  let PS = g.PS;
  aufsichtAbo(PS);
  let w = PS.Debug.watch();
  let fz = PS.Debug.fuzzer(SEED + 1000, { dayToggle: 0, travel: true });
  let fzStats0 = { taps: 0, drags: 0, travels: 0 };
  const totalTicks = Math.round(HOURS * TICKS_PER_H);
  const sessionTicks = SESSION_H > 0 ? Math.round(SESSION_H * TICKS_PER_H) : Infinity;
  let sessionStart = 0;
  let active = true, phaseEnd = rf(20, 180), nextBig = rf(20, 90);
  let realT = 0;
  let lastDay = g.S.day || 0;
  let dayTicks = 0, dayMs = 0, dayMax = 0, dayStartWall = Date.now();
  const t0 = Date.now();
  let lastLog = Date.now();
  let partMax = 0, homeMax = 0;
  const seenErrs = { n: 0 };

  const addFz = () => { for (const k of ['taps', 'drags', 'travels']) stats.fuzz[k] += fz.stats[k] - fzStats0[k]; fzStats0 = Object.assign({}, fz.stats); };

  function restart() {
    fz.finish(g.S);
    addFz();
    const text = JSON.stringify(PS.Save.serialize(g.S));
    // Eltern schalten beim Neustart manchmal ein Pack ab oder wieder an (wirkt nach Neustart)
    if (rnd() < 0.25) {
      if (disabled.length && (rnd() < 0.6 || disabled.length >= 3)) {
        const id = disabled.splice(Math.floor(rnd() * disabled.length), 1)[0];
        stats.packToggles.push('+' + id);
      } else {
        const can = PS.Packs.active().filter((id) => { const d = PS.Packs.def(id); return d && d.canDisable && !PS.Packs.isCore(id); });
        const id = pick(can);
        if (id) { disabled.push(id); stats.packToggles.push('-' + id); }
      }
      probe = null;      // Spielwechsel-Kontext mit derselben Pack-Auswahl
    }
    g = newGame(JSON.parse(text));
    PS = g.PS;
    aufsichtAbo(PS);
    aufsichtG = null;
    w = PS.Debug.watch();
    w.update(g.S);
    fz = PS.Debug.fuzzer(SEED + 1000 + stats.restarts, { dayToggle: 0, travel: true });
    fzStats0 = { taps: 0, drags: 0, travels: 0 };
    stats.restarts++;
  }

  function dayCheckpoint(i) {
    const S = g.S;
    const wall0 = Date.now();
    // Spielstand
    const text = JSON.stringify(PS.Save.serialize(S));
    const gz = zlib.gzipSync(text).length;
    let rt = 'ok';
    try {
      const back = probeLoad(text, PS);
      if (canonSave(back) !== canonSave(text)) {
        const a = canonSave(text), b = canonSave(back);
        let k = 0;
        while (k < a.length && a[k] === b[k]) k++;
        rt = 'verschieden ab ' + k + ': …' + a.slice(Math.max(0, k - 80), k + 60) + ' ⟂ …' + b.slice(Math.max(0, k - 80), k + 60);
      }
    } catch (e) { rt = 'Fehler: ' + String(e && e.message || e).slice(0, 200); }
    if (rt !== 'ok' && problems.roundtrip.length < 20) problems.roundtrip.push({ day: S.day, h: +(realT / 3600).toFixed(2), msg: rt });
    // Invarianten
    const viol = PS.Debug.check(S, w);
    for (const v of viol) { const k = v.replace(/[0-9.]+/g, '#'); problems.invariants.set(k, (problems.invariants.get(k) || 0) + 1); }
    const r = renderProbe(g);
    if (r.err) problems.render.set(r.err, (problems.render.get(r.err) || 0) + 1);
    if (r.nan || r.rng) problems.render.set('NaN/Zufall beim Zeichnen', (problems.render.get('NaN/Zufall beim Zeichnen') || 0) + 1);
    const pe = packErrors(PS);
    for (const q of pe.quarantined) problems.quarantined.add(q);
    if (pe.n > seenErrs.n) { for (const m of pe.last) problems.packErrors.set(m, (problems.packErrors.get(m) || 0) + 1); }
    seenErrs.n = pe.n;
    const c = counts(g);
    const ex = extremes(S);
    if (gcAvail) global.gc();
    const mem = process.memoryUsage();
    const sp = PS.Sprites && PS.Sprites.stats ? PS.Sprites.stats() : {};
    rows.push({
      day: S.day, session: stats.restarts, h: +(realT / 3600).toFixed(3), gameH: +((S.gameTime || 0) / 3600).toFixed(3), season: PS.Cal.season(S),
      msDay: dayMs, ticks: dayTicks, msTick: +(dayMs / Math.max(1, dayTicks)).toFixed(4), msTickMax: +dayMax.toFixed(2),
      heapMB: +(mem.heapUsed / 1048576).toFixed(1), rssMB: +(mem.rss / 1048576).toFixed(1),
      objects: c.objects, maxLoc: c.maxLoc, maxLocN: c.maxLocN, home: c.perLoc.zuhause || 0, homeMax,
      kiste: c.kiste, kisteE: c.kisteE, album: c.album, chars: c.chars, pets: c.pets, particlesMax: partMax,
      away: c.away, relKeys: c.relKeys, relOrphans: c.relOrphans, extOrphans: c.extOrphans.length, objOrphans: c.objOrphans,
      save: text.length, saveGz: gz, extTotal: Object.values(c.ext).reduce((a, b) => a + b, 0),
      cextTotal: Object.values(c.cext).reduce((a, b) => a + b, 0), oextTotal: Object.values(c.oext).reduce((a, b) => a + b, 0),
      runtimeTotal: Object.values(c.runtime).reduce((a, b) => a + b, 0),
      roundtrip: rt === 'ok' ? 1 : 0, violations: viol.length, packErrors: pe.n, quarantined: pe.quarantined.join(' '),
      consoleErr: consoleLog.error, consoleWarn: consoleLog.warn,
      fill: r.fill, drawImage: r.img, recolor: sp.recolor || 0, recolorKB: Math.round((sp.recolorBytes || 0) / 1024),
      maxNum: ex.nums[0] ? ex.nums[0][1] : 0, maxNumPath: ex.nums[0] ? ex.nums[0][0] : '',
      checkMs: Date.now() - wall0,
      _ext: c.ext, _cext: c.cext, _oext: c.oext, _runtime: c.runtime, _perLoc: c.perLoc, _nums: ex.nums, _strs: ex.strs, _viol: viol.slice(0, 5),
    });
    partMax = 0; homeMax = 0;
    // Speicher des Tests selbst klein halten (sonst wächst der Heap durch die Messreihe): Einzelheiten nur in der
    // letzten Zeile, Werte je Pack nur in jeder 10. Zeile
    const prev = rows[rows.length - 2];
    if (prev) {
      for (const k of ['_perLoc', '_nums', '_strs', '_viol']) delete prev[k];
      if ((rows.length - 2) % 10) for (const k of ['_ext', '_cext', '_oext', '_runtime']) delete prev[k];
    }
  }

  for (let i = 0; i < totalTicks; i++) {
    const S = g.S;
    // Kind: aktiv (Fuzz) oder Pause
    if (realT >= phaseEnd) {
      active = !active;
      if (!active) fz.finish(S);
      phaseEnd = realT + (active ? rf(20, 180) : rf(30, 400));
    }
    if (realT >= nextBig) {
      PS.state = S;
      bigAction(g);
      nextBig = realT + rf(15, 120);
    }
    const a = process.hrtime.bigint();
    try {
      if (active) fz.step(S);
      PS.Sim.update(S, DT);
    } catch (e) {
      const m = String(e && e.stack || e).split('\n').slice(0, 4).join(' | ');
      problems.core.set(m, (problems.core.get(m) || 0) + 1);
    }
    w.update(S);
    const ms = Number(process.hrtime.bigint() - a) / 1e6;
    dayMs += ms; dayTicks++;
    if (ms > dayMax) dayMax = ms;
    if (S.particles.length > partMax) partMax = S.particles.length;
    if (i % 50 === 0) { let n = 0; for (const o of S.objects) if ((o.loc || 'zuhause') === 'zuhause') n++; if (n > homeMax) homeMax = n; }
    if (i % 20 === 0) { try { aufsichtProbe(PS, S); } catch (e) { /* Messung */ } }
    realT += DT;
    if ((S.day || 0) !== lastDay) {
      dayCheckpoint(i);
      lastDay = S.day || 0;
      dayTicks = 0; dayMs = 0; dayMax = 0;
    }
    if (i - sessionStart >= sessionTicks) { restart(); sessionStart = i; }
    if (i > 0 && i % FLUSH_TICKS === 0) finish(rows, problems, (Date.now() - t0) / 1000, realT / 3600);   // Zwischenstand
    if (!QUIET && Date.now() - lastLog > 30000) {
      lastLog = Date.now();
      const last = rows[rows.length - 1] || {};
      console.log('[seed ' + SEED + '] ' + (realT / 3600).toFixed(1) + ' h  Tag ' + g.S.day + '  ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s  Stand ' +
        (last.save || 0) + ' B  Heap ' + (last.heapMB || 0) + ' MB  ms/Tick ' + (last.msTick || 0) + '  Objekte ' + (last.objects || 0) + '  Fehler ' + (last.packErrors || 0));
    }
  }
  fz.finish(g.S);
  addFz();
  dayCheckpoint(totalTicks);
  // Spielstand am Ende (zum Nachsehen, was gewachsen ist) und Objekte je Ort und Typ
  fs.writeFileSync(path.join(OUT, 'dauer-' + SEED + '-stand.json'), JSON.stringify(PS.Save.serialize(g.S)));
  const wall = (Date.now() - t0) / 1000;
  return finish(rows, problems, wall, null);
}

// ---------------------------------------------------------------------------
// Auswertung: Steigung je 100 h (kleinste Quadrate über die zweite Hälfte, nach dem Einschwingen)
function slope(rows, key) {
  const pts = rows.slice(Math.floor(rows.length / 2)).filter((r) => typeof r[key] === 'number');
  const n = pts.length;
  if (n < 3) return 0;
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (const r of pts) { sx += r.h; sy += r[key]; sxx += r.h * r.h; sxy += r.h * r[key]; }
  const d = n * sxx - sx * sx;
  return d ? ((n * sxy - sx * sy) / d) * 100 : 0;
}
const fmt = (v) => (Math.abs(v) >= 100 ? Math.round(v) : +v.toFixed(Math.abs(v) >= 1 ? 2 : 4));

// partialH: Zwischenstand bei so vielen Stunden (Dateien werden überschrieben, nichts ausgegeben)
function finish(rows, problems, wall, partialH) {
  const doneH = partialH || HOURS;
  const name = 'dauer-' + SEED;
  const KEYS = ['h', 'day', 'session', 'gameH', 'season', 'msDay', 'ticks', 'msTick', 'msTickMax', 'heapMB', 'rssMB', 'objects', 'maxLoc', 'maxLocN', 'home', 'homeMax', 'kiste', 'kisteE', 'album',
    'chars', 'pets', 'particlesMax', 'away', 'relKeys', 'relOrphans', 'extOrphans', 'objOrphans', 'save', 'saveGz', 'extTotal', 'cextTotal', 'oextTotal', 'runtimeTotal',
    'roundtrip', 'violations', 'packErrors', 'quarantined', 'consoleErr', 'consoleWarn', 'fill', 'drawImage', 'recolor', 'recolorKB', 'maxNum', 'maxNumPath', 'checkMs'];
  const csv = [KEYS.join(';')].concat(rows.map((r) => KEYS.map((k) => String(r[k] == null ? '' : r[k]).replace(/;/g, ',')).join(';'))).join('\n') + '\n';
  fs.writeFileSync(path.join(OUT, name + '.csv'), csv);

  const first = rows[Math.min(rows.length - 1, 2)] || {}, last = rows[rows.length - 1] || {};
  const TREND = ['save', 'saveGz', 'extTotal', 'cextTotal', 'oextTotal', 'runtimeTotal', 'objects', 'maxLocN', 'home', 'homeMax', 'kiste', 'kisteE', 'album', 'chars', 'pets', 'away', 'relKeys', 'heapMB', 'msDay', 'msTick', 'recolor', 'packErrors', 'consoleWarn', 'consoleErr'];
  const trend = {};
  for (const k of TREND) trend[k] = { start: first[k], end: last[k], max: Math.max(...rows.map((r) => r[k] || 0)), per100h: fmt(slope(rows, k)) };
  // ext je Pack: Start, Ende, Höchstwert, Steigung
  const packTrend = (key) => {
    const out = {};
    const ids = new Set();
    const have = rows.filter((r) => r[key]);
    for (const r of have) for (const k in r[key]) ids.add(k);
    for (const id of ids) {
      const series = have.map((r) => ({ h: r.h, v: r[key][id] || 0 }));
      const s = slope(series.map((x) => ({ h: x.h, v: x.v })), 'v');
      const f0 = have[Math.min(have.length - 1, 1)] || {};
      out[id] = { start: (f0[key] || {})[id] || 0, end: (last[key] || {})[id] || 0, max: Math.max(...series.map((x) => x.v)), per100h: fmt(s) };
    }
    return out;
  };
  const ext = packTrend('_ext'), cext = packTrend('_cext'), oext = packTrend('_oext'), runtime = packTrend('_runtime');
  // Heap innerhalb einer Sitzung (neue Kontexte hält V8 in Node teils fest, darum nicht über Neustarts hinweg)
  const sess = new Map();
  for (const r of rows) { const e = sess.get(r.session) || { a: r, b: r }; e.b = r; sess.set(r.session, e); }
  let dHeap = 0, dH = 0;
  for (const e of sess.values()) if (e.b.h - e.a.h > 0.2) { dHeap += e.b.heapMB - e.a.heapMB; dH += e.b.h - e.a.h; }
  trend.heapInSession = { start: '', end: '', max: '', per100h: dH ? fmt((dHeap / dH) * 100) : 0 };
  const rtFails = rows.filter((r) => !r.roundtrip).length;
  const violDays = rows.filter((r) => r.violations).length;
  const report = {
    seed: SEED, hours: HOURS, sessionH: SESSION_H, days: last.day, gameDaysPerHour: +(last.day / Math.max(0.001, last.h)).toFixed(2),
    reachedH: +doneH.toFixed(2), partial: !!partialH,
    computeS: +wall.toFixed(1), computeSPerHour: +(wall / Math.max(0.001, doneH)).toFixed(1),
    trend, ext, cext, oext, runtime,
    roundtripFails: rtFails, violationDays: violDays,
    problems: {
      roundtrip: problems.roundtrip, invariants: Object.fromEntries(problems.invariants), render: Object.fromEntries(problems.render),
      core: Object.fromEntries(problems.core), packErrors: Object.fromEntries(problems.packErrors), quarantined: [...problems.quarantined],
      console: Object.fromEntries([...consoleLog.msgs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30)),
    },
    stats, aufsicht, disabledAtEnd: disabled, lastExtremes: { nums: last._nums, strs: last._strs }, lastPerLoc: last._perLoc,
    rows: rows.map((r) => { const o = {}; for (const k in r) if (k[0] !== '_' || k === '_ext') o[k] = r[k]; return o; }),
  };
  fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(report, null, 1));

  // Kurzfassung
  const L = [];
  L.push('# Dauertest Seed ' + SEED + ': ' + (partialH ? 'Zwischenstand ' + doneH.toFixed(0) + ' von ' : '') + HOURS + ' Spielstunden', '');
  L.push('- Spieltage: ' + last.day + ' (' + report.gameDaysPerHour + ' je Stunde), Sitzung ' + (SESSION_H || '∞') + ' h, Neustarts ' + stats.restarts +
    ', Pack an/aus: ' + (stats.packToggles.join(' ') || '–'));
  L.push('- Rechenzeit: ' + report.computeS + ' s (' + report.computeSPerHour + ' s je Spielstunde)');
  L.push('- Hin und zurück: ' + (rtFails ? rtFails + ' Tage verschieden' : 'alle ' + rows.length + ' Tage gleich') +
    '; Invarianten: ' + (violDays ? violDays + ' Tage mit Verstößen' : 'immer eingehalten'));
  L.push('- Pack-Fehler gesamt: ' + last.packErrors + ', Quarantäne: ' + (report.problems.quarantined.join(', ') || 'keine') +
    ', Kern-Ausnahmen: ' + Object.keys(report.problems.core).length + ', Zeichenfehler: ' + Object.keys(report.problems.render).length);
  L.push('- Eingaben: ' + JSON.stringify(stats.fuzz) + ', große Handlungen: ' + Object.values(stats.actions).reduce((a, b) => a + b, 0));
  L.push('- Aufsicht: Kinder von selbst allein los ' + aufsicht.allein + ' (von ' + aufsicht.kleinReisen + ' Reisen Kleiner ohne Befehl; zu einer Großen am Ziel ' +
    aufsicht.alleinZuGrosser + '), Baby allein ' + Math.round(aufsicht.babyAlleinS) + ' s (längste ' + Math.round(aufsicht.babyAlleinMax) + ' s), Kleinkind allein ' +
    Math.round(aufsicht.kkAlleinS) + ' s (längste ' + Math.round(aufsicht.kkAlleinMax) + ' s), über 2 min allein ' + aufsicht.alleinUeber120s + 'x' +
    (aufsicht.regieS > 0 ? '; Regie an ' + Math.round(aufsicht.regieS) + ' s (die Familie wartet, zählt nicht)' : ''));
  L.push('- Nächte (3 Uhr, Bewohner daheim): ' + aufsicht.naechte + ' Nächte, im Bett ' + aufsicht.bett + ', Notschlafplatz ' + aufsicht.notschlaf + ', wach ' + aufsicht.wach, '');
  L.push('| Messwert | Start (Tag 3) | Ende | Höchstwert | Steigung je 100 h (2. Hälfte) |', '|---|---:|---:|---:|---:|');
  for (const k of TREND.concat(['heapInSession'])) L.push('| ' + k + ' | ' + trend[k].start + ' | ' + trend[k].end + ' | ' + trend[k].max + ' | ' + trend[k].per100h + ' |');
  const grow = (title, t) => {
    const top = Object.entries(t).filter(([, v]) => v.per100h > 0 || v.end > 2000).sort((a, b) => b[1].per100h - a[1].per100h).slice(0, 10);
    if (!top.length) return;
    L.push('', '### ' + title + ' (wachsend oder > 2 KB)', '', '| Pack | Start | Ende | Max | je 100 h |', '|---|---:|---:|---:|---:|');
    for (const [id, v] of top) L.push('| ' + id + ' | ' + v.start + ' | ' + v.end + ' | ' + v.max + ' | ' + v.per100h + ' |');
  };
  grow('S.ext je Pack (Bytes JSON)', ext);
  grow('ext an Figuren/Tieren je Pack', cext);
  grow('ext an Objekten je Pack', oext);
  grow('Laufzeitfelder S._*', runtime);
  const listProb = (title, obj) => {
    const e = Object.entries(obj || {});
    if (!e.length) return;
    L.push('', '### ' + title, '');
    for (const [m, n] of e.slice(0, 12)) L.push('- ' + n + '× ' + m);
  };
  listProb('Invarianten', report.problems.invariants);
  listProb('Pack-Fehler', report.problems.packErrors);
  listProb('Kern-Ausnahmen', report.problems.core);
  listProb('Zeichnen', report.problems.render);
  listProb('Handlungen mit Fehler', stats.actionErr);
  listProb('Konsole', report.problems.console);
  if (problems.roundtrip.length) { L.push('', '### Hin und zurück', ''); for (const p of problems.roundtrip.slice(0, 5)) L.push('- Tag ' + p.day + ': ' + p.msg); }
  L.push('', 'Größte Zahlen am Ende: ' + (last._nums || []).map(([p, v]) => p + '=' + fmt(v)).join(', '));
  fs.writeFileSync(path.join(OUT, name + '.md'), L.join('\n') + '\n');
  if (partialH) return 0;                  // Zwischenstand: nur die Dateien
  if (!QUIET) console.log(L.join('\n'));
  const bad = rtFails || violDays || report.problems.quarantined.length || Object.keys(report.problems.core).length;
  return bad ? 1 : 0;
}

process.exitCode = main();
