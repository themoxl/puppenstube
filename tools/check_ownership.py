"""Besitzprüfung: ändert ein Zweig nur Dateien, die ihm gehören? (plan/02-architektur.md §6 und §5.2)

Aufruf aus dem Projektordner:
  python tools/check_ownership.py pack/<id>             Pack-Zweig (Welle 1 ff.)
  python tools/check_ownership.py core/<spur>           Spur-Zweig der Welle 0 (a–e)
  python tools/check_ownership.py core/pflege           Kernpflege nach core-v2 (Kern, Kernpacks, Vorlage, plan/02, README)
  python tools/check_ownership.py core/rest             Kern-Rest nach der Kernpflege (gleiche Regel wie core/pflege)
  python tools/check_ownership.py hd/<paket>            HD-Sprites (plan/04 §10): hd/basis, hd/bau, hd/laufzeit, hd/figuren,
                                                        hd/pruefstand, hd/kern (Integrator), hd/pack-<id>, hd/einbau-<id>,
                                                        hd/obj-<id>, hd/ort-<id> (Pack-Agenten H2)
  python tools/check_ownership.py --branch <zweig>      wie <zweig> (Schreibweise aus plan/04 §10)
  python tools/check_ownership.py <zweig> --base <ref>  Vergleichsbasis (Standard: git merge-base main <zweig>)
  python tools/check_ownership.py --besitz              jede Kerndatei hat genau einen Besitzer, Dateikopf passt
  python tools/check_ownership.py --regel <zweig> <pfad> …   nur die Regel anwenden, ohne Git (Tests)

Geändert heißt: git diff --name-only --no-renames <basis> <zweig> (Umbenennen = Löschen + Anlegen, beide
zählen). Ist <zweig> gerade ausgecheckt, zählen auch nicht committete und neue, nicht ignorierte Dateien.
Exit-Code: 0 sauber, 1 Verstoß, 2 Aufruf falsch (unbekannter Zweig, Git-Fehler).

Regeln
- pack/<id>: src/packs/NN-<id>.js, src/packs/NN-<id>/**, test/packs/<id>.test.js, test/fixtures/<id>-*.json,
  plan/core-requests/<id>-*.md. Sonst nichts (kein src/core, src/boot, fremde Packs, tools, test/core,
  test/helpers, package.json, README, .gitignore).
- core/<spur>: die Dateien der Spur (SPUREN unten), Tests test/core/<thema>[-…].test.js mit einem Thema der
  Spur, test/fixtures/golden-<spur>.json, plan/core-requests/spur-<spur>-*.md. Fundament-Dateien sind während
  der Spuren eingefroren.
- hd/<paket> (plan/04 §10): H0 und H1-A bis H1-D nur ihre Besitzliste (HD unten), hd/kern wie core/pflege plus
  Kern-Grafik, Werkzeuge und plan/04. Pack-Agenten (hd/pack-, hd/einbau-, hd/obj-, hd/ort-<id>) wie pack/<id>,
  dazu ihr Kern-Wunsch plan/core-requests/hd-<id>[-…].md. Ein Zweig-Suffix nach der Pack-Id ist erlaubt
  (hd/obj-grundhaus-moebel gehört dem Pack grundhaus).
- Bilddateien eines Packs (src/packs/NN-<id>/art/**, art-src/**) gehören dem Pack, auch bei Kernpacks.
"""
import argparse
import re
import subprocess
import sys
from fnmatch import fnmatchcase
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Fundament: nach R3 eingefroren (Änderungen nur in R-Ende oder Kernpflege durch den Integrator)
FUNDAMENT = [
    ".gitattributes", ".gitignore", "package.json",
    "src/core/00-basis.js", "src/core/01-ereignisse.js", "src/core/02-packs.js", "src/core/04-dienste.js",
    "test/helpers/*", "test/fixtures/golden.json", "test/fixtures/save-v1.json",
    "tools/build.py", "tools/check_ownership.py",
    "test/core/golden.test.js", "test/core/manifest.test.js", "test/core/invarianten.test.js",
    "test/core/pruefstand.test.js", "test/core/ereignisse.test.js", "test/core/packs.test.js",
    "test/core/dienste.test.js", "test/core/stubs.test.js", "test/core/packs.contract.test.js",
    "test/core/besitz.test.js",
]

