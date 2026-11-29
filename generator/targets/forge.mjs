// Gitea and Forgejo: theme-lumen-<preset>-<mode>.css (and -auto) for custom/public/assets/css.
// Both apps load exactly one theme stylesheet that defines their CSS variables. Each file sets
// every variable the pinned upstream theme defines (upstream/<app>-<version>.txt, checked
// against the source in CI) from the web palette. Forgejo files first import Forgejo's own
// theme of the same mode, so a variable added in a later version still has a value; Gitea 28
// serves its built-in themes under hashed file names, so a relative import cannot reach them.
import { checker, mix, TEXT_MIN, UI_MIN, withAlpha } from '../web.mjs';

export const VERSIONS = { gitea: '28.4.0', forgejo: '17.0.2' };
const BASE = { gitea: 'gitea', forgejo: 'forgejo' };

const SECONDARY_ALPHA = [10, 20, 30, 40, 50, 60, 70, 80, 90];

/** Chroma (Pygments token) classes and the --color-syntax-* variable each one uses (Gitea's names). */
export const CHROMA = {
    bp: 'name-pseudo', c: 'comment', c1: 'comment', ch: 'comment', cm: 'comment', cp: 'preproc',
    cpf: 'preproc-file', cs: 'comment-special', dl: 'string', gd: 'diff-fg', ge: 'emph', gh: 'heading',
    gi: 'diff-fg', go: 'output', gp: 'prompt', gr: 'invalid', gs: 'strong', gt: 'traceback',
    gu: 'subheading', il: 'number', k: 'keyword', kc: 'bool', kd: 'keyword', kn: 'control',
    kp: 'keyword', kr: 'keyword', kt: 'type', m: 'number', mb: 'number', mf: 'number', mh: 'number',
    mi: 'number', mo: 'number', n: 'text', na: 'attribute', nb: 'name', nc: 'type', nd: 'decorator',
    ne: 'keyword', nf: 'name', ni: 'entity', nl: 'keyword', nn: 'namespace', no: 'variable',
    nt: 'tag', nv: 'variable', nx: 'text-alt', o: 'operator', ow: 'operator', p: 'punctuation',
    s: 'string', s1: 'string', s2: 'string', sa: 'string-special', sb: 'string', sc: 'string-special',
    sd: 'string', se: 'escape', sh: 'string', si: 'string-special', sr: 'regexp', ss: 'escape',
    sx: 'string', vc: 'variable', vg: 'variable', vi: 'variable', w: 'whitespace',
};

