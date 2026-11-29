// The editor palette: one mapping from the 16 Lumen colour tokens of a mode to every colour an
// editor or terminal needs (surfaces, syntax roles, diff, diagnostics, the 16 ANSI colours).
// Every target in generator/targets/ reads only this palette, so all formats agree.
//
// Rules (docs/palette.md):
//   * surfaces come straight from the tokens: editor = surface, side bars = surfaceSunken,
//     title and status bars = canvas, popups = surfaceRaised;
//   * fixed meanings: strings = success, numbers and constants = warning, errors = danger;
//   * functions use the accent; keywords and types get the hues that are furthest away from the
//     hues already in use (strings, numbers, errors, functions), at the accent's lightness and
//     chroma, so a preset with a violet accent still gets distinct keyword and type colours;
//   * every syntax colour is then fitted (OKLCH lightness only) to at least 4.5:1 against the
//     editor background and the current-line highlight; comments, line numbers and ANSI bright
//     black to at least 3:1. A custom token set can therefore never produce unreadable code.
import { contrast, fit, hexToOklch, hueDistance, mix, oklchToHex } from './color.mjs';

export const TEXT_MIN = 4.5;
export const DIM_MIN = 3;

export const SYNTAX_ROLES = [
    'keyword', 'function', 'type', 'string', 'number', 'constant', 'property', 'parameter',
    'variable', 'tag', 'attribute', 'operator', 'punctuation', 'regexp', 'escape', 'namespace',
    'decorator', 'heading', 'link', 'error', 'warning', 'info', 'hint', 'comment',
];
/** Syntax roles that only need 3:1 (dim text that is not essential to read the code). */
export const DIM_ROLES = ['comment'];

export const ANSI_NAMES = [
    'black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white',
    'brightBlack', 'brightRed', 'brightGreen', 'brightYellow', 'brightBlue', 'brightMagenta', 'brightCyan', 'brightWhite',
];
/**
 * ANSI colours that are background-like by convention and are exempt from the contrast rule:
 * black in a dark scheme (programs paint backgrounds with it) and bright white in a light one.
 */
export const ANSI_EXEMPT = { dark: ['black'], light: ['brightWhite'] };
export const ANSI_DIM = { dark: ['brightBlack'], light: ['white'] };

// OKLCH hues of the ANSI colours (red, green, yellow, blue, magenta, cyan).
const ANSI_HUES = { blue: 262, magenta: 328, cyan: 205 };

const HUE_STEP = 15;

/** Picks the hue (accent hue + k*15°) whose distance to every used hue is largest. */
function freeHue(base, used) {
    let best = null;
    for (let k = 0; k < 360 / HUE_STEP; k += 1) {
        // 0, +15, -15, +30, -30 ... so ties go to the hue closest to the accent, positive first.
        const offset = (k % 2 === 1 ? 1 : -1) * Math.ceil(k / 2) * HUE_STEP;
        const hue = (((base + offset) % 360) + 360) % 360;
        const score = Math.min(...used.map((u) => hueDistance(hue, u)));
        if (best === null || score > best.score + 1e-9) best = { hue, score };
    }
    return best.hue;
}

function chromaOf(hex, min = 0.09, max = 0.19) {
    return Math.min(max, Math.max(min, hexToOklch(hex).c));
}

