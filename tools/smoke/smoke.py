"""Browser-Smoke der Puppenstube mit agent-browser (plan/02-architektur.md §8).

Immer stumm: Die Seite wird mit ?stumm geöffnet, sonst spielt auch ein Headless-Browser
den Ton über die Lautsprecher. #smoke schaltet PS.Debug ein (Fehler sammeln, kein
gespeicherter Spielstand), #seed=1 macht den Lauf wiederholbar.

Ablauf (Abbruch beim ersten Fehler):
  1. python tools/build.py --out dist/smoke.html [--only …]
  2. agent-browser open "file:///…/dist/smoke.html?stumm#smoke&seed=1"
  3. je Viewport: set viewport, wait 1500
  4.   PS.Debug.run({seconds, fuzz: true, renderEvery: 10}): Fehler, Invarianten, Zähler
  5.   je Ort aus PS.Debug.orte(): Bildschirmfoto nach dem Fuzz, dann Startaufstellung bei Tag (clock 0.3)
       und Nacht (0.85)
  6.   PS.Debug.katalog(): Kontaktbogen aller Typen; Landkarte (PS.UI.openMap) und Möbelkiste (einrichten, Reiter
       spielen), wenn vorhanden; danach die Bildtafel (PS.UI.panel) mit allen Typen, die in eine Kachel passen,
       und der Anzeige oben links (Bild tafel-<vp>.png)
  6b.  HD-Sprites (plan/04 §9.4): PS.Sprites.stats(): missing leer, Bildspeicher ≤ 96 MB; Katalog 2× mit
       grauen Ecken für Typen ohne sprite (Stand der Umstellung im Bericht)
  7.   PS.Debug.bench(300), drei Mal, der schnellste Lauf zählt: Mittel, p95, fillRect und drawImage je Bild
  8. agent-browser errors / console: jeder Fehler und jede Warnung mit [PS lässt den Lauf scheitern
  9. agent-browser close, <out>/report.json schreiben

Budget je Viewport: Mittel ≤ 4 ms, p95 ≤ 8 ms, fillRect ≤ 2500, drawImage ≤ 700 und höchstens das 1,5-Fache von
tools/smoke/baseline.json (mindestens aber Vergleichswert + 1 ms beim Mittel, + 2 ms beim p95, weil die Zeitmessung im
Browser grob ist und andere Programme stören). --write-baseline schreibt baseline.json und die Bilder nach tools/smoke/baseline/.

Aufruf aus dem Projektordner:
  python tools/smoke/smoke.py [--only id,…|--all] [--seconds 600] [--viewports 1024x768,1280x800,1366x1024]
                              [--out tools/smoke/out] [--headed] [--session NAME] [--write-baseline]
Exit-Code 0 = alles gut, 1 = Verstoß, 2 = Werkzeug fehlt oder Aufruf falsch.
"""
import argparse
import datetime
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
BASE_JSON = HERE / "baseline.json"
BASE_DIR = HERE / "baseline"

BUDGET = {"mean": 4.0, "p95": 8.0, "fillRect": 2500, "drawImage": 700}
SPRITE_BYTES = 96 * 1024 * 1024   # dekodierter Bildspeicher (plan/04 §9.3)
RATIO = 1.5
NOISE_MS = {"mean": 1.0, "p95": 2.0}   # Rauschgrenze: Vergleichswert + so viel ms ist immer erlaubt
BENCH_RUNS = 3


class SmokeError(Exception):
    pass


# Bildtafel zum Ansehen: alle Typen, die in eine Kachel (48×44) passen, im Maßstab 1:1; Antippen tut nichts
TAFEL_JS = r"""(function () {
  var T = Object.assign({}, PS.R.types, PS.TYPES), L = PS.Loc.get();
  var items = Object.keys(T).sort().filter(function (n) { return T[n].w <= 44 && T[n].h <= 40; }).map(function (n) {
    return { id: n, tap: function () { return false; }, draw: function (A, x, y, w, h) {
      var o = { id: 'tafel_' + n, type: n, level: 0, x: 0, ext: {},
        state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0.5 }, T[n].state || {}) };
      var r = L.objRect(o), g = A.g(), dx = x + Math.round((w - T[n].w) / 2) - r.x, dy = y + h - 3 - (r.y + r.h);
      g.translate(dx, dy); A.drawObject(PS.state, o, false); g.translate(-dx, -dy);
    } };
  });
  PS.state.selectedId = 'kind';
  PS.UI.panel.open({ id: 'smoke:tafel', tabs: [{ icon: 'house', items: items }, { icon: 'gear', items: items.slice().reverse() }] });
  return JSON.stringify({ items: items.length });
})()"""


