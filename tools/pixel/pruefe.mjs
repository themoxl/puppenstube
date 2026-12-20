// Prüft die Grafik-Blätter eines Packs ohne Spiel-Laufzeit (plan/04 §3.1, gleiche Regeln wie tools/art.py).
//
//   node tools/pixel/pruefe.mjs src/packs/NN-id [weitere Ordner …]   Pack-Ordner, sein art/ oder src/core-art
//   node tools/pixel/pruefe.mjs --alle                                 alle Packs mit art/ und src/core-art
//
// Geprüft wird je art/<blatt>.json + <blatt>.png: Hash-Format, PNG-Kopf = meta.size, Frames im Bild, Namen
// nach §2.3, Alpha nur 0/255 (Fehler), Farben aus PAL/RAMPS (sonst Warnung), Schlüsselfarben nur in fig./tier./
// pose./ort.-Frames, frameTags lückenlos (<tag>.0 …) ohne Überlappung und gleich groß, Slices gültig, Symbole
// 14×14, Partikel ≤ 8×8 (Warnung), Ortsbilder 2·L.width × 528, Hand-Dinge mit Griff (Warnung). Liegt eine
// .aseprite daneben, muss ihr Inhalts-Hash in meta.quelle stehen (sonst art-sync.cmd ausführen).
// Exit-Code 1 bei Fehlern, 0 sonst. Warnungen brechen nichts ab.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve as resolvePath, basename, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as lib from './lib.mjs';

const ROOT = resolvePath(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const NAME_RE = /^[A-Za-z0-9_:+-]+(\.[A-Za-z0-9_:+-]+)*$/;
export const RECOLOR = ['fig.', 'tier.', 'pose.', 'ort.'];
const KEY_MARKERS = ['#c040b8', '#40b8c0', '#c8a040', '#a8c840'];
const ORT_H = 528;
const ORT_W = 1560;

const flat = (v) => (Array.isArray(v) ? v.flatMap(flat) : v && typeof v === 'object' ? Object.values(v).flatMap(flat) : [v]);
const hexes = (list) => new Set(list.filter((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)).map((c) => c.toLowerCase()));
const PALETTE = hexes([...Object.values(lib.PAL), ...flat(lib.RAMPS)]);
// Schlüsselrampen: aus lib.KEY, sobald es sie gibt; sonst die grellen Marker aus §3.3. Farben, die auch in einer
// normalen Rampe stehen (z. B. Hautton 2), zählen nicht als Schlüssel.
const KEYS = new Set([...hexes(lib.KEY ? flat(lib.KEY) : KEY_MARKERS)].filter((c) => KEY_MARKERS.includes(c) || !PALETTE.has(c)));

/** PNG-Kopf lesen -> { w, h, type } (ohne Pixel). */
export function pngHeader(file) {
  const b = readFileSync(file);
  if (b.length < 33 || b.readUInt32BE(0) !== 0x89504e47 || b.toString('ascii', 12, 16) !== 'IHDR') throw new Error('kein PNG');
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), type: b[25] };
}

/**
 * Slices auflösen (wie tools/art.py frame_meta): Name = Frame- oder Tag-Name -> nur diese Frames, sonst ab dem
 * Key-Frame für alle folgenden. 'griff' -> grip, 'hit' nur Info, center -> nine, pivot -> Anker (an item.* auch Griff).
 * Koordinaten relativ zum Quell-Frame (Slice-Grenzen + Pivot). -> Array je Frame { pivot?, grip?, nine? }
 */
export function frameMeta(names, frameTags = [], slices = []) {
  const index = new Map(names.map((n, i) => [n, i]));
  const tagged = new Map(frameTags.map((t) => [t.name, t]));
  const meta = names.map(() => ({}));
  const specific = new Set();
  for (const s of slices) {
    const keys = [...(s.keys || [])].sort((a, b) => a.frame - b.frame);
    if (!keys.length) continue;
    let targets, spec = true;
    if (index.has(s.name)) targets = [index.get(s.name)];
    else if (tagged.has(s.name)) { const t = tagged.get(s.name); targets = []; for (let i = t.from; i <= t.to; i++) targets.push(i); }
    else { targets = names.map((_, i) => i); spec = false; }
    for (const i of targets) {
      let key = null;
      for (const k of keys) if (k.frame <= i) key = k;
      if (!key && spec) key = keys[0];
      if (!key || !key.bounds || key.bounds.w <= 0 || key.bounds.h <= 0) continue;
      const m = meta[i];
      const b = key.bounds;
      if (key.center) m.nine = [b.x + key.center.x, b.y + key.center.y, key.center.w, key.center.h];
      if (key.pivot) {
        const pv = [b.x + key.pivot.x, b.y + key.pivot.y];
        if (s.name === 'griff') m.grip = pv;
        else if (s.name === 'hit') { /* nur Info */ } else if (spec || !specific.has(i)) {
          m.pivot = pv;
          if (spec) specific.add(i);
          if (names[i]?.startsWith('item.') && (spec || !m.grip)) m.grip = m.grip || pv;
        }
      }
    }
  }
  return meta;
}

