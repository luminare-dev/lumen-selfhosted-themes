"""Format, mapping and contrast tests for the generated themes (Python standard library;
PyYAML is used for the Home Assistant file when it is installed, as in CI's lint-test job).

The generator and its own checks run in Node (tests/js/); these tests read only the committed
files, the way each app reads them.
"""

from __future__ import annotations

import json
import re
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

try:
    import yaml  # type: ignore
except ImportError:  # pragma: no cover - CI installs it
    yaml = None

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
PRESETS = ["luminare", "graphite", "aurora", "contrast"]
MODES = ["dark", "light"]
HEX = re.compile(r"^#[0-9A-F]{6}([0-9A-F]{2})?$")
DECL = re.compile(r"--([A-Za-z0-9-]+)\s*:\s*([^;]+);")


def tokens(preset: str, mode: str) -> dict:
    return json.loads((ROOT / "src/presets" / f"{preset}.json").read_text(encoding="utf-8"))["color"][mode]


def luminance(hex_: str) -> float:
    def ch(v: int) -> float:
        c = v / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = (int(hex_[i:i + 2], 16) for i in (1, 3, 5))
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def contrast(a: str, b: str) -> float:
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def strip_comments(css: str) -> str:
    return re.sub(r"/\*.*?\*/", "", css, flags=re.DOTALL)


def css_problems(css: str) -> list[str]:
    """A strict structural check: comments closed, braces and quotes balanced, every
    declaration inside a block has a name, a colon and a value."""
    problems = []
    if css.count("/*") != css.count("*/"):
        problems.append("unclosed comment")
    body = strip_comments(css)
    depth = 0
    for ch in body:
        depth += {"{": 1, "}": -1}.get(ch, 0)
        if depth < 0:
            problems.append("unbalanced }")
            break
    if depth:
        problems.append("unbalanced {")
    if body.count('"') % 2:
        problems.append("unbalanced quotes")
    for block in re.findall(r"\{([^{}]*)\}", body):
        for decl in filter(None, (d.strip() for d in block.split(";"))):
            if not re.match(r"^-{0,2}[A-Za-z][A-Za-z0-9-]*\s*:\s*\S", decl):
                problems.append(f"bad declaration: {decl[:60]}")
    for at in re.findall(r"@[a-z-]+", body):
        if at not in {"@import", "@media"}:
            problems.append(f"unexpected at-rule {at}")
    return problems


def custom_props(css: str, selector_start: str = ":root") -> dict:
    body = strip_comments(css)
    i = body.index(selector_start)
    block = body[body.index("{", i) + 1: body.index("}", i)]
    return {m.group(1): m.group(2).strip().removesuffix("!important").strip() for m in DECL.finditer(block)}


def all_css() -> list[Path]:
    return sorted(p for p in DIST.rglob("*.css"))


class CssFormatTest(unittest.TestCase):
    def test_every_stylesheet_is_well_formed(self):
        files = all_css()
        self.assertGreater(len(files), 40)
        for path in files:
            with self.subTest(path=path.relative_to(ROOT)):
                self.assertEqual(css_problems(path.read_text(encoding="utf-8")), [])

    def test_colour_values_are_valid_hex(self):
        for path in all_css():
            for name, value in DECL.findall(strip_comments(path.read_text(encoding="utf-8"))):
                value = value.replace("!important", "").strip()
                if re.fullmatch(r"#\w+", value):
                    self.assertRegex(value, HEX, f"{path.name}: --{name}")

    def test_no_network_or_script(self):
        for path in all_css():
            text = path.read_text(encoding="utf-8")
            self.assertNotIn("http://", text, path.name)
            self.assertNotRegex(text, r"url\(\s*['\"]?https?:", path.name)
            self.assertNotIn("expression(", text, path.name)
            self.assertNotIn("javascript:", text, path.name)


