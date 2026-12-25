// Drives the real apps in CI (containers started by .github/workflows/themes.yml) and takes
// screenshots with each Lumen theme. It also checks in the browser that the theme is really
// applied: the page's computed --color-body (Gitea, Forgejo) or --bs-body-bg (Uptime Kuma)
// must equal the value in the generated file.
//   node real-apps.mjs forge <app> <base url> <repo root> <out dir>
//   node real-apps.mjs kuma <base url> <repo root> <out dir>
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';

const PRESETS = ['luminare', 'graphite', 'aurora', 'contrast'];
const MODES = ['dark', 'light'];
const USER = 'lumen';
const PASS = 'lumen-ci-only-Pa55';

const [kind, ...args] = process.argv.slice(2);

function prop(css, name, selector = ':root {') {
    const block = css.slice(css.indexOf(selector));
    const m = block.match(new RegExp(`--${name}:\\s*([^;!]+)`));
    if (!m) throw new Error(`--${name} not found`);
    return m[1].trim();
}

async function expectProp(page, name, want) {
    const got = await page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(`--${n}`).trim(), name);
    if (got.toUpperCase() !== want.toUpperCase()) throw new Error(`--${name} is "${got}", expected "${want}" (${page.url()})`);
}

async function forge(app, base, root, out) {
    const auth = `Basic ${Buffer.from(`${USER}:${PASS}`).toString('base64')}`;
    const api = async (method, path, body) => {
        const r = await fetch(`${base}/api/v1${path}`, {
            method,
            headers: { Authorization: auth, 'Content-Type': 'application/json' },
            body: body ? JSON.stringify(body) : undefined,
        });
        if (!r.ok && r.status !== 409 && r.status !== 422) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
        return r.status === 204 ? null : r.json().catch(() => null);
    };
    await api('POST', '/user/repos', { name: 'lumen-demo', description: 'A demo repository for the Lumen theme screenshots', auto_init: true, readme: 'Default' });
    const code = 'package main\n\nimport "log"\n\n// serve starts the status API.\nfunc serve(port int) error {\n\tlog.Printf("listening on %d", port)\n\treturn listen(8080)\n}\n';
    await api('POST', `/repos/${USER}/lumen-demo/contents/main.go`, { content: Buffer.from(code).toString('base64'), message: 'feat: add the status API' });
    await api('POST', `/repos/${USER}/lumen-demo/labels`, { name: 'bug', color: '#ee0701' });
    await api('POST', `/repos/${USER}/lumen-demo/labels`, { name: 'docs', color: '#0075ca' });
    await api('POST', `/repos/${USER}/lumen-demo/issues`, { title: 'Dark mode contrast in the settings page', body: 'Steps to reproduce:\n\n1. Open settings\n2. Switch theme' });
    await api('POST', `/repos/${USER}/lumen-demo/issues`, { title: 'Document the install steps', body: 'See the README.' });
    const imported = await fetch(`${base}/assets/css/theme-${app}-dark.css`);
    console.log(`${app}: built-in theme-${app}-dark.css for the @import: HTTP ${imported.status}`);

    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: 'en-US', timezoneId: 'UTC' });
    await page.goto(`${base}/user/login`);
    await page.fill('#user_name', USER);
    await page.fill('#password', PASS);
    await page.press('#password', 'Enter');
    await page.waitForURL((u) => !u.pathname.startsWith('/user/login'));
    // Gitea and Forgejo keep an event stream open for notifications, so the network never goes idle;
    // 'load' already waits for every stylesheet, which is all the colour check below needs.
    await page.waitForLoadState('load');
    const sheets = await page.evaluate(() => [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.getAttribute('href')));
    console.log(`${app}: stylesheets on the page: ${sheets.join(' ')}`);
    for (const preset of PRESETS) {
        for (const mode of MODES) {
            const theme = `lumen-${preset}-${mode}`;
            const css = readFileSync(join(root, 'dist', app, `theme-${theme}.css`), 'utf8');
            await api('PATCH', '/user/settings', { theme });
            const shots = { repo: `/${USER}/lumen-demo`, code: `/${USER}/lumen-demo/src/branch/main/main.go`, issues: `/${USER}/lumen-demo/issues` };
            for (const [name, path] of Object.entries(shots)) {
                await page.goto(`${base}${path}`);
                await page.waitForLoadState('load');
                await expectProp(page, 'color-body', prop(css, 'color-body'));
                await page.screenshot({ path: join(out, `${app}-${theme}-${name}.png`) });
            }
            console.log(`${app}: ${theme} ok`);
        }
    }
    // The -auto theme imports the dark or light file by the browser's colour scheme.
    await api('PATCH', '/user/settings', { theme: 'lumen-luminare-auto' });
    for (const mode of MODES) {
        await page.emulateMedia({ colorScheme: mode });
        await page.goto(`${base}/${USER}/lumen-demo`);
        await page.waitForLoadState('load'); // includes the @import of the dark or light file
        const css = readFileSync(join(root, 'dist', app, `theme-lumen-luminare-${mode}.css`), 'utf8');
        await expectProp(page, 'color-body', prop(css, 'color-body'));
        console.log(`${app}: lumen-luminare-auto (${mode}) ok`);
    }
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(`${base}/user/settings/appearance`);
    await page.screenshot({ path: join(out, `${app}-settings-appearance.png`), fullPage: true });
    await browser.close();
}