/** Every variable as name -> value (names without the leading "--"). */
export function forgeVars(w) {
    const v = {};
    const s = w.editor.syntax;
    const d = w.dark;
    v['is-dark-theme'] = d ? 'true' : 'false';

    // primary: dark-N moves towards the text, light-N towards the page (both modes).
    v['color-primary'] = w.accent;
    v['color-primary-contrast'] = w.onAccent;
    for (let n = 1; n <= 7; n += 1) v[`color-primary-dark-${n}`] = w.towardText(n);
    for (let n = 1; n <= 7; n += 1) v[`color-primary-light-${n}`] = w.towardPage(n);
    v['color-primary-light-1'] = w.accentHover;
    v['color-primary-light-2'] = w.accentActive;
    for (let a = 10; a <= 90; a += 10) v[`color-primary-alpha-${a}`] = withAlpha(w.accent, a / 100);
    v['color-primary-hover'] = 'var(--color-primary-light-1)';
    v['color-primary-active'] = 'var(--color-primary-light-2)';

    // secondary: the neutral border scale.
    v['color-secondary'] = w.border;
    for (let n = 1; n <= 13; n += 1) v[`color-secondary-dark-${n}`] = w.neutralTowardText(n);
    for (let n = 1; n <= 4; n += 1) v[`color-secondary-light-${n}`] = w.neutralTowardPage(n);
    for (const a of SECONDARY_ALPHA) v[`color-secondary-alpha-${a}`] = withAlpha(w.border, a / 100);
    v['color-secondary-button'] = 'var(--color-secondary-dark-4)';
    v['color-secondary-hover'] = 'var(--color-secondary-dark-3)';
    v['color-secondary-active'] = 'var(--color-secondary-dark-2)';

    // console (Actions logs): the terminal palette of the editor themes.
    const t = w.editor;
    v['color-console-fg'] = t.terminal.fg;
    v['color-console-fg-subtle'] = w.textMuted;
    v['color-console-bg'] = w.sunken;
    v['color-console-hover-bg'] = mix(w.text, w.sunken, 0.06);
    v['color-console-active-bg'] = mix(w.text, w.sunken, 0.1);
    v['color-console-link'] = w.textMuted;
    v['color-console-border'] = w.border;
    v['color-console-menu-bg'] = w.raised;
    v['color-console-menu-border'] = w.borderStrong;

    // named colours (labels, avatars, graphs) with their light and dark variants.
    for (const [name, hex] of Object.entries(w.named)) {
        if (name === 'white') continue;
        v[`color-${name}`] = hex;
        v[`color-${name}-light`] = w.lighter(hex);
        if (name !== 'grey') {
            v[`color-${name}-dark-1`] = w.darker(hex, 1);
            v[`color-${name}-dark-2`] = w.darker(hex, 2);
        }
    }
    v['color-black-light'] = d ? mix(w.text, w.raised, 0.18) : mix(w.text, '#FFFFFF', 0.75);
    v['color-gold'] = mix(w.named.yellow, w.named.brown, 0.6);
    v['color-white'] = '#FFFFFF';
    v['color-pure-black'] = '#000000';

    // ANSI colours (Actions logs).
    const a = t.ansi;
    const ansi = {
        black: a.black, red: a.red, green: a.green, yellow: a.yellow, blue: a.blue, magenta: a.magenta,
        cyan: a.cyan, white: a.white, 'bright-black': a.brightBlack, 'bright-red': a.brightRed,
        'bright-green': a.brightGreen, 'bright-yellow': a.brightYellow, 'bright-blue': a.brightBlue,
        'bright-magenta': a.brightMagenta, 'bright-cyan': a.brightCyan, 'bright-white': a.brightWhite,
    };
    for (const [k, hex] of Object.entries(ansi)) v[`color-ansi-${k}`] = hex;
    w.series.forEach((hex, i) => { v[`color-series-16-${i}`] = hex; });

    // diff
    v['color-diff-added-fg'] = w.status.success.text;
    v['color-diff-added-linenum-bg'] = mix(w.tokens.success, w.panel, d ? 0.24 : 0.18);
    v['color-diff-added-row-bg'] = w.diff.addedBg;
    v['color-diff-added-row-border'] = mix(w.tokens.success, w.panel, d ? 0.32 : 0.28);
    v['color-diff-added-word-bg'] = mix(w.tokens.success, w.panel, d ? 0.34 : 0.26);
    v['color-diff-moved-row-bg'] = mix(w.tokens.warning, w.panel, d ? 0.2 : 0.14);
    v['color-diff-moved-row-border'] = mix(w.tokens.warning, w.panel, d ? 0.5 : 0.45);
    v['color-diff-removed-fg'] = w.status.danger.text;
    v['color-diff-removed-linenum-bg'] = mix(w.tokens.danger, w.panel, d ? 0.24 : 0.18);
    v['color-diff-removed-row-bg'] = w.diff.removedBg;
    v['color-diff-removed-row-border'] = mix(w.tokens.danger, w.panel, d ? 0.32 : 0.28);
    v['color-diff-removed-word-bg'] = mix(w.tokens.danger, w.panel, d ? 0.34 : 0.24);
    v['color-diff-inactive'] = w.sunken;

    // messages
    const msg = { error: 'danger', success: 'success', warning: 'warning', info: 'info' };
    for (const [k, st] of Object.entries(msg)) {
        const x = w.status[st];
        v[`color-${k}-border`] = x.border;
        v[`color-${k}-bg`] = x.bg;
        v[`color-${k}-text`] = x.text;
    }
    v['color-error-bg-active'] = w.status.danger.bgActive;
    v['color-error-bg-hover'] = w.status.danger.bgHover;
    v['color-priority-border'] = mix(w.named.violet, w.panel, 0.45);
    v['color-priority-bg'] = mix(w.named.violet, w.panel, d ? 0.16 : 0.1);
    v['color-priority-text'] = w.named.violet;
    for (const [k, st] of Object.entries({ red: 'danger', green: 'success', yellow: 'warning', orange: 'warning' })) {
        const base = k === 'orange' ? w.named.orange : w.status[st].solid;
        v[`color-${k}-badge`] = base;
        v[`color-${k}-badge-bg`] = withAlpha(base, 0.1);
        v[`color-${k}-badge-hover-bg`] = withAlpha(base, 0.3);
    }
    v['color-git'] = w.named.orange;
    v['color-logo'] = w.accent;

    // target-based colours
    v['color-body'] = w.page;
    v['color-box-header'] = w.raised;
    v['color-box-body'] = w.panel;
    v['color-box-body-highlight'] = w.hoverOpaque;
    v['color-text-dark'] = w.text;
    v['color-text'] = w.text;
    v['color-text-light'] = w.textSoft;
    v['color-text-light-1'] = w.textMuted;
    v['color-text-light-2'] = w.textFaint;
    v['color-text-light-3'] = w.textSubtle;
    v['color-footer'] = 'var(--color-nav-bg)';
    v['color-timeline'] = w.border;
    v['color-input-text'] = w.text;
    v['color-input-background'] = w.sunken;
    v['color-input-toggle-background'] = w.border;
    v['color-input-border'] = w.border;
    v['color-input-border-hover'] = w.borderStrong;
    v['color-light'] = withAlpha(d ? '#000000' : w.text, d ? 0.16 : 0.04);
    v['color-light-border'] = withAlpha(w.text, d ? 0.16 : 0.12);
    v['color-hover'] = w.hover;
    v['color-hover-opaque'] = w.hoverOpaque;
    v['color-active'] = w.active;
    v['color-menu'] = w.raised;
    v['color-card'] = w.panel;
    v['color-markup-table-row'] = withAlpha(w.text, 0.04);
    v['color-markup-code-block'] = withAlpha(w.text, d ? 0.06 : 0.05);
    v['color-markup-code-inline'] = withAlpha(w.text, d ? 0.12 : 0.08);
    v['color-button'] = w.panel;
    v['color-code-bg'] = w.panel;
    v['color-shadow'] = w.shadow;
    v['color-shadow-opaque'] = w.shadowOpaque;
    v['color-secondary-bg'] = w.raised;
    v['color-expand-button'] = mix(w.accent, w.panel, d ? 0.2 : 0.14);
    v['color-placeholder-text'] = 'var(--color-text-light-3)';
    v['color-project-column-bg'] = 'var(--color-secondary-light-2)';
    v['color-project-board-bg'] = 'var(--color-secondary-light-3)';
    v['color-project-board-dark-label'] = 'var(--color-text-light-3)';
    v['color-caret'] = w.text;
    v['color-reaction-bg'] = withAlpha(w.text, 0.06);
    v['color-reaction-hover-bg'] = w.accentSoft;
    v['color-reaction-active-bg'] = w.accentSoftStrong;
    v['color-tooltip-text'] = w.tooltipText;
    v['color-tooltip-bg'] = w.tooltipBg;
    v['color-nav-bg'] = w.sunken;
    v['color-nav-hover-bg'] = w.hoverOpaque;
    v['color-nav-text'] = w.text;
    v['color-secondary-nav-bg'] = w.sunken;
    v['color-header-wrapper'] = w.sunken;
    v['color-header-wrapper-transparent'] = withAlpha(w.sunken, 0);
    v['color-label-text'] = w.text;
    v['color-label-bg'] = withAlpha(w.textMuted, 0.22);
    v['color-label-bg-alt'] = w.border;
    v['color-label-hover-bg'] = withAlpha(w.textMuted, 0.4);
    v['color-label-active-bg'] = withAlpha(w.textMuted, 0.55);
    v['color-accent'] = w.accent;
    v['color-small-accent'] = w.accentSoft;
    v['color-highlight-fg'] = w.named.yellow;
    v['color-highlight-bg'] = mix(w.tokens.warning, w.panel, d ? 0.2 : 0.16);
    v['color-overlay-backdrop'] = w.overlay;
    v['color-danger'] = 'var(--color-red)';
    v['color-danger-bg'] = w.status.danger.bg;
    v['color-thin-red-highlight'] = w.status.danger.text;
    v['color-selection-bg'] = w.selection;
    v['color-selection-fg'] = w.text;
    v['color-text-focus'] = w.text;
    v['color-light-mimic-enabled'] = withAlpha(d ? '#000000' : w.text, d ? 0.16 : 0.06);
    v['fancy-card-bg'] = w.raised;
    v['fancy-card-border'] = w.border;
    v['checkerboard-color-1'] = d ? '#474747' : '#E0E0E0';
    v['checkerboard-color-2'] = d ? '#313131' : '#F8F8F8';
    v['color-transparency-grid-light'] = d ? '#2A2A2A' : '#FFFFFF';
    v['color-transparency-grid-dark'] = d ? '#1A1A1A' : '#E8E8E8';
    v['color-workflow-edge-hover'] = w.textSubtle;
    v['color-editor-line-highlight'] = w.editor.ui.lineHighlight;
    v['color-editor-selection'] = w.selection;
    const ind = { offline: w.textSubtle, idle: w.status.success.solid, active: w.accent };
    for (const [k, hex] of Object.entries(ind)) {
        v[`color-indicator-${k}`] = hex;
        v[`color-indicator-${k}-20`] = withAlpha(hex, 0.13);
    }

    // syntax (Chroma) colours from the editor palette.
    const syn = {
        keyword: s.keyword, bool: s.constant, control: s.keyword, name: s.function, type: s.type,
        number: s.number, operator: s.operator, regexp: s.regexp, string: s.string, comment: s.comment,
        invalid: s.error, link: 'var(--color-primary)', tag: s.tag, attribute: s.attribute,
        property: s.property, variable: s.variable, 'string-special': s.escape, escape: s.escape,
        entity: s.constant, preproc: s.decorator, 'preproc-file': s.string, decorator: s.decorator,
        namespace: s.namespace, 'name-pseudo': s.keyword, 'comment-special': s.hint, text: s.variable,
        'text-alt': s.property, punctuation: s.punctuation, whitespace: s.comment, 'diff-fg': w.text,
        'deleted-bg': w.diff.removedBg, 'inserted-bg': w.diff.addedBg, emph: s.parameter,
        strong: s.variable, heading: s.heading, subheading: s.string, output: s.comment,
        prompt: s.keyword, traceback: s.error,
        'matching-bracket-bg': withAlpha(w.accent, 0.28),
        'nonmatching-bracket-bg': withAlpha(w.tokens.danger, 0.28),
    };
    for (const [k, hex] of Object.entries(syn)) v[`color-syntax-${k}`] = hex;
    return v;
}

