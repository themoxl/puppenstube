// Prüfstand für Node (02 §5, §8): lädt das Spiel je Spiel in einen eigenen vm-Kontext.
//
//   const H = require('../helpers/harness');
//   const g = H.game({ seed: 1 });     // frischer Zustand, eigener Kontext: mehrere Spiele je Test möglich
//   H.game({ packs: ['id'] /* + Kernpacks + requires; [] = nur Kernpacks */, exclude: ['id'], extra: ['datei.js'],
//            strict: true /* Pack-Fehler sofort werfen */, save: daten /* Spielstand statt newState */ })
//   g.PS; g.S;
//   g.run(seconds, dt = 0.1);          // simulieren (merkt sich je Figur, wann sie sich zuletzt bewegt hat)
//   g.check();                         // alle Invarianten, wirft mit genauer Meldung
//   g.roundtrip();                     // serialize → JSON → apply (neues Spiel) → serialize, vergleicht
//   g.reload({ packs, exclude, extra });   // Spielstand in einem neuen Spiel mit anderer Pack-Auswahl laden
//   g.fuzz(seconds, opts);             // zufällige Kinder-Eingaben (PS.Debug.fuzzer), prüft dabei laufend
//   g.dump(); g.hash();                // kanonisches JSON von S (ohne _-Felder und Partikel), SHA-1 davon
//   g.draw(type | 'scene:<name>', opts)   // Zähl-Kontext: { fillRect, drawImage, alpha, rngCalls, nan, other, hash }
//                                      // Typ zusätzlich: sprites (gezeichnete Frames), missing (fehlende Frames)
//   g.rank(c);                         // Autonomie-Pläne einer Figur, sortiert (PS.Sim.Autonomy.rank)
//   H.load(opts) / H.loadGlobal(opts)  // nur laden; aktiviert die Packs (opts.activate: false = nicht)
//   H.game({ art: false })             // keine Bilddaten laden (Standard: laden, sobald PS.ArtData.fromAseprite da ist)
//   H.artSheets(opts)                  // alle art/*.json der gewählten Packs und von src/core-art: [{ pack, file, json }]
//
// HD-Sprites (plan/04 §9.1): Nach den Skripten liest load() für src/core-art (Pack-Name 'kern') und jedes gewählte
// Pack die Dateien art/*.json (nicht die PNGs; die Größe steht in meta.size), rechnet sie mit
// PS.ArtData.fromAseprite (gleiche Umrechnung wie der Bau) in Frame-Tupel um, fügt die Blätter eines Packs zu einem
// Eintrag zusammen und ruft PS.ArtData.add. Seiten sind Schein-Bilder { width, height, name: '<pack>-<seite>',
// fake: true }; PS.Sprites.load() ist unter Node sofort fertig. Jeder Frame wird mit PS.Debug.nameImage
// (Seite + Quellrechteck → Name) angemeldet, damit das drawImage-Protokoll Frame-Namen zeigt.
//
// Prüfstand-Hashes (Vergleichswerte in test/fixtures/golden.json):
//   node test/helpers/harness.js golden                      # aktuelle Hashes ausgeben
//   node test/helpers/harness.js golden --write <datei> --grund "<warum>"
//
// Invarianten, Fuzz und Zähl-Kontext stehen in src/core/70-debug.js (PS.Debug), damit Browser-Smoke und
// Node gleich prüfen. Dieser Harness liefert Laden, Fassade, dump, Szenen und Hashes.
'use strict';
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..');