async function kuma(base, root, out) {
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: 'en-US', timezoneId: 'UTC' });
    page.setDefaultTimeout(30000);
    await page.goto(base);
    await page.waitForLoadState('networkidle');
    if (page.url().includes('setup-database')) {
        await page.getByText('SQLite').click();
        await page.getByRole('button', { name: 'Next' }).click();
        await page.waitForURL('**/setup', { timeout: 120000 });
    }
    await page.goto(base);
    await page.getByPlaceholder('Username').fill(USER);
    await page.getByPlaceholder('Password', { exact: true }).fill(PASS);
    await page.getByPlaceholder('Repeat Password').fill(PASS);
    await page.getByRole('button', { name: 'Create' }).click();
    await page.waitForURL('**/dashboard**');

    const monitors = [['Website', `${base}/`], ['Mail server', 'http://127.0.0.1:9/'], ['Game panel', `${base}/metrics-missing`]];
    for (const [name, url] of monitors) {
        await page.goto(`${base}/add`);
        await page.getByTestId('monitor-type-select').selectOption('http');
        await page.getByTestId('friendly-name-input').fill(name);
        await page.getByTestId('url-input').fill(url);
        await page.getByTestId('save-button').click();
        await page.waitForURL('**/dashboard/*');
    }
    await page.goto(`${base}/add-status-page`);
    await page.getByTestId('name-input').fill('Luminare status');
    await page.getByTestId('slug-input').fill('lumen');
    await page.getByTestId('submit-button').click();
    await page.waitForURL('**/status/lumen?edit');
    await page.getByTestId('description-input').fill('Live status of the public services.');
    await page.getByTestId('add-group-button').click();
    await page.getByTestId('group-name').fill('Services');
    for (const [name] of monitors) {
        await page.getByTestId('monitor-select').click();
        await page.getByTestId('monitor-select').getByRole('option', { name }).click();
    }
    await page.getByTestId('save-button').click();
    await page.getByTestId('edit-sidebar').waitFor({ state: 'detached' });
    await page.waitForTimeout(20000); // a few heartbeats

    for (const preset of PRESETS) {
        const css = readFileSync(join(root, 'dist/uptime-kuma/status-page', `lumen-${preset}.css`), 'utf8');
        for (const mode of MODES) {
            await page.goto(`${base}/status/lumen?edit`);
            await page.waitForLoadState('networkidle');
            await page.getByTestId('theme-select').waitFor();
            await page.waitForTimeout(1500);
            await page.getByTestId('theme-select').selectOption(mode);
            await page.getByTestId('custom-css-input').getByTestId('textarea').fill(css);
            await page.getByTestId('save-button').click();
            await page.getByTestId('edit-sidebar').waitFor({ state: 'detached' });
            await page.goto(`${base}/status/lumen`);
            await page.waitForLoadState('networkidle');
            await page.waitForTimeout(1500);
            console.log(`body class: ${await page.evaluate(() => document.body.className)}`);
            await expectProp(page, 'bs-body-bg', prop(css, 'bs-body-bg', `:root:has(> body.${mode})`));
            await page.screenshot({ path: join(out, `uptimekuma-lumen-${preset}-${mode}-status.png`) });
            console.log(`uptime kuma status page: ${preset}-${mode} ok`);
        }
    }
    // The dashboard with the user style (as a user-style extension would inject it). Best effort:
    // the status page above is the supported part.
    try {
        await dashboard(page, base, root, out);
    } catch (err) {
        console.log(`uptime kuma dashboard screenshots skipped: ${err.message}`);
    }
    await browser.close();
}

async function dashboard(page, base, root, out) {
    const style = readFileSync(join(root, 'dist/uptime-kuma/dashboard/lumen-luminare.user.css'), 'utf8');
    for (const mode of MODES) {
        await page.goto(`${base}/settings/appearance`);
        await page.waitForLoadState('networkidle');
        await page.getByText(mode === 'dark' ? 'Dark' : 'Light', { exact: true }).first().click();
        await page.goto(`${base}/dashboard`);
        await page.waitForLoadState('networkidle');
        await page.addStyleTag({ content: style });
        await page.locator('.monitor-list .item').first().click().catch(() => {});
        await page.waitForTimeout(1500);
        await page.addStyleTag({ content: style });
        await page.screenshot({ path: join(out, `uptimekuma-lumen-luminare-${mode}-dashboard.png`) });
        console.log(`uptime kuma dashboard: ${mode} done`);
    }
}

if (kind === 'forge') {
    const [app, base, root, out] = args;
    mkdirSync(resolve(out), { recursive: true });
    await forge(app, base, resolve(root), resolve(out));
} else if (kind === 'kuma') {
    const [base, root, out] = args;
    mkdirSync(resolve(out), { recursive: true });
    await kuma(base, resolve(root), resolve(out));
} else {
    console.error('usage: real-apps.mjs forge <app> <base> <root> <out> | kuma <base> <root> <out>');
    process.exitCode = 2;
}
