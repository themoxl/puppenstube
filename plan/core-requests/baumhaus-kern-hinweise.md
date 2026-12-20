# Kern-Hinweise aus dem Pack baumhaus (Rebase auf core-v2)

**Stand: erledigt (spielbar-3).** 1: `resize` nur mit DOM. 2: `Cmd.tapObj` rechnet mit `PS.Loc.of(o).objRect(o)`. 3: `hitWorld` beachtet `type.hit`. Die Behelfe im Pack sind in der Fix-Runde entfallen; Ziehen aus dem Baumhaus auf den Haus-Knopf reist heim (`fix/kern`).

Dringlichkeit: **später** (das Pack hat für 2 und 3 einen Behelf; 1 trifft nur die Tests unter Node).

1. **`switchTo` ruft `PS.Main.resize` auch unter Node** (`src/core/60-ui.js` Z. 79, `src/boot/main.js` Z. 17
   `window.devicePixelRatio`). Folgt die Ansicht einer ausgewählten Figur in einen Ort mit eigenem `fitW`
   (baumhaus 300, dazu fast alle Orts-Packs), wirft der Fuzz `window is not defined`. Dadurch scheitern
   Vertragstest 2 („Allein: 30 min + 5 min Fuzz“) für jedes Orts-Pack und Vertragstest 3 mit allen Packs.
   - Wunsch: in `resize` ohne DOM nichts tun (`if (typeof window === 'undefined') return;`) oder in `switchTo`
     nur bei `live` aufrufen.
   - Test: `H.game({ packs: ['baumhaus'] })`, Kind auswählen, `PS.Packs.api('baumhaus').aufbauen(S)`,
     `hinauf(S, kind, { fromUser: true })`, `g.run(40)` wirft nicht.
2. **`Cmd.tapObj` rechnet `r` mit `W.objRect`** (`src/core/20-sim.js` Z. 1375), also mit den Maßen von
   `zuhause`. Für Objekte in anderen Orten stimmt `r.y` nicht (Partikel an der falschen Stelle).
   - Wunsch: `PS.Loc.of(o).objRect(o)`.
   - Behelf im Pack: die Taps rechnen ihr Rechteck selbst.
3. **`hitWorld` beachtet `type.hit` nicht** (`src/core/60-ui.js` Z. 439, 02 §4.2 nennt das Feld). Die Hütte
   (34 × 72) deckt sonst den ganzen Gartenbaum ab; mit `hit` trifft sie nur Hütte und Plattform, und der Stamm
   bleibt für den Baum (Schütteln) frei.
   - Behelf im Pack: Gibt der Kern den Tipp-Punkt `r.ty` mit (K9, Tipp-Punkt in `tap`), schüttelt ein Tipp
     unter die Plattform den Baum.