class GiteaForgejoTest(unittest.TestCase):
    def required(self, app: str) -> list[str]:
        f = next((ROOT / "upstream").glob(f"{app}-*.txt"))
        internal = re.compile(r"^(steel|zinc)-\d+$|^hue-|^(bg|regular)-(chroma|lightness)$|^thin-lightness")
        lines = [ln.strip() for ln in f.read_text(encoding="utf-8").splitlines()]
        return [n for n in lines if n and not n.startswith("#") and not internal.match(n) and not n.startswith("theme-")]

    def test_every_upstream_variable_is_set(self):
        for app in ("gitea", "forgejo"):
            required = self.required(app)
            for preset in PRESETS:
                for mode in MODES:
                    css = (DIST / app / f"theme-lumen-{preset}-{mode}.css").read_text(encoding="utf-8")
                    props = custom_props(css)
                    missing = [n for n in required if n not in props]
                    self.assertEqual(missing, [], f"{app} {preset}-{mode}")

    def test_file_names_meta_and_import(self):
        for app in ("gitea", "forgejo"):
            for preset in PRESETS:
                for mode in MODES:
                    css = (DIST / app / f"theme-lumen-{preset}-{mode}.css").read_text(encoding="utf-8")
                    if app == "forgejo":
                        self.assertIn(f'@import url("./theme-{app}-{mode}.css");', css)
                        self.assertTrue(strip_comments(css).lstrip().startswith("@import"), "import must come first")
                    else:
                        self.assertNotIn("@import", css, "Gitea 28 serves built-in themes under hashed names")
                    self.assertIn(f"{app}-theme-meta-info {{", css)
                    self.assertIn(f'--theme-color-scheme: "{mode}";', css)
                    self.assertIn(f"color-scheme: {mode};", css)
                auto = (DIST / app / f"theme-lumen-{preset}-auto.css").read_text(encoding="utf-8")
                self.assertIn(f'theme-lumen-{preset}-light.css") (prefers-color-scheme: light)', auto)
                self.assertIn(f'theme-lumen-{preset}-dark.css") (prefers-color-scheme: dark)', auto)
                self.assertIn('--theme-color-scheme: "auto";', auto)

    def test_token_mapping(self):
        for app in ("gitea", "forgejo"):
            for preset in PRESETS:
                for mode in MODES:
                    t = tokens(preset, mode)
                    p = custom_props((DIST / app / f"theme-lumen-{preset}-{mode}.css").read_text(encoding="utf-8"))
                    self.assertEqual(p["color-body"], t["canvas"])
                    self.assertEqual(p["color-box-body"], t["surface"])
                    self.assertEqual(p["color-box-header"], t["surfaceRaised"])
                    self.assertEqual(p["color-nav-bg"], t["surfaceSunken"])
                    self.assertEqual(p["is-dark-theme"], "true" if mode == "dark" else "false")

    def test_contrast(self):
        pairs = [("color-text", "color-body"), ("color-text", "color-box-body"),
                 ("color-text-light-2", "color-box-body"), ("color-primary-contrast", "color-primary"),
                 ("color-error-text", "color-error-bg"), ("color-console-fg", "color-console-bg")]
        for app in ("gitea", "forgejo"):
            for preset in PRESETS:
                for mode in MODES:
                    p = custom_props((DIST / app / f"theme-lumen-{preset}-{mode}.css").read_text(encoding="utf-8"))
                    for fg, bg in pairs:
                        self.assertGreaterEqual(contrast(p[fg][:7], p[bg][:7]), 4.5, f"{app} {preset}-{mode} {fg} on {bg}")

    def test_forgejo_chroma_rules(self):
        css = (DIST / "forgejo/theme-lumen-luminare-dark.css").read_text(encoding="utf-8")
        for cls in ("k", "s", "c", "nf", "mi"):
            self.assertRegex(css, rf"\.chroma \.{cls} \{{ color: #[0-9A-F]{{6}}")


