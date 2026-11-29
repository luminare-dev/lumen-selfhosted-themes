// Uptime Kuma (2.x): custom CSS for status pages (Edit Status Page -> Custom CSS) and the same
// palette as a user style for the dashboard, which has no custom CSS setting of its own (apply
// it with a user-style browser extension such as Stylus, for your Uptime Kuma address).
// Uptime Kuma puts "light" or "dark" on <body>; the heartbeat bars are drawn on a canvas with
// --bs-primary (up), --bs-danger (down), --bs-warning (pending) and --maintenance read from the
// root element, so those are set on :root through :has(). Up stays the success colour.
import { checker, mix, rgbList, TEXT_MIN, UI_MIN, withAlpha } from '../web.mjs';

export const VERSION = '2.5.12';
/** Version of the user style itself (Stylus compares it on updates); raise it when the CSS changes. */
export const STYLE_VERSION = '1.0.0';

export function kumaVars(w) {
    return {
        'bs-body-bg': w.page,
        'bs-body-color': w.text,
        'bs-body-color-rgb': rgbList(w.text),
        'bs-body-bg-rgb': rgbList(w.page),
        'bs-emphasis-color': w.text,
        'bs-secondary-color': w.textMuted,
        'bs-tertiary-color': w.textFaint,
        'bs-secondary-bg': w.raised,
        'bs-tertiary-bg': w.sunken,
        'bs-border-color': w.border,
        'bs-link-color': w.accentText,
        'bs-link-hover-color': w.towardText(2),
        'bs-link-color-rgb': rgbList(w.accentText),
        'bs-primary': w.status.success.solid,
        'bs-primary-rgb': rgbList(w.status.success.solid),
        'bs-success': w.status.success.solid,
        'bs-danger': w.status.danger.solid,
        'bs-danger-rgb': rgbList(w.status.danger.solid),
        'bs-warning': w.status.warning.solid,
        'bs-warning-rgb': rgbList(w.status.warning.solid),
        'bs-info': w.status.info.solid,
        maintenance: w.named.blue,
        'beat-empty-color': w.border,
        'lumen-beat-empty': w.border,
        'lumen-panel': w.panel,
        'lumen-raised': w.raised,
        'lumen-sunken': w.sunken,
        'lumen-accent': w.accent,
        'lumen-on-accent': w.onAccent,
        'lumen-accent-hover': w.accentHover,
        'lumen-accent-soft': w.accentSoft,
        'lumen-up': w.status.success.solid,
        'lumen-on-up': w.status.success.onSolid,
        'lumen-down': w.status.danger.solid,
        'lumen-on-down': w.status.danger.onSolid,
        'lumen-pending': w.status.warning.solid,
        'lumen-on-pending': w.status.warning.onSolid,
        'lumen-maintenance': w.named.blue,
        'lumen-on-maintenance': w.dark ? w.page : '#FFFFFF',
        'lumen-shadow': w.shadow,
        'lumen-focus': withAlpha(w.focus, 0.4),
        'lumen-hover': w.hoverOpaque,
    };
}

const vars = (sel, w) => [`${sel} {`, ...Object.entries(kumaVars(w)).map(([k, v]) => `    --${k}: ${v} !important;`), '}'].join('\n');

function blocks(light, dark) {
    return [
        vars(':root:has(> body.light), body.light', light.web),
        vars(':root:has(> body.dark), body.dark', dark.web),
    ].join('\n');
}

const SHARED = `
body.light, body.dark { background-color: var(--bs-body-bg) !important; color: var(--bs-body-color); }
body .shadow-box { background-color: var(--lumen-panel) !important; color: var(--bs-body-color); border: 1px solid var(--bs-border-color); box-shadow: 0 1px 2px var(--lumen-shadow) !important; }
body .shadow-box .item:hover, body .monitor-list .item:hover { background-color: var(--lumen-hover) !important; }
body .item-name, body .group-title, body h1, body h2, body h3, body .title { color: var(--bs-body-color); }
body .text-muted, body .form-text, body .description, body .date, body .extra-info { color: var(--bs-secondary-color) !important; }
body a { color: var(--bs-link-color); }
body .badge.bg-primary { background-color: var(--lumen-up) !important; color: var(--lumen-on-up) !important; }
body .badge.bg-danger { background-color: var(--lumen-down) !important; color: var(--lumen-on-down) !important; }
body .badge.bg-warning { background-color: var(--lumen-pending) !important; color: var(--lumen-on-pending) !important; }
body .badge.bg-maintenance { background-color: var(--lumen-maintenance) !important; color: var(--lumen-on-maintenance) !important; }
body .btn-primary { background-color: var(--lumen-accent) !important; border-color: var(--lumen-accent) !important; color: var(--lumen-on-accent) !important; }
body .btn-primary:hover, body .btn-primary:focus { background-color: var(--lumen-accent-hover) !important; border-color: var(--lumen-accent-hover) !important; }
body .btn:focus-visible, body .form-control:focus, body .form-select:focus { box-shadow: 0 0 0 0.2rem var(--lumen-focus) !important; }
body .form-control, body .form-select, body .input-group-text { background-color: var(--lumen-sunken) !important; color: var(--bs-body-color) !important; border-color: var(--bs-border-color) !important; }
body .incident.bg-info, body .incident.bg-primary { background-color: var(--lumen-accent-soft) !important; color: var(--bs-body-color) !important; }
body .incident.bg-danger { background-color: var(--lumen-down) !important; color: var(--lumen-on-down) !important; }
body .incident.bg-warning { background-color: var(--lumen-pending) !important; color: var(--lumen-on-pending) !important; }
body .dropdown-menu, body .modal-content { background-color: var(--lumen-raised) !important; color: var(--bs-body-color) !important; border-color: var(--bs-border-color) !important; }
body .dropdown-item { color: var(--bs-body-color) !important; }
body .hp-bar-big, body .hp-bar-big .wrap, body .heartbeat-canvas { --beat-empty-color: var(--lumen-beat-empty) !important; }
body .dropdown-item:hover { background-color: var(--lumen-hover) !important; }
`.trimStart();

