// Jellyfin web (12.x): custom CSS for Dashboard -> Branding -> Custom CSS. The web client is
// themed by MUI CSS variables (prefix "jf", one colour scheme per [data-theme]) plus legacy
// class rules that read the same variables. The file sets the variables for every built-in
// colour scheme, so the look is the same whatever theme a user picked, and adds a few rules for
// the main views (header, drawer, cards, detail pages, dashboard) that do not use variables.
// lumen-<preset>-auto.css follows the browser's light or dark setting.
import { checker, mix, rgbChannel, TEXT_MIN, UI_MIN, withAlpha } from '../web.mjs';

export const VERSION = '12.4';

export function jfVars(w, tokens) {
    const d = w.dark;
    const v = {
        'palette-common-white': '#FFFFFF',
        'palette-common-black': '#000000',
        'palette-primary-main': w.accent,
        'palette-primary-light': w.towardText(2),
        'palette-primary-dark': w.accentHover,
        'palette-primary-contrastText': w.onAccent,
        'palette-primary-mainChannel': rgbChannel(w.accent),
        'palette-primary-darkChannel': rgbChannel(w.accentHover),
        'palette-primary-contrastTextChannel': rgbChannel(w.onAccent),
        'palette-secondary-main': w.accent,
        'palette-secondary-light': w.towardText(2),
        'palette-secondary-dark': w.accentHover,
        'palette-secondary-contrastText': w.onAccent,
        'palette-secondary-mainChannel': rgbChannel(w.accent),
        'palette-error-main': w.status.danger.solid,
        'palette-error-light': w.status.danger.text,
        'palette-error-dark': w.darker(w.status.danger.solid, 1),
        'palette-error-contrastText': w.status.danger.onSolid,
        'palette-error-mainChannel': rgbChannel(w.status.danger.solid),
        'palette-warning-main': w.status.warning.solid,
        'palette-warning-contrastText': w.status.warning.onSolid,
        'palette-info-main': w.status.info.solid,
        'palette-info-contrastText': w.status.info.onSolid,
        'palette-success-main': w.status.success.solid,
        'palette-success-contrastText': w.status.success.onSolid,
        'palette-starIcon-main': w.named.yellow,
        'palette-background-default': w.page,
        'palette-background-paper': w.panel,
        'palette-background-defaultImage': 'none',
        'palette-background-defaultChannel': rgbChannel(w.page),
        'palette-background-paperChannel': rgbChannel(w.panel),
        'palette-text-primary': w.text,
        'palette-text-secondary': w.textMuted,
        'palette-text-disabled': w.textSubtle,
        'palette-text-primaryChannel': rgbChannel(w.text),
        'palette-text-secondaryChannel': rgbChannel(w.textMuted),
        'palette-divider': w.border,
        'palette-dividerChannel': rgbChannel(w.border),
        'palette-action-active': w.textMuted,
        'palette-action-hover': w.hover,
        'palette-action-hoverOpacity': d ? '0.07' : '0.05',
        'palette-action-selected': withAlpha(w.accent, 0.16),
        'palette-action-selectedOpacity': '0.16',
        'palette-action-focus': w.active,
        'palette-action-disabled': w.textSubtle,
        'palette-action-disabledBackground': withAlpha(w.text, 0.08),
        'palette-AppBar-defaultBg': w.sunken,
        'palette-AppBar-transparentBg': withAlpha(w.page, 0.86),
        'palette-AppBar-gradient': 'none',
        'palette-FilledInput-bg': w.sunken,
        'palette-FilledInput-hoverBg': w.hoverOpaque,
        'palette-FilledInput-borderColor': w.border,
        'palette-Button-inheritContainedBg': w.raised,
        'palette-Button-inheritContainedHoverBg': mix(w.text, w.raised, 0.08),
        'palette-SnackbarContent-bg': w.tooltipBg,
        'palette-SnackbarContent-color': w.tooltipText,
        'palette-Alert-infoFilledBg': w.status.info.solid,
        'palette-Alert-infoFilledColor': w.status.info.onSolid,
        'palette-Tooltip-bg': w.tooltipBg,
        'card-borderRadius': `${Math.round(tokens.radius.base * 0.6)}px`,
    };
    return v;
}

/** Colours the extra rules need that have no Jellyfin variable. */
export function lumenVars(w) {
    return {
        'accent-text': w.accentText,
        'accent-soft': w.accentSoft,
        focus: w.focus,
        'focus-ring': withAlpha(w.focus, 0.35),
        'page-glass': withAlpha(w.page, 0.9),
        bar: withAlpha(w.sunken, 0.94),
    };
}

function varBlock(selector, w, tokens) {
    return [
        `${selector} {`,
        ...Object.entries(jfVars(w, tokens)).map(([k, val]) => `    --jf-${k}: ${val} !important;`),
        ...Object.entries(lumenVars(w)).map(([k, val]) => `    --lumen-${k}: ${val};`),
        '}',
    ].join('\n');
}

