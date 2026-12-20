"""Browser-Dauertest der Puppenstube (Gegenstück zu tools/smoke/dauertest.mjs): läuft das Spiel im echten Browser
lange, ohne dass Speicher, Bild-Caches oder Bildzeit wachsen?

Immer stumm: ?stumm in der Adresse (PS.UI schaltet den Ton fest aus). Headless, eigene Sitzung, am Ende zu.
Kein #smoke: Die Spielstände liegen wirklich in der IndexedDB der Sitzung (mehrere Spiele, Spielwechsel).

Ablauf:
  1. dist/puppenstube.html öffnen (vorher python tools/build.py), drei Spiele anlegen, Tempo 3
  2. im Browser selbst (setInterval): alle 2 s PS.Debug.run({ seconds, keep: true, fuzz }) als Zeitraffer,
     alle 1,5 s ein Antippen/Ziehen über echte Pointer-Ereignisse auf der Leinwand, alle 20 s offene
     Menüs/Modi schließen, alle --wechsel Minuten das nächste Spiel (PS.Spiele.play)
  3. jede Minute eine Probe: JS-Heap (performance.memory nach gc), Sprite- und Umfärbe-Caches, eindeutige
     Umfärbe-Schlüssel, Render-Cache, Bildzeit (rAF-Abstand, Dauer von PS.Render.frame), Fehler, Spielstandgröße,
     Spieltag, Objekte, DOM-Knoten
  4. <out>/dauer-browser.jsonl (eine Probe je Zeile) und dauer-browser.md (Kurzfassung mit Steigungen)

Aufruf aus dem Projektordner:
  python tools/smoke/dauer.py [--minuten 45] [--ff 40] [--wechsel 6] [--out dauer] [--session NAME]
Exit-Code 0 = gelaufen (Bewertung steht in der Kurzfassung), 2 = Werkzeug fehlt.
"""
import argparse
import json
import os
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import smoke  # noqa: E402

ROOT = HERE.parents[1]