const DASHBOARD = `
/* dashboard */
body header, body .bottom-nav { background-color: var(--lumen-sunken) !important; border-bottom: 1px solid var(--bs-border-color) !important; }
body header .nav-link, body .bottom-nav a { color: var(--bs-secondary-color) !important; }
body .monitor-list .item.active, body .list .item.active { background-color: var(--lumen-accent-soft) !important; }
body .list-header, body .header-filter { background-color: var(--lumen-raised) !important; border-color: var(--bs-border-color) !important; }
body .hp-bar-big .beat-hover-area, body .heartbeat-canvas { border-radius: 4px; }
body .table, body .table > :not(caption) > * > * { background-color: transparent !important; color: var(--bs-body-color) !important; border-color: var(--bs-border-color) !important; }
body .num { color: var(--bs-body-color) !important; }
`.trimStart();

export function statusPageCss(light, dark) {
    return [
        `/* Lumen ${light.label} for Uptime Kuma ${VERSION.split('.')[0]}.x status pages (lumen-selfhosted-themes, MIT).`,
        ' * Paste into Edit Status Page -> Custom CSS. Works with the light, dark and auto theme setting.',
        ' * Generated by scripts/build.mjs from the Lumen tokens; edit the token file, not this file. */',
        blocks(light, dark),
        '',
        SHARED,
    ].join('\n');
}

export function dashboardCss(light, dark, version) {
    return [
        '/* ==UserStyle==',
        `@name         Lumen ${light.label} for Uptime Kuma`,
        '@namespace    github.com/luminare-dev/lumen-selfhosted-themes',
        `@version      ${version}`,
        `@description  Lumen ${light.label} light and dark colours for the Uptime Kuma ${VERSION.split('.')[0]}.x dashboard and status pages.`,
        '@license      MIT',
        '==/UserStyle== */',
        '/* Generated by scripts/build.mjs from the Lumen tokens. In Stylus, set "Applies to" to your',
        `   Uptime Kuma address (for example "URLs starting with https://status.example.org/"). */`,
        blocks(light, dark),
        '',
        SHARED,
        DASHBOARD,
    ].join('\n');
}

export function build(variants, ctx) {
    const by = {};
    for (const v of variants) (by[v.preset] ??= {})[v.mode] = v;
    const files = {};
    for (const [preset, m] of Object.entries(by)) {
        files[`dist/uptime-kuma/status-page/lumen-${preset}.css`] = statusPageCss(m.light, m.dark);
        files[`dist/uptime-kuma/dashboard/lumen-${preset}.user.css`] = dashboardCss(m.light, m.dark, STYLE_VERSION);
    }
    return files;
}

export function checks(v) {
    const x = kumaVars(v.web);
    const { add, out } = checker();
    for (const bg of ['bs-body-bg', 'lumen-panel', 'lumen-raised', 'lumen-sunken']) {
        add(`text on ${bg}`, x['bs-body-color'], x[bg]);
        add(`secondary text on ${bg}`, x['bs-secondary-color'], x[bg]);
    }
    add('links on panels', x['bs-link-color'], x['lumen-panel']);
    add('up badge', x['lumen-on-up'], x['lumen-up']);
    add('down badge', x['lumen-on-down'], x['lumen-down']);
    add('pending badge', x['lumen-on-pending'], x['lumen-pending']);
    add('maintenance badge', x['lumen-on-maintenance'], x['lumen-maintenance']);
    add('primary button', x['lumen-on-accent'], x['lumen-accent']);
    add('up beat on the page', x['lumen-up'], x['bs-body-bg'], UI_MIN);
    add('down beat on the page', x['lumen-down'], x['bs-body-bg'], UI_MIN);
    add('pending beat on the page', x['lumen-pending'], x['bs-body-bg'], UI_MIN);
    add('maintenance beat on the page', x.maintenance, x['bs-body-bg'], UI_MIN);
    add('text on the active monitor', x['bs-body-color'], mix(v.web.tokens.accent, v.web.panel, v.web.dark ? 0.18 : 0.12), TEXT_MIN);
    return out;
}