/** Ein Blatt prüfen (Pfad zur .json). -> { errors, warnings, frames } */
export function pruefeBlatt(jsonFile, { pack = basename(dirname(dirname(jsonFile))) } = {}) {
  const errors = [], warnings = [];
  const where = `${pack}: ${basename(jsonFile)}`;
  const E = (m) => errors.push(`${where}: ${m}`);
  const W = (m) => warnings.push(`${where}: ${m}`);
  let json;
  try {
    const text = readFileSync(jsonFile, 'utf8');
    json = JSON.parse(text);
    const keys = [...text.matchAll(/^\s*("(?:[^"\\]|\\.)*")\s*:\s*\{\s*"frame"/gm)].map((m) => JSON.parse(m[1]));
    const dup = keys.filter((k, i) => keys.indexOf(k) !== i);
    if (dup.length) E(`Frame „${dup[0]}“ doppelt`);
  } catch (e) {
    E(`kein gültiges JSON (${e.message})`);
    return { errors, warnings, frames: 0 };
  }
  const { frames, meta } = json || {};
  if (!frames || typeof frames !== 'object' || Array.isArray(frames) || !meta || typeof meta !== 'object') {
    E('„frames“ (Hash-Format) oder „meta“ fehlt');
    return { errors, warnings, frames: 0 };
  }
  const img = join(dirname(jsonFile), meta.image || basename(jsonFile, '.json') + '.png');
  if (!existsSync(img)) { E(`Bild ${basename(img)} fehlt`); return { errors, warnings, frames: 0 }; }
  let head, pic;
  try {
    head = pngHeader(img);
    pic = lib.readPNG(img);
  } catch (e) {
    E(`${basename(img)} nicht lesbar (${e.message})`);
    return { errors, warnings, frames: 0 };
  }
  if (!meta.size || meta.size.w !== head.w || meta.size.h !== head.h) E(`meta.size ${meta.size?.w}×${meta.size?.h} passt nicht zum PNG ${head.w}×${head.h}`);
  const names = Object.keys(frames);
  if (!names.length) E('keine Frames');
  const sizes = [];
  for (const name of names) {
    const fr = frames[name];
    const r = fr && fr.frame;
    if (!r || ![r.x, r.y, r.w, r.h].every(Number.isInteger)) { E(`Frame „${name}“ ohne gültiges frame`); sizes.push(null); continue; }
    if (fr.rotated) E(`Frame „${name}“ ist gedreht (rotated muss false sein)`);
    if (r.w <= 0 || r.h <= 0 || r.x < 0 || r.y < 0 || r.x + r.w > head.w || r.y + r.h > head.h) {
      E(`Frame „${name}“ (${r.x},${r.y} ${r.w}×${r.h}) liegt nicht im Bild ${head.w}×${head.h}`);
      sizes.push(null);
      continue;
    }
    const src = fr.sourceSize || { w: r.w, h: r.h };
    sizes.push(src);
    if (!NAME_RE.test(name)) E(`Frame-Name „${name}“ ungültig (Teile aus a-z A-Z 0-9 _ - : + mit Punkten, §2.3)`);
    // Pixel: Alpha, Farben
    let half = 0;
    const cols = new Set();
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        const p = pic.px[y * pic.w + x];
        if (p === null) continue;
        if (p.length === 9) half++;
        cols.add(p.slice(0, 7).toLowerCase());
      }
    }
    if (half) E(`Frame „${name}“ hat ${half} halbdurchsichtige Pixel (nur Alpha 0 oder 255, §2.5)`);
    const keys = [...cols].filter((c) => KEYS.has(c));
    if (keys.length && !RECOLOR.some((p) => name.startsWith(p))) E(`Frame „${name}“ enthält Schlüsselfarben ${keys.join(', ')} (nur in fig./tier./pose./ort.-Frames, §2.5)`);
    const foreign = [...cols].filter((c) => !PALETTE.has(c) && !KEYS.has(c)).sort();
    if (foreign.length) W(`Frame „${name}“: ${foreign.length} Farben nicht aus der Palette (z. B. ${foreign.slice(0, 3).join(', ')})`);
    const parts = name.split('.');
    if (parts[0] === 'icon' && parts.length >= 2) {
      const want = parts[parts.length - 1] === 'gross' ? 28 : 14;
      if (src.w !== want || src.h !== want) W(`Symbol „${name}“ ist ${src.w}×${src.h}, erwartet ${want}×${want}`);
    }
    if (parts[0] === 'p' && (src.w > 8 || src.h > 8)) W(`Partikel „${name}“ ist ${src.w}×${src.h} (Plan: höchstens 8×8)`);
    if (parts[0] === 'ort' && (parts.length === 2 || (parts.length === 3 && parts[2] === 'nacht'))) {
      if (src.h !== ORT_H || src.w % 2 || src.w > ORT_W) E(`Ortsbild „${name}“ ist ${src.w}×${src.h}, erwartet 2·L.width × ${ORT_H} (≤ ${ORT_W} breit)`);
    }
  }
  // Tags
  const tags = Array.isArray(meta.frameTags) ? meta.frameTags : [];
  const owner = new Map();
  const seenTags = new Set();
  for (const t of tags) {
    if (!t || typeof t.name !== 'string' || !Number.isInteger(t.from) || !Number.isInteger(t.to)) { E('frameTag ohne name/from/to'); continue; }
    if (seenTags.has(t.name)) E(`frameTag „${t.name}“ doppelt`);
    seenTags.add(t.name);
    if (!(t.from >= 0 && t.from <= t.to && t.to < names.length)) { E(`frameTag „${t.name}“ (${t.from}–${t.to}) zeigt auf fehlende Frames`); continue; }
    if (t.direction && !['forward', 'reverse', 'pingpong', 'pingpong_reverse'].includes(t.direction)) E(`frameTag „${t.name}“: Richtung „${t.direction}“ unbekannt`);
    const dims = new Set();
    for (let i = t.from; i <= t.to; i++) {
      if (owner.has(i)) E(`frameTags „${owner.get(i)}“ und „${t.name}“ überlappen (Frame ${names[i]})`);
      owner.set(i, t.name);
      const want = `${t.name}.${i - t.from}`;
      if (names[i] !== want) E(`Frame ${i} im frameTag „${t.name}“ heißt „${names[i]}“, erwartet „${want}“ (lückenlos ab 0)`);
      if (sizes[i]) dims.add(`${sizes[i].w}x${sizes[i].h}`);
    }
    if (dims.size > 1) E(`Frames von „${t.name}“ sind nicht gleich groß`);
  }
  names.forEach((nm, i) => {
    const m = /^(.*)\.(\d+)$/.exec(nm);
    if (m && !owner.has(i) && names.includes(m[1] + '.0') && names.includes(m[1] + '.1')) W(`„${nm}“ sieht nach Animation aus, steht aber in keinem frameTag „${m[1]}“`);
  });
  // Slices
  const slices = Array.isArray(meta.slices) ? meta.slices : [];
  for (const s of slices) {
    for (const k of s.keys || []) {
      if (!k.bounds || ![k.bounds.x, k.bounds.y, k.bounds.w, k.bounds.h].every(Number.isInteger)) { E(`Slice „${s.name}“ hat einen ungültigen Key`); continue; }
      if (!(Number.isInteger(k.frame) && k.frame >= 0 && k.frame < Math.max(1, names.length))) E(`Slice „${s.name}“: Key auf fehlenden Frame ${k.frame}`);
      if (k.bounds.w < 0 || k.bounds.h < 0) E(`Slice „${s.name}“: negative Größe`);
      const c = k.center;
      if (c && (c.x < 0 || c.y < 0 || c.w <= 0 || c.h <= 0 || c.x + c.w > k.bounds.w || c.y + c.h > k.bounds.h)) E(`Slice „${s.name}“: 9-Slice-Mitte liegt nicht in den Grenzen`);
      if (k.pivot && !(Number.isInteger(k.pivot.x) && Number.isInteger(k.pivot.y))) E(`Slice „${s.name}“: Pivot ungültig`);
    }
  }
  const fm = frameMeta(names, tags.filter((t) => t && Number.isInteger(t.from)), slices.filter((s) => Array.isArray(s.keys) && s.keys.every((k) => k.bounds)));
  names.forEach((n, i) => { if (n.startsWith('item.') && !fm[i].grip) W(`Hand-Ding „${n}“ ohne Griff (Slice „griff“ oder Pivot)`); });
  // .aseprite daneben?
  for (const ext of ['.aseprite', '.ase']) {
    const a = jsonFile.replace(/\.json$/, ext);
    if (existsSync(a)) {
      const hash = createHash('sha1').update(readFileSync(a)).digest('hex');
      if (meta.quelle !== hash) E(`${basename(a)} ist neuer als ${basename(jsonFile)} (art-sync.cmd ausführen)`);
    }
  }
  return { errors, warnings, frames: names.length };
}