/** Variables used only inside the upstream theme files to build their own values. */
export const INTERNAL = /^(steel|zinc)-\d+$|^hue-|^(bg|regular)-(chroma|lightness)$|^bg-lightness$|^thin-lightness/;

export function themeFile(app, v, required) {
    const vars = forgeVars(v.web);
    const names = required.filter((n) => !INTERNAL.test(n) && !n.startsWith('theme-'));
    const missing = names.filter((n) => !(n in vars));
    if (missing.length) throw new Error(`${app}: no value for ${missing.join(', ')}`);
    const lines = [
        `/* ${v.name} for ${app === 'gitea' ? 'Gitea' : 'Forgejo'} ${VERSIONS[app]}+ (lumen-selfhosted-themes, MIT).`,
        ` * Generated by scripts/build.mjs from the Lumen tokens; edit the token file, not this file. */`,
        ...(app === 'forgejo' ? [`@import url("./theme-${BASE[app]}-${v.mode}.css");`, ''] : ['']),
        `${app}-theme-meta-info {`,
        `  --theme-display-name: "${v.name}";`,
        `  --theme-color-scheme: "${v.mode}";`,
        '}',
        '',
        ':root {',
        ...names.map((n) => `  --${n}: ${vars[n]};`),
        `  accent-color: var(--color-accent);`,
        `  color-scheme: ${v.mode};`,
        '}',
        '',
    ];
    if (app === 'forgejo') {
        // Forgejo's Chroma colours are plain rules in its theme files, not variables.
        lines.push('/* code highlighting (Chroma) */');
        for (const [cls, role] of Object.entries(CHROMA)) {
            const extra = cls === 'gd' ? `; background-color: ${vars['color-syntax-deleted-bg']}`
                : cls === 'gi' ? `; background-color: ${vars['color-syntax-inserted-bg']}` : '';
            lines.push(`.chroma .${cls} { color: ${vars[`color-syntax-${role}`]}${extra}; }`);
        }
        lines.push('');
    }
    return lines.join('\n');
}

