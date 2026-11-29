// The web palette: one mapping from the 16 Lumen colour tokens of a mode (plus the editor
// palette from palette.mjs for syntax and ANSI colours) to the roles a self-hosted web app
// needs: page and panel surfaces, text levels, accent and its tints, status colours with soft
// backgrounds, label hues and chart series. Every app target in generator/targets/ reads only
// this palette, so Home Assistant, Gitea, Forgejo, Jellyfin, Nextcloud and Uptime Kuma agree.
//
// Rules (docs/palette.md):
//   * surfaces come straight from the tokens: page = canvas, panels and cards = surface,
//     headers and menus = surfaceRaised, inputs and the navigation bar = surfaceSunken;
//   * body text, muted text and status text are fitted (OKLCH lightness only) to at least 4.5:1
//     on every surface they sit on, placeholder text and icons to at least 3:1;
//   * filled buttons use the accent with accentContrast on top (4.5:1, fitted if a custom token
//     set misses it); the accent itself has at least 3:1 against the panels;
//   * label hues (red ... brown) and chart series are made at fixed OKLCH hues at the accent's
//     chroma, fitted to 3:1 against the panels.
import { contrast, fit, hexToOklch, hexToRgb, mix, oklchToHex, withAlpha } from './color.mjs';
import { buildPalette, DIM_MIN, TEXT_MIN } from './palette.mjs';

export { TEXT_MIN, DIM_MIN };
export const UI_MIN = 3;

/** OKLCH hues of the named label colours (Gitea and Forgejo use these names). */
export const HUES = {
    red: 25, orange: 50, yellow: 85, olive: 115, green: 145, teal: 180,
    blue: 255, violet: 290, purple: 315, pink: 350, brown: 55,
};

/** "r, g, b" (Home Assistant rgb-* and Nextcloud *-rgb variables). */
export const rgbList = (hex) => hexToRgb(hex).map((v) => Math.round(v * 255)).join(', ');
/** "r g b" (MUI *Channel variables in Jellyfin). */
export const rgbChannel = (hex) => hexToRgb(hex).map((v) => Math.round(v * 255)).join(' ');
export { withAlpha, mix, contrast };

/** The best of `candidates` (first that passes) or the most readable one. */
function readableOn(bg, candidates, min = TEXT_MIN) {
    for (const c of candidates) if (contrast(c, bg) >= min) return c;
    return candidates.reduce((a, b) => (contrast(b, bg) > contrast(a, bg) ? b : a));
}

