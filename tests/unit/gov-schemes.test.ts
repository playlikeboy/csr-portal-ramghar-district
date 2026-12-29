import {describe, expect, it} from 'vitest';
import {DEFAULT_GOV_SCHEMES, isOfficialLink, moveScheme, parseGovSchemes} from '@/lib/gov-schemes';

describe('government schemes', () => {
  it('starts with a complete list in both languages', () => {
    const list = parseGovSchemes(undefined);
    expect(list).toHaveLength(DEFAULT_GOV_SCHEMES.length);
    expect(new Set(list.map((s) => s.id)).size).toBe(list.length);
    for (const s of list) {
      expect(s.nameEn && s.nameHi && s.benefitEn && s.benefitHi && s.whoEn && s.whoHi, s.id).toBeTruthy();
      expect(Boolean(s.applyEn), s.id).toBe(Boolean(s.applyHi));
      expect(isOfficialLink(s.link), s.link).toBe(true);
      expect(new URL(s.link).hostname, s.id).toMatch(/\.gov\.in$/);
    }
  });

  it('keeps a saved empty list empty', () => {
    expect(parseGovSchemes([])).toEqual([]);
  });

  it('drops broken rows, unknown types and unsafe links', () => {
    const list = parseGovSchemes([null, 'x', {id: 'a'}, {id: 'b', nameEn: ' Scheme B ', level: 'MARS', category: 'NOPE', link: 'javascript:alert(1)'}]);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({id: 'b', nameEn: 'Scheme B', level: 'STATE', category: 'OTHER', link: '', isPublished: true});
  });

  it('accepts only full https addresses', () => {
    expect(isOfficialLink('https://pmkisan.gov.in/')).toBe(true);
    for (const bad of ['', '/schemes', 'http://pmkisan.gov.in', 'https://', 'https://localhost', 'javascript:alert(1)', 'https:// bad.in']) expect(isOfficialLink(bad), bad).toBe(false);
  });

  it('moves one scheme by one place and stops at the ends', () => {
    const list = DEFAULT_GOV_SCHEMES.slice(0, 3);
    const [a, b, c] = list.map((s) => s.id);
    const ids = (id: string, step: -1 | 1) => moveScheme(list, id, step).map((s) => s.id);
    expect(ids(b, -1)).toEqual([b, a, c]);
    expect(ids(b, 1)).toEqual([a, c, b]);
    expect(ids(a, -1)).toEqual([a, b, c]);
    expect(ids(c, 1)).toEqual([a, b, c]);
    expect(ids('missing', 1)).toEqual([a, b, c]);
  });
});
