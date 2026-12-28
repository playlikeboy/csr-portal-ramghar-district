import {afterEach, describe, expect, it, vi} from 'vitest';
import {
  breadcrumbJsonLd,
  buildPageMetadata,
  clip,
  languageAlternates,
  localizedPath,
  organizationJsonLd,
  projectListJsonLd,
  projectPageJsonLd,
  serializeJsonLd,
  siteUrl,
  websiteJsonLd,
} from '@/lib/seo';
import {en} from '@/lib/i18n/en';
import {hi} from '@/lib/i18n/hi';

vi.mock('@/server/services/seo', () => ({
  getPublicProjectIndex: async () => [{slug: 'school-toilets-gola', title: 'School toilets, Gola', updatedAt: new Date('2026-11-30T10:00:00Z')}],
}));

const ENV = {...process.env};
afterEach(() => {
  process.env = {...ENV};
});

/** Round-trips through the exact string placed in the <script type="application/ld+json"> tag. */
const roundTrip = (data: Parameters<typeof serializeJsonLd>[0]) => JSON.parse(serializeJsonLd(data));

describe('site URL and language URLs', () => {
  it('uses APP_URL origin, then falls back to the workers.dev URL', () => {
    process.env.APP_URL = 'https://example.org/some/path';
    expect(siteUrl()).toBe('https://example.org');
    delete process.env.APP_URL;
    delete process.env.BETTER_AUTH_URL;
    expect(siteUrl()).toBe('https://ramgarh-csr-connect.campusloop.workers.dev');
  });

  it('builds ?lang=hi alternates; English is the plain URL and x-default', () => {
    expect(localizedPath('/projects', 'hi')).toBe('/projects?lang=hi');
    expect(localizedPath('/projects?x=1', 'hi')).toBe('/projects?x=1&lang=hi');
    expect(languageAlternates('/map')).toEqual({'en-IN': '/map', 'hi-IN': '/map?lang=hi', 'x-default': '/map'});
  });
});

describe('page metadata', () => {
  it('public pages are indexable with canonical, hreflang, OG and Twitter card', () => {
    const m = buildPageMetadata({path: '/about', title: 'About', description: 'd', locale: 'en'});
    expect(m.robots).toMatchObject({index: true, follow: true});
    expect(m.alternates?.canonical).toBe('/about');
    expect(m.alternates?.languages).toMatchObject({'hi-IN': '/about?lang=hi'});
    expect(m.openGraph).toMatchObject({locale: 'en_IN', images: [expect.objectContaining({width: 1200, height: 630})]});
    expect(m.twitter).toMatchObject({card: 'summary_large_image'});
  });

  it('a ?lang=hi request keeps ?lang=hi in its canonical URL', () => {
    const m = buildPageMetadata({path: '/about', title: 'About', description: 'd', locale: 'hi', isLangFromQuery: true});
    expect(m.alternates?.canonical).toBe('/about?lang=hi');
    expect(m.openGraph).toMatchObject({locale: 'hi_IN'});
  });

  it('SEO_INDEXING=false turns indexing off everywhere', async () => {
    process.env.SEO_INDEXING = 'false';
    expect(buildPageMetadata({path: '/', title: 't', description: 'd', locale: 'en'}).robots).toEqual({index: false, follow: false});
    const robots = (await import('@/app/robots')).default();
    expect(robots.rules).toEqual([{userAgent: '*', disallow: '/'}]);
    const sitemap = await (await import('@/app/sitemap')).default();
    expect(sitemap).toEqual([]);
  });

  it('clips long descriptions on a word boundary', () => {
    const out = clip('word '.repeat(80), 60);
    expect(out.length).toBeLessThanOrEqual(60);
    expect(out.endsWith('…')).toBe(true);
  });
});

describe('robots.txt and sitemap', () => {
  it('allows public pages and blocks API, workspaces, auth and the hidden handover path for every crawler group', async () => {
    const robots = (await import('@/app/robots')).default();
    const rules = Array.isArray(robots.rules) ? robots.rules : [robots.rules];
    const agents = rules.flatMap((r) => (Array.isArray(r.userAgent) ? r.userAgent : [r.userAgent]));
    for (const bot of ['*', 'Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Applebot', 'GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot']) {
      expect(agents).toContain(bot);
    }
    for (const r of rules) {
      expect(r.allow).toBe('/');
      expect(r.disallow).toEqual(expect.arrayContaining(['/api/', '/admin', '/department', '/corporate', '/agency', '/account', '/notifications', '/workspace', '/login', '/register', '/refdjksvbhdvhvdbbfdvsb']));
    }
    expect(robots.sitemap).toMatch(/\/sitemap\.xml$/);
  });

  it('lists public pages and project pages, never private ones', async () => {
    const entries = await (await import('@/app/sitemap')).default();
    const urls = entries.map((e) => new URL(e.url).pathname);
    expect(urls).toEqual(expect.arrayContaining(['/', '/schemes', '/projects', '/map', '/impact', '/about', '/projects/school-toilets-gola']));
    expect(urls.some((u) => /^\/(pitch|refdjksvbhdvhvdbbfdvsb|login|register|admin|api|corporate|agency|department|account)/.test(u))).toBe(false);
    const project = entries.find((e) => e.url.endsWith('/projects/school-toilets-gola'));
    expect(project?.lastModified).toEqual(new Date('2026-11-30T10:00:00Z'));
    expect(project?.alternates?.languages?.['hi-IN']).toMatch(/\?lang=hi$/);
  });
});