// ---------------------------------------------------------------------------
// Dateien in Ladereihenfolge: Erkennungsregel aus 02 §3, gleich wie tools/build.py
// (test/core/manifest.test.js vergleicht beide):
//   1. src/core/*.js
//   2. src/packs/NN-<id>.js und src/packs/NN-<id>/**/*.js; Namen mit _ am Anfang werden übersprungen
//   3. src/boot/*.js
// jeweils nach dem Pfad sortiert (ASCII). Die Kernpacks grundhaus und katze sind immer dabei.
const CORE_PACKS = ['grundhaus', 'katze'];
const PACK_NAME = /^[0-9][0-9]-([^/]+?)(\.js)?$/;
const REQUIRES = /\brequires\s*:\s*\[([^\]]*)\]/g;
const PACK_ID = /['"]([a-z][a-z0-9-]*)['"]/g;
const byPath = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

function discover(root) {
  const src = path.join(root, 'src');
  const plain = (folder) => {
    const d = path.join(src, folder);
    if (!fs.existsSync(d)) return [];
    return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.js'))
      .map((e) => 'src/' + folder + '/' + e.name).sort(byPath);
  };
  const packs = [];
  const pdir = path.join(src, 'packs');
  const walk = (dir, rel, id) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name[0] === '_') continue;
      const r = rel + '/' + e.name;
      if (e.isDirectory()) walk(path.join(dir, e.name), r, id);
      else if (e.isFile() && e.name.endsWith('.js')) packs.push({ file: 'src/packs/' + r, id });
    }
  };
  if (fs.existsSync(pdir)) {
    for (const e of fs.readdirSync(pdir, { withFileTypes: true })) {
      const m = PACK_NAME.exec(e.name);
      if (e.name[0] === '_' || !m) continue;
      if (e.isFile() && e.name.endsWith('.js')) packs.push({ file: 'src/packs/' + e.name, id: m[1] });
      else if (e.isDirectory() && !m[2]) walk(path.join(pdir, e.name), e.name, m[1]);
    }
    packs.sort((a, b) => byPath(a.file, b.file));
  }
  return { core: plain('core'), packs, boot: plain('boot') };
}

function packRequires(root, packs, id) {
  const out = [];
  for (const p of packs) {
    if (p.id !== id) continue;
    const code = fs.readFileSync(path.join(root, p.file), 'utf8');
    for (const m of code.matchAll(REQUIRES)) {
      for (const r of m[1].matchAll(PACK_ID)) if (!out.includes(r[1])) out.push(r[1]);
    }
  }
  return out;
}

// opts.packs: undefined/'all' = alle Packs; Liste = diese + Kernpacks + ihre requires ([] = nur Kernpacks).
// opts.exclude: diese Packs weglassen (Kernpacks nie). Unbekannte Packs → Fehler. opts.root: anderer Projektordner.
function selectPacks(root, packs, only, exclude) {
  const ids = [];
  for (const p of packs) if (!ids.includes(p.id)) ids.push(p.id);
  for (const [name, list] of [['packs', only], ['exclude', exclude]]) {
    const unknown = (list || []).filter((p) => !ids.includes(p));
    if (unknown.length) throw new Error(name + ': unbekanntes Pack ' + unknown.join(', ') + ' (vorhanden: ' + (ids.join(', ') || 'keine') + ')');
  }
  let chosen;
  if (!only) chosen = new Set(ids);
  else {
    chosen = new Set();
    const todo = CORE_PACKS.filter((p) => ids.includes(p)).concat(only);
    while (todo.length) {
      const p = todo.pop();
      if (chosen.has(p)) continue;
      chosen.add(p);
      for (const r of packRequires(root, packs, p)) if (ids.includes(r)) todo.push(r);
    }
  }
  for (const p of exclude || []) if (!CORE_PACKS.includes(p)) chosen.delete(p);
  return ids.filter((p) => chosen.has(p));
}

function files(opts) {
  opts = opts || {};
  const root = opts.root || ROOT;
  const d = discover(root);
  const only = opts.packs == null || opts.packs === 'all' ? null : opts.packs;
  const chosen = selectPacks(root, d.packs, only, opts.exclude);
  return d.core.concat(d.packs.filter((p) => chosen.includes(p.id)).map((p) => p.file), d.boot);
}

// Packs nach der Erkennungsregel: [{ id, files: [...] }] in Ladereihenfolge
function packList(opts) {
  const d = discover((opts && opts.root) || ROOT);
  const out = [];
  for (const p of d.packs) {
    let e = out.find((x) => x.id === p.id);
    if (!e) out.push((e = { id: p.id, files: [] }));
    e.files.push(p.file);
  }
  return out;
}