class HomeAssistantTest(unittest.TestCase):
    path = ROOT / "themes" / "lumen.yaml"

    def load(self) -> dict:
        if yaml is None:
            self.skipTest("PyYAML is not installed")
        return yaml.safe_load(self.path.read_text(encoding="utf-8"))

    def test_hacs_layout(self):
        hacs = json.loads((ROOT / "hacs.json").read_text(encoding="utf-8"))
        self.assertEqual(set(hacs) - {"name", "filename", "homeassistant", "render_readme", "hacs", "country"}, set())
        self.assertEqual(hacs["filename"], "lumen.yaml")
        self.assertRegex(hacs["homeassistant"], r"^\d{4}\.\d{1,2}\.\d+$")
        self.assertEqual([p.name for p in (ROOT / "themes").iterdir()], ["lumen.yaml"])

    def test_schema_like_home_assistant(self):
        """frontend/helpers.py THEME_SCHEMA: string keys and string values, plus an optional
        `modes` mapping with `light` and/or `dark` mappings of strings."""
        themes = self.load()
        self.assertEqual(list(themes), ["Lumen Luminare", "Lumen Graphite", "Lumen Aurora", "Lumen High Contrast"])
        for name, theme in themes.items():
            for key, value in theme.items():
                if key == "modes":
                    self.assertEqual(set(value), {"light", "dark"}, name)
                    for mode in value.values():
                        for k, v in mode.items():
                            self.assertIsInstance(k, str)
                            self.assertIsInstance(v, str, f"{name} {k}")
                            self.assertRegex(k, r"^[a-z][a-z0-9-]*$")
                else:
                    self.assertIsInstance(value, str, f"{name} {key}")

    def test_token_mapping_and_contrast(self):
        themes = self.load()
        for preset, name in zip(PRESETS, themes):
            for mode in MODES:
                t = tokens(preset, mode)
                m = themes[name]["modes"][mode]
                self.assertEqual(m["primary-background-color"], t["canvas"])
                self.assertEqual(m["card-background-color"], t["surface"])
                self.assertEqual(m["sidebar-background-color"], t["surfaceSunken"])
                for fg, bg in [("primary-text-color", "card-background-color"),
                               ("secondary-text-color", "card-background-color"),
                               ("primary-text-color", "primary-background-color"),
                               ("text-primary-color", "primary-color"),
                               ("ha-color-on-primary-loud", "ha-color-fill-primary-loud-resting")]:
                    self.assertGreaterEqual(contrast(m[fg], m[bg]), 4.5, f"{name} {mode} {fg} on {bg}")
                for key in ("primary-color", "accent-color", "error-color", "success-color"):
                    self.assertRegex(m[key], HEX)
                    self.assertEqual(len(m[key]), 7, "rgb-* twins need 6-digit hex")


class JellyfinTest(unittest.TestCase):
    def test_variables_cover_the_web_client(self):
        """The variables jellyfin-web's own stylesheets read (var(--jf-...))."""
        needed = ["palette-primary-main", "palette-primary-contrastText", "palette-primary-dark",
                  "palette-primary-mainChannel", "palette-secondary-main", "palette-secondary-contrastText",
                  "palette-background-default", "palette-background-paper", "palette-background-defaultImage",
                  "palette-background-paperChannel", "palette-text-primary", "palette-text-secondary",
                  "palette-divider", "palette-action-hover", "palette-action-focus", "palette-action-selectedOpacity",
                  "palette-error-main", "palette-error-light", "palette-error-contrastText", "palette-common-white",
                  "palette-AppBar-defaultBg", "palette-AppBar-transparentBg", "palette-AppBar-gradient",
                  "palette-FilledInput-bg", "palette-FilledInput-borderColor", "palette-Button-inheritContainedBg",
                  "palette-Button-inheritContainedHoverBg", "palette-SnackbarContent-bg",
                  "palette-SnackbarContent-color", "palette-Alert-infoFilledBg", "palette-Alert-infoFilledColor",
                  "card-borderRadius"]
        for preset in PRESETS:
            for mode in MODES:
                css = (DIST / "jellyfin" / f"lumen-{preset}-{mode}.css").read_text(encoding="utf-8")
                props = {k.removeprefix("jf-"): v for k, v in custom_props(css, ":root").items()}
                self.assertEqual([n for n in needed if n not in props], [])
                self.assertEqual(props["palette-background-default"], tokens(preset, mode)["canvas"])
                self.assertGreaterEqual(contrast(props["palette-primary-contrastText"], props["palette-primary-main"]), 4.5)
                self.assertGreaterEqual(contrast(props["palette-text-primary"], props["palette-background-paper"]), 4.5)
                self.assertRegex(props["palette-primary-mainChannel"], r"^\d{1,3} \d{1,3} \d{1,3}$")

    def test_auto_has_both_modes(self):
        for preset in PRESETS:
            css = (DIST / "jellyfin" / f"lumen-{preset}-auto.css").read_text(encoding="utf-8")
            self.assertIn("@media (prefers-color-scheme: light)", css)
            self.assertIn(tokens(preset, "dark")["canvas"], css)
            self.assertIn(tokens(preset, "light")["canvas"], css)


