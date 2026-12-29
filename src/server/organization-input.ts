import {z} from 'zod';
import {ORG_TYPES_BY_KIND} from '@/lib/org-types';
import {zOptText, zRequired, zUuid} from './action';
import {orgKindEnum, orgTypeEnum, SECTORS} from './db/schema';

const optUrl = z
  .union([z.literal(''), z.null(), z.undefined(), z.url({protocol: /^https?$/, error: 'Enter a full address, e.g. https://example.org'}).max(300)])
  .transform((v) => (v ? v : null));
const optEmail = z
  .union([z.literal(''), z.null(), z.undefined(), z.string().trim().email('Enter a valid email').max(200)])
  .transform((v) => (v ? v : null));
const optYear = z
  .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().int().min(1850).max(new Date().getFullYear())])
  .transform((v) => (v === '' || v === null || v === undefined ? null : v));
const optCode = (max: number) => zOptText(max).transform((v) => v?.toUpperCase() ?? null);

/** What an organisation says about itself. The partner's own profile page and the district's form share it. */
export const OrganizationProfileSchema = z.object({
  legalName: zRequired('Legal name', 300),
  displayName: zOptText(200),
  cin: optCode(30),
  crn: zOptText(30),
  registrationReference: zOptText(200),
  pan: optCode(12),
  registeredAddress: zOptText(1000),
  website: optUrl,
  csrContactName: zOptText(200),
  csrContactEmail: optEmail,
  csrContactPhone: zOptText(30),
  sectorsOfInterest: z.array(z.enum(SECTORS)).max(9),
  blockPreferences: z.array(z.string().max(60)).max(10),
  annualCsrProgramme: zOptText(3000),
  experienceSummary: zOptText(3000),
  pastProjects: zOptText(5000),
  yearEstablished: optYear,
});

/** The district's own form: the profile, the type, and for a new record whether it has been checked. */
export const OrganizationRecordSchema = OrganizationProfileSchema.extend({
  id: zUuid.nullable(),
  kind: z.enum(orgKindEnum.enumValues),
  organizationType: z.enum(orgTypeEnum.enumValues),
  /** When the edited record was last saved, so an older copy cannot overwrite a newer one. */
  loadedAt: z.string().max(40).nullable(),
  isVerified: z.boolean(),
}).refine((d) => (ORG_TYPES_BY_KIND[d.kind] as readonly string[]).includes(d.organizationType), {path: ['organizationType'], message: 'Choose a type from the list'});

export type OrganizationRecord = z.output<typeof OrganizationRecordSchema>;