export function buildPalette(c, mode) {
    const dark = mode === 'dark';
    const dir = dark ? 1 : -1;

    const bg = c.surface;
    const lineHighlight = mix(c.text, bg, dark ? 0.05 : 0.04);
    const codeBgs = [bg, lineHighlight];
    const text = (hex) => fit(hex, codeBgs, TEXT_MIN, dir, c.text);
    const dim = (hex) => fit(hex, codeBgs, DIM_MIN, dir, c.textMuted);

    const accent = hexToOklch(c.accentText);
    // Made-up hues take the accent's lightness, kept in a band that leaves room for chroma.
    const band = dark ? [0.72, 0.8] : [0.42, 0.52];
    const synth = (hue, source = c.accentText) =>
        oklchToHex({
            l: Math.min(band[1], Math.max(band[0], hexToOklch(source).l)),
            c: chromaOf(source, 0.12),
            h: hue,
        });

    const hues = {
        string: hexToOklch(c.success).h,
        number: hexToOklch(c.warning).h,
        error: hexToOklch(c.danger).h,
        function: accent.h,
    };
    // An accent that shares a hue with a fixed meaning (the high-contrast preset's yellow accent
    // is also its warning colour) would make functions look like numbers: move functions too.
    const fixed = [hues.string, hues.number, hues.error];
    const accentClashes = fixed.some((h) => hueDistance(h, accent.h) < 25);
    if (accentClashes) hues.function = freeHue(accent.h, fixed);
    const keywordHue = freeHue(accent.h + 60, Object.values(hues));
    const typeHue = freeHue(accent.h - 45, [...Object.values(hues), keywordHue]);

    const syntax = {};
    syntax.keyword = text(synth(keywordHue));
    syntax.function = text(accentClashes ? synth(hues.function) : c.accentText);
    syntax.type = text(synth(typeHue));
    syntax.string = text(c.success);
    syntax.number = text(c.warning);
    syntax.constant = syntax.number;
    syntax.property = text(mix(c.text, syntax.type, 0.78));
    syntax.parameter = text(mix(c.text, c.warning, 0.75));
    syntax.variable = text(c.text);
    syntax.tag = syntax.keyword;
    syntax.attribute = syntax.type;
    syntax.operator = text(mix(c.textMuted, syntax.keyword, 0.8));
    syntax.punctuation = text(c.textMuted);
    syntax.regexp = text(synth((hues.string + 40) % 360, c.success));
    syntax.escape = syntax.number;
    syntax.namespace = text(mix(syntax.type, c.text, 0.7));
    syntax.decorator = syntax.type;
    syntax.heading = syntax.function;
    syntax.link = syntax.function;
    syntax.error = text(c.danger);
    syntax.warning = text(c.warning);
    syntax.info = text(c.info);
    syntax.hint = text(mix(c.textMuted, c.info, 0.6));
    syntax.comment = dim(mix(c.textMuted, bg, 0.72));

    // ANSI. Red, green and yellow are the status tokens; blue, magenta and cyan reuse a token
    // whose hue is within 30° of the ANSI hue (closest wins), else they are made at that hue.
    const candidates = [c.accent, c.accentText, c.accentSecondary, c.info, c.focus, syntax.keyword, syntax.type];
    const near = (target) => {
        let best = null;
        for (const hex of candidates) {
            const o = hexToOklch(hex);
            const d = hueDistance(o.h, target);
            if (o.c >= 0.05 && d <= 30 && (best === null || d < best.d)) best = { hex, d };
        }
        return best ? best.hex : synth(target);
    };
    const termBgs = [bg];
    const tText = (hex) => fit(hex, termBgs, TEXT_MIN, dir, c.text);
    const tDim = (hex) => fit(hex, termBgs, DIM_MIN, dir, c.textMuted);
    const brighten = (hex) => {
        const o = hexToOklch(hex);
        return oklchToHex({ l: o.l + Math.min(0.07, (0.95 - o.l) / 2), c: o.c * 1.05, h: o.h });
    };
    const base = {
        red: c.danger,
        green: c.success,
        yellow: c.warning,
        blue: near(ANSI_HUES.blue),
        magenta: near(ANSI_HUES.magenta),
        cyan: near(ANSI_HUES.cyan),
    };
    const ansi = {};
    if (dark) {
        ansi.black = c.surfaceRaised;
        for (const [k, v] of Object.entries(base)) ansi[k] = tText(v);
        ansi.white = tText(c.textMuted);
        ansi.brightBlack = tDim(mix(c.textMuted, bg, 0.6));
        for (const [k, v] of Object.entries(base)) ansi[`bright${k[0].toUpperCase()}${k.slice(1)}`] = tText(brighten(v));
        ansi.brightWhite = c.text;
    } else {
        ansi.black = c.text;
        for (const [k, v] of Object.entries(base)) ansi[k] = tText(v);
        ansi.white = tDim(mix(c.textMuted, bg, 0.6));
        ansi.brightBlack = tText(c.textMuted);
        for (const [k, v] of Object.entries(base)) ansi[`bright${k[0].toUpperCase()}${k.slice(1)}`] = tText(brighten(v));
        ansi.brightWhite = c.surfaceRaised;
    }
    const ansiOrdered = Object.fromEntries(ANSI_NAMES.map((n) => [n, ansi[n]]));

    const ui = {
        bg,
        bgAlt: c.surfaceSunken,
        bgChrome: c.canvas,
        bgRaised: c.surfaceRaised,
        border: c.border,
        fg: c.text,
        fgMuted: c.textMuted,
        fgSubtle: dim(mix(c.textMuted, bg, 0.62)),
        accent: c.accent,
        accentSecondary: c.accentSecondary,
        accentText: c.accentText,
        accentFg: c.accentContrast,
        focus: c.focus,
        cursor: dark ? c.accent : c.accentText,
        lineHighlight,
        selection: mix(c.accent, bg, dark ? 0.3 : 0.2),
        selectionInactive: mix(c.accent, bg, dark ? 0.16 : 0.11),
        wordHighlight: mix(c.textMuted, bg, dark ? 0.2 : 0.16),
        findMatch: mix(c.warning, bg, dark ? 0.45 : 0.35),
        findMatchHighlight: mix(c.warning, bg, dark ? 0.22 : 0.18),
        hover: mix(c.text, c.surfaceRaised, 0.06),
        indentGuide: mix(c.border, bg, 0.6),
        indentGuideActive: c.border,
        success: c.success,
        warning: c.warning,
        danger: c.danger,
        info: c.info,
    };

    const diff = {
        added: syntax.string,
        removed: syntax.error,
        changed: syntax.info,
        addedBg: mix(c.success, bg, dark ? 0.16 : 0.13),
        removedBg: mix(c.danger, bg, dark ? 0.16 : 0.12),
        changedBg: mix(c.info, bg, dark ? 0.14 : 0.11),
        addedText: mix(c.success, bg, dark ? 0.32 : 0.26),
        removedText: mix(c.danger, bg, dark ? 0.32 : 0.24),
    };

    return { mode, ui, syntax, ansi: ansiOrdered, diff, terminal: { bg, fg: c.text, cursor: ui.cursor, selection: ui.selection } };
}