/** Rules for views whose colours are not variables. */
function rules(w, tokens) {
    void w;
    const r = tokens.radius.base;
    return `
/* page, header and navigation drawer */
html, body, .backgroundContainer, .skinBody { background-color: var(--jf-palette-background-default) !important; }
.skinHeader, .skinHeader.semiTransparent { background-color: var(--jf-palette-AppBar-transparentBg); color: var(--jf-palette-text-primary); }
.skinHeader-withBackground { background-color: var(--jf-palette-AppBar-defaultBg); border-bottom: 1px solid var(--jf-palette-divider); }
.headerTabs .emby-tab-button-active, .emby-tab-button-active { color: var(--lumen-accent-text); }
.emby-tab-button-active::after, .emby-tab-button.emby-button-foreground::after { background: var(--jf-palette-primary-main); }
.mainDrawer, .drawer-open .mainDrawer, .MuiDrawer-paper { background-color: var(--jf-palette-AppBar-defaultBg) !important; border-right: 1px solid var(--jf-palette-divider); }
.navMenuOption:hover, .MuiListItemButton-root:hover { background-color: var(--jf-palette-action-hover); }
.navMenuOption-selected, .MuiListItemButton-root.Mui-selected { background-color: var(--lumen-accent-soft) !important; color: var(--lumen-accent-text) !important; }
.navMenuOption-selected .navMenuOptionIcon, .MuiListItemButton-root.Mui-selected .MuiListItemIcon-root { color: var(--lumen-accent-text) !important; }
.sidebarHeader, .navMenuOption, .MuiListSubheader-root { color: var(--jf-palette-text-secondary); }
.MuiListSubheader-root { background-color: transparent; }

/* home, libraries and cards */
.sectionTitle, .sectionTitle-cards, h1, h2, h3 { color: var(--jf-palette-text-primary); }
.cardBox, .cardScalable, .cardImageContainer, .cardOverlayContainer { border-radius: var(--jf-card-borderRadius); }
.cardImageContainer.defaultCardBackground, .defaultCardBackground1, .defaultCardBackground2,
.defaultCardBackground3, .defaultCardBackground4, .defaultCardBackground5 { background-color: var(--jf-palette-background-paper); color: var(--jf-palette-text-secondary); }
.card:focus .cardBox.visualCardBox, .card:focus .cardScalable { outline: 2px solid var(--lumen-focus); outline-offset: 2px; }
.cardText, .textActionButton { color: var(--jf-palette-text-primary); }
.cardText-secondary, .secondaryText, .fieldDescription { color: var(--jf-palette-text-secondary); }
.itemProgressBarForeground, .playedIndicator, .countIndicator { background-color: var(--jf-palette-primary-main); color: var(--jf-palette-primary-contrastText); }
.emby-scroller .emby-scrollbuttons-button { color: var(--jf-palette-text-secondary); }

/* item details */
.detailPagePrimaryContainer, .detailRibbon { background-color: var(--lumen-page-glass); color: var(--jf-palette-text-primary); }
.itemDetailPage .detailPageContent, .detailPageWrapperContainer { background-color: var(--jf-palette-background-default); }
.mediaInfoItem, .itemMiscInfo { color: var(--jf-palette-text-secondary); }
.detailButton, .button-flat.detailButton { border-radius: ${Math.round(r * 0.6)}px; }
.mediaInfoOfficialRating, .mediaInfoCriticRating { border-color: var(--jf-palette-divider); }

/* buttons, inputs, dialogs and lists */
.emby-button.raised, .raised { border-radius: ${Math.round(r * 0.6)}px; }
.button-submit { background: var(--jf-palette-primary-main); color: var(--jf-palette-primary-contrastText); }
.button-submit:hover, .button-submit:focus { background: var(--jf-palette-primary-dark); color: var(--jf-palette-primary-contrastText); }
.emby-input, .emby-textarea, .emby-select-withcolor { background-color: var(--jf-palette-FilledInput-bg); color: var(--jf-palette-text-primary); border: 1px solid var(--jf-palette-FilledInput-borderColor); border-radius: ${Math.round(r * 0.5)}px; }
.emby-input:focus, .emby-textarea:focus, .emby-select-withcolor:focus { border-color: var(--jf-palette-primary-main) !important; box-shadow: 0 0 0 2px var(--lumen-focus-ring); }
.inputLabel, .selectLabel, .textareaLabel { color: var(--jf-palette-text-secondary); }
.emby-checkbox:checked + span + .checkboxOutline { background-color: var(--jf-palette-primary-main); border-color: var(--jf-palette-primary-main); }
.emby-checkbox:checked + span + .checkboxOutline > .checkboxIcon-checked { color: var(--jf-palette-primary-contrastText); }
.dialog, .formDialogHeader, .formDialogFooter, .actionSheet { background-color: var(--jf-palette-background-paper); color: var(--jf-palette-text-primary); }
.dialog { border-radius: ${r}px; }
.formDialogHeader { border-bottom: 1px solid var(--jf-palette-divider); }
.listItem:hover, .listItem:focus { background-color: var(--jf-palette-action-hover); }
.listItem-border { border-color: var(--jf-palette-divider); }
a, .button-link { color: var(--lumen-accent-text); }

/* dashboard */
.dashboardDocument .mainAnimatedPage, .dashboardDocument .skinBody, .dashboardDocument .MuiBox-root { background-color: var(--jf-palette-background-default); }
.dashboardSection, .paperList, .MuiPaper-root { background-color: var(--jf-palette-background-paper) !important; color: var(--jf-palette-text-primary); }
.paperList { border: 1px solid var(--jf-palette-divider); border-radius: ${r}px; }
.MuiPaper-root { background-image: none !important; }
.MuiButton-containedPrimary { background-color: var(--jf-palette-primary-main); color: var(--jf-palette-primary-contrastText); }
.MuiButton-containedPrimary:hover { background-color: var(--jf-palette-primary-dark); }
.MuiChip-root { border-radius: ${Math.round(r * 0.6)}px; }

/* player bars */
.nowPlayingBar, .videoOsdBottom, .upNextContainer { background-color: var(--lumen-bar) !important; color: var(--jf-palette-text-primary); }
.nowPlayingBar .mdl-slider-background-lower, .osdPositionSlider .mdl-slider-background-lower, .mdl-slider-background-lower { background-color: var(--jf-palette-primary-main) !important; }
`.trimStart();
}

