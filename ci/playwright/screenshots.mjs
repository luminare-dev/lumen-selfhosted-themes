// Renders the HTML previews (scripts/preview.mjs) to PNG with Chromium. CI only.
//   node screenshots.mjs <previews dir> <out dir>
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const [src, out] = process.argv.slice(2).map((p) => resolve(p));
mkdirSync(out, { recursive: true });
const pages = JSON.parse(readFileSync(join(src, 'pages.json'), 'utf8'));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 720 }, deviceScaleFactor: 1 });
for (const name of pages) {
    await page.goto(pathToFileURL(join(src, name)).href);
    await page.screenshot({ path: join(out, name.replace(/\.html$/, '.png')) });
    console.log(name);
}
await browser.close();