/** Every contrast rule the palette promises, with the measured ratio (tests and docs). */
export function paletteChecks(p) {
    const out = [];
    const add = (label, fg, bg, min) => out.push({ label, fg, bg, min, ratio: contrast(fg, bg), ok: contrast(fg, bg) >= min });
    for (const role of SYNTAX_ROLES) {
        const min = DIM_ROLES.includes(role) ? DIM_MIN : TEXT_MIN;
        add(`syntax.${role} on the editor`, p.syntax[role], p.ui.bg, min);
        add(`syntax.${role} on the current line`, p.syntax[role], p.ui.lineHighlight, min);
    }
    add('text on the editor', p.ui.fg, p.ui.bg, TEXT_MIN);
    add('text on the selection', p.ui.fg, p.ui.selection, TEXT_MIN);
    add('text on side bars', p.ui.fg, p.ui.bgAlt, TEXT_MIN);
    add('text on popups', p.ui.fg, p.ui.bgRaised, TEXT_MIN);
    add('muted text on side bars', p.ui.fgMuted, p.ui.bgAlt, TEXT_MIN);
    add('line numbers', p.ui.fgSubtle, p.ui.bg, DIM_MIN);
    add('cursor', p.ui.cursor, p.ui.bg, DIM_MIN);
    add('text on added lines', p.ui.fg, p.diff.addedBg, TEXT_MIN);
    add('text on removed lines', p.ui.fg, p.diff.removedBg, TEXT_MIN);
    add('terminal foreground', p.terminal.fg, p.terminal.bg, TEXT_MIN);
    for (const name of ANSI_NAMES) {
        if (ANSI_EXEMPT[p.mode].includes(name)) continue;
        add(`ansi.${name}`, p.ansi[name], p.terminal.bg, ANSI_DIM[p.mode].includes(name) ? DIM_MIN : TEXT_MIN);
    }
    return out;
}