# Spuren der Welle 0 (02 §5.2): Dateien und Test-Themen (test/core/<thema>[-…].test.js)
SPUREN = {
    "a": {
        "name": "Inhalt und Simulation",
        "files": [
            "src/core/03-kern-inhalt.js", "src/core/20-sim.js", "src/core/21-autonomie.js", "src/core/24-welt.js",
            "src/core/25-dinge.js", "src/core/27-zustaende.js", "src/core/40-art.js", "src/core/41-figuren.js",
            "src/packs/00-grundhaus/10-moebel.js", "src/packs/00-grundhaus/20-posen.js",
            "src/packs/00-grundhaus/40-familie.js",
            # Spielzeugkiste (plan/07, Spur K): Kram der Welt aufräumen
            "src/core/52-kiste.js", "test/fixtures/golden-aufrkern.json",
            # Mädchen/Junge (plan/08, Spur G1): Wimpern im Figurenblatt, Prüfstand
            "test/fixtures/golden-gs1.json",
            # hd-7 (hd-6 und lebendige Puppenstube zusammen): Auswahlmarkierung und Wimpern in denselben Szenen
            "test/fixtures/golden-hd7.json",
        ],
        "tests": ["sim", "autonomie", "welt", "dinge", "zustaende", "figuren", "posen", "grundhaus", "moebel",
                  "familie", "kern-inhalt", "art", "kiste",
                  "aufsicht", "geschlecht",    # Welle B5 (kein Kind allein), plan/08 G1 (Mädchen/Junge)
                  "regie"],                    # plan/10 Regiemodus
    },
    "b": {
        "name": "Spielstand",
        # Mehrere Spiele (plan/05, Spur S1): Speicher und Spielverwaltung
        "files": ["src/core/50-save.js", "test/fixtures/save-v2-*.json", "src/core/49-speicher.js",
                  "src/core/51-spiele.js"],
        "tests": ["spielstand", "einstellungen", "save", "spiele", "gruenden", "testspiel"],   # gruenden: plan/06 (Spur T2)
    },
    "c": {
        "name": "Darstellung und Bedienung",
        "files": [
            "src/core/26-partikel.js", "src/core/30-audio.js", "src/core/42-render.js", "src/core/60-ui.js",
            "src/core/61-eltern.js", "src/core/62-ui-zeichnen.js", "src/core/70-debug.js",
            "src/boot/main.js", "src/boot/zugang.js", "src/shell.html", "tools/audio-test.html", "tools/smoke/*",
            "src/core/63-spielauswahl.js",   # Spielauswahl (plan/05, Spur S2)
            "src/core/64-titel.js",          # Startbildschirm (plan/06, Spur T1)
            # HD-10 (plan/13): Reise-Bedienung der Landkarte in 60-ui.js (Entscheidungstafel, Hinweiszeile)
            "test/core/reise-bedienung.test.js",
            "test/core/personenleiste.test.js",
        ],
        "tests": ["audio", "ton", "partikel", "render", "ui", "bedienung", "eltern", "debug", "smoke", "leistung",
                  "spielauswahl", "titel", "start",
                  "landkarte", "moebelschloss",    # plan/09 Landkarte, Möbel-Schloss (Spur O)
                  "zugang"],                       # plan/10 Tastatur- und Lesehilfe
    },
    "d": {
        "name": "Orte und Reisen",
        "files": ["src/core/10-orte.js", "src/core/43-himmel.js", "src/packs/00-grundhaus/30-haus.js",
                  "test/fixtures/testort.js",
                  "src/packs/00-grundhaus/50-hausfarbe.js",    # Hausfarbe (plan/06, Spur T2)
                  # HD-10 (plan/13): Reisegründe für die Rückmeldung (onDenied in PS.Loc.travel/travelGroup, 10-orte.js)
                  "test/core/reise-feedback.test.js"],
        "tests": ["orte", "reisen", "himmel", "haus", "theme"],
    },
    "e": {
        "name": "Zeit, Leben und Tiere",
        "files": ["src/core/11-kalender.js", "src/core/22-leben.js", "src/core/22-haushalt.js", "src/core/23-tiere.js", "src/packs/01-katze.js"],
        "tests": ["kalender", "zeit", "leben", "tiere", "katze", "umwelt"],
    },
    # HD-Sprites (plan/04): neue Kerndateien aus H0/H1, nach hd-kern gepflegt vom Integrator
    "h": {
        "name": "HD-Grafik",
        "files": [
            "src/core/44-sprites.js", "src/core-art/*", "tools/art.py", "tools/aseprite.py", "tools/png.py",
            "tools/test_art.py", "tools/pixel/*", "test/fixtures/art/*", "test/core/art-bau.test.js", "art-sync.cmd",
        ],
        "tests": ["sprites"],
    },
}

