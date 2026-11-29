// Generator tests: parity with the committed files, determinism, contrast and custom tokens.
//   node --test "tests/js/*.test.mjs"
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { readPreset, ROOT } from '../../generator/core.mjs';
import { allChecks, generate, presetVariants, variant } from '../../scripts/build.mjs';
import { loadTokens } from '../../generator/core.mjs';

test('committed files match the generator (parity)', () => {
    const files = generate(presetVariants());
    for (const [rel, data] of Object.entries(files)) {
        assert.equal(readFileSync(join(ROOT, rel), 'utf8'), data, `${rel} is out of date: run node scripts/build.mjs`);
    }
});

test('output is deterministic', () => {
    assert.deepEqual(generate(presetVariants()), generate(presetVariants()));
});

test('every contrast promise holds for every preset and mode', () => {
    for (const v of presetVariants()) {
        const bad = allChecks(v).filter((c) => !c.ok).map((c) => `${c.target}: ${c.label} ${c.ratio.toFixed(2)}`);
        assert.deepEqual(bad, [], v.id);
    }
});

test('a deliberately poor token set is still readable', () => {
    const base = readPreset('luminare');
    const poor = structuredClone(base);
    poor.meta.name = 'Poor';
    Object.assign(poor.color.dark, { textMuted: '#3A4050', accent: '#1A2A55', accentContrast: '#101820', success: '#204020', danger: '#402020' });
    Object.assign(poor.color.light, { textMuted: '#C0C4CC', accent: '#C8D4F0', accentContrast: '#E0E8F8', warning: '#F0D080' });
    const { tokens } = loadTokens(poor);
    for (const mode of ['dark', 'light']) {
        const bad = allChecks(variant(tokens, 'poor', mode)).filter((c) => !c.ok).map((c) => `${c.target}: ${c.label}`);
        assert.deepEqual(bad, [], mode);
    }
});

test('--tokens writes a full set for a custom token file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'lumen-sh-'));
    try {
        const file = join(dir, 'mine.tokens.json');
        const mine = readPreset('aurora');
        mine.meta.name = 'My Theme';
        writeFileSync(file, JSON.stringify(mine));
        const out = join(dir, 'out');
        execFileSync(process.execPath, [join(ROOT, 'scripts/build.mjs'), '--tokens', file, '--out', out]);
        const yaml = readFileSync(join(out, 'themes/lumen.yaml'), 'utf8');
        assert.match(yaml, /^"Lumen My Theme":$/m);
        assert.match(readFileSync(join(out, 'dist/gitea/theme-lumen-my-theme-dark.css'), 'utf8'), /--color-body: #/);
        assert.match(readFileSync(join(out, 'dist/jellyfin/lumen-my-theme-light.css'), 'utf8'), /--jf-palette-primary-main: #/);
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});

test('--check passes on the committed tree', () => {
    execFileSync(process.execPath, [join(ROOT, 'scripts/build.mjs'), '--check'], { stdio: 'pipe' });
});