const scriptCache = new Map();
function script(rel) {
  const abs = path.resolve(ROOT, rel);
  const st = fs.statSync(abs);
  const hit = scriptCache.get(abs);
  if (hit && hit.mtime === st.mtimeMs && hit.size === st.size) return hit.script;
  const s = new vm.Script(fs.readFileSync(abs, 'utf8'), { filename: abs });
  scriptCache.set(abs, { mtime: st.mtimeMs, size: st.size, script: s });
  return s;
}

// Eigener Kontext. DONT_CONTEXTIFY (Node ≥ 22.8) gibt ein normales globales Objekt: ~25× schneller
// als ein kontextifiziertes, weil globale Zugriffe (Math, isFinite …) nicht über Abfangfunktionen laufen.
function newContext(con) {
  const fast = vm.constants && vm.constants.DONT_CONTEXTIFY;
  const ctx = fast ? vm.createContext(fast) : vm.createContext({});
  ctx.console = con || console;
  return ctx;
}

// exclude darf auch Packs nennen, die erst über opts.extra dazukommen (z. B. die Vorlage):
// Die schließt dann die Aktivierung aus, nicht die Dateiauswahl.
function splitExclude(opts) {
  const known = new Set(packList(opts).map((p) => p.id));
  const all = opts.exclude || [];
  return { files: all.filter((id) => known.has(id)), late: all.filter((id) => !known.has(id)), all };
}

function activate(PS, opts, ex) {
  if (opts.activate === false) return PS;
  for (const id of ex.late) if (!PS.Packs.def(id)) throw new Error('exclude: unbekanntes Pack ' + id);
  PS.Packs.activate({ exclude: ex.all, strict: opts.strict !== false });
  return PS;
}

// opts: packs, exclude (siehe files), extra: zusätzliche Dateien (relativ zum Projekt), geladen nach allen anderen;
// activate (Standard true), strict (Standard true: Pack-Fehler werfen), console (Ersatz, z. B. still)
function load(opts) {
  opts = opts || {};
  const ex = splitExclude(opts);
  const ctx = newContext(opts.console);
  const list = files(Object.assign({}, opts, { exclude: ex.files })).concat(opts.extra || []);
  for (const f of list) script(f).runInContext(ctx);
  loadArt(ctx.PS, opts, ex);
  return activate(ctx.PS, opts, ex);
}

// ---------------------------------------------------------------------------
// Bilddaten (plan/04 §9.1)
const CORE_ART = 'src/core-art/art';
const ART_PACK_CORE = 'kern';

// Ordner art/ je Pack: src/packs/NN-<id>/art (Mehr-Datei-Pack oder Ordner neben NN-<id>.js)
function packArtDir(root, list) {
  for (const f of list) {
    const dir = f.split('/').slice(0, 3).join('/').replace(/\.js$/, '');   // src/packs/NN-id(.js)
    if (fs.existsSync(path.join(root, dir, 'art'))) return dir + '/art';
  }
  return null;
}