# HD-Pakete (plan/04 §10): Besitzlisten je Zweig hd/<paket>
HD = {
    "basis": ["tools/pixel/lib.mjs", "tools/pixel/refine.mjs", "tools/pixel/sheet.mjs", "tools/pixel/selbsttest.mjs",
              "tools/pixel/README.md", "plan/04-sprites-hd.md", "test/fixtures/art/beispiel/*"],
    "bau": ["tools/build.py", "tools/art.py", "tools/aseprite.py", "tools/png.py", "tools/test_art.py",
            "tools/pixel/pruefe.mjs", "tools/pixel/kontakt.mjs", "art-sync.cmd", "test/core/art-bau.test.js",
            "test/fixtures/art/*", ".gitignore"],
    "laufzeit": ["src/core/44-sprites.js", "src/core/40-art.js", "src/core/42-render.js", "src/core/02-packs.js",
                 "src/boot/main.js", "src/shell.html", "src/core/26-partikel.js", "src/core/43-himmel.js",
                 "test/core/sprites.test.js", "test/core/render.test.js", "test/helpers/sprites-stub.js"],
    "figuren": ["src/core/41-figuren.js", "src/core/23-tiere.js", "src/core-art/art-src/figuren.mjs",
                "src/core-art/art/figuren.*", "test/core/figuren.test.js"],
    "pruefstand": ["test/helpers/harness.js", "src/core/70-debug.js", "test/core/packs.contract.test.js",
                   "src/core/62-ui-zeichnen.js", "src/core-art/art-src/ui.mjs", "src/core-art/art-src/himmel.mjs",
                   "src/core-art/art-src/symbole.mjs", "src/core-art/art-src/partikel.mjs",
                   "src/core-art/art-src/_gemeinsam.mjs", "src/core-art/art/ui.*", "src/core-art/art/himmel.*",
                   "src/core-art/art/symbole.*", "src/core-art/art/partikel.*", "tools/smoke/*",
                   "test/helpers/sprites-stub.js"],
}
HD_PACK = re.compile(r"^hd/(?:pack|einbau|obj|ort)-([a-z][a-z0-9-]{1,40})$")
# Bilddateien in Pack-Ordnern gehören dem Pack (auch 00-grundhaus), nicht dem Kern
PACK_ART = re.compile(r"^src/packs/[0-9][0-9]-[a-z][a-z0-9-]*/art(?:-src)?/")

PACK_ID = re.compile(r"^[a-z][a-z0-9-]{1,30}$")
# Kerndateien: --besitz verlangt für jede genau einen Besitzer (Pack-Dateien, Pack-Fixtures, README und plan/
# gehören den Pack-Agenten bzw. dem Integrator und werden hier nicht geprüft)
KERN = ["src/core/*", "src/boot/*", "src/shell.html", "src/packs/00-grundhaus/*", "src/packs/01-katze.js",
        "tools/*", "test/core/*", "test/helpers/*", "test/fixtures/golden*.json", "test/fixtures/save-v1.json",
        "test/fixtures/save-v2-*.json", "test/fixtures/testort.js", "package.json", ".gitignore", ".gitattributes",
        "src/core-art/*", "art-sync.cmd", "test/fixtures/art/*"]


class Fehler(Exception):
    pass


def match(path, patterns):
    return any(fnmatchcase(path, p) for p in patterns)


def is_kern(path):
    return match(path, KERN) and not PACK_ART.match(path)


def is_fundament(path):
    return match(path, FUNDAMENT)


def track_of(path):
    """Spuren, denen eine Datei gehört (Dateiliste, Test-Thema, golden-/core-requests-Dateien)."""
    named = [key for key, sp in SPUREN.items() if match(path, sp["files"])]
    if named:
        return named                       # ausdrücklich genannt geht vor Test-Thema (art-bau ist H, nicht A „art“)
    out = []
    for key, s in SPUREN.items():
        if match(path, s["files"]):
            out.append(key)
            continue
        m = re.match(r"^test/core/([a-z0-9-]+?)(-[a-z0-9-]+)?\.test\.js$", path)
        if m and not is_fundament(path) and any(path.startswith("test/core/" + t + ".") or
                                                 path.startswith("test/core/" + t + "-") for t in s["tests"]):
            out.append(key)
            continue
        if re.match(r"^test/fixtures/golden-%s\.json$" % key, path, re.I) or \
                re.match(r"^plan/core-requests/spur-%s-[^/]+\.md$" % key, path, re.I):
            out.append(key)
    return out


