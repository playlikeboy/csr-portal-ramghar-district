/** What an edit changed, for the audit trail. */
export interface RecordDiff {
  fields: string[];
  before: Record<string, unknown>;
  after: Record<string, unknown>;
}

const NUMERIC = /^-?\d+(\.\d+)?$/;
const isDecimal = (value: unknown): boolean => typeof value === 'string' && NUMERIC.test(value) && value.includes('.');
const isNumeric = (value: unknown): boolean => typeof value === 'number' || (typeof value === 'string' && NUMERIC.test(value));
const isBlank = (value: unknown): boolean => value === undefined || value === null || value === '';

/**
 * The database returns money as "4800000.00" while forms send "4800000", so those count as equal.
 * Digits without a decimal point are compared as text: bank reference "000123" is not "123".
 */
function isSame(a: unknown, b: unknown): boolean {
  if (isBlank(a) || isBlank(b)) return isBlank(a) && isBlank(b);
  if (isNumeric(a) && isNumeric(b) && (isDecimal(a) || isDecimal(b))) return Number(a) === Number(b);
  return a === b;
}

export function diffRecord(before: Record<string, unknown>, after: Record<string, unknown>): RecordDiff {
  const fields = Object.keys(after).filter((key) => !isSame(before[key], after[key]));
  return {
    fields,
    before: Object.fromEntries(fields.map((key) => [key, before[key] ?? null])),
    after: Object.fromEntries(fields.map((key) => [key, after[key] ?? null])),
  };
}
