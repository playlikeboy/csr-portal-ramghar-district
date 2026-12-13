'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {toast} from '@/components/base/toast/toast';

type Result<T> = {ok: true; data: T; message?: string} | {ok: false; error: string; fieldErrors?: Record<string, string>};

/**
 * Runs a server action, shows the outcome as a BoardUI toast,
 * refreshes server data on success and exposes field errors for inline display.
 */
export function useActionRunner() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function run<T>(fn: () => Promise<Result<T>>, opts?: {onSuccess?: (data: T) => void}): Promise<Result<T>> {
    setIsPending(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await fn();
      if (res.ok) {
        toast.success(res.message ?? 'Saved.');
        opts?.onSuccess?.(res.data);
        router.refresh();
      } else {
        setError(res.error);
        setFieldErrors(res.fieldErrors ?? {});
        toast.error(res.error);
      }
      return res;
    } catch {
      const msg = 'The request failed. Check your connection and try again.';
      setError(msg);
      toast.error(msg);
      return {ok: false, error: msg};
    } finally {
      setIsPending(false);
    }
  }

  const fieldStatus = (key: string) => (fieldErrors[key] ? {type: 'error' as const, message: fieldErrors[key]} : undefined);
  const fieldError = (key: string) => fieldErrors[key] || undefined;
  return {run, isPending, error, fieldErrors, fieldStatus, fieldError, setError};
}