def pack_rules(pid, hd=False):
    """Erlaubte Pfade eines Pack-Zweigs (pack/<id> bzw. HD-Pack-Agent)."""
    e = re.escape(pid)
    ok = [
        re.compile(r"^src/packs/[0-9][0-9]-%s\.js$" % e),
        re.compile(r"^src/packs/[0-9][0-9]-%s/.+$" % e),
        re.compile(r"^test/packs/%s\.test\.js$" % e),
        re.compile(r"^test/fixtures/%s-[^/]+\.json$" % e),
        re.compile(r"^plan/core-requests/%s-[^/]+\.md$" % e),
    ]
    if hd:
        ok.append(re.compile(r"^plan/core-requests/hd-%s(?:-[^/]+)?\.md$" % e))
    return ok


def rule_for(branch):
    """Regel zu einem Zweig: Funktion pfad → Fehlermeldung oder None."""
    m = re.match(r"^pack/(.+)$", branch)
    if m:
        pid = m.group(1)
        if not PACK_ID.match(pid):
            raise Fehler("ungültige Pack-Id im Zweig: " + branch)
        ok = pack_rules(pid)

        def check(path):
            if any(r.match(path) for r in ok):
                return None
            return "gehört nicht zum Pack " + pid + (" (Fundament)" if is_fundament(path) else "")
        return check

    # HD-Pack-Agenten (plan/04 §10 H2): wie pack/<id>; ein Suffix nach der Pack-Id (obj-grundhaus-moebel) ist erlaubt
    m = HD_PACK.match(branch)
    if m:
        parts = m.group(1).split("-")
        ids = [i for i in ("-".join(parts[:k]) for k in range(len(parts), 0, -1)) if PACK_ID.match(i)]
        ok_hd = [r for i in ids for r in pack_rules(i, hd=True)]

        def check_hd(path):
            if any(r.match(path) for r in ok_hd):
                return None
            return "gehört nicht zum Pack " + ids[0] + (" (Fundament)" if is_fundament(path) else "")
        return check_hd

    # HD-Kernpakete H0/H1 (plan/04 §10): nur die eigene Besitzliste plus Kern-Wunsch plan/core-requests/hd-<paket>*.md
    m = re.match(r"^hd/([a-z]+)$", branch)
    if m and m.group(1) in HD:
        key = m.group(1)
        own = HD[key] + ["plan/core-requests/hd-%s.md" % key, "plan/core-requests/hd-%s-*.md" % key]

        def check_paket(path):
            if match(path, own):
                return None
            return "gehört nicht zum HD-Paket " + key + (" (Fundament)" if is_fundament(path) else "")
        return check_paket

    # HD-Integrator (hd/kern): wie core/pflege, dazu Kern-Grafik, HD-Werkzeuge, Kernpack-Bilder und plan/04
    if branch == "hd/kern":
        kern = KERN + ["src/core-art/*", "art-sync.cmd", "src/packs/_vorlage-*", "test/packs/_vorlage-*",
                       "plan/02-architektur.md", "plan/04-sprites-hd.md", "plan/core-requests/*", "README.md",
                       "test/fixtures/*"]

        def check_kern(path):
            if match(path, kern) and not re.match(r"^test/fixtures/[a-z][a-z0-9-]*-[^/]+\.json$", path) or \
                    match(path, ["test/fixtures/golden*.json", "test/fixtures/save-*.json", "test/fixtures/testort.js",
                                 "test/fixtures/art/*"]):
                return None
            return "gehört nicht zum HD-Integrator (Packs, Pack-Tests und Pack-Fixtures gehören den Pack-Zweigen)"
        return check_kern

    m = re.match(r"^core/([a-eA-E])(?:-[a-z0-9-]+)?$", branch)
    if m:
        key = m.group(1).lower()

        def check(path):
            if is_fundament(path):
                return "Fundament-Datei, während der Spuren eingefroren (Kern-Wunsch: plan/core-requests/spur-%s-*.md)" % key
            owners = track_of(path)
            if key in owners:
                return None
            if owners:
                return "gehört Spur " + "/".join(o.upper() for o in owners)
            return "gehört keiner Spur (Integrator; Kern-Wunsch: plan/core-requests/spur-%s-*.md)" % key
        return check

    # Kernpflege nach core-v2 (core/pflege): der ganze Kern samt Fundament, Kernpacks und Vorlage, dazu plan/02,
    # plan/core-requests und README. Fremde Packs, ihre Tests und Fixtures nie. Kern-Rest (core/rest) ebenso.
    if branch in ("core/pflege", "core/rest"):
        pflege = KERN + ["src/packs/_vorlage-*", "test/packs/_vorlage-*", "plan/02-architektur.md",
                         "plan/core-requests/*", "README.md", "test/fixtures/*"]

        def check(path):
            if match(path, pflege) and not re.match(r"^test/fixtures/[a-z][a-z0-9-]*-[^/]+\.json$", path) or \
                    match(path, ["test/fixtures/golden*.json", "test/fixtures/save-*.json", "test/fixtures/testort.js"]):
                return None
            return "gehört nicht zur Kernpflege (Packs, Pack-Tests und Pack-Fixtures gehören den Pack-Zweigen)"
        return check

    raise Fehler("keine Besitzregel für Zweig " + branch + " (erwartet pack/<id>, core/<spur>, core/pflege, core/rest "
                 "oder hd/<paket>)")