// Alle Blätter (art/*.json, ohne _*) von src/core-art und den gewählten Packs, in Ladereihenfolge.
// opts wie files(); opts.packs fehlt = alle Packs. Liefert [{ pack, dir, file, name, json }].
function artSheets(opts) {
  opts = opts || {};
  const root = opts.root || ROOT;
  const d = discover(root);
  const only = opts.packs == null || opts.packs === 'all' ? null : opts.packs;
  const chosen = selectPacks(root, d.packs, only, opts.exclude);
  const dirs = [{ pack: ART_PACK_CORE, dir: CORE_ART }];
  for (const id of chosen) {
    const dir = packArtDir(root, d.packs.filter((p) => p.id === id).map((p) => p.file));
    if (dir) dirs.push({ pack: id, dir });
  }
  const out = [];
  for (const e of dirs) {
    const abs = path.join(root, e.dir);
    if (!fs.existsSync(abs)) continue;
    for (const name of fs.readdirSync(abs).filter((n) => n.endsWith('.json') && n[0] !== '_').sort(byPath)) {
      const file = e.dir + '/' + name;
      out.push({ pack: e.pack, dir: e.dir, file, name: name.slice(0, -5), json: JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')) });
    }
  }
  return out;
}

// Blätter eines Packs zu einem ArtData-Eintrag zusammenfügen (eine Seite je Blatt, Tupel[0] = Seitennummer)
function mergeArt(PS, pack, sheets) {
  const all = { pages: [], lazy: [], f: {}, tags: {}, nine: {}, grip: {} };
  for (const sh of sheets) {
    const d = PS.ArtData.fromAseprite(sh.json);
    const base = all.pages.length, size = sh.json.meta.size;
    (d.pages || [null]).forEach((_, i) => {
      all.pages.push({ width: size.w, height: size.h, name: pack + '-' + (base + i), fake: true, sheet: sh.file });
      all.lazy.push(d.lazy ? d.lazy[i] || 0 : 0);
    });
    for (const n in d.f) { const t = d.f[n].slice(); t[0] += base; all.f[n] = t; }
    Object.assign(all.tags, d.tags || {});
    Object.assign(all.nine, d.nine || {});
    Object.assign(all.grip, d.grip || {});
  }
  return all;
}

function loadArt(PS, opts, ex) {
  if (opts.art === false || !PS.ArtData || typeof PS.ArtData.fromAseprite !== 'function') return;
  const byPack = new Map();
  for (const sh of artSheets(Object.assign({}, opts, { exclude: ex.files }))) {
    if (!byPack.has(sh.pack)) byPack.set(sh.pack, []);
    byPack.get(sh.pack).push(sh);
  }
  for (const [pack, list] of byPack) {
    const data = mergeArt(PS, pack, list);
    PS.ArtData.add(pack, data);
    if (PS.Debug && PS.Debug.nameImage) {
      for (const n in data.f) { const t = data.f[n]; PS.Debug.nameImage(data.pages[t[0]], t[1], t[2], t[3], t[4], n); }
    }
  }
  if (PS.Sprites && typeof PS.Sprites.load === 'function') {
    const p = PS.Sprites.load({ node: true });
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }
}

// Alle Dateien in den Kontext des Aufrufers laden (globalThis.PS), für Tests, die mit
// deepStrictEqual gegen eigene Objekt-Literale vergleichen (der vm-Kontext hat eigene Prototypen).
// require lädt jede Datei nur einmal je Prozess; die Packs werden einmal aktiviert.
function loadGlobal(opts) {
  opts = opts || {};
  const ex = splitExclude(opts);
  for (const f of files(Object.assign({}, opts, { exclude: ex.files })).concat(opts.extra || [])) require(path.join(ROOT, f));
  if (globalThis.PS.Packs.activated()) return globalThis.PS;
  loadArt(globalThis.PS, opts, ex);
  return activate(globalThis.PS, opts, ex);
}

// ---------------------------------------------------------------------------
// Kanonisches JSON: Schlüssel sortiert, ohne Felder mit _ (Laufzeit) und ohne S.particles.
// Hängt bewusst nicht am Spielstandformat (Spur B darf es ändern, ohne den Hash zu berühren).
function canon(v, top) {
  if (v === null || typeof v !== 'object') {
    const s = JSON.stringify(v);
    return s === undefined ? 'null' : s;
  }
  if (Array.isArray(v)) return '[' + v.map((x) => canon(x, false)).join(',') + ']';
  const keys = Object.keys(v).filter((k) => k[0] !== '_' && !(top && k === 'particles') &&
    v[k] !== undefined && typeof v[k] !== 'function').sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canon(v[k], false)).join(',') + '}';
}
const dump = (S) => canon(S, true);
// Spielstand ohne Speicherzeitpunkt, kanonisch (für roundtrip)
const canonSave = (data) => { const d = Object.assign({}, data); delete d.gespeichert; return canon(d, false); };
const sha1 = (s) => crypto.createHash('sha1').update(s).digest('hex');

// ---------------------------------------------------------------------------
// Szenen für den Zeichen-Hash. Feste Uhrzeit, Spielzeit, Kamera und Breite; die ganze Welt
// (ganze Welt, PS.WORLD_W 554 px) ohne UI-Schicht. Jede Szene baut ihren Zustand selbst aus einem frischen Spiel.
const VIEW = { camX: 0, viewW: 554, H: 216, extra: 0 };   // Kernpflege: Welt 504 → 554
const SCENE_SEED = 7;

function cmd(PS) { return PS.Sim.Cmd; }
function useNow(PS, S, charId, objId, slot) {
  const c = PS.Sim.findChar(S, charId), o = PS.Sim.findObj(S, objId);
  if (!c || !o) throw new Error('Szene: ' + charId + ' oder ' + objId + ' fehlt');
  PS.Sim._internal.beginUse(S, c, o.id, slot || 0);
  return c;
}
function particle(kind, x, y, t, life, seed, color) {
  return { kind, x, y, vx: 0, vy: 0, t, life, color: color || null, g: 0, floor: null, seed };
}
function cat(S) { return Array.isArray(S.pets) ? S.pets[0] || null : null; }

const SCENES = {
  // Tag: Startaufstellung, Kind ausgewählt, Mama mit Gedankenblase, einige Partikel
  tag: [function (PS, S) {
    S.clock = 0.3;
    S.time = 123.4;
    S.selectedId = 'kind';
    PS.Sim.findChar(S, 'mama').bubble = { icon: 'hunger', t: 1 };
    S.particles.push(
      particle('heart', 120, 150, 0.2, 1.5, 0.1), particle('note', 250, 140, 0.4, 1.4, 0.3),
      particle('star', 300, 80, 0.1, 1.6, 0.5), particle('flower', 30, 170, 0.9, 1.5, 0.7),
      particle('zzz', 180, 160, 0.5, 2, 0.2), particle('sparkle', 410, 150, 0.3, 1, 0.4, '#f49ac1'),
      particle('bubble', 320, 100, 0.2, 1.5, 0.6), particle('steam', 70, 165, 0.6, 1.4, 0.8),
      particle('sand', 445, 185, 0.1, 0.8, 0.9), particle('paint', 265, 98, 0.2, 1.2, 0.35),
      particle('leaf', 470, 140, 1.2, 2.6, 0.75), particle('apple', 466, 170, 0.5, 3, 0.15),
      particle('toy', 285, 170, 0.3, 1.4, 0.55), particle('letter', 28, 160, 0.4, 2, 0.05));
  }],
  // Nacht: Lampen, Fernseher, Puppenhaus und Radio an, Vorhang zu, Papa und Kind schlafen
  nacht: [function (PS, S) {
    S.clock = 0.85;
    S.time = 321.5;
    for (const id of ['deckenlampe_kueche', 'deckenlampe_bad', 'stehlampe', 'fernseher', 'puppenhaus', 'radio', 'kinderfenster']) {
      PS.Sim.findObj(S, id).state.on = true;
    }
    useNow(PS, S, 'papa', 'doppelbett', 0);
    useNow(PS, S, 'kind', 'kinderbett', 0);
  }],
  // Posen: jede Möbel-Pose einmal, dazu Tragen, Fallen, Laufen, Winken, Reden, Stimmungen
  posen: [
    [['mama', 'badewanne'], ['papa', 'doppelbett', 1], ['kind', 'schaukel']],
    [['mama', 'kuehlschrank'], ['papa', 'esstisch', 1], ['kind', 'staffelei']],
    [['mama', 'herd'], ['papa', 'regal'], ['kind', 'sandkasten', 1]],
    [['mama', 'radio'], ['papa', 'fernseher'], ['kind', 'schaukelpferd']],
    [['mama', 'waschbecken'], ['papa', 'sofa', 1], ['kind', 'spielkiste']],
    [['mama', 'toilette'], ['papa', 'kleiderschrank'], ['kind', 'puppenhaus']],
  ].map((list, i) => function (PS, S) {
    S.clock = 0.3;
    S.time = 40 + i * 1.7;
    for (const [c, o, slot] of list) useNow(PS, S, c, o, slot);
  }).concat([
    function (PS, S) {
      S.clock = 0.3;
      S.time = 61.2;
      const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => PS.Sim.findChar(S, id));
      cmd(PS).pickUp(S, mama);
      cmd(PS).hold(S, mama, 250, 60);
      cmd(PS).pickUp(S, papa);
      cmd(PS).hold(S, papa, 100, 100);
      cmd(PS).drop(S, papa, 100, 100);
      cmd(PS).goto(S, kind, 0, 450);
      kind.anim = 1.3;
      const k = cat(S);
      if (k) { cmd(PS).pickUp(S, k); cmd(PS).hold(S, k, 330, 150); }
    },
    function (PS, S) {
      S.clock = 0.3;
      S.time = 77.7;
      const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => PS.Sim.findChar(S, id));
      for (const n of PS.NEEDS) { mama.needs[n] = 12; papa.needs[n] = 50; kind.needs[n] = 90; }
      kind.emote = { kind: 'wave', t: 0.3, dur: 1 };
      papa.emote = { kind: 'happy', t: 0.2, dur: 1 };
      mama.talkT = 1;
      mama.anim = 0.12;
      S.selectedId = 'mama';
      mama.bubble = { icon: 'energy', t: 0.8 };
    },
  ]),
};

