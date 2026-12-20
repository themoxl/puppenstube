// Prüfstand (R1): seedbarer Zufall, Determinismus, verzögerter Klang, DOM-freies Zeichnen, Zähl-Kontext.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const H = require('../helpers/kern');

// Objekte aus dem vm-Kontext haben eigene Prototypen; für deepStrictEqual in normale Objekte wandeln
const plain = (x) => JSON.parse(JSON.stringify(x));

test('Zufall: gleicher Startwert, gleiche Folge; Zähler zählt; eigener Generator ist unabhängig', () => {
  const a = H.load(), b = H.load();
  a.U.seed(5); b.U.seed(5);
  const fa = [], fb = [];
  for (let i = 0; i < 20; i++) { fa.push(a.U.random()); fb.push(b.U.random()); }
  assert.deepStrictEqual(fa, fb);
  assert.ok(fa.every((x) => x >= 0 && x < 1));
  assert.strictEqual(a.U.rngCalls(), 20);
  const r = a.U.mulberry32(9);
  r(); r();
  assert.strictEqual(a.U.rngCalls(), 20, 'mulberry32 zählt nicht mit');
  a.U.seed(6);
  assert.notStrictEqual(a.U.random(), fa[0]);
  for (let i = 0; i < 200; i++) {
    const n = a.U.randi(2, 4);
    assert.ok(n >= 2 && n <= 4 && Number.isInteger(n));
  }
});

test('Simulation ist deterministisch: gleicher Startwert → gleicher Zustand, anderer → anderer', () => {
  const g1 = H.game({ seed: 42 }).run(180);
  const g2 = H.game({ seed: 42 }).run(180);
  const g3 = H.game({ seed: 43 }).run(180);
  assert.strictEqual(g1.dump(), g2.dump());
  assert.notStrictEqual(g1.dump(), g3.dump());
  assert.strictEqual(g1.hash().length, 40);
});

test('Spiele im eigenen Kontext beeinflussen sich nicht', () => {
  const a = H.game({ seed: 1 }), b = H.game({ seed: 1 });
  assert.notStrictEqual(a.PS, b.PS);
  a.S.chars[0].needs.hunger = 6;
  a.run(30);
  b.run(30);
  assert.strictEqual(b.dump(), H.game({ seed: 1 }).run(30).dump());
});

test('dump: kanonisch, ohne _-Felder und ohne Partikel', () => {
  const g = H.game({ seed: 3 });
  const before = g.dump();
  g.S._egal = { x: 1 };
  g.S.chars[0]._laufzeit = 5;
  g.S.particles.push({ kind: 'heart', x: 1, y: 2, t: 0, life: 1 });
  assert.strictEqual(g.dump(), before);
  assert.strictEqual(H.dump({ b: 1, a: [1, { d: 2, c: 3 }] }), '{"a":[1,{"c":3,"d":2}],"b":1}');
});

// Ausnahmen: Ton, Spielstand (Datei-Download), Bedienung (Wischen, Elternmenü), Prüfstand im Spiel, Start;
// Spielstände (plan/05): Gerätespeicher (Zeitüberschreitung beim Öffnen), Spielverwaltung (Uhrzeit der Stände, Ids),
// Spielauswahl (Name klein unter der Karte, nur für Eltern, plan/05 §2); Startbildschirm (kleiner Text unter den Knöpfen,
// nur für Eltern, plan/06 §2)
const MIT_DOM_UND_UHR = ['src/core/30-audio.js', 'src/core/50-save.js', 'src/core/60-ui.js', 'src/core/70-debug.js', 'src/boot/main.js', 'src/boot/zugang.js',
  'src/core/49-speicher.js', 'src/core/51-spiele.js', 'src/core/63-spielauswahl.js', 'src/core/64-titel.js'];
// Text nur für Eltern wie beim Startbildschirm, hier aber nur fillText ausgenommen (Zufall, Uhr und Timer bleiben
// verboten): Oberfläche zeichnen (hd-10, plan/13). Ortsnamen und Wörter der Reise-Tafeln zeichnet reiseText nur mit der
// Eltern-Einstellung kern.beschriftung „Beschriftungen für Erwachsene“ (Standard aus; Prüfung in reise-bedienung.test.js).
const NUR_ELTERN_TEXT = ['src/core/62-ui-zeichnen.js'];

