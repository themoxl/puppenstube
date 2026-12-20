// Erkennungsregel (02 §3): test/helpers/harness.js und tools/build.py finden dieselben Skripte in
// derselben Reihenfolge, auch mit --only/--exclude. Ohne Python werden die Vergleiche übersprungen.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const H = require('../helpers/harness');

const BUILD = path.join(H.ROOT, 'tools', 'build.py');
const PY = (() => {
  for (const [cmd, pre] of [['python', []], ['python3', []], ['py', ['-3']]]) {
    const r = spawnSync(cmd, pre.concat(['--version']), { encoding: 'utf8' });
    if (r.status === 0) return { cmd, pre };
  }
  return null;
})();
const noPython = PY ? false : 'Python nicht gefunden';

function build(args) {
  const r = spawnSync(PY.cmd, PY.pre.concat([BUILD], args), { encoding: 'utf8', cwd: H.ROOT });
  return { status: r.status, out: r.stdout || '', err: r.stderr || '' };
}
const lines = (s) => s.split(/\r?\n/).filter(Boolean);

// Probe-Projekt mit allen Sonderfällen der Regel
const tmp = [];
function probe() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-manifest-'));
  tmp.push(root);
  const put = (rel, text) => {
    const p = path.join(root, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, text || '// ' + rel + '\n');
  };
  put('src/core/10-b.js'); put('src/core/00-a.js'); put('src/core/notiz.txt');
  put('src/packs/00-grundhaus/30-haus.js'); put('src/packs/00-grundhaus/10-moebel.js');
  put('src/packs/00-grundhaus/sub/05-x.js'); put('src/packs/00-grundhaus/_alt.js'); put('src/packs/00-grundhaus/_weg/01-y.js');
  put('src/packs/01-katze.js');
  put('src/packs/10-kochen.js', "PS.Packs.register({ id: 'kochen', requires: ['grundhaus'] });\n");
  put('src/packs/30-wachsen.js');
  put('src/packs/31-kleinkind.js', "PS.Packs.register({ id: 'kleinkind',\n  requires: ['wachsen', \"grundhaus\"],\n  optional: ['kochen'] });\n");
  put('src/packs/43-stadt/00-pack.js'); put('src/packs/43-stadt/10-zeichnen.js');
  put('src/packs/_vorlage-planschbecken.js'); put('src/packs/liesmich.js'); put('src/packs/5-falsch.js'); put('src/packs/12-notiz.txt');
  put('src/boot/main.js');
  return root;
}
test.after(() => { for (const d of tmp) fs.rmSync(d, { recursive: true, force: true }); });

const ALL = [
  'src/core/00-a.js', 'src/core/10-b.js',
  'src/packs/00-grundhaus/10-moebel.js', 'src/packs/00-grundhaus/30-haus.js', 'src/packs/00-grundhaus/sub/05-x.js',
  'src/packs/01-katze.js', 'src/packs/10-kochen.js', 'src/packs/30-wachsen.js', 'src/packs/31-kleinkind.js',
  'src/packs/43-stadt/00-pack.js', 'src/packs/43-stadt/10-zeichnen.js',
  'src/boot/main.js',
];
const without = (...ids) => ALL.filter((f) => !ids.some((id) => f.includes('-' + id)));

// [Harness-Optionen, build.py-Argumente, erwartete Liste]
const CASES = [
  [{}, [], ALL],
  [{ packs: 'all' }, [], ALL],
  [{ packs: [] }, ['--only', ''], without('kochen', 'wachsen', 'kleinkind', 'stadt')],
  [{ packs: ['kleinkind'] }, ['--only', 'kleinkind'], without('kochen', 'stadt')],
  [{ packs: ['stadt', 'kochen'] }, ['--only', 'stadt,kochen'], without('wachsen', 'kleinkind')],
  [{ exclude: ['stadt', 'katze', 'grundhaus'] }, ['--exclude', 'stadt,katze,grundhaus'], without('stadt')],
  [{ packs: ['kleinkind'], exclude: ['wachsen'] }, ['--only', 'kleinkind', '--exclude', 'wachsen'], without('kochen', 'stadt', 'wachsen')],
];

test('Erkennungsregel im Harness: Kern, Packs (Datei und Ordner, rekursiv), Boot; _ und Fremdes übersprungen', () => {
  const root = probe();
  for (const [opts, , want] of CASES) {
    assert.deepStrictEqual(H.files(Object.assign({ root }, opts)), want, JSON.stringify(opts));
  }
  assert.deepStrictEqual(H.packList({ root }).map((p) => p.id), ['grundhaus', 'katze', 'kochen', 'wachsen', 'kleinkind', 'stadt']);
  assert.throws(() => H.files({ root, packs: ['gibtsnicht'] }), /unbekanntes Pack gibtsnicht/);
  assert.throws(() => H.files({ root, exclude: ['gibtsnicht'] }), /unbekanntes Pack gibtsnicht/);
});

test('build.py --print-manifest wendet dieselbe Regel an (Probe-Projekt, auch --only/--exclude)', { skip: noPython }, () => {
  const root = probe();
  for (const [opts, args, want] of CASES) {
    const r = build(['--root', root, '--print-manifest'].concat(args));
    assert.strictEqual(r.status, 0, r.err);
    assert.deepStrictEqual(lines(r.out), want, JSON.stringify(opts));
  }
  const bad = build(['--root', root, '--print-manifest', '--only', 'gibtsnicht']);
  assert.strictEqual(bad.status, 2);
  assert.match(bad.err, /unbekanntes Pack gibtsnicht/);
});

test('Manifest des Projekts: Harness = build.py --print-manifest', { skip: noPython }, () => {
  const r = build(['--print-manifest']);
  assert.strictEqual(r.status, 0, r.err);
  assert.deepStrictEqual(lines(r.out), H.files());
  const ids = H.packList().map((p) => p.id);
  for (const id of H.CORE_PACKS) if (ids.includes(id)) assert.ok(H.files({ packs: [] }).some((f) => f.includes('-' + id)), id);
});

test('build.py --budget: Größentabelle, im Budget Exit-Code 0; Ausgabe enthält alle Skripte', { skip: noPython }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-build-'));
  tmp.push(dir);
  const out = path.join(dir, 'probe.html');
  const r = build(['--out', out, '--budget']);
  assert.strictEqual(r.status, 0, r.out + r.err);
  assert.match(r.out, /Kern \(src\/core, src\/boot, shell\.html\)/);
  assert.match(r.out, /probe\.html/);
  const html = fs.readFileSync(out, 'utf8');
  assert.ok(!html.includes('<!--SCRIPTS-->') && !html.includes('<!--ICONS-->'));
  let at = -1;
  for (const f of H.files()) {
    const i = html.indexOf('/* ' + f + ' */');
    assert.ok(i > at, f + ' fehlt oder steht an falscher Stelle');
    at = i;
  }
});