// Ein Bild einer Szene in den Zähl-Kontext zeichnen; liefert Zähler und das Protokoll
function drawScene(name, opts) {
  const steps = SCENES[name];
  if (!steps) throw new Error('unbekannte Szene: ' + name);
  const total = { fillRect: 0, drawImage: 0, alpha: 0, rngCalls: 0, nan: 0, other: {}, frames: 0 };
  const log = [];
  for (const setup of steps) {
    const PS = load(opts);
    PS.U.seed(SCENE_SEED);
    const S = PS.Sim.newState();
    PS.state = S;
    setup(PS, S);
    const r = drawState(PS, S, Object.assign({}, VIEW), { log: true });
    for (const k of ['fillRect', 'drawImage', 'alpha', 'rngCalls', 'nan']) total[k] += r[k];
    for (const k in r.other) total.other[k] = (total.other[k] || 0) + r.other[k];
    total.frames++;
    log.push(r.log.join('\n'));
  }
  total.hash = sha1(log.join('\n#\n'));
  return total;
}

function drawState(PS, S, view, opts) {
  const cc = PS.Debug.countingContext({ log: !!(opts && opts.log) });
  const r0 = PS.U.rngCalls();
  PS.Render.frame(cc, S, view, { maxZ: PS.Z.UI - 1 });
  return {
    fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage || 0, alpha: cc.counts.alpha, nan: cc.counts.nan,
    rngCalls: PS.U.rngCalls() - r0, other: cc.counts.other, log: cc.log,
  };
}

