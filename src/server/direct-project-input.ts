import {z} from 'zod';
import {todayIST} from '@/lib/format';
import {zDate, zOptDate, zOptText, zRequired, zUuid} from './action';
import {SECTORS} from './db/schema';

const amount = (message: string) => z.number({message}).min(0, 'Amount cannot be negative').max(1e13);
const optionalId = z.string().uuid().nullable();

const Fields = z.object({
  title: zRequired('Project name', 240),
  financialYear: zRequired('Financial year', 16),
  sector: z.enum(SECTORS),
  departmentId: zUuid,
  blockId: zUuid,
  panchayat: zOptText(120),
  village: zOptText(120),
  needStatement: z.string().trim().min(1, 'Enter the work details').max(2000),
  sanctionLetterNo: zRequired('Sanction order number', 120),
  sanctionLetterDate: zDate,
  sanctionedAmount: amount('Enter the sanctioned amount').refine((n) => n > 0, 'Sanctioned amount must be greater than zero'),
  releasedAmount: amount('Enter the funds released. Use 0 if none.'),
  /** Blank means the day of the sanction. */
  releasedDate: zOptDate,
  expenditureVerified: amount('Enter the verified expenditure'),
  targetBeneficiaries: z.number({message: 'Enter a number'}).int('Enter a whole number').min(0, 'Enter 0 or more').max(10_000_000).nullable(),
  progressBucket: z.enum(['SANCTIONED_NOT_STARTED', 'IN_PROGRESS', 'DELAYED', 'COMPLETED']),
  physicalPercent: z.number({message: 'Enter a number'}).int('Enter a whole number').min(0, 'Enter 0 to 100').max(100, 'Enter 0 to 100'),
  corporateId: optionalId,
  agencyId: optionalId,
  documentId: optionalId,
  coverImageUrl: zOptText(500).refine((v) => v === null || v.startsWith('/') || v.startsWith('https://'), 'Photo address must start with / or https://'),
});

interface Release {
  sanctionedAmount: number;
  sanctionLetterDate: string;
  releasedAmount: number;
  releasedDate: string | null;
}

/** The date is checked only when money was released. */
function checkRelease(d: Release, ctx: z.RefinementCtx): void {
  const fail = (field: keyof Release, message: string) => ctx.addIssue({code: 'custom', path: [field], message});
  if (d.releasedAmount > d.sanctionedAmount) fail('releasedAmount', 'This is more than the sanctioned amount');
  if (d.releasedAmount === 0 || !d.releasedDate) return;
  if (d.releasedDate < d.sanctionLetterDate) fail('releasedDate', 'This is before the sanction date');
  else if (d.releasedDate > todayIST()) fail('releasedDate', 'This date has not come yet');
}

/** A project a district officer adds in one step. It is approved and public at once. */
export const DirectProjectSchema = Fields.superRefine(checkRelease);
export type DirectProjectInput = z.input<typeof DirectProjectSchema>;
export type DirectProject = z.output<typeof DirectProjectSchema>;

/** `version` names what the officer opened, so a newer save is never overwritten. */
export const DirectProjectUpdateSchema = Fields.extend({id: zUuid, version: z.string().min(1).max(80)}).superRefine(checkRelease);
export type DirectProjectUpdateInput = z.input<typeof DirectProjectUpdateSchema>;
export type DirectProjectUpdate = z.output<typeof DirectProjectUpdateSchema>;