SOAK_JS = r"""(function (FF, WECHSEL) {
  if (window.__soak) return 'schon da';
  var PS = window.PS, D = PS.Debug;
  var so = window.__soak = { t0: performance.now(), errors: [], warns: 0, warnList: [], keys: new Set(), frames: 0, dtSum: 0,
    dtMax: 0, long: 0, last: 0, rMs: 0, rN: 0, rMax: 0, ffSec: 0, ffMs: 0, ffN: 0, ffBad: [], taps: 0, switches: 0,
    switchMs: [], switchErr: [], dErr0: (D.errors || []).length, closed: 0, inFF: false, ready: false };
  window.addEventListener('error', function (e) { so.errors.push('Fehler: ' + (e.message || '')); });
  window.addEventListener('unhandledrejection', function (e) { so.errors.push('Promise: ' + String((e.reason && e.reason.message) || e.reason)); });
  var ce = console.error;
  console.error = function () { so.errors.push('console.error: ' + Array.prototype.map.call(arguments, String).join(' ').slice(0, 300)); return ce.apply(console, arguments); };
  var cw = console.warn;
  console.warn = function () { so.warns++; if (so.warnList.length < 40) so.warnList.push(Array.prototype.map.call(arguments, String).join(' ').slice(0, 200)); return cw.apply(console, arguments); };
  // eindeutige Umfärbe-Schlüssel (PS.Sprites hält deren Definitionen ohne Grenze)
  var rc = PS.Sprites.recolor;
  PS.Sprites.recolor = function () { var k = rc.apply(this, arguments); if (k) so.keys.add(k); return k; };
  var rf = PS.Render.frame;
  PS.Render.frame = function () {
    var t = performance.now();
    try { return rf.apply(this, arguments); } finally {
      if (!so.inFF) { var d = performance.now() - t; so.rMs += d; so.rN++; if (d > so.rMax) so.rMax = d; }
    }
  };
  function raf(ts) {
    if (so.last) { var d = ts - so.last; so.frames++; so.dtSum += d; if (d > so.dtMax) so.dtMax = d; if (d > 34) so.long++; }
    so.last = ts;
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
  var cv = document.getElementById('spiel');
  function tap() {
    var r = cv.getBoundingClientRect();
    var o = { pointerId: 7, bubbles: true, cancelable: true, isPrimary: true, pointerType: 'touch', button: 0, buttons: 1,
      clientX: r.left + Math.random() * r.width, clientY: r.top + Math.random() * r.height };
    cv.dispatchEvent(new PointerEvent('pointerdown', o));
    if (Math.random() < 0.3) {
      for (var i = 1; i <= 4; i++) {
        o.clientX += (Math.random() - 0.5) * 80; o.clientY += (Math.random() - 0.5) * 60;
        cv.dispatchEvent(new PointerEvent('pointermove', o));
      }
    }
    o.buttons = 0;
    cv.dispatchEvent(new PointerEvent('pointerup', o));
    so.taps++;
  }
  so.tapT = setInterval(function () { if (so.ready && !so.stop) { try { tap(); } catch (e) { so.errors.push('Tippen: ' + e.message); } } }, 1500);
  so.escT = setInterval(function () {
    try {
      if (PS.Eltern && PS.Eltern.isOpen && PS.Eltern.isOpen()) { PS.Eltern.close(); so.closed++; }
      while (PS.UI.mode && PS.UI.mode()) { PS.UI.popMode(); so.closed++; }
      if (PS.Spielauswahl && PS.Spielauswahl.isOpen && PS.Spielauswahl.isOpen()) { PS.Spielauswahl.close(); so.closed++; }
    } catch (e) { so.errors.push('Ausweg: ' + e.message); }
  }, 20000);
  so.ffT = setInterval(function () {
    if (!so.ready || so.stop || so.switching) return;
    so.inFF = true;
    var t = performance.now();
    var r = D.run({ seconds: FF, keep: true, seed: 100 + so.ffN, fuzz: { dayToggle: 0, travel: true } });
    so.inFF = false; so.last = 0;
    so.ffMs += performance.now() - t; so.ffSec += r.seconds; so.ffN++;
    if (r.invariants.length && so.ffBad.length < 30) so.ffBad.push({ at: r.at, day: PS.state.day, inv: r.invariants.slice(0, 3) });
  }, 2000);
  so.next = async function () {
    var ids = PS.Spiele.list().map(function (m) { return m.id; });
    var cur = PS.Spiele.activeId();
    var nx = ids[(ids.indexOf(cur) + 1) % ids.length];
    var t = performance.now();
    so.switching = true;
    try {
      var S = await PS.Spiele.play(nx);
      if (S) PS.Time.set(S, 3); else so.switchErr.push('play(' + nx + ') = null');
      so.switches++;
      so.switchMs.push(Math.round(performance.now() - t));
    } catch (e) { so.switchErr.push(String(e && e.message || e)); }
    so.switching = false;
  };
  so.swT = setInterval(function () { if (so.ready && !so.stop && !so.switching) so.next(); }, WECHSEL * 60000);
  so.sample = function () {
    if (window.gc) window.gc();
    var S = PS.state, m = performance.memory || {}, sp = PS.Sprites.stats(), txt = '';
    try { txt = JSON.stringify(PS.Save.serialize(S)); } catch (e) { so.errors.push('Speichern: ' + e.message); }
    var o = {
      min: +((performance.now() - so.t0) / 60000).toFixed(2),
      heapMB: +((m.usedJSHeapSize || 0) / 1048576).toFixed(2), totalMB: +((m.totalJSHeapSize || 0) / 1048576).toFixed(2),
      day: S.day, gameH: +((S.gameTime || 0) / 3600).toFixed(2), objs: S.objects.length, chars: S.chars.length,
      pets: PS.Pets.list(S).length, particles: S.particles.length, away: (S.away || []).length, save: txt.length,
      pages: sp.pages, decoded: sp.decoded, spriteMB: +(sp.bytes / 1048576).toFixed(1), recolor: sp.recolor,
      recolorMB: +(sp.recolorBytes / 1048576).toFixed(2), missing: Object.keys(sp.missing || {}).length,
      recolorKeys: so.keys.size, renderCache: PS.Render.cacheSize ? PS.Render.cacheSize() : -1,
      frames: so.frames, dtAvg: so.frames ? +(so.dtSum / so.frames).toFixed(2) : 0, dtMax: +so.dtMax.toFixed(1), longFrames: so.long,
      renderAvg: so.rN ? +(so.rMs / so.rN).toFixed(3) : 0, renderMax: +so.rMax.toFixed(2),
      ffGameS: Math.round(so.ffSec * PS.Time.speed(S)), ffRuns: so.ffN, ffMsPerRun: so.ffN ? Math.round(so.ffMs / so.ffN) : 0,
      errors: so.errors.length, warns: so.warns, debugErrors: (D.errors || []).length - so.dErr0,
      packErrors: PS.Packs.errors().length, quarantined: PS.Packs.list().filter(function (p) { return p.quarantined; }).map(function (p) { return p.id; }),
      invariantRuns: so.ffBad.length, taps: so.taps, closed: so.closed, switches: so.switches, game: PS.Spiele.activeId(),
      games: PS.Spiele.list().length, dom: document.getElementsByTagName('*').length, speed: PS.Time.speed(S), loc: PS.view.loc,
    };
    so.frames = 0; so.dtSum = 0; so.dtMax = 0; so.long = 0; so.rMs = 0; so.rN = 0; so.rMax = 0;
    return JSON.stringify(o);
  };
  so.report = function () {
    return JSON.stringify({ errors: so.errors.slice(0, 40), warnList: so.warnList, ffBad: so.ffBad, switchMs: so.switchMs,
      switchErr: so.switchErr, packErrors: PS.Packs.errors().slice(-20), debugErrors: (D.errors || []).slice(so.dErr0, so.dErr0 + 20) });
  };
  so.setup = (async function () {
    for (var i = 0; i < 40 && !(PS.Spiele.isReady && PS.Spiele.isReady()); i++) await new Promise(function (r) { setTimeout(r, 250); });
    while (PS.Spiele.list().length < 3) await PS.Spiele.playNew();
    PS.Time.set(PS.state, 3);
    so.ready = true;
  })().catch(function (e) { so.errors.push('Einrichten: ' + (e && e.message || e)); so.ready = true; });
  return 'gestartet';
})(%FF%, %WECHSEL%)"""


