# From tokens to app colours

Every app file is made from the 16 colour tokens of one mode (`canvas`, `surfaceSunken`,
`surface`, `surfaceRaised`, `border`, `text`, `textMuted`, `accent`, `accentSecondary`,
`accentText`, `accentContrast`, `success`, `warning`, `danger`, `info`, `focus`) in two steps.

## 1. The web palette (`generator/web.mjs`)

| Role | From | Rule |
|---|---|---|
| page | `canvas` | as is |
| panels, cards | `surface` | as is |
| headers, menus, dialogs | `surfaceRaised` | as is |
| navigation bars, inputs, code | `surfaceSunken` | as is (code sits on `surface` in the forges) |
| text, muted text | `text`, `textMuted` | fitted to 4.5:1 on all four surfaces |
| faint text (dates, hints) | `textMuted` mixed towards the panel | fitted to 4.5:1 |
| placeholders, disabled | `textMuted` mixed further | fitted to 3:1 |
| accent (buttons, switches, icons) | `accent` | fitted to 3:1 on page and panels |
| text on the accent | `accentContrast`, else white or black | 4.5:1; hover and active move the accent away from it |
| links, selected items | `accentText` | fitted to 4.5:1 |
| status text and soft backgrounds | `success`, `warning`, `danger`, `info` | text 4.5:1 on its own soft background |
| label hues (red … brown) and chart series | fixed OKLCH hues at the accent's chroma | 3:1 on page and panels |
| syntax and console colours | `generator/palette.mjs` (the editor themes' palette) | 4.5:1 (comments 3:1) |

"Fitted" means the OKLCH lightness is moved, hue kept, until the contrast is reached; a custom
token set can therefore never produce unreadable text.

## 2. The app mappings (`generator/targets/`)

| App | Page | Panels | Navigation | Accent |
|---|---|---|---|---|
| Home Assistant | `primary-background-color` | `card-background-color`, `ha-card-background` | `sidebar-background-color` | `primary-color`, `ha-color-fill-primary-*` |
| Gitea, Forgejo | `--color-body` | `--color-box-body` (headers `--color-box-header`) | `--color-nav-bg` | `--color-primary` and its 7+7 steps |
| Jellyfin | `--jf-palette-background-default` | `--jf-palette-background-paper` | `--jf-palette-AppBar-defaultBg` | `--jf-palette-primary-main` |
| Nextcloud | (Theming app background) | `--color-main-background` | `#app-navigation` | Theming app primary colour |
| Uptime Kuma | `--bs-body-bg` | `.shadow-box` | header | buttons; "up" stays the success colour |

Each target also lists the contrast pairs it promises (`checks()`); `node scripts/build.mjs
--report` prints them and fails on any pair below its minimum, and `dist/palette/*.json` keeps the
measured ratios.