// ---------------------------------------------------------------------------
// Spiel-Fassade
function game(opts) {
  opts = opts || {};
  const PS = load(opts);
  PS.U.seed(opts.seed != null ? opts.seed : 1);
  const S = opts.save ? PS.Save.apply(opts.save) : PS.Sim.newState();
  PS.state = S;
  const w = PS.Debug.watch();
  w.update(S);
  const saved = () => JSON.parse(JSON.stringify(PS.Save.serialize(g.S)));

  const g = {
    PS, S, opts,
    run(seconds, dt) {
      dt = dt || 0.1;
      const n = Math.round(seconds / dt);
      for (let i = 0; i < n; i++) {
        PS.Sim.update(g.S, dt);
        w.update(g.S);
      }
      return g;
    },
    // Invarianten; wirft mit allen Verstößen
    check() {
      const v = PS.Debug.check(g.S, w);
      if (v.length) throw new Error('Invarianten verletzt bei t=' + g.S.time.toFixed(1) + ' s:\n  ' + v.join('\n  '));
      return g;
    },
    violations() { return PS.Debug.check(g.S, w); },
    // Zufällige Kinder-Eingaben; prüft alle checkEvery Sekunden die Invarianten.
    // fuzzOpts: { seed, taps, drags, dayToggle, checkEvery = 1, renderEvery = 0 (Ticks) }
    fuzz(seconds, fuzzOpts) {
      fuzzOpts = fuzzOpts || {};
      const dt = 0.1;
      const fz = PS.Debug.fuzzer(fuzzOpts.seed != null ? fuzzOpts.seed : 1000 + (opts.seed || 1), fuzzOpts);
      const saved = PS.Debug.silence();
      const n = Math.round(seconds / dt);
      const every = Math.max(1, Math.round((fuzzOpts.checkEvery || 1) / dt));
      const cc = fuzzOpts.renderEvery ? PS.Debug.countingContext() : null;
      try {
        PS.state = g.S;
        for (let i = 0; i < n; i++) {
          fz.step(g.S);
          PS.Sim.update(g.S, dt);
          w.update(g.S);
          if (cc && i % fuzzOpts.renderEvery === 0) {
            const r0 = PS.U.rngCalls();
            cc.reset();
            PS.Render.frame(cc, g.S, VIEW, { maxZ: PS.Z.UI - 1 });
            if (PS.U.rngCalls() !== r0) throw new Error('Zeichnen ruft den Spielzufall auf (t=' + g.S.time.toFixed(1) + ')');
            if (cc.counts.nan) throw new Error('Zeichnen mit NaN-Koordinaten (t=' + g.S.time.toFixed(1) + ')');
          }
          if (i % every === every - 1) g.check();
        }
        fz.finish(g.S);
      } finally {
        PS.Debug.restore(saved);
      }
      g.check();
      return fz.stats;
    },
    // Spielstand hin und zurück: speichern, in einem neuen Spiel (gleiche Packs) laden, wieder speichern.
    // Beide Stände müssen gleich sein (ohne Zeitstempel). Der Zufall dieses Spiels bleibt unberührt.
    roundtrip() {
      const a = saved();
      const g2 = game(Object.assign({}, opts, { save: a }));
      const b = JSON.parse(JSON.stringify(g2.PS.Save.serialize(g2.S)));
      const ca = canonSave(a), cb = canonSave(b);
      if (ca !== cb) {
        let i = 0;
        while (i < ca.length && ca[i] === cb[i]) i++;
        throw new Error('Spielstand hin und zurück verschieden ab Zeichen ' + i + ':\n  vorher:  …' +
          ca.slice(Math.max(0, i - 60), i + 60) + '\n  nachher: …' + cb.slice(Math.max(0, i - 60), i + 60));
      }
      return g;
    },
    // Spielstand in einem neuen Spiel laden. Übernommen werden seed, packs und extra (falls nicht angegeben),
    // exclude nicht: reload({ exclude: ['x'] }) lädt ohne x, ein weiteres reload() wieder mit x.
    reload(ropts) {
      return game(Object.assign({}, opts, { exclude: [] }, ropts || {}, { save: saved() }));
    },
    rank(c) { return PS.Sim.Autonomy.rank(g.S, c); },
    dump() { return dump(g.S); },
    hash() { return sha1(dump(g.S)); },
    // Typname: ein Objekt dieses Typs in den Zuständen aus/an/offen (Höchstwerte),
    // 'scene:<name>': Szene aus SCENES, sonst: aktueller Zustand (ganze Welt, ohne UI)
    draw(what, dopts) {
      dopts = dopts || {};
      if (typeof what === 'string' && what.indexOf('scene:') === 0) return drawScene(what.slice(6), opts);
      if (typeof what === 'string' && what !== 'state') return drawType(PS, g.S, what, dopts);
      return drawState(PS, g.S, Object.assign({}, VIEW, dopts.view), dopts);
    },
  };
  return g;
}