class NextcloudTest(unittest.TestCase):
    def test_theming_script_uses_supported_keys(self):
        supported = {"name", "url", "imprintUrl", "privacyUrl", "slogan", "color", "primary_color",
                     "background_color", "disable-user-theming", "background", "logo", "logoheader", "favicon"}
        for preset in PRESETS:
            script = (DIST / "nextcloud" / f"lumen-{preset}" / "theming.sh").read_text(encoding="utf-8")
            self.assertTrue(script.startswith("#!/bin/sh\n"))
            keys = re.findall(r"theming:config (\S+)", script)
            self.assertTrue(keys)
            self.assertEqual(set(keys) - supported, set())
            for colour in re.findall(r'"(#[0-9A-Fa-f]+)"', script):
                self.assertRegex(colour, r"^#[0-9A-F]{6}$")

    def test_backgrounds_are_valid_svg(self):
        for preset in PRESETS:
            for mode in MODES:
                root = ET.parse(DIST / "nextcloud" / f"lumen-{preset}" / f"background-{mode}.svg").getroot()
                self.assertEqual(root.tag, "{http://www.w3.org/2000/svg}svg")

    def test_custom_css_modes(self):
        for preset in PRESETS:
            css = (DIST / "nextcloud" / f"lumen-{preset}" / "custom.css").read_text(encoding="utf-8")
            light = custom_props(css, "body, body[data-theme-default]")
            dark = custom_props(css, "body[data-theme-dark]")
            self.assertEqual(light["color-main-background"], tokens(preset, "light")["surface"])
            self.assertEqual(dark["color-main-background"], tokens(preset, "dark")["surface"])
            for p in (light, dark):
                self.assertGreaterEqual(contrast(p["color-main-text"], p["color-main-background"]), 4.5)
                self.assertGreaterEqual(contrast(p["color-text-maxcontrast"], p["color-background-dark"]), 4.5)
            self.assertIn("@media (prefers-color-scheme: dark)", css)


class UptimeKumaTest(unittest.TestCase):
    def test_status_page_both_modes(self):
        for preset in PRESETS:
            css = (DIST / "uptime-kuma/status-page" / f"lumen-{preset}.css").read_text(encoding="utf-8")
            light = custom_props(css, ":root:has(> body.light)")
            dark = custom_props(css, ":root:has(> body.dark)")
            self.assertEqual(light["bs-body-bg"], tokens(preset, "light")["canvas"])
            self.assertEqual(dark["bs-body-bg"], tokens(preset, "dark")["canvas"])
            for p in (light, dark):
                for key in ("bs-primary", "bs-danger", "bs-warning", "maintenance", "beat-empty-color"):
                    self.assertRegex(p[key], HEX)
                self.assertGreaterEqual(contrast(p["lumen-on-up"], p["lumen-up"]), 4.5)
                self.assertGreaterEqual(contrast(p["bs-body-color"], p["lumen-panel"]), 4.5)

    def test_user_style_header(self):
        for preset in PRESETS:
            css = (DIST / "uptime-kuma/dashboard" / f"lumen-{preset}.user.css").read_text(encoding="utf-8")
            head = css[: css.index("==/UserStyle==")]
            for key in ("@name", "@namespace", "@version", "@description", "@license"):
                self.assertIn(key, head)
            self.assertRegex(head, r"@version\s+\d+\.\d+\.\d+")


class PaletteReportTest(unittest.TestCase):
    def test_every_contrast_promise_holds(self):
        for path in sorted((DIST / "palette").glob("*.json")):
            report = json.loads(path.read_text(encoding="utf-8"))
            bad = [c for c in report["contrast"] if c["ratio"] < c["min"]]
            self.assertEqual(bad, [], path.name)
            self.assertGreater(len(report["contrast"]), 100)


if __name__ == "__main__":
    unittest.main()