/** art/-Ordner zu einem Argument: Pack-Ordner, Pack-Datei NN-id.js, art/ selbst oder src/core-art. */
export function artFolder(arg) {
  let p = resolvePath(arg);
  if (p.endsWith('.js')) p = p.slice(0, -3);
  if (basename(p) !== 'art' && existsSync(join(p, 'art'))) p = join(p, 'art');
  return p;
}

/** Alle Blätter eines Ordners prüfen. -> { errors, warnings, sheets, frames } */
export function pruefeOrdner(arg) {
  const dir = artFolder(arg);
  const out = { errors: [], warnings: [], sheets: 0, frames: 0 };
  if (!existsSync(dir) || !statSync(dir).isDirectory()) {
    out.errors.push(`${arg}: kein art/-Ordner`);
    return out;
  }
  const owner = basename(dirname(dir));
  const pack = owner === 'core-art' ? 'core' : owner.replace(/^\d\d-/, '');
  const files = readdirSync(dir).filter((f) => !f.startsWith('_')).sort();
  for (const f of files) {
    const low = f.toLowerCase();
    if ((low.endsWith('.aseprite') || low.endsWith('.ase')) && !files.includes(f.replace(/\.(aseprite|ase)$/i, '.json'))) {
      out.errors.push(`${pack}: ${f} hat kein PNG+JSON daneben (art-sync.cmd ausführen)`);
    }
    if (!low.endsWith('.json')) continue;
    const r = pruefeBlatt(join(dir, f), { pack });
    out.errors.push(...r.errors);
    out.warnings.push(...r.warnings);
    out.sheets++;
    out.frames += r.frames;
  }
  for (const f of files) {
    if (f.endsWith('.js')) out.errors.push(`${pack}: ${f}: kein .js unter art/ (die Erkennungsregel würde es laden)`);
  }
  return out;
}

