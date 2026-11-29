// Colour helpers: hex <-> sRGB <-> OKLab/OKLCH, mixing, gamut mapping and contrast fitting.
// Deterministic: every result is rounded to a #RRGGBB hex string, so the generated files are
// byte-stable across Node versions. Contrast uses the WCAG 2.2 formula from the shared core.
import { core } from './core.mjs';

export const contrast = (a, b) => core.contrast(a, b);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function hexToRgb(hex) {
    const n = Number.parseInt(hex.slice(1, 7), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
}

export function rgbToHex(rgb) {
    return `#${rgb
        .map((v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()}`;
}

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function hexToOklch(hex) {
    const [r, g, b] = hexToRgb(hex).map(toLinear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const C = Math.hypot(A, B);
    const H = C < 1e-4 ? 0 : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
    return { l: L, c: C, h: H };
}

/** OKLCH to linear sRGB (may be out of gamut). */
function oklchToLinear({ l, c, h }) {
    const a = c * Math.cos((h * Math.PI) / 180);
    const b = c * Math.sin((h * Math.PI) / 180);
    const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
        4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
        -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
        -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
    ];
}

const inGamut = (rgb) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4);

/** OKLCH to hex; chroma is reduced (binary search) until the colour fits in sRGB. */
export function oklchToHex({ l, c, h }) {
    const L = clamp(l, 0, 1);
    let rgb = oklchToLinear({ l: L, c, h });
    if (!inGamut(rgb)) {
        let lo = 0;
        let hi = c;
        for (let i = 0; i < 24; i += 1) {
            const mid = (lo + hi) / 2;
            if (inGamut(oklchToLinear({ l: L, c: mid, h }))) lo = mid;
            else hi = mid;
        }
        rgb = oklchToLinear({ l: L, c: lo, h });
    }
    return rgbToHex(rgb.map((v) => toGamma(clamp(v, 0, 1))));
}

/** Mix in sRGB like CSS color-mix(in srgb, a share, b). */
export function mix(a, b, shareOfA) {
    const x = hexToRgb(a);
    const y = hexToRgb(b);
    return rgbToHex(x.map((v, i) => v * shareOfA + y[i] * (1 - shareOfA)));
}

export const hueDistance = (a, b) => {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
};

/** Hex with an alpha channel (#RRGGBBAA), alpha 0..1. */
export const withAlpha = (hex, alpha) =>
    `${hex}${Math.round(clamp(alpha, 0, 1) * 255).toString(16).padStart(2, '0').toUpperCase()}`;

/**
 * Moves the OKLCH lightness of `hex` away from the backgrounds until the contrast against every
 * one of them is at least `min`. `direction` is +1 (lighter, dark themes) or -1 (darker, light
 * themes). Hue is kept; chroma shrinks only where sRGB forces it. Falls back to `fallback` (the
 * text colour) if no lightness works, so the result always passes.
 */
export function fit(hex, backgrounds, min, direction, fallback) {
    const passes = (h) => backgrounds.every((bg) => contrast(h, bg) >= min);
    if (passes(hex)) return hex;
    const { l, c, h } = hexToOklch(hex);
    for (let step = 1; step <= 200; step += 1) {
        const candidate = oklchToHex({ l: l + direction * step * 0.005, c, h });
        if (passes(candidate)) return candidate;
    }
    return fallback;
}
