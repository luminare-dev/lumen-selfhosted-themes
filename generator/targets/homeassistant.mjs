// Home Assistant: one frontend theme per preset with `modes: light/dark`, all in
// themes/lumen.yaml (the HACS theme layout: one YAML file in themes/, hacs.json in the root).
// Keys are the frontend's CSS variables without "--" (frontend 20261028, src/resources/theme).
// Hex values get their rgb-* twin from the frontend itself, so only hex colours are written
// where an rgb-* variable exists. No card-mod or other add-on is needed.
import { hexToOklch, oklchToHex } from '../color.mjs';
import { checker, mix, TEXT_MIN, UI_MIN, withAlpha } from '../web.mjs';

export const FRONTEND = '20261028.8';
export const MIN_HA = '2025.12.0';
const STEPS = ['05', '10', '20', '30', '40', '50', '60', '70', '80', '90', '95'];
const STEP_L = { '05': 0.16, 10: 0.22, 20: 0.3, 30: 0.4, 40: 0.5, 50: 0.6, 60: 0.7, 70: 0.79, 80: 0.87, 90: 0.93, 95: 0.97 };

/** An 11-step tonal scale (05 darkest ... 95 lightest) at the hue and chroma of `hex`. */
function scale(hex, chromaCap = 0.2) {
    const o = hexToOklch(hex);
    const out = {};
    for (const s of STEPS) {
        const l = STEP_L[Number(s) === 5 ? '05' : Number(s)];
        const edge = Math.min(1, Math.min(l, 1 - l) / 0.25);
        out[s] = oklchToHex({ l, c: Math.min(chromaCap, o.c) * (0.55 + 0.45 * edge), h: o.h });
    }
    return out;
}

