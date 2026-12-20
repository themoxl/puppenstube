# Kern-Wunsch Spur C → Integrator (R-Ende): Größenbudget Kern, Vertragstest 6, Tiere antippen

Dringlichkeit: **später** (für R-Ende)

## 1. Größenbudget „Kern ≤ 280 KB“ reicht nach dem Merge nicht

`tools/build.py --budget` zählt rohe Bytes von `src/core`, `src/boot` und `shell.html` (mit Kommentaren). Vor den
Spuren waren es ≈ 215 KB, Spur C allein steht bei ≈ 277 KB (Bedienung, Bildtafel, Modi, Ortsleiste, Elternmenü,
Render-Hooks, Ton-Loops; Kommentare schon gestrafft). Mit A (≈ 1.700 Zeilen), D, E und B zusammen wird der Kern
deutlich über 280 KB liegen, und `test/core/manifest.test.js` („im Budget Exit-Code 0“) fällt um.
Vorschlag: Budget für den Kern auf ≈ 420 KB anheben oder ohne Kommentare zählen (die Grenze für `dist/` von 1 MB
bleibt). Die Leistung hängt nicht an der Dateigröße.

## 2. Vertragstest 6 für Render-Hooks und Partikel

`packs.contract.test.js` hat dafür ein todo („Spur C (Hooks, Partikel)“). Messen lässt sich beides ohne neue Kern-API:

```js
// Partikel: ein Partikel der Art zeichnen
const cc = PS.Debug.countingContext(); const view = { loc: 'zuhause', camX: 0, viewW: 504, H: 216, extra: 0 };
PS.Art.begin(cc, view);
PS.Art.drawParticles({ particles: [{ kind, x: 100, y: 100, vx: 0, vy: 0, t: 0.1, life: 1, color: null, g: 0, floor: null, seed: 0.5 }] }, view);
// ≤ LIMITS.rectsPerParticle, rngCalls 0, nan 0
// Render-Hook: h.draw(PS.Art, S, Object.assign({ L: PS.Loc.get(), night: false, dl: 1 }, view)) → ≤ LIMITS.rectsPerHook
```

Hinweis: das Kern-Partikel `sparkle` zeichnet seit v0.1 5 Punkte (Kreuz). Die Grenze 3 gilt für Pack-Partikel.

## 3. Mehrere Tiere antippen (Spur E)

`60-ui.js` ruft beim Antippen eines Tieres `PS.Sim.Cmd.tapPet(S, pet)`, falls vorhanden, sonst `Cmd.tapCat(S)`.
Spur E: bitte `Cmd.tapPet(S, pet)` anbieten, sobald `S.pets[]` mehrere Tiere hat.
