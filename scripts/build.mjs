// Generates every self-hosted app theme from the Lumen tokens. Node 22.13 or newer, no packages.
//
//   node scripts/build.mjs                         write dist/, themes/ and hacs.json (the 4 presets)
//   node scripts/build.mjs --check                 exit 1 if a committed file differs or is missing
//   node scripts/build.mjs --tokens FILE --out DIR your own token file (lumen.tokens.json) into DIR
//   node scripts/build.mjs --report                print the contrast report of every variant
//
// Every target (generator/targets/*.mjs) reads only the web palette from generator/web.mjs.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { core, loadTokens, MODES, PRESETS, readPreset, ROOT } from '../generator/core.mjs';
import * as forge from '../generator/targets/forge.mjs';
import * as homeassistant from '../generator/targets/homeassistant.mjs';
import * as jellyfin from '../generator/targets/jellyfin.mjs';
import * as nextcloud from '../generator/targets/nextcloud.mjs';
import * as uptimekuma from '../generator/targets/uptimekuma.mjs';
import { buildWeb, webChecks } from '../generator/web.mjs';

export const TARGETS = { homeassistant, forge, jellyfin, nextcloud, uptimekuma };
/** Folders and files the generator owns: --check also reports files in them it did not make. */
export const MANAGED = ['dist', 'themes', 'hacs.json'];

const titleCase = (s) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase());
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom';

/** One variant: preset x mode, with its web palette. */
export function variant(tokens, preset, mode) {
    const label = titleCase(tokens.meta.name);
    return {
        preset,
        mode,
        label,
        id: `lumen-${preset}-${mode}`,
        name: `Lumen ${label} ${mode === 'dark' ? 'Dark' : 'Light'}`,
        tokens,
        web: buildWeb(tokens.color[mode], mode),
    };
}

export function presetVariants() {
    const out = [];
    for (const p of PRESETS) {
        const { tokens, errors } = loadTokens(readPreset(p));
        if (errors.length) throw new Error(`preset ${p}: ${errors.join(', ')}`);
        for (const m of MODES) out.push(variant(tokens, p, m));
    }
    return out;
}

export const version = () => readFileSync(join(ROOT, 'version.txt'), 'utf8').trim();

const upstream = (name) =>
    readFileSync(join(ROOT, 'upstream', name), 'utf8').split('\n').filter((l) => l && !l.startsWith('#'));

/** Every contrast promise of a variant: the palette and each app's mapping. */
export function allChecks(v) {
    const out = webChecks(v.web).map((c) => ({ ...c, target: 'palette' }));
    for (const [name, t] of Object.entries(TARGETS)) out.push(...t.checks(v).map((c) => ({ ...c, target: name })));
    return out;
}

export function generate(variants) {
    const ctx = { version: version(), json: (obj) => `${JSON.stringify(obj, null, 2)}\n`, upstream };
    const files = {};
    for (const target of Object.values(TARGETS)) Object.assign(files, target.build(variants, ctx));
    for (const v of variants) {
        const w = v.web;
        files[`dist/palette/${v.id}.json`] = ctx.json({
            name: v.name,
            mode: v.mode,
            surfaces: { page: w.page, panel: w.panel, raised: w.raised, sunken: w.sunken },
            text: { text: w.text, muted: w.textMuted, soft: w.textSoft, faint: w.textFaint, subtle: w.textSubtle },
            accent: { accent: w.accent, text: w.accentText, on: w.onAccent, hover: w.accentHover, active: w.accentActive, soft: w.accentSoft },
            border: { border: w.border, strong: w.borderStrong, soft: w.borderSoft },
            status: w.status,
            named: w.named,
            series: w.series,
            contrast: allChecks(v).map(({ target, label, ratio, min }) => ({ target, label, ratio: Number(ratio.toFixed(2)), min })),
        });
    }
    return files;
}

function walk(dir) {
    if (!existsSync(dir)) return [];
    if (statSync(dir).isFile()) return [dir];
    return readdirSync(dir).flatMap((n) => walk(join(dir, n)));
}

function check(files) {
    const problems = [];
    for (const [rel, data] of Object.entries(files)) {
        const path = join(ROOT, rel);
        if (!existsSync(path)) problems.push(`missing: ${rel}`);
        else if (!readFileSync(path).equals(Buffer.from(data))) problems.push(`out of date: ${rel}`);
    }
    for (const dir of MANAGED) {
        for (const path of walk(join(ROOT, dir))) {
            const rel = relative(ROOT, path).split('\\').join('/');
            if (!(rel in files)) problems.push(`not generated: ${rel}`);
        }
    }
    return problems;
}

function write(base, files) {
    for (const [rel, data] of Object.entries(files)) {
        const path = join(base, rel);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, data);
    }
}

function main() {
    const { values } = parseArgs({
        options: {
            check: { type: 'boolean' },
            report: { type: 'boolean' },
            tokens: { type: 'string' },
            out: { type: 'string' },
        },
    });
    if (values.tokens) {
        if (!values.out) throw new Error('--tokens needs --out DIR');
        const { tokens, errors } = loadTokens(JSON.parse(readFileSync(values.tokens, 'utf8')));
        for (const e of errors) console.error(`warning: ${e} is invalid; the Luminare value is used`);
        const id = slug(tokens.meta.name);
        const files = generate(MODES.map((m) => variant(tokens, id, m)));
        write(values.out, files);
        console.log(`${Object.keys(files).length} files for "${tokens.meta.name}" in ${values.out}`);
        return 0;
    }
    const variants = presetVariants();
    if (values.report) {
        let failed = 0;
        for (const v of variants) {
            const checks = allChecks(v);
            const bad = checks.filter((c) => !c.ok);
            failed += bad.length;
            const worst = checks.reduce((a, b) => (b.ratio / b.min < a.ratio / a.min ? b : a));
            console.log(`${v.id}: ${checks.length - bad.length}/${checks.length} ok, closest: ${worst.target} ${worst.label} ${worst.ratio.toFixed(2)} (min ${worst.min})`);
            for (const b of bad) console.log(`  FAIL ${b.target}: ${b.label} ${b.fg} on ${b.bg} = ${b.ratio.toFixed(2)} (min ${b.min})`);
        }
        return failed ? 1 : 0;
    }
    const files = generate(variants);
    if (values.check) {
        const problems = check(files);
        for (const p of problems) console.error(`error: ${p}`);
        if (problems.length) {
            console.error('Run node scripts/build.mjs and commit the result.');
            return 1;
        }
        console.log(`${Object.keys(files).length} generated files are up to date (core schema v${core.SCHEMA_VERSION})`);
        return 0;
    }
    for (const dir of MANAGED) {
        for (const path of walk(join(ROOT, dir))) {
            const rel = relative(ROOT, path).split('\\').join('/');
            if (!(rel in files)) rmSync(path);
        }
    }
    write(ROOT, files);
    console.log(`wrote ${Object.keys(files).length} files`);
    return 0;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
    process.exitCode = main();
}