export function modeVars(w, tokens) {
    const v = {};
    const d = w.dark;
    const t = w.tokens;
    v['primary-color'] = w.accent;
    v['dark-primary-color'] = w.darker(w.accent, 1);
    v['darker-primary-color'] = w.darker(w.accent, 2);
    v['light-primary-color'] = w.accentSoftStrong;
    v['accent-color'] = w.accentSecondary;
    v['text-primary-color'] = w.onAccent;
    v['text-light-primary-color'] = w.text;
    v['text-accent-color'] = w.onAccentSecondary;
    v['primary-text-color'] = w.text;
    v['secondary-text-color'] = w.textMuted;
    v['disabled-text-color'] = w.textSubtle;
    v['primary-background-color'] = w.page;
    v['secondary-background-color'] = w.sunken;
    v['clear-background-color'] = w.page;
    v['card-background-color'] = w.panel;
    v['ha-card-background'] = w.panel;
    v['ha-card-border-color'] = w.border;
    v['ha-dialog-surface-background'] = w.raised;
    v['divider-color'] = w.border;
    v['outline-color'] = w.border;
    v['outline-hover-color'] = w.borderStrong;
    v['shadow-color'] = w.shadow;
    v['scrollbar-thumb-color'] = mix(w.textMuted, w.page, 0.45);
    v['error-color'] = w.status.danger.solid;
    v['warning-color'] = w.status.warning.solid;
    v['success-color'] = w.status.success.solid;
    v['info-color'] = w.status.info.solid;
    v['state-icon-color'] = w.accentText;
    v['state-active-color'] = w.status.warning.solid;
    v['state-inactive-color'] = w.textSubtle;
    v['sidebar-background-color'] = w.sunken;
    v['sidebar-text-color'] = w.text;
    v['sidebar-icon-color'] = w.textMuted;
    v['sidebar-selected-text-color'] = w.accentText;
    v['sidebar-selected-icon-color'] = w.accentText;
    v['app-header-background-color'] = w.page;
    v['app-header-text-color'] = w.text;
    v['app-header-border-bottom'] = `1px solid ${w.border}`;
    v['app-theme-color'] = w.page;
    v['input-fill-color'] = w.sunken;
    v['input-disabled-fill-color'] = mix(w.sunken, w.page, 0.5);
    v['input-ink-color'] = w.text;
    v['input-label-ink-color'] = w.textMuted;
    v['input-disabled-ink-color'] = w.textSubtle;
    v['input-dropdown-icon-color'] = w.textMuted;
    v['input-idle-line-color'] = w.border;
    v['input-hover-line-color'] = w.borderStrong;
    v['input-outlined-idle-border-color'] = w.border;
    v['input-outlined-hover-border-color'] = w.borderStrong;
    v['table-header-background-color'] = w.raised;
    v['table-row-background-color'] = w.panel;
    v['table-row-alternative-background-color'] = w.sunken;
    v['data-table-background-color'] = w.panel;
    v['markdown-code-background-color'] = w.sunken;
    v['code-editor-background-color'] = w.sunken;
    v['label-badge-background-color'] = w.panel;
    v['label-badge-text-color'] = w.text;
    v['slider-color'] = w.accent;
    v['slider-secondary-color'] = w.accentSoftStrong;
    v['slider-track-color'] = w.border;
    v['switch-checked-color'] = w.accent;
    v['switch-checked-button-color'] = w.accent;
    v['switch-checked-track-color'] = w.accentSoftStrong;
    v['switch-unchecked-button-color'] = w.textMuted;
    v['switch-unchecked-track-color'] = w.border;
    v['mdc-ripple-color'] = w.textMuted;

    // Code editor (CodeMirror) colours from the editor palette.
    const s = w.editor.syntax;
    Object.assign(v, {
        'codemirror-keyword': s.keyword, 'codemirror-operator': s.operator, 'codemirror-variable': s.variable,
        'codemirror-variable-2': s.parameter, 'codemirror-variable-3': s.type, 'codemirror-builtin': s.function,
        'codemirror-atom': s.constant, 'codemirror-number': s.number, 'codemirror-def': s.function,
        'codemirror-string': s.string, 'codemirror-string-2': s.regexp, 'codemirror-comment': s.comment,
        'codemirror-tag': s.tag, 'codemirror-meta': s.decorator, 'codemirror-attribute': s.attribute,
        'codemirror-property': s.property, 'codemirror-qualifier': s.type, 'codemirror-type': s.type,
    });

    // Design tokens (ha-color-*): tonal scales, then the semantic roles that matter most set
    // directly so filled buttons and links keep their contrast whatever the scale gives.
    const primary = scale(t.accent);
    const neutral = scale(mix(t.textMuted, t.surface, 0.5), 0.03);
    const red = scale(t.danger);
    const green = scale(t.success);
    const orange = scale(t.warning);
    for (const st of STEPS) {
        v[`ha-color-primary-${st}`] = primary[st];
        v[`ha-color-neutral-${st}`] = neutral[st];
        v[`ha-color-red-${st}`] = red[st];
        v[`ha-color-green-${st}`] = green[st];
        v[`ha-color-orange-${st}`] = orange[st];
    }
    Object.assign(v, {
        'ha-color-text-primary': w.text,
        'ha-color-text-secondary': w.textMuted,
        'ha-color-text-disabled': w.textSubtle,
        'ha-color-text-link': w.accentText,
        'ha-color-surface-default': w.panel,
        'ha-color-surface-low': w.sunken,
        'ha-color-surface-lower': w.page,
        'ha-color-on-surface-default': w.text,
        'ha-color-focus': t.focus,
        'ha-color-form-background': w.sunken,
        'ha-color-form-background-hover': w.hoverOpaque,
        'ha-color-border-normal': w.border,
        'ha-color-border-neutral-quiet': w.borderSoft,
        'ha-color-border-neutral-normal': w.border,
        'ha-color-border-neutral-loud': w.borderStrong,
        'ha-color-border-primary-quiet': mix(t.accent, w.panel, 0.3),
        'ha-color-border-primary-normal': mix(t.accent, w.panel, 0.6),
        'ha-color-border-primary-loud': w.accent,
        'ha-color-fill-primary-loud-resting': w.accent,
        'ha-color-fill-primary-loud-hover': w.accentHover,
        'ha-color-fill-primary-loud-active': w.accentActive,
        'ha-color-on-primary-loud': w.onAccent,
        'ha-color-fill-primary-normal-resting': w.accentSoftStrong,
        'ha-color-fill-primary-normal-hover': mix(t.accent, w.panel, d ? 0.36 : 0.28),
        'ha-color-fill-primary-normal-active': mix(t.accent, w.panel, d ? 0.42 : 0.34),
        'ha-color-on-primary-normal': w.text,
        'ha-color-fill-primary-quiet-resting': w.accentSoft,
        'ha-color-fill-primary-quiet-hover': w.accentSoftStrong,
        'ha-color-fill-primary-quiet-active': mix(t.accent, w.panel, d ? 0.36 : 0.28),
        'ha-color-on-primary-quiet': w.accentText,
        'ha-color-fill-neutral-quiet-resting': w.sunken,
        'ha-color-fill-neutral-quiet-hover': w.hoverOpaque,
        'ha-color-fill-neutral-normal-resting': w.raised,
        'ha-color-fill-neutral-normal-hover': mix(w.text, w.raised, 0.08),
        'ha-color-on-neutral-quiet': w.text,
        'ha-color-on-neutral-normal': w.text,
    });
    for (const [name, st] of Object.entries({ danger: 'danger', success: 'success', warning: 'warning' })) {
        const x = w.status[st];
        v[`ha-color-fill-${name}-loud-resting`] = x.solid;
        v[`ha-color-on-${name}-loud`] = x.onSolid;
        v[`ha-color-fill-${name}-quiet-resting`] = x.bg;
        v[`ha-color-fill-${name}-quiet-hover`] = x.bgHover;
        v[`ha-color-on-${name}-quiet`] = x.text;
        v[`ha-color-border-${name}-normal`] = x.border;
    }
    // Graph colours (history, energy, statistics) from the chart series.
    w.series.slice(0, 12).forEach((hex, i) => { v[`color-${i + 1}`] = hex; });
    v['history-unknown-color'] = w.textSubtle;
    v['map-filter'] = d ? 'invert(0.9) hue-rotate(170deg) brightness(1.4) contrast(1.1) saturate(0.3)' : 'none';
    void tokens;
    return v;
}

