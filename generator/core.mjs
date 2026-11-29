// Loads the shared Lumen token code (src/core.ts, a byte-identical copy from
// luminare-dev/lumen-hydrodactyl-theme, see shared.lock) as an ES module. Node 22.13 or newer:
// node:module stripTypeScriptTypes removes the type annotations; core.ts has no imports.
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const PRESETS = ['luminare', 'graphite', 'aurora', 'contrast'];
export const MODES = ['dark', 'light'];

// stripTypeScriptTypes is still marked experimental; keep its one-time warning off the console.
const emit = process.emitWarning;
process.emitWarning = (warning, ...rest) =>
    String(warning).includes('stripTypeScriptTypes') ? undefined : emit.call(process, warning, ...rest);
const source = stripTypeScriptTypes(readFileSync(join(ROOT, 'src/core.ts'), 'utf8'), { mode: 'strip' });
export const core = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

export const readPreset = (name) => JSON.parse(readFileSync(join(ROOT, 'src/presets', `${name}.json`), 'utf8'));

/** Normalizes a token document against the Luminare preset (core.normalize). */
export function loadTokens(input) {
    return core.normalize(input, readPreset('luminare'));
}