function drawType(PS, S, type, dopts) {
  if (!PS.TYPES[type]) throw new Error('unbekannter Typ: ' + type);
  const states = dopts.state ? [dopts.state] : [{}, { on: true }, { open: 1 }];
  const out = { fillRect: 0, drawImage: 0, alpha: 0, rngCalls: 0, nan: 0, other: {}, sprites: [], missing: [] };
  const missing0 = missingNow(PS);
  for (const st of states) {
    // wie ein Objekt im Zustand (02 §4.2): Startwerte aus type.state, o.ext vorhanden
    const o = { id: 'probe_' + type, type, loc: 'zuhause', level: 0, x: 100, ext: {},
      state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0.5 }, PS.TYPES[type].state || {}, st) };
    const cc = PS.Debug.countingContext({ sprites: true });
    const r0 = PS.U.rngCalls();
    PS.Art.begin(cc, VIEW);
    PS.Art.drawObject(S, o, !!dopts.night);
    out.fillRect = Math.max(out.fillRect, cc.counts.fillRect);
    out.drawImage = Math.max(out.drawImage, cc.counts.drawImage || 0);
    for (const n of cc.sprites || []) if (!out.sprites.includes(n)) out.sprites.push(n);
    out.alpha += cc.counts.alpha;
    out.nan += cc.counts.nan;
    out.rngCalls += PS.U.rngCalls() - r0;
    for (const k in cc.counts.other) out.other[k] = (out.other[k] || 0) + cc.counts.other[k];
  }
  out.missing = missingSince(PS, missing0);
  return out;
}

