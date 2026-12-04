'use server';

import {revalidatePath} from 'next/cache';
import {and, eq} from 'drizzle-orm';
import {z} from 'zod';
import {requireActor, assertOwnOrganization} from '../authz';
import {getDb, schema, withTransaction} from '../db';
import {audit} from '../audit';
import {notifyRoles} from '../notifications';
import {runAction, zOptText, zRequired, zUuid, UserFacingError} from '../action';
import {getOwnOrganization} from '../services/partner';

const optUrl = z
  .union([z.literal(''), z.null(), z.undefined(), z.string().trim().url('Enter a full URL, e.g. https://example.org').max(300)])
  .transform((v) => (v ? v : null));
const optEmail = z
  .union([z.literal(''), z.null(), z.undefined(), z.string().trim().email('Enter a valid email').max(200)])
  .transform((v) => (v ? v : null));
const optYear = z
  .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().int().min(1850).max(new Date().getFullYear())])
  .transform((v) => (v === '' || v === null || v === undefined ? null : v));

const ProfileSchema = z.object({
  legalName: zRequired('Legal name', 300),
  displayName: zOptText(200),
  cin: zOptText(30),
  crn: zOptText(30),
  registrationReference: zOptText(200),
  pan: zOptText(12),
  registeredAddress: zOptText(1000),
  website: optUrl,
  csrContactName: zOptText(200),
  csrContactEmail: optEmail,
  csrContactPhone: zOptText(30),
  sectorsOfInterest: z.array(z.enum(schema.SECTORS)).max(9),
  blockPreferences: z.array(z.string().max(60)).max(10),
  annualCsrProgramme: zOptText(3000),
  experienceSummary: zOptText(3000),
  pastProjects: zOptText(5000),
  yearEstablished: optYear,
});

/** Fields that identify the legal entity. Changing any of them on a VERIFIED org re-opens verification. */
const LEGAL_FIELDS = ['legalName', 'cin', 'crn', 'registrationReference', 'pan'] as const;

export async function updateOrganizationProfileAction(input: unknown) {
  return runAction(ProfileSchema, input, async (d) => {
    const actor = await requireActor('org.manage_own');
    const org = await getOwnOrganization(actor);
    assertOwnOrganization(actor, org.id);
    const blocks = await getDb().select({name: schema.administrativeUnit.name}).from(schema.administrativeUnit).where(eq(schema.administrativeUnit.unitType, 'BLOCK'));
    const blockNames = new Set(blocks.map((b) => b.name));
    if (d.blockPreferences.some((b) => !blockNames.has(b))) throw new UserFacingError('Choose blocks from the list.');

    const legalChanged = LEGAL_FIELDS.some((k) => (org[k] ?? null) !== (d[k] ?? null));
    const resetVerification = legalChanged && (org.verificationStatus === 'VERIFIED' || org.verificationStatus === 'IN_REVIEW');
    const patch: Partial<typeof schema.organization.$inferInsert> = {
      ...d,
      pan: d.pan ? d.pan.toUpperCase() : null,
      cin: d.cin ? d.cin.toUpperCase() : null,
    };
    if (resetVerification) {
      patch.verificationStatus = 'PENDING';
      patch.verifiedAt = null;
      patch.verifiedBy = null;
      patch.verificationNotes = 'Legal identifiers changed by the organization; re-verification required.';
    }
    await withTransaction(async (tx) => {
      await tx.update(schema.organization).set(patch).where(eq(schema.organization.id, org.id));
      await audit(
        actor,
        {
          action: resetVerification ? 'org.profile_update_reverify' : 'org.profile_update',
          targetType: 'organization',
          targetId: org.id,
          summary: resetVerification ? 'Legal identifiers changed — verification reset to pending' : 'Organization profile updated',
          before: Object.fromEntries(LEGAL_FIELDS.map((k) => [k, org[k]])),
          after: Object.fromEntries(LEGAL_FIELDS.map((k) => [k, d[k]])),
        },
        tx,
      );
    });
    if (resetVerification) {
      await notifyRoles(['DISTRICT_CSR_NODAL_OFFICER'], {
        event: 'ORG_VERIFIED',
        title: `Re-verification needed: ${d.displayName ?? d.legalName}`,
        body: 'The organization changed its legal identifiers.',
        href: org.kind === 'CORPORATE' ? '/admin/corporates' : '/admin/implementing-agencies',
      });
    }
    revalidatePath('/corporate', 'layout');
    revalidatePath('/agency', 'layout');
    return {resetVerification};
  });
}

/** Mark/unmark a member as an authorized contact for CSR correspondence. Only org ADMIN members may change this. */
export async function setAuthorizedContactAction(input: unknown) {
  return runAction(
    z.object({memberId: zUuid, isAuthorizedContact: z.boolean()}),
    input,
    async (d) => {
      const actor = await requireActor('org.manage_own');
      const org = await getOwnOrganization(actor);
      const db = getDb();
      const [me] = await db
        .select({memberRole: schema.organizationMember.memberRole})
        .from(schema.organizationMember)
        .where(and(eq(schema.organizationMember.organizationId, org.id), eq(schema.organizationMember.userId, actor.id)));
      if (me?.memberRole !== 'ADMIN') throw new UserFacingError('Only your organization’s administrator can change authorized contacts.');
      const [m] = await db.select().from(schema.organizationMember).where(eq(schema.organizationMember.id, d.memberId));
      if (!m) throw new UserFacingError('Member not found.');
      assertOwnOrganization(actor, m.organizationId);
      if (!d.isAuthorizedContact) {
        const contacts = await db
          .select({id: schema.organizationMember.id})
          .from(schema.organizationMember)
          .where(and(eq(schema.organizationMember.organizationId, org.id), eq(schema.organizationMember.isAuthorizedContact, true)));
        if (contacts.length <= 1) throw new UserFacingError('Keep at least one authorized contact.');
      }
      await db.update(schema.organizationMember).set({isAuthorizedContact: d.isAuthorizedContact}).where(eq(schema.organizationMember.id, m.id));
      await audit(actor, {action: 'org.member_contact', targetType: 'organization', targetId: org.id, summary: `${m.userId} authorized contact = ${d.isAuthorizedContact}`});
      revalidatePath('/corporate/settings');
      revalidatePath('/agency/profile');
      return undefined;
    },
    'Authorized contact updated.',
  );
}