def slope(xs, ys):
    n = len(xs)
    if n < 3:
        return 0.0
    mx, my = sum(xs) / n, sum(ys) / n
    d = sum((x - mx) ** 2 for x in xs)
    return sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / d if d else 0.0


def heap_gc(br):
    """Heap nach gc, Listener, Audio-Knoten und Leinwände über CDP (performance.memory ist ohne Startargumente grob)."""
    import subprocess
    try:
        url = br.call("get", "cdp-url").get("cdpUrl") or ""
        p = subprocess.run(["node", str(HERE / "cdp-heap.mjs"), url], capture_output=True, text=True, timeout=30)
        return json.loads(p.stdout.strip().splitlines()[0])
    except Exception:
        return {}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--minuten", type=float, default=45)
    ap.add_argument("--ff", type=float, default=40, help="Zeitraffer: Sekunden Echtzeit-Spiel je PS.Debug.run (alle 2 s)")
    ap.add_argument("--wechsel", type=float, default=6, help="alle so viele Minuten das nächste Spiel")
    ap.add_argument("--out", default=str(ROOT / "dauer"))
    ap.add_argument("--session")
    ap.add_argument("--viewport", default="1280x800")
    args = ap.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")   # Windows-Konsole (cp1252) kennt „→“ nicht
    exe = smoke.find_agent_browser()
    if not exe:
        print("agent-browser nicht gefunden", file=sys.stderr)
        return 2
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    session = args.session or f"ps-dauer-{os.getpid()}"
    br = smoke.Browser(exe, session, False)
    # Eigene Startargumente (AGENT_BROWSER_ARGS, z. B. --mute-audio, --js-flags=--expose-gc) gehen nicht: Mit ihnen
    # öffnet agent-browser 0.27 keine Seite (bleibt about:blank). Stumm hält ?stumm (PS.UI: muted + forced); ohne
    # window.gc ist der Heap eine Momentaufnahme, darum zählt in der Kurzfassung auch das Minimum je 10 Minuten.
    page = (ROOT / "dist" / "puppenstube.html").resolve().as_uri() + "?stumm#seed=7"
    samples, rep = [], {}
    jsonl = out / "dauer-browser.jsonl"
    try:
        br.open(page)
        w, h = args.viewport.split("x")
        br.call("set", "viewport", w, h)
        for _ in range(60):          # bis das Spiel geladen ist (Bilder, Speicher)
            if br.eval("typeof window.PS === 'object' && !!PS.Spiele && PS.Spiele.isReady() && !!PS.state"):
                break
            time.sleep(1)
        print(br.eval(SOAK_JS.replace("%FF%", str(args.ff)).replace("%WECHSEL%", str(args.wechsel))))
        end = time.time() + args.minuten * 60
        with jsonl.open("w", encoding="utf-8") as f:
            while time.time() < end:
                time.sleep(60)
                s = br.eval("window.__soak.sample()")
                cdp = heap_gc(br)
                s["heapGcMB"] = cdp.get("usedMB")
                s["listeners"] = cdp.get("listeners")
                s["audioSources"] = cdp.get("AudioBufferSourceNode")
                s["canvases"] = cdp.get("HTMLCanvasElement")
                samples.append(s)
                f.write(json.dumps(s) + "\n")
                f.flush()
                print(f"{s['min']:6.1f} min  Tag {s['day']}  Heap {s['heapMB']} MB  Umfärben {s['recolor']}/{s['recolorKeys']} Schlüssel  "
                      f"Render {s['renderAvg']} ms (max {s['renderMax']})  rAF {s['dtAvg']} ms  Fehler {s['errors']}/{s['packErrors']}  "
                      f"Spiel {s['game']} ({s['switches']} Wechsel)  Stand {s['save']} B", flush=True)
        rep = br.eval("window.__soak.report()")
        br.call("screenshot", str(out / "dauer-browser.png"))
    finally:
        try:
            br.eval("window.__soak && (window.__soak.stop = true)")
        except Exception:
            pass
        br.close()
    (out / "dauer-browser-report.json").write_text(json.dumps({"samples": samples, "report": rep}, indent=1), encoding="utf-8")
    # Kurzfassung: Steigung je Stunde Echtzeit über die zweite Hälfte
    half = samples[len(samples) // 2:]
    xs = [s["min"] / 60 for s in half]
    lines = [f"# Browser-Dauertest: {samples[-1]['min'] if samples else 0:.0f} min Echtzeit", "",
             f"- Spieltage: {samples[0]['day'] if samples else '?'} → {samples[-1]['day'] if samples else '?'} (je Spiel, drei Spiele im Wechsel), "
             f"Zeitraffer {max((x['ffGameS'] for x in samples), default=0)} s Spielzeit (Tempo 0 = vom Kind angehalten), Wechsel {samples[-1]['switches'] if samples else 0}",
             f"- Fehler: {samples[-1]['errors'] if samples else '?'}, Pack-Fehler {samples[-1]['packErrors'] if samples else '?'}, "
             f"Quarantäne {samples[-1]['quarantined'] if samples else '?'}, Invarianten-Verstöße in {samples[-1]['invariantRuns'] if samples else '?'} Zeitraffer-Läufen",
             "", "| Messwert | Anfang | Ende | Max | Steigung je Stunde (2. Hälfte) |", "|---|---:|---:|---:|---:|"]
    for k in ["heapGcMB", "listeners", "audioSources", "canvases", "heapMB", "totalMB", "recolor", "recolorMB", "recolorKeys", "renderCache", "decoded", "spriteMB", "dom", "renderAvg", "renderMax", "dtAvg", "save", "objs", "chars", "errors"]:
        if not samples:
            break
        ys = [s[k] or 0 for s in half]
        lines.append(f"| {k} | {samples[0][k]} | {samples[-1][k]} | {max(s[k] or 0 for s in samples)} | {slope(xs, ys):.3g} |")
    if rep:
        lines += ["", "Spielwechsel (ms): " + ", ".join(str(x) for x in rep.get("switchMs", [])),
                  "", "Fehler: " + json.dumps(rep.get("errors", [])[:10], ensure_ascii=False),
                  "Warnungen: " + json.dumps(rep.get("warnList", [])[:10], ensure_ascii=False),
                  "Invarianten: " + json.dumps(rep.get("ffBad", [])[:5], ensure_ascii=False)]
    (out / "dauer-browser.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    sys.exit(main())
