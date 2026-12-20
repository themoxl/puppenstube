// Besitzprüfung (02 §6, Fundament R3): tools/check_ownership.py. Jede Kerndatei hat genau einen Besitzer,
// Pack- und Spur-Regeln greifen, der Git-Modus zählt auch nicht committete Dateien. Ohne Python übersprungen.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const H = require('../helpers/harness');

const SCRIPT = path.join(H.ROOT, 'tools', 'check_ownership.py');
const PY = (() => {
  for (const [cmd, pre] of [['python', []], ['python3', []], ['py', ['-3']]]) {
    const r = spawnSync(cmd, pre.concat(['--version']), { encoding: 'utf8' });
    if (r.status === 0) return { cmd, pre };
  }
  return null;
})();
const noPython = PY ? false : 'Python nicht gefunden';

function run(args, cwd, script) {
  const r = spawnSync(PY.cmd, PY.pre.concat([script || SCRIPT], args), { encoding: 'utf8', cwd: cwd || H.ROOT });
  return { status: r.status, out: r.stdout || '', err: r.stderr || '' };
}
const bad = (out) => out.split(/\r?\n/).filter((l) => l.startsWith('VERSTOSS ')).map((l) => l.slice(9).split(':')[0]).sort();

test('Jede Kerndatei hat genau einen Besitzer (Fundament oder eine Spur), Dateiköpfe nennen ihn', { skip: noPython }, () => {
  const r = run(['--besitz']);
  assert.strictEqual(r.status, 0, r.err);
  for (const [f, owner] of [['src/core/02-packs.js', 'F'], ['src/core/22-leben.js', 'E'], ['src/core/25-dinge.js', 'A'],
    ['src/core/42-render.js', 'C'], ['src/packs/00-grundhaus/30-haus.js', 'D'], ['src/core/50-save.js', 'B']]) {
    assert.match(r.out, new RegExp('^' + owner + ' +' + f.replace(/\./g, '\\.') + '$', 'm'), f);
  }
});

test('Pack-Regel: nur eigene Pack-Dateien, Tests, Fixtures und Kern-Wünsche', { skip: noPython }, () => {
  const ok = ['src/packs/10-kochen.js', 'src/packs/10-kochen/20-zeichnen.js', 'test/packs/kochen.test.js',
    'test/fixtures/kochen-kuchen.json', 'plan/core-requests/kochen-herd.md'];
  const no = ['src/core/20-sim.js', 'src/packs/11-backen.js', 'src/packs/00-grundhaus/10-moebel.js', 'README.md',
    'test/packs/backen.test.js', 'test/fixtures/golden.json', 'package.json', 'src/packs/_vorlage-planschbecken.js',
    'plan/core-requests/backen-ofen.md', 'tools/build.py'];
  const r = run(['--regel', 'pack/kochen'].concat(ok, no));
  assert.strictEqual(r.status, 1);
  assert.deepStrictEqual(bad(r.out), no.slice().sort());
  assert.strictEqual(run(['--regel', 'pack/kochen'].concat(ok)).status, 0);
});

test('Spur-Regel: eigene Dateien und Test-Themen; Fundament und fremde Spuren sind Verstöße', { skip: noPython }, () => {
  const cases = {
    'core/a': [['src/core/20-sim.js', 'src/core/25-dinge.js', 'src/packs/00-grundhaus/20-posen.js', 'test/core/sim-autonomie.test.js',
      'test/fixtures/golden-A.json', 'plan/core-requests/spur-a-zeit.md'],
    ['src/core/02-packs.js', 'src/core/10-orte.js', 'test/core/orte.test.js', 'test/helpers/harness.js', 'test/core/stubs.test.js',
      'src/packs/00-grundhaus/30-haus.js', 'test/fixtures/golden.json', 'plan/core-requests/spur-b-x.md']],
    'core/b': [['src/core/50-save.js', 'test/fixtures/save-v2-pets.json', 'test/core/spielstand-v2.test.js'], ['test/fixtures/save-v1.json']],
    'core/c': [['tools/smoke/baseline/zuhause-tag-1024x768.png', 'src/core/61-eltern.js', 'src/shell.html', 'test/core/ui.test.js'],
      ['tools/build.py', 'src/core/40-art.js']],
    'core/d': [['test/fixtures/testort.js', 'src/core/43-himmel.js', 'test/core/reisen.test.js'], ['src/core/11-kalender.js']],
    'core/E': [['src/packs/01-katze.js', 'src/core/22-leben.js', 'test/core/leben.test.js'], ['src/core/27-zustaende.js']],
  };
  for (const branch of Object.keys(cases)) {
    const [ok, no] = cases[branch];
    const r = run(['--regel', branch].concat(ok, no));
    assert.deepStrictEqual(bad(r.out), no.slice().sort(), branch);
    assert.strictEqual(r.status, 1, branch);
  }
  assert.strictEqual(run(['--regel', 'main', 'x']).status, 2);
  assert.strictEqual(run(['--regel', 'core/f', 'x']).status, 2);
});

