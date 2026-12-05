// Render the concept note HTML to an A4 PDF (max 2 pages) and copy it next to the pitch assets.
// Usage (from repo root): node docs/pitch/build/build-concept-pdf.mjs
import {chromium} from 'playwright';
import {copyFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const html = path.join(here, 'concept-note.html');
const outPublic = path.resolve(here, '../../../public/pitch/ramgarh-csr-connect-concept-note.pdf');
const outDocs = path.resolve(here, '../ramgarh-csr-connect-concept-note.pdf');
mkdirSync(path.dirname(outPublic), {recursive: true});

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(html).href, {waitUntil: 'networkidle'});
await page.evaluate(() => document.fonts.ready);
// Fail loudly if any page's content overflows its A4 box.
const overflow = await page.$$eval('.page', (els) => els.map((e) => e.scrollHeight - e.clientHeight));
if (overflow.some((o) => o > 0)) console.warn('WARNING: page content overflows by px:', overflow);
if (process.env.PNG) await page.setViewportSize({width: 794, height: 1123});
await page.pdf({path: outPublic, format: 'A4', printBackground: true, preferCSSPageSize: true, margin: {top: 0, right: 0, bottom: 0, left: 0}});
await browser.close();
copyFileSync(outPublic, outDocs);
console.log('wrote', outPublic, 'and', outDocs, 'overflow px per page:', overflow);
