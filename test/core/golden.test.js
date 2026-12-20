// Prüfstand-Hashes (02 §5): Zustands-Hash und Zeichen-Hashes gegen test/fixtures/golden*.json.
// „Reine Verschiebung“ heißt: beide Hashes gleich. Eine Spur, die Verhalten absichtlich ändert,
// legt im selben Commit test/fixtures/golden-<spur>.json mit Begründung an:
//   node test/helpers/harness.js golden --write test/fixtures/golden-<spur>.json --grund "<warum>"
// Jeder vorhandene Vergleichswert wird akzeptiert. R-Ende (core-v2) hat golden.json neu geschrieben und die
// Spur-Dateien gelöscht; danach ändert nur der Integrator golden.json (Kernpflege, mit Begründung).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

const files = H.goldenFiles();
const cur = H.golden();

function accepted(get) {
  const out = [];
  for (const f of files) {
    const v = get(f.data);
    if (v) out.push({ file: f.file, v });
  }
  return out;
}

function expectKnown(t, what, value, get) {
  const ok = accepted(get);
  t.diagnostic(`${what}: ${value}`);
  assert.ok(ok.length, `kein Vergleichswert für ${what}`);
  const hit = ok.find((x) => x.v === value);
  assert.ok(hit, `${what} geändert: ${value}\n  bekannt: ` + ok.map((x) => `${x.v} (${x.file})`).join(', ') +
    '\n  Absichtlich? Dann golden-<spur>.json mit --grund anlegen (siehe Kopf dieser Datei).');
  t.diagnostic(`  passt zu ${hit.file}`);
}

test('Vergleichsdateien sind vollständig und begründet', () => {
  const names = files.map((f) => f.file);
  assert.ok(names.includes('golden.json'), 'test/fixtures/golden.json fehlt');
  for (const f of files) {
    assert.ok(typeof f.data.grund === 'string' && f.data.grund.length > 10, f.file + ': grund fehlt');
    assert.match(f.data.state, /^[0-9a-f]{40}$/, f.file + ': state');
    for (const name of Object.keys(H.SCENES)) assert.match(f.data.draw[name], /^[0-9a-f]{40}$/, f.file + ': draw.' + name);
  }
});

test(`Zustands-Hash: U.seed(${H.GOLDEN_SEED}), ${H.GOLDEN_SECONDS} s simuliert`, (t) => {
  expectKnown(t, 'state', cur.state, (d) => d.state);
});

for (const name of Object.keys(H.SCENES)) {
  test(`Zeichen-Hash Szene „${name}“ (ohne UI-Schicht)`, (t) => {
    t.diagnostic(`fillRect je Bild: ${cur.fillRect[name]}`);
    expectKnown(t, 'draw.' + name, cur.draw[name], (d) => d.draw && d.draw[name]);
  });
}