export function cssFile(v) {
    const sel = ':root, :root[data-theme], [data-theme], [data-theme="dark"], [data-theme="light"]';
    return [
        `/* ${v.name} for Jellyfin ${VERSION}+ web (lumen-selfhosted-themes, MIT).`,
        ' * Paste into Dashboard -> Branding -> Custom CSS, or @import it (see the README).',
        ' * Generated by scripts/build.mjs from the Lumen tokens; edit the token file, not this file. */',
        varBlock(sel, v.web, v.tokens),
        `:root { color-scheme: ${v.mode}; }`,
        '',
        rules(v.web, v.tokens),
    ].join('\n');
}

export function autoFile(dark, light) {
    const sel = ':root, :root[data-theme], [data-theme], [data-theme="dark"], [data-theme="light"]';
    const indent = (s) => s.split('\n').map((l) => (l ? `    ${l}` : l)).join('\n');
    return [
        `/* ${dark.name.replace(/ Dark$/, '')} for Jellyfin ${VERSION}+ web: light or dark from the browser setting (lumen-selfhosted-themes, MIT).`,
        ' * Generated by scripts/build.mjs from the Lumen tokens; edit the token file, not this file. */',
        varBlock(sel, dark.web, dark.tokens),
        ':root { color-scheme: dark; }',
        '@media (prefers-color-scheme: light) {',
        indent(varBlock(sel, light.web, light.tokens)),
        '    :root { color-scheme: light; }',
        '}',
        '',
        rules(dark.web, dark.tokens),
    ].join('\n');
}

export function build(variants) {
    const files = {};
    const by = {};
    for (const v of variants) {
        files[`dist/jellyfin/lumen-${v.preset}-${v.mode}.css`] = cssFile(v);
        (by[v.preset] ??= {})[v.mode] = v;
    }
    for (const [preset, m] of Object.entries(by)) files[`dist/jellyfin/lumen-${preset}-auto.css`] = autoFile(m.dark, m.light);
    return files;
}

export function checks(v) {
    const x = jfVars(v.web, v.tokens);
    const { add, out } = checker();
    for (const bg of ['palette-background-default', 'palette-background-paper', 'palette-AppBar-defaultBg']) {
        add(`text on ${bg}`, x['palette-text-primary'], x[bg]);
        add(`secondary text on ${bg}`, x['palette-text-secondary'], x[bg]);
    }
    add('text on primary buttons', x['palette-primary-contrastText'], x['palette-primary-main']);
    add('text on primary buttons (hover)', x['palette-primary-contrastText'], x['palette-primary-dark']);
    add('text on delete buttons', x['palette-error-contrastText'], x['palette-error-main']);
    add('text on raised buttons', x['palette-text-primary'], x['palette-Button-inheritContainedBg']);
    add('text on inputs', x['palette-text-primary'], x['palette-FilledInput-bg']);
    add('toast text', x['palette-SnackbarContent-color'], x['palette-SnackbarContent-bg']);
    add('info alert text', x['palette-Alert-infoFilledColor'], x['palette-Alert-infoFilledBg']);
    add('primary on paper (icons, progress)', x['palette-primary-main'], x['palette-background-paper'], UI_MIN);
    add('selected drawer item', v.web.accentText, v.web.accentSoft, TEXT_MIN);
    return out;
}
