'use server';

import {updateTag} from 'next/cache';
import {z} from 'zod';
import {and, eq, gte, sql} from 'drizzle-orm';
import {getDb, withTransaction, schema} from '@/server/db';
import {runAction, UserFacingError, zRequired, zOptText, type ActionResult} from '@/server/action';
import {CSR_CACHE_TAGS} from '@/server/cache';
import {hashPassword, passwordPolicyError} from '@/server/password';
import {notifyRoles} from '@/server/notifications';
import {SECTORS} from '@/server/db/schema';
import {limitPerHour} from '@/server/ip-limit';
import {log} from '@/server/log';
import {sectorLabel} from '@/lib/format';
import {isSuggestionBlock, suggestionMessage, SUGGESTION_SUBJECT} from '@/lib/suggestion';

const CONTACT_SUBJECTS = ['GENERAL', 'PARTNERSHIP', 'DATA_CORRECTION', 'ACCESSIBILITY', 'GRIEVANCE'] as const;

const contactSchema = z.object({
  name: zRequired('Name', 120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(200),
  organization: zOptText(200),
  subject: z.enum(CONTACT_SUBJECTS, {message: 'Choose a topic'}),
  message: zRequired('Message', 4000).refine((m) => m.length >= 10, 'Please write at least 10 characters'),
  // Honeypot: real users never fill this hidden field.
  website: z.string().max(0).optional().or(z.literal('')),
});

const MAX_MESSAGES_PER_HOUR = 3;
/** Higher than the limit per person: a whole village may share one connection. */
const MAX_MESSAGES_PER_NETWORK = 20;

type ContactMessage = Pick<typeof schema.contactMessage.$inferInsert, 'name' | 'email' | 'organization' | 'subject' | 'message'>;

/** Stores a message for the District CSR Cell, within the hourly limits per network and per email. */
async function storeContactMessage(message: ContactMessage): Promise<void> {
  await limitPerHour('contact', MAX_MESSAGES_PER_NETWORK, 'Too many messages from this network in the last hour. Please try again later.');
  const db = getDb();
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const [{n}] = await db
    .select({n: sql<number>`count(*)::int`})
    .from(schema.contactMessage)
    .where(and(eq(schema.contactMessage.email, message.email), gte(schema.contactMessage.createdAt, since)));
  if (n >= MAX_MESSAGES_PER_HOUR) throw new UserFacingError('You have sent several messages in the last hour. Please wait before sending another.');
  await db.insert(schema.contactMessage).values(message);
}

/** Public contact form. */
export async function submitContact(input: unknown): Promise<ActionResult> {
  return runAction(
    contactSchema,
    input,
    async (d) => {
      await storeContactMessage({name: d.name, email: d.email, organization: d.organization ?? null, subject: d.subject, message: d.message});
      return undefined;
    },
    'Thank you. Your message has reached the District CSR Cell.',
  );
}

const suggestionSchema = z.object({
  block: z.string().refine(isSuggestionBlock, 'Choose a block'),
  sector: z.enum(SECTORS, {message: 'Choose a sector'}),
  village: zOptText(120),
  need: zRequired('Need', 2000).refine((m) => m.length >= 10, 'Please write at least 10 characters'),
  name: zRequired('Name', 120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(200),
  // Honeypot: real users never fill this hidden field.
  website: z.string().max(0).optional().or(z.literal('')),
});

/** A citizen's suggestion for their block. It arrives in the contact inbox under its own subject. */
export async function submitSuggestion(input: unknown): Promise<ActionResult> {
  return runAction(
    suggestionSchema,
    input,
    async (d) => {
      const message = suggestionMessage({block: d.block, sector: sectorLabel(d.sector), village: d.village, need: d.need});
      await storeContactMessage({name: d.name, email: d.email, organization: null, subject: SUGGESTION_SUBJECT, message});
      return undefined;
    },
    'Thank you. Your suggestion has reached the District CSR Cell.',
  );
}

const registerSchema = z
  .object({
    kind: z.enum(['CORPORATE', 'IMPLEMENTING_AGENCY']),
    organizationType: z.enum(['CORPORATE', 'PSU', 'FOUNDATION', 'NGO', 'TRUST', 'SECTION_8_COMPANY', 'OTHER']),
    legalName: zRequired('Legal name', 200),
    registrationReference: zOptText(60),
    website: zOptText(200).refine((v) => !v || /^https?:\/\/\S+\.\S+/.test(v), 'Website must start with http:// or https://'),
    sectors: z.array(z.enum(SECTORS)).max(9).default([]),
    name: zRequired('Your name', 120),
    designation: zOptText(120),
    email: z.string().trim().toLowerCase().email('Enter a valid work email').max(200),
    phone: zOptText(20).refine((v) => !v || /^[+\d][\d\s-]{6,18}$/.test(v), 'Enter a valid phone number'),
    password: z.string().min(1, 'Password is required').max(128),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, {message: 'Please accept the terms of use'}),
    website2: z.string().max(0).optional().or(z.literal('')),
  })
  .superRefine((d, ctx) => {
    const policy = passwordPolicyError(d.password);
    if (policy) ctx.addIssue({code: 'custom', path: ['password'], message: policy});
    if (d.password !== d.confirmPassword) ctx.addIssue({code: 'custom', path: ['confirmPassword'], message: 'Passwords do not match'});
    if (d.kind === 'CORPORATE' && !['CORPORATE', 'PSU', 'FOUNDATION', 'OTHER'].includes(d.organizationType))
      ctx.addIssue({code: 'custom', path: ['organizationType'], message: 'Choose a company type'});
  });

/**
 * Self-registration for CSR companies and implementing agencies.
 * Creates the organization as PENDING verification: the account can sign in and complete its profile,
 * but cannot express interest or appear publicly until the District CSR Cell verifies it.
 */
export async function registerOrganization(input: unknown): Promise<ActionResult<{email: string}>> {
  return runAction(
    registerSchema,
    input,
    async (d) => {
      const db = getDb();
      await limitPerHour('register', 5, 'Too many registrations from this network. Please try again later.');
      const [exists] = await db.select({id: schema.user.id}).from(schema.user).where(eq(schema.user.email, d.email));
      if (exists) throw new UserFacingError('An account with this email already exists. Sign in, or use “Forgot password”.');
      const passwordHash = await hashPassword(d.password);

      await withTransaction(async (tx) => {
        const [org] = await tx
          .insert(schema.organization)
          .values({
            kind: d.kind,
            organizationType: d.organizationType,
            legalName: d.legalName,
            registrationReference: d.registrationReference ?? null,
            website: d.website ?? null,
            csrContactName: d.name,
            csrContactEmail: d.email,
            csrContactPhone: d.phone ?? null,
            sectorsOfInterest: d.sectors,
            verificationStatus: 'PENDING',
          })
          .returning({id: schema.organization.id});
        const [u] = await tx
          .insert(schema.user)
          .values({
            name: d.name,
            email: d.email,
            role: d.kind === 'CORPORATE' ? 'CORPORATE_USER' : 'IMPLEMENTING_AGENCY_USER',
            designation: d.designation ?? null,
            phone: d.phone ?? null,
            organizationId: org.id,
          })
          .returning({id: schema.user.id});
        await tx.insert(schema.account).values({accountId: u.id, providerId: 'credential', userId: u.id, password: passwordHash});
        await tx.insert(schema.organizationMember).values({organizationId: org.id, userId: u.id, memberRole: 'ADMIN'});
        await tx.insert(schema.auditEvent).values({
          actorUserId: u.id,
          actorRole: d.kind === 'CORPORATE' ? 'CORPORATE_USER' : 'IMPLEMENTING_AGENCY_USER',
          action: 'organization.registered',
          targetType: 'organization',
          targetId: org.id,
          summary: `${d.legalName} registered (${d.kind === 'CORPORATE' ? 'CSR company' : 'implementing agency'}); verification pending`,
          afterData: {legalName: d.legalName, kind: d.kind, organizationType: d.organizationType},
        });
      });
      updateTag(CSR_CACHE_TAGS.partners);
      try {
        await notifyRoles(['DISTRICT_CSR_NODAL_OFFICER'], {
          event: 'ORG_VERIFIED',
          title: 'New organization awaiting verification',
          body: `${d.legalName} registered as ${d.kind === 'CORPORATE' ? 'a CSR company' : 'an implementing agency'}.`,
          href: '/admin/organizations?status=PENDING',
        });
      } catch (err) {
        log.warn('register.notify_failed', {error: err instanceof Error ? err.message : String(err)});
      }
      return {email: d.email};
    },
    'Registration received. You can sign in now; the District CSR Cell will verify your organization.',
  );
}