def find_agent_browser():
    """Pfad zum agent-browser. Unter Windows die echte .exe statt der .CMD-Hülle,
    weil cmd.exe sonst das & in der Adresse (#smoke&seed=1) als Befehlstrenner liest."""
    env = os.environ.get("AGENT_BROWSER_BIN")
    if env:
        return env
    exe = shutil.which("agent-browser")
    if not exe:
        return None
    if exe.lower().endswith((".cmd", ".bat")):
        native = Path(exe).parent / "node_modules" / "agent-browser" / "bin" / "agent-browser-win32-x64.exe"
        if native.exists():
            return str(native)
    return exe


class Browser:
    def __init__(self, exe, session, headed):
        self.exe, self.session, self.headed = exe, session, headed
        self.opened = False

    def call(self, *args, launch=False, timeout=180):
        cmd = [self.exe, "--session", self.session, "--json"]
        if launch:
            cmd += ["--allow-file-access"] + (["--headed"] if self.headed else [])
        cmd += [str(a) for a in args]
        # Ausgabe über Dateien statt Pipes: Der Hintergrunddienst von agent-browser erbt die Handles,
        # eine Pipe würde nie geschlossen und subprocess.run bliebe hängen.
        with tempfile.TemporaryFile() as fo, tempfile.TemporaryFile() as fe:
            try:
                p = subprocess.run(cmd, stdin=subprocess.DEVNULL, stdout=fo, stderr=fe, timeout=timeout)
            except subprocess.TimeoutExpired:
                raise SmokeError(f"agent-browser {args[0]}: keine Antwort nach {timeout} s")
            fo.seek(0)
            fe.seek(0)
            out = fo.read().decode("utf-8", "replace").strip()
            err_text = fe.read().decode("utf-8", "replace").strip()
        try:
            data = json.loads(out.splitlines()[-1]) if out else None
        except (json.JSONDecodeError, IndexError):
            data = None
        if not data or not data.get("success"):
            err = (data or {}).get("error") or (err_text or out or f"Exit-Code {p.returncode}").strip()
            raise SmokeError(f"agent-browser {' '.join(str(a) for a in args)[:120]}: {err}")
        return data.get("data") or {}

    def open(self, url):
        self.call("open", url, launch=True)
        self.opened = True

    def eval(self, js):
        res = self.call("eval", js).get("result")
        if isinstance(res, str):
            try:
                return json.loads(res)
            except json.JSONDecodeError:
                return res
        return res

    def close(self):
        if self.opened:
            try:
                self.call("close", timeout=60)
            except SmokeError:
                pass
            self.opened = False


def git_commit():
    try:
        return subprocess.run(["git", "-C", str(ROOT), "rev-parse", "--short", "HEAD"],
                              capture_output=True, text=True, timeout=20).stdout.strip() or None
    except (OSError, subprocess.SubprocessError):
        return None


def node_run_hash(seconds, seed):
    """Derselbe Lauf wie im Browser, unter Node über den Harness. None, wenn Node fehlt."""
    node = shutil.which("node")
    if not node:
        return None
    js = ("const H = require(process.argv[1]); const r = H.load().Debug.run({seconds: +process.argv[2], "
          "fuzz: true, renderEvery: 10, seed: +process.argv[3]}); process.stdout.write(String(r.hash));")
    p = subprocess.run([node, "-e", js, str(ROOT / "test" / "helpers" / "harness.js"), str(seconds), str(seed)],
                       capture_output=True, text=True, timeout=300)
    return p.stdout.strip() if p.returncode == 0 else None


def parse_viewports(text):
    out = []
    for part in text.split(","):
        w, _, h = part.strip().lower().partition("x")
        if not (w.isdigit() and h.isdigit()):
            raise SystemExit(f"Viewport '{part}' ungültig, erwartet z. B. 1024x768")
        out.append((int(w), int(h)))
    return out