export function buildWeb(c, mode) {
    const dark = mode === 'dark';
    const dir = dark ? 1 : -1;
    const editor = buildPalette(c, mode);

    const page = c.canvas;
    const panel = c.surface;
    const raised = c.surfaceRaised;
    const sunken = c.surfaceSunken;
    const surfaces = [page, panel, raised, sunken];
    const onAll = (hex, min = TEXT_MIN) => fit(hex, surfaces, min, dir, c.text);
    const onPanel = (hex, min = UI_MIN) => fit(hex, [panel, raised, page], min, dir, c.text);

    const text = onAll(c.text);
    const textMuted = onAll(c.textMuted);
    const textSoft = onAll(mix(c.textMuted, c.text, 0.55));
    const textFaint = onAll(mix(c.textMuted, panel, 0.8));
    const textSubtle = fit(mix(c.textMuted, panel, 0.62), surfaces, DIM_MIN, dir, c.textMuted);

    const accent = onPanel(c.accent);
    const accentText = onAll(c.accentText);
    const onAccent = readableOn(accent, [c.accentContrast, dark ? c.canvas : '#FFFFFF', c.text, '#000000', '#FFFFFF']);
    // Hover and active states move the accent away from the text on it, so they gain contrast.
    const away = hexToOklch(onAccent).l > hexToOklch(accent).l ? -1 : 1;
    const shade = (hex, by) => {
        const o = hexToOklch(hex);
        return oklchToHex({ l: o.l + away * by, c: o.c, h: o.h });
    };
    const accentHover = fit(shade(accent, 0.05), [onAccent], TEXT_MIN, away, accent);
    const accentActive = fit(shade(accent, 0.09), [onAccent], TEXT_MIN, away, accent);
    const accentSoft = mix(c.accent, panel, dark ? 0.18 : 0.12);
    const accentSoftStrong = mix(c.accent, panel, dark ? 0.3 : 0.22);
    /** n steps (1..7) from the accent towards the text (stronger) or the page (softer). */
    const towardText = (n) => mix(c.text, accent, Math.min(0.92, n * 0.13));
    const towardPage = (n) => mix(page, accent, Math.min(0.94, n * 0.135));

    const border = c.border;
    const borderStrong = mix(c.text, c.border, dark ? 0.16 : 0.2);
    const borderSoft = mix(c.border, panel, 0.55);
    const neutralTowardText = (n) => mix(c.text, border, Math.min(0.92, n * 0.07));
    const neutralTowardPage = (n) => mix(page, border, Math.min(0.9, n * 0.2));

    const status = {};
    for (const [name, token] of Object.entries({ success: c.success, warning: c.warning, danger: c.danger, info: c.info })) {
        const bg = mix(token, panel, dark ? 0.16 : 0.1);
        const fg = fit(onAll(token), [bg], TEXT_MIN, dir, c.text);
        status[name] = {
            base: token,
            text: fg,
            bg,
            bgHover: mix(token, panel, dark ? 0.22 : 0.15),
            bgActive: mix(token, panel, dark ? 0.28 : 0.2),
            border: mix(token, panel, dark ? 0.45 : 0.38),
            solid: onPanel(token),
            onSolid: readableOn(onPanel(token), [dark ? c.canvas : '#FFFFFF', c.text, dark ? '#000000' : '#FFFFFF']),
        };
    }

    // Named label hues at the accent's chroma, lightness in a readable band, fitted to 3:1.
    const accentO = hexToOklch(c.accent);
    const chroma = Math.min(0.17, Math.max(0.11, accentO.c));
    const band = dark ? 0.74 : 0.52;
    const named = {};
    for (const [name, h] of Object.entries(HUES)) {
        const l = name === 'brown' ? band - 0.12 : band;
        const cc = name === 'brown' ? chroma * 0.6 : chroma;
        named[name] = onPanel(oklchToHex({ l, c: cc, h }));
    }
    named.grey = onPanel(mix(c.textMuted, panel, 0.75));
    named.black = dark ? raised : c.text;
    named.white = '#FFFFFF';
    const lighter = (hex) => {
        const o = hexToOklch(hex);
        return oklchToHex({ l: o.l + 0.06, c: o.c, h: o.h });
    };
    const darker = (hex, n) => {
        const o = hexToOklch(hex);
        return oklchToHex({ l: o.l - 0.05 * n, c: o.c, h: o.h });
    };

    // 16 chart / series colours: the accent hue first, then evenly spaced hues.
    const series = Array.from({ length: 16 }, (_, i) =>
        onPanel(oklchToHex({ l: dark ? (i % 2 ? 0.68 : 0.78) : (i % 2 ? 0.5 : 0.6), c: chroma, h: (accentO.h + i * 67.5) % 360 })),
    );

    return {
        mode,
        dark,
        tokens: c,
        editor,
        page,
        panel,
        raised,
        sunken,
        text,
        textMuted,
        textSoft,
        textFaint,
        textSubtle,
        accent,
        accentText,
        onAccent,
        accentHover,
        accentActive,
        accentSoft,
        accentSoftStrong,
        accentSecondary: onPanel(c.accentSecondary),
        onAccentSecondary: readableOn(onPanel(c.accentSecondary), [c.accentContrast, c.text, dark ? c.canvas : '#FFFFFF', '#000000', '#FFFFFF']),
        focus: c.focus,
        towardText,
        towardPage,
        border,
        borderStrong,
        borderSoft,
        neutralTowardText,
        neutralTowardPage,
        hover: withAlpha(c.text, dark ? 0.07 : 0.05),
        active: withAlpha(c.text, dark ? 0.11 : 0.08),
        hoverOpaque: mix(c.text, panel, dark ? 0.07 : 0.05),
        selection: editor.ui.selection,
        shadow: withAlpha(dark ? '#000000' : c.text, dark ? 0.45 : 0.12),
        shadowOpaque: dark ? '#000000' : mix(c.text, page, 0.25),
        overlay: withAlpha(dark ? '#000000' : c.text, dark ? 0.7 : 0.45),
        tooltipBg: dark ? c.surfaceRaised : c.text,
        tooltipText: dark ? text : c.canvas,
        status,
        named,
        lighter,
        darker,
        series,
        diff: editor.diff,
    };
}

/** Collects contrast promises as {label, fg, bg, min, ratio, ok}. */
export function checker() {
    const out = [];
    const add = (label, fg, bg, min = TEXT_MIN) => {
        const ratio = contrast(fg.slice(0, 7), bg.slice(0, 7));
        out.push({ label, fg, bg, min, ratio, ok: ratio >= min });
    };
    return { add, out };
}

/** The contrast promises every target shares (the web palette itself). */
export function webChecks(w) {
    const { add, out } = checker();
    for (const [name, bg] of Object.entries({ page: w.page, panel: w.panel, raised: w.raised, sunken: w.sunken })) {
        add(`text on ${name}`, w.text, bg);
        add(`muted text on ${name}`, w.textMuted, bg);
        add(`faint text on ${name}`, w.textFaint, bg);
        add(`placeholder text on ${name}`, w.textSubtle, bg, DIM_MIN);
        add(`accent text on ${name}`, w.accentText, bg);
    }
    add('accent on panels', w.accent, w.panel, UI_MIN);
    add('text on filled accent', w.onAccent, w.accent);
    add('text on accent hover', w.onAccent, w.accentHover);
    add('text on accent active', w.onAccent, w.accentActive);
    add('text on soft accent', w.text, w.accentSoft);
    for (const [name, s] of Object.entries(w.status)) {
        add(`${name} text on panels`, s.text, w.panel);
        add(`${name} text on its soft background`, s.text, s.bg);
        add(`text on ${name} filled`, s.onSolid, s.solid);
    }
    for (const [name, hex] of Object.entries(w.named)) {
        if (['black', 'white'].includes(name)) continue;
        add(`label ${name} on panels`, hex, w.panel, UI_MIN);
    }
    return out;
}