def git(*args):
    r = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
    if r.returncode != 0:
        raise Fehler("git " + " ".join(args) + ": " + (r.stderr.strip() or r.stdout.strip()))
    return r.stdout


def changed_files(branch, base):
    if base is None:
        base = git("merge-base", "main", branch).strip()
    files = set(git("diff", "--name-only", "--no-renames", base, branch).split("\n"))
    head = git("rev-parse", "--abbrev-ref", "HEAD").strip()
    if head == branch:
        files |= set(git("diff", "--name-only", "--no-renames", "HEAD").split("\n"))
        files |= set(git("ls-files", "--others", "--exclude-standard").split("\n"))
    return sorted(f for f in files if f)


def violations(branch, paths):
    check = rule_for(branch)
    out = []
    for p in paths:
        msg = check(p)
        if msg:
            out.append((p, msg))
    return out


def owners_report():
    """Jede Kerndatei: genau ein Besitzer (Fundament oder eine Spur); .js-Köpfe nennen ihn."""
    problems = []
    rows = []
    for path in git("ls-files").split("\n"):
        if not path or not is_kern(path):
            continue
        owners = (["F"] if is_fundament(path) else []) + [k.upper() for k in track_of(path)]
        rows.append((path, owners))
        if len(owners) != 1:
            problems.append(path + ": " + (", ".join(owners) if owners else "kein Besitzer"))
            continue
        if path.startswith(("src/core/", "src/boot/", "src/packs/")) and path.endswith(".js"):
            head = "\n".join((ROOT / path).read_text(encoding="utf-8").split("\n")[:4])
            want = "Fundament" if owners[0] == "F" else "Spur " + owners[0]
            if want not in head:
                problems.append(path + ": Dateikopf nennt nicht „" + want + "“")
    return rows, problems


def main(argv):
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8")
        except (AttributeError, ValueError):
            pass
    ap = argparse.ArgumentParser(description="Besitzprüfung für Pack- und Spur-Zweige (02 §6)")
    ap.add_argument("zweig", nargs="?", help="pack/<id>, core/<spur> oder hd/<paket>")
    ap.add_argument("--branch", help="Zweig (gleich dem ersten Argument, Schreibweise aus plan/04 §10)")
    ap.add_argument("pfade", nargs="*", help="nur mit --regel: diese Pfade prüfen")
    ap.add_argument("--base", help="Vergleichsbasis (Standard: merge-base mit main)")
    ap.add_argument("--besitz", action="store_true", help="Besitzer aller Kerndateien prüfen")
    ap.add_argument("--regel", action="store_true", help="Regel auf die angegebenen Pfade anwenden, ohne Git")
    a = ap.parse_args(argv)
    if a.branch:
        if a.zweig:
            a.pfade.insert(0, a.zweig)
        a.zweig = a.branch
    try:
        if a.besitz:
            rows, problems = owners_report()
            for path, owners in rows:
                print("%-4s %s" % ("/".join(owners) or "?", path))
            for p in problems:
                print("FEHLER " + p, file=sys.stderr)
            return 1 if problems else 0
        if not a.zweig:
            raise Fehler("Zweig fehlt")
        if a.regel:
            paths = a.pfade
        else:
            if a.pfade:
                raise Fehler("Pfade nur zusammen mit --regel")
            paths = changed_files(a.zweig, a.base)
        bad = violations(a.zweig, paths)
    except Fehler as e:
        print("Fehler: " + str(e), file=sys.stderr)
        return 2
    for p, msg in bad:
        print("VERSTOSS %s: %s" % (p, msg))
    print("%s: %d Dateien geändert, %d Verstöße" % (a.zweig, len(paths), len(bad)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
