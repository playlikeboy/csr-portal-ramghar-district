// Capture portal screenshots for the pitch deck and the /pitch page.
// Needs a running portal with demo data. bypassCSP is set because the dev server's CSP blocks
// webpack's eval() in development, which stops client components (map, charts) from loading.
// Usage:
//   BASE=http://localhost:3200 node docs/pitch/build/capture-screens.mjs
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';

const BASE = process.env.BASE ?? 'http://localhost:3200';
const OUT = process.env.OUT ?? 'docs/pitch/build/shots';
const PASSWORD = 'Ramgarh@Demo2026';
mkdirSync(OUT, {recursive: true});

const SHOTS = [
  {name: 'home', path: '/'},
  {name: 'projects-filters', path: '/projects?sector=EDUCATION&sector=HEALTHCARE'},
  {name: 'map', path: '/map', waitFor: '.leaflet-container', scrollTo: '.leaflet-container'},
  {name: 'reports-public', path: '/reports'},
  {name: 'admin-dashboard', path: '/admin/dashboard', as: 'nodal@demo.ramgarh-csr.in'},
  {name: 'admin-analytics', path: '/admin/analytics', as: 'nodal@demo.ramgarh-csr.in'},
  {name: 'admin-analytics-charts', path: '/admin/analytics', as: 'nodal@demo.ramgarh-csr.in', waitFor: '.recharts-surface', scrollTo: '.recharts-wrapper'},
  {name: 'admin-reports', path: '/admin/reports', as: 'nodal@demo.ramgarh-csr.in'},
];

const browser = await chromium.launch();
const contexts = new Map();
async function ctxFor(email) {
  const key = email ?? 'public';
  if (contexts.has(key)) return contexts.get(key);
  const ctx = await browser.newContext({viewport: {width: 1440, height: 900}, deviceScaleFactor: 1.5, bypassCSP: true});
  // Skip the first-sign-in guided tour so it does not cover the screen.
  await ctx.addInitScript(() => {
    try {
      for (const k of Object.keys(localStorage)) if (/guide|tour/i.test(k)) localStorage.setItem(k, 'done');
    } catch {}
  });
  if (email) {
    const res = await ctx.request.post(`${BASE}/api/auth/sign-in/email`, {
      data: {email, password: PASSWORD},
      headers: {origin: BASE},
    });
    if (!res.ok()) throw new Error(`sign-in failed for ${email}: ${res.status()}`);
  }
  contexts.set(key, ctx);
  return ctx;
}

for (const s of SHOTS) {
  const ctx = await ctxFor(s.as);
  const page = await ctx.newPage();
  await page.goto(BASE + s.path, {waitUntil: 'networkidle', timeout: 120000});
  // Hide the Next.js dev indicator.
  await page.addStyleTag({content: 'nextjs-portal{display:none!important}'}).catch(() => {});
  if (s.waitFor) await page.waitForSelector(s.waitFor, {timeout: 120000}).catch(() => console.warn('not found', s.waitFor));
  await page.waitForTimeout(s.waitFor ? 5000 : 2500);
  // Close any dialog (guided tour) that opened anyway.
  for (let i = 0; i < 3; i++) {
    const dlg = page.getByRole('dialog');
    if (!(await dlg.count())) break;
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }
  if (s.scrollTo) await page.evaluate((sel) => { const el = document.querySelector(sel); if (el) { el.scrollIntoView({block: 'start'}); window.scrollBy(0, -160); let p = el.parentElement; while (p) { if (p.scrollHeight > p.clientHeight + 10 && getComputedStyle(p).overflowY !== 'visible') { p.scrollTop -= 160; break; } p = p.parentElement; } } }, s.scrollTo);
  if (s.scrollY) await page.evaluate((y) => window.scrollTo(0, y), s.scrollY);
  if (s.scrollTo || s.scrollY) await page.waitForTimeout(2500);
  await page.screenshot({path: `${OUT}/${s.name}.png`});
  console.log('captured', s.name, page.url());
  await page.close();
}
await browser.close();