// Fehlende Frames (PS.Sprites.stats().missing): Stand merken und neu hinzugekommene Namen liefern
function missingNow(PS) {
  const st = PS.Sprites && typeof PS.Sprites.stats === 'function' ? PS.Sprites.stats() : null;
  return Object.assign({}, (st && st.missing) || {});
}
function missingSince(PS, before) {
  const now = missingNow(PS);
  return Object.keys(now).filter((n) => now[n] > (before[n] || 0)).sort();
}

// ---------------------------------------------------------------------------
// Prüfstand-Hashes
const GOLDEN_SEED = 42;
const GOLDEN_SECONDS = 600;

function golden() {
  const g = game({ seed: GOLDEN_SEED, packs: [] });   // nur Kernpacks: die Hashes hängen nicht an fremden Packs
  g.run(GOLDEN_SECONDS);
  const draw = {}, fillRect = {};
  for (const name of Object.keys(SCENES)) {
    const r = drawScene(name, { packs: [] });
    draw[name] = r.hash;
    fillRect[name] = Math.round(r.fillRect / r.frames);
  }
  return { state: g.hash(), draw, fillRect };
}

// Alle Vergleichswerte: golden.json und golden-<spur>.json (jeder vorhandene Wert zählt)
function goldenFiles() {
  const dir = path.join(ROOT, 'test', 'fixtures');
  return fs.readdirSync(dir).filter((f) => /^golden(-[a-z0-9]+)?\.json$/i.test(f)).sort()
    .map((f) => ({ file: f, data: JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) }));
}

module.exports = { ROOT, CORE_PACKS, files, packList, load, loadGlobal, game, dump, sha1, canon, SCENES, VIEW, drawScene, golden, goldenFiles, GOLDEN_SEED, GOLDEN_SECONDS,
  artSheets, missingNow, missingSince, ART_PACK_CORE };

// ---------------------------------------------------------------------------
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] !== 'golden') {
    console.log('Aufruf: node test/helpers/harness.js golden [--write <datei> --grund "<warum>"]');
    process.exit(2);
  }
  const cur = golden();
  const wi = args.indexOf('--write');
  if (wi < 0) {
    console.log(JSON.stringify(cur, null, 2));
  } else {
    const file = path.resolve(args[wi + 1]);
    const gi = args.indexOf('--grund');
    const grund = gi >= 0 ? args[gi + 1] : '';
    if (!grund) { console.error('--grund "<warum>" fehlt'); process.exit(2); }
    // vorhandene weitere Felder (z. B. ui aus test/core/ui.test.js) bleiben erhalten (Kernpflege)
    const prev = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    const data = Object.assign({}, prev, {
      info: 'Prüfstand (plan/02-architektur.md §5): Zustands-Hash = SHA-1 von H.dump(S) nach U.seed(' + GOLDEN_SEED +
        '), newState und ' + GOLDEN_SECONDS + ' s Simulation (dt 0,1). Zeichen-Hashes = SHA-1 der fillRect-Protokolle ' +
        '(Rasterkoordinaten, Farbe, Alpha) der Szenen aus test/helpers/harness.js, ohne UI-Schicht. ' +
        'fillRect = Rechtecke je Bild (nur zur Information).',
      grund,
    }, cur);
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
    console.log('geschrieben: ' + path.relative(ROOT, file));
  }
}
