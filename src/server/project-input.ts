import 'server-only';
import {z} from 'zod';
import {zOptDate, zOptText, zRequired, zUuid} from './action';
import {READINESS, SECTORS} from './db/schema';

const optNum = (max: number) =>
  z
    .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(0).max(max)])
    .transform((v) => (v === '' || v === null || v === undefined ? null : Number(v)));

/** All proposal fields. departmentId is never accepted from input — it comes from the signed-in user. */
export const ProposalSchema = z.object({
  id: z.string().uuid().optional().nullable(),
  departmentId: z.string().uuid().optional().nullable(),
  title: zRequired('Project title', 200).refine((v) => v.length >= 8, 'Use a descriptive title (at least 8 characters)'),
  sector: z.enum(SECTORS, {message: 'Choose a sector'}),
  subsector: zOptText(120),
  readinessStatus: z.enum(READINESS).default('CONCEPT'),
  needStatement: zRequired('Need statement', 5000),
  objectives: zOptText(5000),
  proposedIntervention: zOptText(5000),
  description: zOptText(8000),
  blockId: z.string().uuid({message: 'Choose a block'}),
  panchayat: zOptText(120),
  village: zOptText(120),
  locationDescription: zOptText(500),
  latitude: optNum(90).refine((v) => v === null || (v >= 23 && v <= 24.2), 'Latitude must be within Ramgarh district (≈23.3–24.0)'),
  longitude: optNum(180).refine((v) => v === null || (v >= 85 && v <= 86.2), 'Longitude must be within Ramgarh district (≈85.1–86.0)'),
  isLocationSensitive: z.coerce.boolean().default(false),
  targetBeneficiaries: optNum(10_000_000),
  beneficiaryDefinition: zOptText(1000),
  beneficiaryMethodology: zOptText(2000),
  estimatedBudget: z.coerce.number({message: 'Enter the estimated cost'}).min(1000, 'Estimated cost must be at least ₹1,000').max(1e11),
  estimateDate: zOptDate,
  durationMonths: optNum(120),
  startDate: zOptDate,
  expectedCompletionDate: zOptDate,
  expectedOutputs: zOptText(4000),
  expectedOutcomes: zOptText(4000),
  environmentalConsiderations: zOptText(4000),
  operationMaintenancePlan: zOptText(4000),
  schemeConvergence: zOptText(4000),
  coverImageUrl: zOptText(500).refine(
    (v) => v === null || v.startsWith('/') || v.startsWith('https://'),
    'Cover image URL must start with / or https://',
  ),
});
export type ProposalInput = z.input<typeof ProposalSchema>;

/**
 * A district officer correcting a project at any stage. Adds the approval fields that proposals never carry,
 * and accepts the shorter titles and small amounts found in older records.
 */
export const ProjectRecordSchema = ProposalSchema.extend({
  id: zUuid,
  departmentId: z.string().uuid({message: 'Choose a department'}),
  title: zRequired('Project title', 240),
  estimatedBudget: z.coerce.number({message: 'Enter the estimated cost'}).positive('Enter the estimated cost').max(1e11),
  approvedBudget: optNum(1e11),
  approvalReference: zOptText(200),
  sanctionLetterDate: zOptDate,
  /** When the form was loaded. A newer save by someone else must not be overwritten. */
  loadedAt: z.iso.datetime(),
  financialYear: zOptText(16).refine((v) => v === null || /^\d{4}-\d{2}$/.test(v), 'Write the year as 2026-27'),
}).refine((v) => !v.startDate || !v.expectedCompletionDate || v.expectedCompletionDate >= v.startDate, {
  path: ['expectedCompletionDate'],
  message: 'Completion cannot be before the start date',
});
export type ProjectRecordInput = z.input<typeof ProjectRecordSchema>;
export type ProjectRecord = z.output<typeof ProjectRecordSchema>;

const zAmount = z
  .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(0, 'Amount cannot be negative').max(1e11)])
  .transform((v) => (v === '' || v === null || v === undefined ? null : Number(v)));

/** One money report of a project. Amounts are cumulative up to the period end. */
export const FinanceRecordSchema = z
  .object({
    id: zUuid.optional().nullable(),
    projectId: zUuid,
    organizationId: z
      .string()
      .uuid()
      .optional()
      .nullable()
      .or(z.literal('').transform(() => null)),
    periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose the start date'),
    periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose the end date'),
    csrCommitment: zAmount,
    fundsReleased: zAmount,
    expenditureReported: zAmount,
    expenditureVerified: zAmount,
    otherSchemeFunding: zAmount,
    otherSchemeName: zOptText(200),
  })
  .refine((v) => v.periodEnd >= v.periodStart, {path: ['periodEnd'], message: 'The end date must be on or after the start date'})
  .refine((v) => [v.csrCommitment, v.fundsReleased, v.expenditureReported, v.expenditureVerified, v.otherSchemeFunding].some((a) => a !== null), {
    path: ['csrCommitment'],
    message: 'Enter at least one amount',
  })
  .refine((v) => v.expenditureVerified === null || (v.expenditureReported !== null && v.expenditureVerified <= v.expenditureReported), {
    path: ['expenditureVerified'],
    message: 'Verified spending cannot be more than reported spending',
  })
  .refine((v) => v.otherSchemeFunding === null || v.otherSchemeName !== null, {path: ['otherSchemeName'], message: 'Name the scheme'});
export type FinanceRecordInput = z.input<typeof FinanceRecordSchema>;
export type FinanceRecord = z.output<typeof FinanceRecordSchema>;