def budget_problems(vp, bench, base):
    probs = []
    for key in ("mean", "p95"):
        if bench[key] > BUDGET[key]:
            probs.append(f"{vp}: {key} {bench[key]} ms > {BUDGET[key]} ms")
        ref = (base or {}).get(key)
        if ref:
            limit = max(ref * RATIO, ref + NOISE_MS[key])
            if bench[key] > limit:
                probs.append(f"{vp}: {key} {bench[key]} ms > {limit:.2f} ms (Vergleichswert {ref} ms × {RATIO})")
    if bench["fillRect"] > BUDGET["fillRect"]:
        probs.append(f"{vp}: fillRect {bench['fillRect']} > {BUDGET['fillRect']}")
    if (bench.get("drawImage") or 0) > BUDGET["drawImage"]:
        probs.append(f"{vp}: drawImage {bench['drawImage']} > {BUDGET['drawImage']}")
    return probs


def sprite_problems(vp, stats):
    """PS.Sprites.stats() (plan/04 §9.4): kein fehlender Frame, Bildspeicher im Budget. None = noch kein PS.Sprites."""
    if not isinstance(stats, dict):
        return []
    probs = []
    missing = stats.get("missing") or {}
    if missing:
        names = ", ".join(sorted(missing)[:20])
        probs.append(f"{vp}: fehlende Sprites ({len(missing)}): {names}")
    if (stats.get("bytes") or 0) > SPRITE_BYTES:
        probs.append(f"{vp}: Bildspeicher {stats['bytes'] / 1048576:.1f} MB > {SPRITE_BYTES / 1048576:.0f} MB")
    return probs


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(line_buffering=True, errors="replace")
    ap = argparse.ArgumentParser(description="Browser-Smoke der Puppenstube (immer stumm).")
    grp = ap.add_mutually_exclusive_group()
    grp.add_argument("--only", help="nur diese Packs bauen (Kernpacks und requires kommen immer dazu)")
    grp.add_argument("--all", action="store_true", help="alle Packs des Zweigs (Vorgabe)")
    ap.add_argument("--seconds", type=float, default=600, help="Spielsekunden für PS.Debug.run (Vorgabe 600)")
    ap.add_argument("--viewports", default="1024x768,1280x800,1366x1024")
    ap.add_argument("--out", default=str(HERE / "out"), help="Ordner für Bilder und report.json")
    ap.add_argument("--headed", action="store_true", help="Browserfenster zeigen (QA-Lauf zum Zusehen)")
    ap.add_argument("--session", help="Name der agent-browser-Sitzung (Vorgabe: eindeutig je Lauf)")
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--strict", action="store_true",
                    help="Abweichung zwischen Browser- und Node-Hash als Fehler werten (sonst nur Warnung)")
    ap.add_argument("--write-baseline", action="store_true",
                    help="Messwerte nach tools/smoke/baseline.json und Bilder nach tools/smoke/baseline/ schreiben")
    args = ap.parse_args()

    exe = find_agent_browser()
    if not exe:
        print("agent-browser nicht gefunden (npm i -g agent-browser oder AGENT_BROWSER_BIN setzen)", file=sys.stderr)
        return 2
    viewports = parse_viewports(args.viewports)
    out = Path(args.out).resolve()
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("*.png"):
        old.unlink()
    session = args.session or f"ps-smoke-{ROOT.name}-{os.getpid()}"
    base = json.loads(BASE_JSON.read_text(encoding="utf-8")) if BASE_JSON.exists() and not args.write_baseline else None

    report = {
        "zeit": datetime.datetime.now().isoformat(timespec="seconds"),
        "commit": git_commit(), "session": session, "seconds": args.seconds, "seed": args.seed,
        "only": args.only, "viewports": {}, "errors": [], "warnings": [], "budget": [], "ok": False,
    }
    problems = []

    # 1. Bauen
    smoke_html = ROOT / "dist" / "smoke.html"
    build = [sys.executable, str(ROOT / "tools" / "build.py"), "--out", str(smoke_html)]
    if args.only:
        build += ["--only", args.only]
    b = subprocess.run(build, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if b.returncode != 0:
        print("Bau fehlgeschlagen:\n" + (b.stderr or b.stdout), file=sys.stderr)
        report["errors"].append("Bau fehlgeschlagen: " + (b.stderr or b.stdout).strip()[-500:])
        (out / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
        return 1
    print(b.stdout.strip())

    url = smoke_html.as_uri() + f"?stumm#smoke&seed={args.seed}"
    br = Browser(exe, session, args.headed)
    shots = []
    try:
        # 2. Öffnen
        br.open(url)
        for (w, h) in viewports:
            vp = f"{w}x{h}"
            entry = report["viewports"][vp] = {}
            # 3. Größe
            br.call("set", "viewport", w, h)
            br.call("wait", 1500)
            # 4. Schnelllauf mit Fuzz
            run = br.eval(f"JSON.stringify(PS.Debug.run({{seconds: {args.seconds}, fuzz: true, renderEvery: 10, seed: {args.seed}}}))")
            entry["run"] = run
            if not isinstance(run, dict):
                raise SmokeError(f"{vp}: PS.Debug.run lieferte kein Ergebnis: {run!r}")
            for e in run.get("errors", []):
                problems.append(f"{vp}: Fehler im Lauf: {e}")
            for v in run.get("invariants", []):
                problems.append(f"{vp}: Invariante bei t={run.get('at')} s: {v}")
            if problems:
                break
            print(f"{vp}: Lauf {run['seconds']:.0f} s ok, {run['fuzz']}, fillRect max {run['counts']['fillRectMax']}, Hash {run['hash']}")
            # 5. Orte bei Tag und Nacht: zuerst der Stand nach dem Fuzz, dann die Startaufstellung
            #    (fresh), die mit tools/smoke/baseline/ vergleichbar bleibt
            entry["bilder"] = []
            for ort in br.eval("JSON.stringify(PS.Debug.orte())") or []:
                for name, clock, fresh in (("nach-fuzz", 0.3, "false"), ("tag", 0.3, "true"), ("nacht", 0.85, "true")):
                    br.eval(f"JSON.stringify(PS.Debug.show('{ort}', {{clock: {clock}, fresh: {fresh}}}))")
                    br.call("wait", 300)
                    p = out / f"{ort.replace(':', '_')}-{name}-{vp}.png"   # ':' wäre unter Windows ein NTFS-Datenstrom
                    br.call("screenshot", str(p))
                    entry["bilder"].append(p.name)
                    shots.append(p)
            # 6. Kontaktbogen (2×, graue Ecke = Typ ohne sprite, rote = Frame fehlt)
            entry["katalog"] = br.eval("JSON.stringify(PS.Debug.katalog())")
            br.call("wait", 300)
            p = out / f"katalog-{vp}.png"
            br.call("screenshot", str(p))
            entry["bilder"].append(p.name)
            shots.append(p)
            # Landkarte (alle Ortsgruppen) und Möbelkiste (Reiter „spielen“), wenn es sie gibt
            br.eval("JSON.stringify(PS.Debug.show('zuhause', {clock: 0.3, fresh: true}))")
            for name, js in (("landkarte", "PS.UI.openMap ? PS.UI.openMap() : false"),
                             ("moebelkiste", "PS.Packs.api('einrichten') ? PS.Packs.api('einrichten').oeffnen(PS.state, 'spielen') : false")):
                if br.eval(f"JSON.stringify(!!({js}))"):
                    br.call("wait", 600)
                    p = out / f"{name}-{vp}.png"
                    br.call("screenshot", str(p))
                    entry["bilder"].append(p.name)
                    shots.append(p)
                br.eval("PS.UI.panel.close(); 1")
            # Bildtafel und Anzeige oben links (Startaufstellung, Tag)
            br.eval("JSON.stringify(PS.Debug.show('zuhause', {clock: 0.3, fresh: true}))")
            entry["tafel"] = br.eval(TAFEL_JS)
            br.call("wait", 600)
            p = out / f"tafel-{vp}.png"
            br.call("screenshot", str(p))
            entry["bilder"].append(p.name)
            shots.append(p)
            # 6b. Sprites: nach Orten, Katalog, Karte und Tafel ist (fast) alles einmal gezeichnet
            stats = br.eval("JSON.stringify(PS.Sprites && PS.Sprites.stats ? PS.Sprites.stats() : null)")
            entry["sprites"] = stats
            problems += sprite_problems(vp, stats)
            if isinstance(stats, dict):
                print(f"{vp}: Sprites {stats.get('draws')} drawImage, {(stats.get('bytes') or 0) / 1048576:.1f} MB, fehlend {len(stats.get('missing') or {})}")
            # 7. Messung
            br.eval("PS.Debug.resume(); 1")
            runs = [br.eval("JSON.stringify(PS.Debug.bench(300))") for _ in range(BENCH_RUNS)]
            bench = min(runs, key=lambda r: r["mean"])
            bench["means"] = [r["mean"] for r in runs]
            entry["bench"] = bench
            print(f"{vp}: bench Mittel {bench['mean']} ms, p95 {bench['p95']} ms, fillRect {bench['fillRect']} (Welt {bench['fillRectWorld']}), drawImage {bench.get('drawImage', 0)}")
            if not args.write_baseline:
                report["budget"] += budget_problems(vp, bench, ((base or {}).get("viewports") or {}).get(vp))
        # 8. Fehler und Warnungen der Seite
        errs = br.call("errors").get("errors") or []
        msgs = br.call("console").get("messages") or []
        report["errors"] += [e.get("text", str(e)) for e in errs]
        for m in msgs:
            text = m.get("text", "")
            if m.get("type") == "error":
                report["errors"].append("console.error: " + text)
            elif m.get("type") == "warning" and "[PS" in text:
                report["warnings"].append(text)
        problems += [f"Seitenfehler: {e}" for e in report["errors"]]
        problems += [f"Warnung: {w}" for w in report["warnings"]]
    except SmokeError as e:
        problems.append(str(e))
    finally:
        # 9. Schließen
        br.close()

    # Determinismus: jeder Viewport und Node müssen denselben Zustand erreichen
    hashes = {vp: e["run"]["hash"] for vp, e in report["viewports"].items() if isinstance(e.get("run"), dict)}
    if hashes and not problems:
        node_hash = node_run_hash(args.seconds, args.seed)
        report["hash_node"] = node_hash
        if len(set(hashes.values())) > 1:
            problems.append(f"Lauf nicht deterministisch zwischen Viewports: {hashes}")
        elif node_hash and node_hash not in hashes.values():
            msg = f"Browser ({next(iter(hashes.values()))}) und Node ({node_hash}) rechnen verschieden"
            if args.strict:
                problems.append(msg)
            else:
                report.setdefault("hinweise", []).append(msg)
                print("Hinweis: " + msg)

    problems += [f"Budget: {p}" for p in report["budget"]]
    report["problems"] = problems
    report["ok"] = not problems

    if args.write_baseline and report["ok"]:
        BASE_DIR.mkdir(exist_ok=True)
        for old in BASE_DIR.glob("*.png"):
            old.unlink()
        # nur die vergleichbaren Bilder (Startaufstellung, Kontaktbogen), nicht den Stand nach dem Fuzz
        stable = [p for p in shots if "nach-fuzz" not in p.name]
        for p in stable:
            shutil.copy2(p, BASE_DIR / p.name)
        baseline = {
            "info": "Vergleichswerte für smoke.py (Headless-Chrome des Entwicklungs-PCs; Zeiten in ms je Bild "
                    "für Simulation + Zeichnen). Neu schreiben mit python tools/smoke/smoke.py --write-baseline. "
                    "Bilder der Startaufstellung und des Kontaktbogens in tools/smoke/baseline/.",
            "zeit": report["zeit"], "commit": report["commit"],
            "viewports": {vp: {k: e["bench"][k] for k in ("mean", "p95", "max", "fillRect", "fillRectWorld", "viewW")}
                          for vp, e in report["viewports"].items() if e.get("bench")},
            "hash": {vp: e["run"]["hash"] for vp, e in report["viewports"].items() if e.get("run")},
        }
        BASE_JSON.write_text(json.dumps(baseline, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
        print(f"Vergleichswerte geschrieben: {BASE_JSON.relative_to(ROOT)} und {len(stable)} Bilder in {BASE_DIR.relative_to(ROOT)}")

    (out / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    if problems:
        print("\nSMOKE FEHLGESCHLAGEN:")
        for p in problems:
            print("  - " + p)
        print(f"Bericht: {out / 'report.json'}")
        return 1
    print(f"\nSmoke ok: {len(viewports)} Viewports, {len(shots)} Bilder in {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