/** Alle art/-Ordner im Projekt (src/core-art und Packs). */
export function alleOrdner(root = ROOT) {
  const out = [];
  const core = join(root, 'src', 'core-art', 'art');
  if (existsSync(core)) out.push(core);
  const packs = join(root, 'src', 'packs');
  for (const d of existsSync(packs) ? readdirSync(packs).sort() : []) {
    if (/^\d\d-/.test(d) && existsSync(join(packs, d, 'art'))) out.push(join(packs, d, 'art'));
  }
  return out;
}

function main(argv) {
  const args = argv.filter((a) => !a.startsWith('--'));
  const dirs = argv.includes('--alle') ? alleOrdner() : args;
  if (!dirs.length) {
    console.error('Aufruf: node tools/pixel/pruefe.mjs <packOrdner> [...] | --alle');
    return 2;
  }
  let errors = 0, warnings = 0, sheets = 0, frames = 0;
  for (const d of dirs) {
    const r = pruefeOrdner(d);
    for (const w of r.warnings) console.log('Warnung ' + w);
    for (const e of r.errors) console.error('FEHLER ' + e);
    errors += r.errors.length; warnings += r.warnings.length; sheets += r.sheets; frames += r.frames;
  }
  console.log(`${sheets} Blätter, ${frames} Frames: ${errors} Fehler, ${warnings} Warnungen`);
  return errors ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolvePath(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}
