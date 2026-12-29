import 'server-only';
import {eq} from 'drizzle-orm';
import {todayIST} from '@/lib/format';
import {diffRecord} from '@/lib/record-diff';
import {UserFacingError} from '../action';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {schema, withTransaction, type Tx} from '../db';
import {assertPermission} from '../rbac';
import {assertNotFrozen} from './freeze';

/* Corrections to impact indicators, and measured values that the office enters itself. */

export interface IndicatorTerms {
  name: string;
  definition: string;
  unit: string;
  baseline: number | null;
  target: number | null;
  methodology: string;
  frequency: string;
  disaggregation: string | null;
  source: string | null;
}

async function lockIndicator(tx: Tx, id: string) {
  const [indicator] = await tx.select().from(schema.impactIndicator).where(eq(schema.impactIndicator.id, id)).for('update');
  if (!indicator) throw new UserFacingError('This indicator is no longer in the list. Refresh the page.');
  await assertNotFrozen('project', indicator.projectId, tx);
  return indicator;
}

const asText = (n: number | null) => (n === null ? null : String(n));

export async function editIndicator(actor: Actor, id: string, loadedAt: string, terms: IndicatorTerms): Promise<void> {
  assertPermission(actor.role, 'impact.manage');
  await withTransaction(async (tx) => {
    const indicator = await lockIndicator(tx, id);
    if (indicator.updatedAt.toISOString() !== loadedAt) throw new UserFacingError('Someone changed this indicator after you opened it. Reload the page, then make your change again.');
    const values = {...terms, baseline: asText(terms.baseline), target: asText(terms.target)};
    const changes = diffRecord(indicator, values);
    if (changes.fields.length === 0) return;
    await tx.update(schema.impactIndicator).set(values).where(eq(schema.impactIndicator.id, id));
    await audit(actor, {action: 'impact.indicator_edit', targetType: 'impact_indicator', targetId: id, summary: `${terms.name}: ${changes.fields.length} field(s) edited`, before: changes.before, after: changes.after}, tx);
  });
}

export async function deleteIndicator(actor: Actor, id: string, reason: string): Promise<void> {
  assertPermission(actor.role, 'impact.manage');
  await withTransaction(async (tx) => {
    const indicator = await lockIndicator(tx, id);
    const values = await tx.delete(schema.impactObservation).where(eq(schema.impactObservation.indicatorId, id)).returning();
    await tx.delete(schema.impactIndicator).where(eq(schema.impactIndicator.id, id));
    await audit(actor, {action: 'impact.indicator_delete', targetType: 'impact_indicator', targetId: id, summary: `${indicator.name} deleted with ${values.length} value(s). ${reason}`, before: {...indicator, values}, after: {reason}}, tx);
  });
}

export interface MeasuredValue {
  indicatorId: string;
  periodStart: string;
  periodEnd: string;
  actualValue: number;
  measurementMethod: string | null;
  evidenceSource: string | null;
}

/** A value the office measured itself needs no second review, so it counts at once. */
export async function addMeasuredValue(actor: Actor, input: MeasuredValue): Promise<void> {
  assertPermission(actor.role, 'impact.manage');
  if (input.periodEnd < input.periodStart) throw new UserFacingError('The end date must be after the start date.');
  if (input.periodEnd > todayIST()) throw new UserFacingError('The end date cannot be in the future.');
  await withTransaction(async (tx) => {
    const indicator = await lockIndicator(tx, input.indicatorId);
    const [row] = await tx
      .insert(schema.impactObservation)
      .values({...input, actualValue: String(input.actualValue), reviewStatus: 'ACCEPTED', reportedBy: actor.id, reviewedBy: actor.id})
      .returning({id: schema.impactObservation.id});
    await audit(actor, {action: 'impact.value_add', targetType: 'impact_observation', targetId: row.id, summary: `${indicator.name}: ${input.actualValue} ${indicator.unit} recorded`, after: input}, tx);
  });
}

export async function deleteMeasuredValue(actor: Actor, id: string, reason: string): Promise<void> {
  assertPermission(actor.role, 'impact.manage');
  await withTransaction(async (tx) => {
    const [value] = await tx.select().from(schema.impactObservation).where(eq(schema.impactObservation.id, id)).for('update');
    if (!value) throw new UserFacingError('This value is no longer in the list. Refresh the page.');
    const indicator = await lockIndicator(tx, value.indicatorId);
    await tx.delete(schema.impactObservation).where(eq(schema.impactObservation.id, id));
    await audit(actor, {action: 'impact.value_delete', targetType: 'impact_observation', targetId: id, summary: `${indicator.name}: value ${value.actualValue} deleted. ${reason}`, before: value, after: {reason}}, tx);
  });
}