test('HD-Regeln (plan/04 §10): Kernpakete nur ihre Liste, Pack-Agenten wie pack/<id>, Integrator den Kern', { skip: noPython }, () => {
  const cases = {
    'hd/bau': [['tools/art.py', 'tools/pixel/pruefe.mjs', 'test/fixtures/art/kaputt/art/kaputt.json', 'plan/core-requests/hd-bau.md'],
      ['src/core/44-sprites.js', 'tools/pixel/lib.mjs']],
    'hd/laufzeit': [['src/core/44-sprites.js', 'src/core/42-render.js', 'test/core/sprites.test.js'], ['src/core/41-figuren.js', 'tools/art.py']],
    'hd/figuren': [['src/core/41-figuren.js', 'src/core-art/art/figuren.png', 'src/core-art/art-src/figuren.mjs'], ['src/core-art/art/ui.png']],
    'hd/pruefstand': [['test/helpers/harness.js', 'src/core-art/art/ui.json', 'tools/smoke/smoke.py'], ['src/core/44-sprites.js']],
    'hd/einbau-kochen': [['src/packs/10-kochen.js', 'src/packs/10-kochen/art/kochen.png', 'src/packs/10-kochen/art-src/kochen.mjs',
      'test/packs/kochen.test.js', 'plan/core-requests/hd-kochen.md'], ['src/core/44-sprites.js', 'src/packs/11-backen/art/x.png']],
    'hd/obj-grundhaus-moebel': [['src/packs/00-grundhaus/art/moebel.png', 'src/packs/00-grundhaus/10-moebel.js'], ['src/packs/01-katze.js']],
    'hd/kern': [['src/core/44-sprites.js', 'tools/pixel/lib.mjs', 'src/core-art/art/ui.png', 'plan/04-sprites-hd.md', 'test/fixtures/golden.json',
      'plan/core-requests/hd-kern.md', 'art-sync.cmd'], ['src/packs/10-kochen.js', 'test/packs/kochen.test.js']],
  };
  for (const branch of Object.keys(cases)) {
    const [ok, no] = cases[branch];
    const r = run(['--regel', branch].concat(ok, no));
    assert.deepStrictEqual(bad(r.out), no.slice().sort(), branch);
    assert.strictEqual(r.status, 1, branch);
  }
  assert.strictEqual(run(['--regel', '--branch', 'hd/bau', 'tools/png.py']).status, 0, '--branch wie plan/04 §10');
  assert.strictEqual(run(['--regel', 'hd/gibtsnicht', 'x']).status, 2);
  // Kernpack-Bilder gehören dem Pack, neue HD-Kerndateien der Spur H
  const own = run(['--besitz']);
  assert.match(own.out, /^H +src\/core\/44-sprites\.js$/m);
  assert.match(own.out, /^H +tools\/pixel\/lib\.mjs$/m);
  assert.doesNotMatch(own.out, /00-grundhaus\/art/);
});

test('Git-Modus: Commits seit der Abzweigung plus nicht committete und neue Dateien', { skip: noPython }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-besitz-'));
  const git = (...a) => {
    const r = spawnSync('git', ['-c', 'user.name=probe', '-c', 'user.email=probe@example.invalid', '-c', 'core.autocrlf=false'].concat(a),
      { cwd: dir, encoding: 'utf8' });
    assert.strictEqual(r.status, 0, 'git ' + a.join(' ') + ': ' + r.stderr);
    return r.stdout;
  };
  const put = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text || rel + '\n');
  };
  try {
    git('init', '-q', '-b', 'main');
    put('tools/check_ownership.py', fs.readFileSync(SCRIPT, 'utf8'));
    put('src/core/20-sim.js');
    put('README.md');
    git('add', '.');
    git('commit', '-q', '-m', 'Basis');
    git('checkout', '-q', '-b', 'pack/probe');
    put('src/packs/20-probe.js');
    put('src/core/20-sim.js', 'geändert\n');
    git('add', '.');
    git('commit', '-q', '-m', 'Pack');
    put('test/packs/probe.test.js');           // neu, nicht committet: erlaubt
    put('README.md', 'geändert\n');             // nicht committet: Verstoß
    const script = path.join(dir, 'tools', 'check_ownership.py');
    let r = run(['pack/probe'], dir, script);
    assert.strictEqual(r.status, 1, r.out + r.err);
    assert.deepStrictEqual(bad(r.out), ['README.md', 'src/core/20-sim.js']);
    assert.match(r.out, /pack\/probe: 4 Dateien geändert, 2 Verstöße/);
    git('checkout', '-q', '--', 'README.md');
    git('checkout', '-q', 'main');               // nicht ausgecheckt: nur Commits zählen
    r = run(['pack/probe'], dir, script);
    assert.deepStrictEqual(bad(r.out), ['src/core/20-sim.js']);
    assert.strictEqual(run(['pack/gibtsnicht'], dir, script).status, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