describe('JSON-LD', () => {
  it('cannot break out of the script tag', () => {
    const s = serializeJsonLd({name: '</script><script>alert(1)</script>'});
    expect(s).not.toContain('</script');
    expect(JSON.parse(s).name).toBe('</script><script>alert(1)</script>');
  });

  it('WebSite has a SearchAction pointing to /projects?q=', () => {
    const ws = roundTrip(websiteJsonLd('desc'));
    expect(ws['@context']).toBe('https://schema.org');
    expect(ws['@type']).toBe('WebSite');
    expect(ws.potentialAction['@type']).toBe('SearchAction');
    expect(ws.potentialAction.target.urlTemplate).toMatch(/\/projects\?q=\{search_term_string\}$/);
    expect(ws.potentialAction['query-input']).toBe('required name=search_term_string');
  });

  it('Organization identifies Ramgarh CSR Connect cleanly with no invented contact details', () => {
    const org = roundTrip(organizationJsonLd(en.seo.definition));
    expect(org['@type']).toBe('GovernmentOrganization');
    expect(org.name).toBe('Ramgarh CSR Connect');
    expect(org.description).toMatch(/Ramgarh, Jharkhand/);
    expect(org.description).toMatch(/CSR/);
    expect(org.logo).toMatch(/^https?:\/\/.+\.png$/);
    expect(org).not.toHaveProperty('address');
    expect(org).not.toHaveProperty('telephone');
    expect(org).not.toHaveProperty('email');
  });

  it('BreadcrumbList has positions and URLs for all but the current page', () => {
    const bc = roundTrip(breadcrumbJsonLd([{name: 'Home', path: '/'}, {name: 'Projects', path: '/projects'}, {name: 'A project'}]));
    expect(bc['@type']).toBe('BreadcrumbList');
    expect(bc.itemListElement.map((i: {position: number}) => i.position)).toEqual([1, 2, 3]);
    expect(bc.itemListElement[1].item).toMatch(/\/projects$/);
    expect(bc.itemListElement[2]).not.toHaveProperty('item');
  });

  it('ItemList and project WebPage use only real schema.org types', () => {
    const list = roundTrip(projectListJsonLd('CSR projects', [{slug: 'a', title: 'A'}]));
    expect(list['@type']).toBe('ItemList');
    expect(list.itemListElement[0]).toMatchObject({'@type': 'ListItem', position: 1, name: 'A'});

    const page = roundTrip(
      projectPageJsonLd({slug: 'a', title: 'A', description: 'd', inLanguage: 'en-IN', sector: 'Education', blockName: 'Gola', village: 'Barlanga', lat: '23.5', lng: '85.6', dateModified: new Date('2026-12-01T00:00:00Z')}),
    );
    expect(page['@type']).toBe('WebPage');
    expect(page.contentLocation['@type']).toBe('Place');
    expect(page.contentLocation.name).toBe('Barlanga, Gola block, Ramgarh district, Jharkhand');
    expect(page.contentLocation.geo).toEqual({'@type': 'GeoCoordinates', latitude: 23.5, longitude: 85.6});
    expect(page.dateModified).toBe('2026-12-01T00:00:00.000Z');

    const approx = roundTrip(projectPageJsonLd({slug: 'b', title: 'B', description: 'd', inLanguage: 'hi-IN', sector: 'Health', blockName: 'Mandu', lat: null, lng: null}));
    expect(approx.contentLocation).not.toHaveProperty('geo');

    const allowed = new Set(['WebSite', 'Organization', 'GovernmentOrganization', 'BreadcrumbList', 'ListItem', 'ItemList', 'WebPage', 'Place', 'PostalAddress', 'AdministrativeArea', 'GeoCoordinates', 'Thing', 'SearchAction', 'EntryPoint']);
    const types: string[] = [];
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') {
        for (const [k, x] of Object.entries(v)) {
          if (k === '@type') types.push(String(x));
          walk(x);
        }
      }
    };
    walk([list, page, roundTrip(websiteJsonLd('d')), roundTrip(organizationJsonLd('d'))]);
    expect(types.filter((t) => !allowed.has(t))).toEqual([]);
  });
});

describe('dictionaries', () => {
  it('SEO and install-app text exists in English and Hindi with the same keys', () => {
    const keys = (o: object): string[] =>
      Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v).map((s) => `${k}.${s}`) : [k]));
    expect(keys(hi.seo)).toEqual(keys(en.seo));
    expect(keys(hi.pwa)).toEqual(keys(en.pwa));
    expect(hi.seo.qa.length).toBe(en.seo.qa.length);
  });

  it('the quotable definition is 40–60 words', () => {
    const words = en.seo.definition.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(40);
    expect(words).toBeLessThanOrEqual(60);
  });
});
