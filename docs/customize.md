# Your own colours

The themes are generated from a Lumen token file, the same `lumen.tokens.json` that the other
Lumen themes import and export (schema: `src/core.ts`, version 1). The colour tokens, the corner
radius (`radius.base`) and `elevation` matter here; `meta.name` names the theme. Missing or
invalid values fall back to the Luminare preset and are listed as warnings.

## From the command line

Node 22.13 or newer, nothing to install:

```bash
git clone https://github.com/luminare-dev/lumen-selfhosted-themes
cd lumen-selfhosted-themes
cp src/presets/luminare.json my.tokens.json   # edit meta.name and color.dark / color.light
node scripts/build.mjs --tokens my.tokens.json --out my-themes
```

`my-themes/` then holds every format for your palette in the same layout as this repository:
`themes/lumen.yaml` (Home Assistant), `dist/gitea/`, `dist/forgejo/`, `dist/jellyfin/`,
`dist/nextcloud/` and `dist/uptime-kuma/`, with file names `lumen-<name>-dark` and `-light`. The
contrast rules ([palette.md](palette.md)) apply to your colours too: text, buttons and status
colours that are too weak are made lighter or darker, never dropped.

## In the browser

A web customizer with one token set driving every Lumen theme, and downloads per app, is planned
on [luminare.tech](https://luminare.tech). Until then, the customizer pages of the other Lumen
themes export a token file that works here unchanged.

## Changing the mapping

The shared roles live in `generator/web.mjs` (syntax and ANSI colours in `generator/palette.mjs`,
the same file as the editor themes) and each app in `generator/targets/`. After a change, run
`node scripts/build.mjs` and the tests, and commit the regenerated files with the change: CI fails
when the committed files do not match the generator.