test('Statische Prüfung: Spiellogik und Zeichnen ohne Math.random, Uhrzeit und Timer', () => {
  const list = H.files().filter((f) => !MIT_DOM_UND_UHR.includes(f));
  assert.ok(list.length >= 5);
  for (const f of list) {
    const src = fs.readFileSync(path.join(H.ROOT, f), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    for (const bad of ['Math.random', 'Date.now', 'performance.now', 'setTimeout', 'setInterval', 'fillText']) {
      if (bad === 'fillText' && NUR_ELTERN_TEXT.includes(f)) continue;
      assert.ok(!src.includes(bad), `${f} enthält ${bad}`);
    }
  }
});

test('Baum schütteln: Vogel kommt nach 0,25 s Spielzeit über S._later, nicht per Timer', () => {
  const g = H.game({ seed: 2 });
  const heard = [];
  g.PS.hooks.sfx = (n) => heard.push(n);
  const baum = g.PS.Sim.findObj(g.S, 'baum');
  for (let i = 0; i < 12; i++) g.PS.Sim.Cmd.tapObj(g.S, baum);
  const queued = g.S._later.length;
  assert.ok(queued > 0, 'mindestens ein Vogel geplant');
  assert.ok(!heard.includes('bird'));
  g.run(0.2);
  assert.ok(!heard.includes('bird'), 'nicht vor 0,25 s');
  g.run(0.1);
  assert.strictEqual(heard.filter((n) => n === 'bird').length, queued);
  assert.strictEqual(g.S._later.length, 0);
  assert.ok(!('_later' in g.PS.Save.serialize(g.S)));
});

test('PS.Render.frame zeichnet ohne DOM in den Zähl-Kontext, ohne Zufall und ohne NaN', () => {
  const g = H.game({ seed: 4 }).run(60);
  const r = g.draw('state');
  // HD (hd-int): Grundhaus, Möbel und Figuren sind Bilder; Himmel, Nacht und Effekte bleiben Rechtecke
  assert.ok(r.drawImage > 30 && r.fillRect > 10 && r.fillRect + r.drawImage < 4000, 'fillRect ' + r.fillRect + ', drawImage ' + r.drawImage);
  assert.strictEqual(r.rngCalls, 0);
  assert.strictEqual(r.nan, 0);
  assert.deepStrictEqual(plain(r.other), {}, 'nur fillRect/fillStyle/globalAlpha/setTransform/drawImage');
  // weniger Schichten → weniger Zeichenaufrufe
  const cc = g.PS.Debug.countingContext();
  g.PS.Render.frame(cc, g.S, H.VIEW, { maxZ: g.PS.Z.BACKDROP });
  const n = cc.counts.fillRect + cc.counts.drawImage;
  assert.ok(n > 0 && n < r.fillRect + r.drawImage);
});

test('Zähl-Kontext: Protokoll in Rasterkoordinaten, Farben vereinheitlicht, Alpha wie im Browser', () => {
  const PS = H.load();
  const cc = PS.Debug.countingContext({ log: true });
  cc.setTransform(1, 0, 0, 1, -10, 4);
  cc.fillStyle = '#ABC';
  cc.globalAlpha = 0.5;
  cc.fillRect(12, 1, 2, 3);
  cc.globalAlpha = 7;            // ungültig → bleibt 0,5
  cc.fillStyle = 'rgba(0, 0, 0, 0)';
  cc.fillRect(0, 0, 1, NaN);
  cc.arc(1, 1, 1, 0, 3);
  assert.deepStrictEqual(plain(cc.log), ['2,5,2,3,#aabbcc,0.5', '-10,4,1,NaN,rgba(0,0,0,0),0.5']);
  assert.strictEqual(cc.counts.fillRect, 2);
  assert.strictEqual(cc.counts.nan, 1);
  assert.deepStrictEqual(plain(cc.counts.other), { arc: 1 });
});

test('Jeder Möbeltyp zeichnet aus, an und offen ohne Zufall und ohne NaN', () => {
  const g = H.game();
  for (const type of Object.keys(g.PS.TYPES)) {
    const r = g.draw(type);
    assert.ok(r.fillRect + r.drawImage > 0, type);   // HD: Bild oder Rechtecke
    assert.strictEqual(r.rngCalls, 0, type);
    assert.strictEqual(r.nan, 0, type);
    assert.deepStrictEqual(plain(r.other), {}, type);
  }
});

test('Szenen für den Zeichen-Hash sind reproduzierbar und unterscheiden sich', () => {
  const a = H.drawScene('posen'), b = H.drawScene('posen');
  assert.strictEqual(a.hash, b.hash);
  assert.strictEqual(a.rngCalls, 0);
  assert.strictEqual(a.nan, 0);
  assert.strictEqual(a.frames, H.SCENES.posen.length);
  assert.notStrictEqual(H.drawScene('tag').hash, H.drawScene('nacht').hash);
});

test('Ladereihenfolge: Kern zuerst (00-basis.js), Boot-Dateien main.js und zugang.js zuletzt', () => {
  const f = H.files();
  assert.strictEqual(f[0], 'src/core/00-basis.js');
  assert.deepStrictEqual(f.slice(-2), ['src/boot/main.js', 'src/boot/zugang.js']);
  for (const x of ['src/core/42-render.js', 'src/core/70-debug.js']) assert.ok(f.includes(x), x);
  for (const x of f) assert.ok(fs.existsSync(path.join(H.ROOT, x)), x);
});
