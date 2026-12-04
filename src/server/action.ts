import 'server-only';
import {z} from 'zod';
import {ForbiddenError, UnauthenticatedError} from './rbac';
import {WorkflowError} from './workflow';
import {log} from './log';

export type ActionResult<T = undefined> = {ok: true; data: T; message?: string} | {ok: false; error: string; fieldErrors?: Record<string, string>};

export class UserFacingError extends Error {
  readonly status = 400;
}

/**
 * Wraps a server action: validates input with Zod, maps known errors to safe messages,
 * and hides internal error details (logged server-side only).
 */
export async function runAction<S extends z.ZodType, T>(
  schemaDef: S,
  input: unknown,
  fn: (data: z.infer<S>) => Promise<T>,
  successMessage?: string,
): Promise<ActionResult<T>> {
  const parsed = schemaDef.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path.join('.') || '_';
      if (!fieldErrors[k]) fieldErrors[k] = issue.message;
    }
    return {ok: false, error: 'Please correct the highlighted fields.', fieldErrors};
  }
  try {
    const data = await fn(parsed.data);
    return {ok: true, data, message: successMessage};
  } catch (err) {
    return toActionError(err);
  }
}

export function toActionError(err: unknown): {ok: false; error: string} {
  if (err instanceof ForbiddenError || err instanceof UnauthenticatedError || err instanceof WorkflowError || err instanceof UserFacingError) {
    return {ok: false, error: err.message};
  }
  // Next.js redirect/notFound must propagate.
  if (err && typeof err === 'object' && 'digest' in err && typeof (err as {digest: unknown}).digest === 'string' && (err as {digest: string}).digest.startsWith('NEXT_')) {
    throw err;
  }
  log.error('action.failed', {error: err instanceof Error ? err.message : String(err)});
  return {ok: false, error: 'Something went wrong. Please try again or contact the district team.'};
}

/** Shared Zod helpers */
export const zText = (max = 5000) => z.string().trim().max(max);
export const zRequired = (label: string, max = 5000) => z.string().trim().min(1, `${label} is required`).max(max);
export const zOptText = (max = 5000) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));
export const zMoney = z.coerce.number().min(0, 'Amount cannot be negative').max(1e13);
export const zOptMoney = z
  .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(0).max(1e13)])
  .transform((v) => (v === '' || v === null || v === undefined ? null : String(v)));
export const zDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date');
export const zOptDate = z
  .union([z.literal(''), z.null(), z.undefined(), zDate])
  .transform((v) => (v ? v : null));
export const zUuid = z.string().uuid();
