/**
 * Integration tests against a running server (dev or deployed).
 *   INTEGRATION_BASE_URL=http://localhost:3100 npx vitest run -c vitest.integration.config.mts
 * Uses the demo accounts from scripts/seed.ts. Read-only: creates no records.
 */
import {describe, expect, it, beforeAll} from 'vitest';

const BASE = process.env.INTEGRATION_BASE_URL ?? 'http://localhost:3100';
const PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'Ramgarh@Demo2026';

const ACCOUNTS = {
  nodal: 'nodal@demo.ramgarh-csr.in',
  authority: 'authority@demo.ramgarh-csr.in',
  admin: 'admin@demo.ramgarh-csr.in',
  auditor: 'auditor@demo.ramgarh-csr.in',
  submitter: 'education@demo.ramgarh-csr.in',
  reviewer: 'education.review@demo.ramgarh-csr.in',
  corporate: 'csr@damodar.demo',
  agency: 'programs@sahyog.demo',
} as const;
type Who = keyof typeof ACCOUNTS;

const cookies: Partial<Record<Who, string>> = {};

async function signIn(who: Who): Promise<string> {
  const res = await fetch(`${BASE}/api/auth/sign-in/email`, {
    method: 'POST',
    headers: {'content-type': 'application/json', origin: BASE},
    body: JSON.stringify({email: ACCOUNTS[who], password: PASSWORD}),
  });
  expect(res.status, `sign-in ${who}`).toBe(200);
  const set = res.headers.getSetCookie();
  return set.map((c) => c.split(';')[0]).join('; ');
}

async function get(path: string, who?: Who) {
  return fetch(`${BASE}${path}`, {redirect: 'manual', headers: who ? {cookie: cookies[who]!} : {}});
}

const location = (r: Response) => r.headers.get('location') ?? '';

describe('authentication', () => {
  beforeAll(async () => {
    for (const who of Object.keys(ACCOUNTS) as Who[]) cookies[who] = await signIn(who);
  });

  it('rejects a wrong password', async () => {
    const res = await fetch(`${BASE}/api/auth/sign-in/email`, {
      method: 'POST',
      headers: {'content-type': 'application/json', origin: BASE},
      body: JSON.stringify({email: ACCOUNTS.nodal, password: 'not-the-password-1'}),
    });
    expect([401, 403, 429]).toContain(res.status);
  });

  it('blocks open self sign-up', async () => {
    const res = await fetch(`${BASE}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {'content-type': 'application/json', origin: BASE},
      body: JSON.stringify({email: `x${Date.now()}@example.com`, password: 'Abcdefgh1234', name: 'X'}),
    });
    expect(res.status).toBeGreaterThanOrEqual(400);
  });

  it('sends each role to its own workspace', async () => {
    const expected: Record<Who, string> = {
      nodal: '/admin/dashboard',
      authority: '/dc',
      admin: '/admin/dashboard',
      auditor: '/dc',
      submitter: '/department/dashboard',
      reviewer: '/department/dashboard',
      corporate: '/corporate/dashboard',
      agency: '/agency/dashboard',
    };
    for (const who of Object.keys(expected) as Who[]) {
      const r = await get('/workspace', who);
      expect(r.status, who).toBe(307);
      expect(location(r), who).toContain(expected[who]);
    }
  });

  it('redirects anonymous users to sign-in', async () => {
    const r = await get('/admin/dashboard');
    expect([302, 303, 307, 308]).toContain(r.status);
    expect(location(r)).toContain('/login');
  });
});

describe('workspace isolation (server-side)', () => {
  beforeAll(async () => {
    for (const who of ['corporate', 'agency', 'submitter', 'nodal'] as Who[]) cookies[who] ??= await signIn(who);
  });

  const denied = (r: Response) => [302, 303, 307, 308].includes(r.status) && /access-denied|login/.test(location(r));

  it('corporate user cannot open the admin workspace', async () => {
    expect(denied(await get('/admin/dashboard', 'corporate'))).toBe(true);
  });
  it('agency user cannot open the department workspace', async () => {
    expect(denied(await get('/department/dashboard', 'agency'))).toBe(true);
  });
  it('department user cannot open the corporate workspace', async () => {
    expect(denied(await get('/corporate/dashboard', 'submitter'))).toBe(true);
  });
  it('nodal officer can open the admin workspace', async () => {
    expect((await get('/admin/dashboard', 'nodal')).status).toBe(200);
  });
});

describe('documents API', () => {
  it('returns 404 for unknown or unauthorized documents', async () => {
    const r = await get(`/api/documents/${crypto.randomUUID()}`);
    expect(r.status).toBe(404);
  });
  it('requires sign-in to upload', async () => {
    const fd = new FormData();
    fd.set('documentType', 'OTHER');
    fd.set('file', new Blob([new Uint8Array([0x25, 0x50, 0x44, 0x46])], {type: 'application/pdf'}), 'x.pdf');
    const r = await fetch(`${BASE}/api/documents`, {method: 'POST', body: fd, headers: {origin: BASE}});
    expect(r.status).toBe(401);
  });
  it('gives the bank ledger file only to people who may see the fund', async () => {
    const path = '/api/reports/funds?part=ledger&format=csv';
    expect((await get(path)).status).toBe(401);
    expect((await get(path, 'corporate')).status).toBe(403);
    const file = await get(path, 'nodal');
    expect(file.status).toBe(200);
    expect(await file.text()).toContain('Money in (INR),Money out (INR),Balance (INR)');
  });
});

describe('public pages', () => {
  for (const path of ['/', '/projects', '/login']) {
    it(`${path} is reachable`, async () => {
      const r = await get(path);
      expect(r.status).toBe(200);
    });
  }
});

describe('public pages with live content', () => {
  it('shows government schemes on /schemes, not projects', async () => {
    const html = await (await get('/schemes')).text();
    expect(html).toContain('Government schemes');
    expect(html).toContain('Who can apply');
    expect(html).not.toContain('RGH-CSR-');
  });

  it('shows real project figures on /reports', async () => {
    const {projects} = (await (await get('/api/open-data/projects')).json()) as {projects: Array<{url: string}>};
    const html = await (await get('/reports')).text();
    const slugs = projects.map((p) => new URL(p.url).pathname);
    expect(slugs.some((path) => html.includes(`href="${path}"`))).toBe(true);
  });
});
