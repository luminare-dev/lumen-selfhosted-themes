#!/usr/bin/env python3
"""Lists the CSS variables an app's own themes define, from its source at the pinned version.

The Gitea and Forgejo themes here must set every variable the built-in light and dark themes
set (generator/targets/forge.mjs reads upstream/<app>-<version>.txt). CI checks out the app
source at that version and runs

    python3 scripts/upstream_vars.py check --app gitea --src <checkout>

which fails when the committed list differs from the source (a new or renamed variable), and
then checks that every generated theme file sets every listed variable. `write` rewrites the
list. Python standard library only.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VERSIONS = {"gitea": "28.4.0", "forgejo": "17.0.2"}
THEMES = {
    "gitea": ["theme-gitea-light.css", "theme-gitea-dark.css"],
    "forgejo": ["theme-forgejo-light.css", "theme-forgejo-dark.css"],
}
DEFINE = re.compile(r"^\s*--([a-z0-9-]+)\s*:", re.MULTILINE)
INTERNAL = re.compile(r"^(steel|zinc)-\d+$|^hue-|^(bg|regular)-(chroma|lightness)$|^thin-lightness")


def upstream_list(app: str, src: Path) -> list[str]:
    names: set[str] = set()
    for name in THEMES[app]:
        names |= set(DEFINE.findall((src / "web_src/css/themes" / name).read_text(encoding="utf-8")))
    return sorted(names)


def list_path(app: str) -> Path:
    return ROOT / "upstream" / f"{app}-{VERSIONS[app]}.txt"


def committed(app: str) -> list[str]:
    return [line for line in list_path(app).read_text(encoding="utf-8").splitlines() if line and not line.startswith("#")]


def defined_in(path: Path) -> set[str]:
    return set(DEFINE.findall(path.read_text(encoding="utf-8")))


def coverage_problems(app: str, names: list[str]) -> list[str]:
    problems = []
    required = [n for n in names if not INTERNAL.match(n) and not n.startswith("theme-")]
    files = sorted((ROOT / "dist" / app).glob("theme-lumen-*-[dl]*.css"))
    if not files:
        problems.append(f"dist/{app}: no theme files")
    for f in files:
        missing = [n for n in required if n not in defined_in(f)]
        if missing:
            problems.append(f"{f.relative_to(ROOT)}: missing --{', --'.join(missing)}")
    return problems


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=(__doc__ or "").splitlines()[0])
    p.add_argument("action", choices=["check", "write", "coverage"])
    p.add_argument("--app", required=True, choices=sorted(VERSIONS))
    p.add_argument("--src", type=Path, help="app source checkout at the pinned version (check, write)")
    args = p.parse_args(argv)
    if args.action == "coverage":
        problems = coverage_problems(args.app, committed(args.app))
    else:
        if not args.src:
            p.error("--src is needed")
        names = upstream_list(args.app, args.src)
        if args.action == "write":
            header = f"# CSS variables defined by {args.app} {VERSIONS[args.app]} {', '.join(THEMES[args.app])}\n"
            list_path(args.app).write_text(header + "\n".join(names) + "\n", encoding="utf-8")
            print(f"{list_path(args.app).relative_to(ROOT)}: {len(names)} variables")
            return 0
        have = committed(args.app)
        problems = [f"new in {args.app} {VERSIONS[args.app]}: --{n}" for n in names if n not in have]
        problems += [f"gone from {args.app} {VERSIONS[args.app]}: --{n}" for n in have if n not in names]
        problems += coverage_problems(args.app, names)
    for prob in problems:
        print(f"error: {prob}", file=sys.stderr)
    if not problems:
        print(f"{args.app} {VERSIONS[args.app]}: every theme sets every upstream variable")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
