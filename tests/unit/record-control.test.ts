import {describe, expect, it} from 'vitest';
import {FREEZE_TARGETS, freezeKey, freezeKeyPrefix, frozenMessage, parseFreezeInfo} from '@/lib/freeze';
import {diffRecord} from '@/lib/record-diff';
import {FinanceRecordSchema, ProjectRecordSchema} from '@/server/project-input';

const ID = '3f86a13f-609d-42b1-b903-bb8bfddaa155';

describe('freeze keys', () => {
  it('fit the 80 character key column and give the id back', () => {
    for (const target of FREEZE_TARGETS) {
      const key = freezeKey(target, ID);
      expect(key.length).toBeLessThanOrEqual(80);
      expect(key.slice(freezeKeyPrefix(target).length)).toBe(ID);
      expect(frozenMessage(target)).toContain('is frozen');
    }
  });

  it('read a damaged value as frozen, not as open', () => {
    for (const value of [null, 'x', 3, [], {reason: 5}]) expect(parseFreezeInfo(value)).toEqual({reason: '', frozenBy: '', frozenByName: '', frozenAt: ''});
  });
});

describe('diffRecord', () => {
  it('lists only real changes', () => {
    const before = {title: 'Old', budget: '4800000.00', village: null, count: 5};
    expect(diffRecord(before, {title: 'New', budget: '4800000', village: '', count: 5})).toEqual({fields: ['title'], before: {title: 'Old'}, after: {title: 'New'}});
  });

  it('keeps leading zeros of a bank reference apart', () => {
    expect(diffRecord({ref: '000123'}, {ref: '123'}).fields).toEqual(['ref']);
  });

  it('sees a value that was cleared, and zero against empty', () => {
    expect(diffRecord({a: 'x', b: null}, {a: null, b: 0})).toEqual({fields: ['a', 'b'], before: {a: 'x', b: null}, after: {a: null, b: 0}});
  });
});

const project = {
  id: ID,
  loadedAt: '2026-12-29T06:00:00.000Z',
  departmentId: ID,
  title: 'Old',
  sector: 'EDUCATION' as const,
  needStatement: 'Need',
  blockId: ID,
  latitude: '',
  longitude: '',
  targetBeneficiaries: '',
  estimatedBudget: 500,
  durationMonths: '',
  approvedBudget: '',
  estimateDate: '',
  startDate: '',
  expectedCompletionDate: '',
  sanctionLetterDate: '',
};
const problems = (result: {success: boolean; error?: {issues: Array<{path: PropertyKey[]}>}}) => (result.error?.issues ?? []).map((i) => i.path.join('.'));

describe('project record schema', () => {
  it('accepts an older record with a short title and a small cost', () => {
    expect(ProjectRecordSchema.parse(project)).toMatchObject({title: 'Old', estimatedBudget: 500, approvedBudget: null, financialYear: null});
  });

  it('rejects a completion before the start, a free-text year and a missing cost', () => {
    expect(problems(ProjectRecordSchema.safeParse({...project, startDate: '2026-05-01', expectedCompletionDate: '2026-04-01'}))).toEqual(['expectedCompletionDate']);
    expect(problems(ProjectRecordSchema.safeParse({...project, financialYear: 'last year'}))).toEqual(['financialYear']);
    expect(problems(ProjectRecordSchema.safeParse({...project, estimatedBudget: ''}))).toEqual(['estimatedBudget']);
  });
});

describe('money record schema', () => {
  const record = {
    projectId: ID,
    periodStart: '2026-04-01',
    periodEnd: '2026-09-30',
    csrCommitment: 10,
    fundsReleased: '',
    expenditureReported: '',
    expenditureVerified: '',
    otherSchemeFunding: '',
  };

  it('needs an amount, a period in order and a name for other schemes', () => {
    expect(FinanceRecordSchema.safeParse(record).success).toBe(true);
    expect(problems(FinanceRecordSchema.safeParse({...record, csrCommitment: ''}))).toEqual(['csrCommitment']);
    expect(problems(FinanceRecordSchema.safeParse({...record, periodEnd: '2026-03-01'}))).toEqual(['periodEnd']);
    expect(problems(FinanceRecordSchema.safeParse({...record, otherSchemeFunding: 5}))).toEqual(['otherSchemeName']);
  });

  it('never lets verified spending pass reported spending', () => {
    expect(problems(FinanceRecordSchema.safeParse({...record, expenditureVerified: 5}))).toEqual(['expenditureVerified']);
    expect(problems(FinanceRecordSchema.safeParse({...record, expenditureReported: 4, expenditureVerified: 5}))).toEqual(['expenditureVerified']);
    expect(FinanceRecordSchema.safeParse({...record, expenditureReported: 5, expenditureVerified: 5}).success).toBe(true);
  });
});
