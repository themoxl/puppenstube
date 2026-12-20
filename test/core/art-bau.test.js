// Grafik-Bau (plan/04 §4, §2.1, H1-A): tools/art.py, tools/pixel/pruefe.mjs und kontakt.mjs, Einbettung in
// tools/build.py. Ohne Python werden die Bau-Vergleiche übersprungen; die Prüfdateien liegen in test/fixtures/art/.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const H = require('../helpers/harness');

const FIX = path.join(H.ROOT, 'test', 'fixtures', 'art');
const ART = path.join(H.ROOT, 'tools', 'art.py');
const PY = (() => {
  for (const [cmd, pre] of [['python', []], ['python3', []], ['py', ['-3']]]) {
    const r = spawnSync(cmd, pre.concat(['--version']), { encoding: 'utf8' });
    if (r.status === 0) return { cmd, pre };
  }
  return null;
})();
const noPython = PY ? false : 'Python nicht gefunden';
const py = (args, cwd = H.ROOT) => {
  const r = spawnSync(PY.cmd, PY.pre.concat(args), { encoding: 'utf8', cwd, env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' }) });
  return { status: r.status, out: r.stdout || '', err: r.stderr || '' };
};
const node = (args) => {
  const r = spawnSync(process.execPath, args, { encoding: 'utf8', cwd: H.ROOT });
  return { status: r.status, out: r.stdout || '', err: r.stderr || '' };
};
const esm = (rel) => import(pathToFileURL(path.join(H.ROOT, rel)).href);

const tmp = [];
const tmpdir = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-art-bau-')); tmp.push(d); return d; };
test.after(() => { for (const d of tmp) fs.rmSync(d, { recursive: true, force: true }); });

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

/** Index aus art.py in einem vm-Kontext auswerten -> Map packId -> Daten (wie PS.ArtData.add sie bekommt). */
function evalIndex(js) {
  const got = new Map();
  // JSON-Umweg: Objekte aus dem vm-Kontext haben eigene Prototypen (deepStrictEqual)
  vm.runInNewContext(js, { PS: { ArtData: { add: (id, d) => got.set(id, JSON.parse(JSON.stringify(d))) } } });
  return got;
}

test('Erkennungsregel bleibt sauber: kein .js unter art/ oder art-src/, kein Spiel-Code importiert art-src (§2.1, §9.2)', () => {
  const src = path.join(H.ROOT, 'src');
  const files = walk(src).map((f) => path.relative(H.ROOT, f).split(path.sep).join('/'));
  const bad = files.filter((f) => f.endsWith('.js') && /\/(art|art-src)\//.test(f));
  assert.deepStrictEqual(bad, []);
  // verboten ist das Laden (require/import/fetch/src), nicht die Erwähnung im Kommentar
  const IMPORT = /(?:require\s*\(|import\s*\(|from\s+|fetch\s*\(|src\s*=\s*)['"`][^'"`]*art-src/;
  const imports = files.filter((f) => f.endsWith('.js') && IMPORT.test(fs.readFileSync(path.join(H.ROOT, f), 'utf8')));
  assert.deepStrictEqual(imports, []);
  // Die Erkennungsregel lädt nur .js: Grafik-Ordner ändern die Skriptliste nicht
  assert.ok(H.files({}).every((f) => !/\/art(-src)?\//.test(f)));
});

test('pruefe.mjs: Prüfdateien sauber, kaputtes Blatt meldet jede Regel mit Exit-Code 1', () => {
  const good = ['src/core-art', 'src/packs/10-kochen', 'src/packs/20-wald', 'src/packs/30-puppen']
    .map((p) => path.join(FIX, 'projekt', p));
  const ok = node([path.join('tools', 'pixel', 'pruefe.mjs'), ...good]);
  assert.strictEqual(ok.status, 0, ok.err + ok.out);
  assert.match(ok.out, /4 Blätter, 15 Frames: 0 Fehler, 0 Warnungen/);
  const bad = node([path.join('tools', 'pixel', 'pruefe.mjs'), path.join(FIX, 'kaputt')]);
  assert.strictEqual(bad.status, 1);
  for (const want of ['liegt nicht im Bild', 'halbdurchsichtige', 'ungültig', 'Schlüsselfarben', 'überlappen', 'erwartet „zwei.0“', 'nicht gleich groß']) {
    assert.ok(bad.err.includes(want), want + '\n' + bad.err);
  }
  const repo = node([path.join('tools', 'pixel', 'pruefe.mjs'), '--alle']);
  assert.strictEqual(repo.status, 0, repo.err);
});

test('pruefe.mjs: veraltete .aseprite (meta.quelle) ist ein Fehler', async () => {
  const dir = path.join(tmpdir(), '30-puppen', 'art');
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['puppe.aseprite', 'puppe.png', 'puppe.json']) fs.copyFileSync(path.join(FIX, 'projekt', 'src', 'packs', '30-puppen', 'art', f), path.join(dir, f));
  const { pruefeOrdner } = await esm('tools/pixel/pruefe.mjs');
  assert.deepStrictEqual(pruefeOrdner(dir).errors, []);
  fs.appendFileSync(path.join(dir, 'puppe.aseprite'), Buffer.from([0]));
  assert.match(pruefeOrdner(dir).errors.join('\n'), /puppe\.aseprite ist neuer als puppe\.json/);
});

test('art.py und pruefe.mjs lösen Slices gleich auf (Pivot, Griff, 9-Slice)', { skip: noPython }, async () => {
  const { frameMeta } = await esm('tools/pixel/pruefe.mjs');
  const out = path.join(tmpdir(), 'idx.js');
  const r = py([ART, '--root', path.join(FIX, 'projekt'), '--ohne-cache', '--js', out]);
  assert.strictEqual(r.status, 0, r.err);
  const idx = evalIndex(fs.readFileSync(out, 'utf8'));
  const dirs = { core: 'src/core-art/art', kochen: 'src/packs/10-kochen/art', wald: 'src/packs/20-wald/art', puppen: 'src/packs/30-puppen/art' };
  assert.deepStrictEqual([...idx.keys()], ['core', 'kochen', 'wald', 'puppen']);
  for (const [id, rel] of Object.entries(dirs)) {
    const dir = path.join(FIX, 'projekt', rel);
    for (const jf of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
      const json = JSON.parse(fs.readFileSync(path.join(dir, jf), 'utf8'));
      const names = Object.keys(json.frames);
      const meta = frameMeta(names, json.meta.frameTags, json.meta.slices);
      names.forEach((n, i) => {
        const t = idx.get(id).f[n];
        const src = json.frames[n].sourceSize;
        assert.deepStrictEqual(t.slice(7, 11), [src.w, src.h, ...(meta[i].pivot || [0, src.h])], n);
        assert.deepStrictEqual(idx.get(id).grip[n], meta[i].grip, n);
        assert.deepStrictEqual(idx.get(id).nine[n], meta[i].nine, n);
        assert.strictEqual(t[11], json.frames[n].duration, n);
      });
    }
  }
});

test('Bau aus SheetBuilder-Blättern: jeder Frame kommt pixelgenau aus dem Atlas zurück (data:-URI, indiziert)', { skip: noPython }, async () => {
  const { Sprite, readPNG, RAMPS } = await esm('tools/pixel/lib.mjs');
  const { SheetBuilder, readSheet } = await esm('tools/pixel/sheet.mjs');
  const root = tmpdir();
  const dir = path.join(root, 'src', 'packs', '10-probe', 'art');
  const sb = new SheetBuilder('probe');
  const box = (w, h, c, off = 0) => { const s = new Sprite(w, h); s.rect(1 + off, 2, w - 3, h - 3, c); return s; };
  sb.add('probe-kiste', box(24, 20, RAMPS.wood[2]), { logical: [12, 10] });
  sb.add('probe-kiste.offen', box(24, 20, RAMPS.wood[3]));
  sb.add('probe-lampe.an.0', box(10, 16, RAMPS.lamp[2]), { tag: 'probe-lampe.an', duration: 140 });
  sb.add('probe-lampe.an.1', box(10, 16, RAMPS.lamp[3], 1), { tag: 'probe-lampe.an', duration: 140 });
  sb.add('probe-schild', box(16, 30, RAMPS.red[2]), { pivot: { x: 3, y: 28 } });
  sb.add('icon.probe', box(14, 14, RAMPS.pink[2]));
  sb.write(dir);
  const out = path.join(root, 'idx.js');
  const r = py([ART, '--root', root, '--js', out]);
  assert.strictEqual(r.status, 0, r.err);
  assert.ok(fs.readdirSync(path.join(root, 'dist', '.art-cache')).some((f) => f.endsWith('.png')), 'Zwischenspeicher');
  const data = evalIndex(fs.readFileSync(out, 'utf8')).get('probe');
  assert.deepStrictEqual(data.lazy, [0]);
  assert.deepStrictEqual(data.tags, { 'probe-lampe.an': ['probe-lampe.an.0', 'probe-lampe.an.1'] });
  const pageFile = path.join(root, 'seite.png');
  const b64 = data.pages[0].replace(/^data:image\/png;base64,/, '');
  fs.writeFileSync(pageFile, Buffer.from(b64, 'base64'));
  assert.strictEqual(Buffer.from(b64, 'base64')[25], 3, 'indiziertes PNG (Farbtyp 3)');
  const page = readPNG(pageFile);
  const src = readSheet(path.join(dir, 'probe.json'));
  for (const [name, fr] of src.frames) {
    const [pg, ax, ay, w, h, ox, oy, sw, sh, px, py2, dur] = data.f[name];
    assert.strictEqual(pg, 0);
    assert.deepStrictEqual([sw, sh, px, py2, dur], [fr.w, fr.h, fr.pivot.x, fr.pivot.y, fr.duration], name);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const inside = x >= ox && y >= oy && x < ox + w && y < oy + h;
      const got = inside ? page.px[(ay + y - oy) * page.w + ax + x - ox] : null;
      assert.strictEqual(got, fr.sprite.get(x, y), `${name} ${x},${y}`);
    }
  }
});

test('kontakt.mjs schreibt einen Kontaktbogen (art-src/_kontakt.png)', () => {
  const out = path.join(tmpdir(), '_kontakt.png');
  const r = node([path.join('tools', 'pixel', 'kontakt.mjs'), path.join(FIX, 'projekt', 'src', 'packs', '10-kochen'), '--out', out, '--scale', '2']);
  assert.strictEqual(r.status, 0, r.err);
  const b = fs.readFileSync(out);
  assert.strictEqual(b.readUInt32BE(0), 0x89504e47);
  assert.ok(b.readUInt32BE(16) > 100 && b.readUInt32BE(20) > 40);
  assert.match(fs.readFileSync(path.join(H.ROOT, '.gitignore'), 'utf8'), /art-src\/_kontakt\*\.png/);
});

test('build.py bettet den Grafik-Index vor src/boot ein (Einzeldatei mit data:-URIs)', { skip: noPython }, () => {
  const out = path.join(tmpdir(), 'probe.html');
  const r = py([path.join(H.ROOT, 'tools', 'build.py'), '--out', out, '--only', 'kochen']);
  assert.strictEqual(r.status, 0, r.err);
  const html = fs.readFileSync(out, 'utf8');
  const art = html.indexOf('/* Grafik (tools/art.py) */');
  const boot = html.indexOf('/* src/boot/');
  const lastPack = html.lastIndexOf('/* src/packs/');
  const hasArt = fs.existsSync(path.join(H.ROOT, 'src', 'packs', '00-grundhaus', 'art')) || fs.existsSync(path.join(H.ROOT, 'src', 'core-art', 'art'));
  if (!hasArt) return;
  assert.ok(art > lastPack && art < boot, 'Grafik nach den Packs, vor boot');
  const js = html.slice(art, html.indexOf('</script>', art));
  const got = evalIndex(js.replace('/* Grafik (tools/art.py) */', ''));
  assert.ok(got.size >= 1);
  for (const [, d] of got) {
    assert.ok(d.pages.every((p) => p.startsWith('data:image/png;base64,')));
    for (const t of Object.values(d.f)) assert.strictEqual(t.length, 12);
  }
});

test('PS.ArtData.fromAseprite (H1-B) und art.py liefern dieselben Quellmaße, Anker, Tags, 9-Slices, Griffe', { skip: noPython }, (t) => {
  let PS;
  try { PS = H.load({ packs: [] }); PS = PS.PS || PS; } catch (e) { PS = null; }
  if (!PS || !PS.ArtData || typeof PS.ArtData.fromAseprite !== 'function') {
    t.skip('PS.ArtData.fromAseprite gibt es noch nicht (kommt mit H1-B, src/core/44-sprites.js)');
    return;
  }
  const out = path.join(tmpdir(), 'idx.js');
  const r = py([ART, '--root', path.join(FIX, 'projekt'), '--ohne-cache', '--js', out]);
  assert.strictEqual(r.status, 0, r.err);
  const idx = evalIndex(fs.readFileSync(out, 'utf8'));
  const sheets = { kochen: 'src/packs/10-kochen/art/kochen.json', core: 'src/core-art/art/ui.json' };
  for (const [id, rel] of Object.entries(sheets)) {
    const d = PS.ArtData.fromAseprite(JSON.parse(fs.readFileSync(path.join(FIX, 'projekt', rel), 'utf8')));
    for (const [name, tup] of Object.entries(idx.get(id).f)) assert.deepStrictEqual(Array.from(d.f[name]).slice(7), tup.slice(7), name);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(d.tags || {})), idx.get(id).tags);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(d.nine || {})), idx.get(id).nine);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(d.grip || {})), idx.get(id).grip);
  }
});