export function autoFile(app, preset, name) {
    return [
        `/* ${name} for ${app === 'gitea' ? 'Gitea' : 'Forgejo'}: follows the browser's light or dark setting. */`,
        `@import url("./theme-lumen-${preset}-light.css") (prefers-color-scheme: light);`,
        `@import url("./theme-lumen-${preset}-dark.css") (prefers-color-scheme: dark);`,
        '',
        `${app}-theme-meta-info {`,
        `  --theme-display-name: "${name}";`,
        '  --theme-color-scheme: "auto";',
        '}',
        '',
    ].join('\n');
}

export function build(variants, ctx) {
    const files = {};
    for (const app of ['gitea', 'forgejo']) {
        const required = ctx.upstream(`${app}-${VERSIONS[app]}.txt`);
        const presets = new Map();
        for (const v of variants) {
            files[`dist/${app}/theme-lumen-${v.preset}-${v.mode}.css`] = themeFile(app, v, required);
            presets.set(v.preset, v.label);
        }
        for (const [preset, label] of presets) {
            files[`dist/${app}/theme-lumen-${preset}-auto.css`] = autoFile(app, preset, `Lumen ${label} Auto`);
        }
    }
    return files;
}

export function checks(v) {
    const x = forgeVars(v.web);
    const { add, out } = checker();
    add('text on page', x['color-text'], x['color-body']);
    add('text on boxes', x['color-text'], x['color-box-body']);
    add('text on box headers', x['color-text'], x['color-box-header']);
    add('light text on boxes', x['color-text-light-2'], x['color-box-body']);
    add('light text on box headers', x['color-text-light-2'], x['color-box-header']);
    add('placeholder on inputs', x['color-text-light-3'], x['color-input-background'], 3);
    add('primary button text', x['color-primary-contrast'], x['color-primary']);
    add('primary button hover text', x['color-primary-contrast'], x['color-primary-light-1']);
    add('primary on boxes (links)', x['color-primary'], x['color-box-body'], UI_MIN);
    add('nav text', x['color-nav-text'], x['color-nav-bg']);
    add('tooltip', x['color-tooltip-text'], x['color-tooltip-bg']);
    add('console text', x['color-console-fg'], x['color-console-bg']);
    for (const k of ['error', 'success', 'warning', 'info']) add(`${k} message`, x[`color-${k}-text`], x[`color-${k}-bg`]);
    add('text on added lines', x['color-text'], x['color-diff-added-row-bg']);
    add('text on removed lines', x['color-text'], x['color-diff-removed-row-bg']);
    for (const role of ['keyword', 'string', 'number', 'type', 'name', 'variable', 'operator', 'punctuation']) {
        add(`syntax ${role} on code`, x[`color-syntax-${role}`], x['color-code-bg'], TEXT_MIN);
    }
    add('syntax comment on code', x['color-syntax-comment'], x['color-code-bg'], 3);
    return out;
}
