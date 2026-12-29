/** Public forms against a real, local database. Removes what it creates. */
import './only-local';
import {afterAll, beforeEach, describe, expect, it, vi} from 'vitest';
import {inArray, like} from 'drizzle-orm';
import {getDb, schema} from '@/server/db';

const visitor = vi.hoisted(() => ({ip: ''}));
vi.mock('next/headers', () => ({headers: async () => new Headers(visitor.ip ? {'cf-connecting-ip': visitor.ip} : {})}));

import {submitContact, submitSuggestion} from '@/server/actions/public';

const TAG = `forms-${Date.now()}`;
const ips: string[] = [];
const mail = (n: number | string) => `${TAG}-${n}@example.test`;
const suggestion = (email: string) => ({block: 'Gola', sector: 'HEALTHCARE', village: 'Barlanga', need: 'A clinic with a nurse', name: TAG, email, website: ''});
const stored = () => getDb().select().from(schema.contactMessage).where(like(schema.contactMessage.email, `${TAG}%`));

beforeEach(() => {
  visitor.ip = `${TAG}-${ips.length}`;
  ips.push(visitor.ip);
});

afterAll(async () => {
  await getDb().delete(schema.contactMessage).where(like(schema.contactMessage.email, `${TAG}%`));
  await getDb().delete(schema.rateLimit).where(inArray(schema.rateLimit.key, ips.map((ip) => `contact:${ip}`)));
});

describe('citizen suggestion', () => {
  it('reaches the inbox with its place and sector', async () => {
    expect(await submitSuggestion(suggestion(mail('one')))).toMatchObject({ok: true});
    const [row] = await stored();
    expect(row).toMatchObject({subject: 'SUGGESTION', status: 'NEW', message: 'Place: Barlanga, Gola block\nSector: Healthcare\n\nA clinic with a nurse'});
  });

  it('refuses an unknown block, a short need and a filled trap field', async () => {
    const bad = await submitSuggestion({...suggestion(mail('bad')), block: 'Ranchi', need: 'short'});
    expect(bad).toMatchObject({ok: false, fieldErrors: {block: expect.any(String), need: expect.any(String)}});
    expect(await submitSuggestion({...suggestion(mail('bad')), website: 'http://spam'})).toMatchObject({ok: false});
  });

  it('allows three messages an hour per email, across both forms', async () => {
    const email = mail('same');
    for (let i = 0; i < 2; i++) expect(await submitSuggestion(suggestion(email))).toMatchObject({ok: true});
    expect(await submitContact({name: TAG, email, organization: '', subject: 'GENERAL', message: 'A question for you', website: ''})).toMatchObject({ok: true});
    expect(await submitSuggestion(suggestion(email))).toMatchObject({ok: false, error: expect.stringContaining('several messages')});
  });

  it('stops one network that changes its email each time, even when it sends all at once', async () => {
    const results = await Promise.all(Array.from({length: 26}, (_, i) => submitSuggestion(suggestion(mail(`flood-${i}`)))));
    expect(results.filter((r) => r.ok)).toHaveLength(20);
    const refused = results.find((r) => !r.ok);
    expect(refused).toMatchObject({error: expect.stringContaining('this network')});
  });

  it('starts a new count after an hour', async () => {
    await getDb().insert(schema.rateLimit).values({key: `contact:${visitor.ip}`, count: 99, lastRequest: Date.now() - 61 * 60 * 1000});
    expect(await submitSuggestion(suggestion(mail('later')))).toMatchObject({ok: true});
  });
});
