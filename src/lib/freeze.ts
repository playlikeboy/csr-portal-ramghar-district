/**
 * Freeze: a district officer can make a record read-only until it is unfrozen.
 * This file holds the rules that need no database; `src/server/services/freeze.ts` stores and enforces them.
 */
export const FREEZE_TARGETS = ['project', 'fund_entry', 'fund_account'] as const;
export type FreezeTarget = (typeof FREEZE_TARGETS)[number];

export interface FreezeInfo {
  reason: string;
  frozenBy: string;
  frozenByName: string;
  /** ISO timestamp. */
  frozenAt: string;
}

const TARGET_LABEL: Record<FreezeTarget, string> = {
  project: 'This project',
  fund_entry: 'This fund entry',
  fund_account: 'This bank ledger',
};

/** Key prefix in `system_setting`, whose key column holds 80 characters. The longest key here is 56. */
export const freezeKeyPrefix = (target: FreezeTarget): string => `frozen.${target}.`;
export const freezeKey = (target: FreezeTarget, id: string): string => `${freezeKeyPrefix(target)}${id}`;

export function frozenMessage(target: FreezeTarget): string {
  return `${TARGET_LABEL[target]} is frozen, so its data cannot be changed. Unfreeze it first.`;
}

/** Reads a stored value. A damaged value still counts as frozen, so a bad row can never unlock a record. */
export function parseFreezeInfo(value: unknown): FreezeInfo {
  const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const text = (key: string) => (typeof v[key] === 'string' ? (v[key] as string) : '');
  return {reason: text('reason'), frozenBy: text('frozenBy'), frozenByName: text('frozenByName'), frozenAt: text('frozenAt')};
}