export function commonVars(tokens) {
    const r = tokens.radius.base;
    return {
        'ha-card-border-radius': `${r}px`,
        'ha-card-border-width': tokens.elevation.borders ? '1px' : '0px',
        'ha-card-box-shadow': tokens.elevation.shadow === 'none' ? 'none' : '0 1px 2px rgba(0, 0, 0, 0.16)',
        'ha-dialog-border-radius': `${Math.round(r * 1.4)}px`,
        'mdc-shape-small': `${Math.round(r * 0.6)}px`,
        'mdc-shape-medium': `${r}px`,
    };
}

const q = (s) => JSON.stringify(String(s));

export function themeYaml(groups) {
    const lines = [
        '# Lumen themes for the Home Assistant frontend (lumen-selfhosted-themes, MIT).',
        '# Generated by scripts/build.mjs from the Lumen tokens; edit the token file, not this file.',
        `# Each theme has a light and a dark mode; Home Assistant picks one from the profile setting.`,
        '',
    ];
    for (const g of groups) {
        lines.push(`${q(g.name)}:`);
        for (const [k, val] of Object.entries(g.common)) lines.push(`  ${k}: ${q(val)}`);
        lines.push('  modes:');
        for (const mode of ['light', 'dark']) {
            lines.push(`    ${mode}:`);
            for (const [k, val] of Object.entries(g.modes[mode])) lines.push(`      ${k}: ${q(val)}`);
        }
        lines.push('');
    }
    return `${lines.join('\n').trimEnd()}\n`;
}

export function groups(variants) {
    const byPreset = new Map();
    for (const v of variants) {
        const g = byPreset.get(v.preset) ?? { name: `Lumen ${v.label}`, common: commonVars(v.tokens), modes: {} };
        g.modes[v.mode] = modeVars(v.web, v.tokens);
        byPreset.set(v.preset, g);
    }
    return [...byPreset.values()];
}

export function build(variants, ctx) {
    return {
        'themes/lumen.yaml': themeYaml(groups(variants)),
        'hacs.json': ctx.json({ name: 'Lumen', filename: 'lumen.yaml', homeassistant: MIN_HA, render_readme: true }),
    };
}

export function checks(v) {
    const x = modeVars(v.web, v.tokens);
    const { add, out } = checker();
    for (const bg of ['primary-background-color', 'card-background-color', 'secondary-background-color', 'sidebar-background-color']) {
        add(`primary text on ${bg}`, x['primary-text-color'], x[bg]);
        add(`secondary text on ${bg}`, x['secondary-text-color'], x[bg]);
    }
    add('disabled text on cards', x['disabled-text-color'], x['card-background-color'], 3);
    add('text on primary', x['text-primary-color'], x['primary-color']);
    add('text on accent', x['text-accent-color'], x['accent-color']);
    add('primary on cards (icons, switches)', x['primary-color'], x['card-background-color'], UI_MIN);
    add('state icons on cards', x['state-icon-color'], x['card-background-color'], TEXT_MIN);
    add('selected sidebar item', x['sidebar-selected-text-color'], x['sidebar-background-color']);
    add('header text', x['app-header-text-color'], x['app-header-background-color']);
    add('loud primary fill', x['ha-color-on-primary-loud'], x['ha-color-fill-primary-loud-resting']);
    add('loud primary fill (hover)', x['ha-color-on-primary-loud'], x['ha-color-fill-primary-loud-hover']);
    add('quiet primary fill', x['ha-color-on-primary-quiet'], x['ha-color-fill-primary-quiet-resting']);
    add('normal primary fill', x['ha-color-on-primary-normal'], x['ha-color-fill-primary-normal-resting']);
    add('link text', x['ha-color-text-link'], x['ha-color-surface-default']);
    for (const s of ['danger', 'success', 'warning']) {
        add(`loud ${s} fill`, x[`ha-color-on-${s}-loud`], x[`ha-color-fill-${s}-loud-resting`]);
        add(`quiet ${s} fill`, x[`ha-color-on-${s}-quiet`], x[`ha-color-fill-${s}-quiet-resting`]);
    }
    for (const s of ['error-color', 'warning-color', 'success-color', 'info-color']) add(`${s} on cards`, x[s], x['card-background-color'], UI_MIN);
    void withAlpha;
    return out;
}
