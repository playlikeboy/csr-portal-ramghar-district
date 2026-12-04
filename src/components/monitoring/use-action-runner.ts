'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {useToast} from '@astryxdesign/core/Toast';

type Result<T> = {ok: true; data: T; message?: string} | {ok: false; error: string; fieldErrors?: Record<string, string>};

/**
 * Runs a server action, shows the real outcome as a toast (never a fake success),
 * refreshes server data on success and exposes field errors for inline display.
 */
export function useActionRunner() {
  const router = useRouter();
  const showToast = useToast();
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
        showToast({body: res.message ?? 'Saved.'});
        opts?.onSuccess?.(res.data);
        router.refresh();
      } else {
        setError(res.error);
        setFieldErrors(res.fieldErrors ?? {});
        showToast({body: res.error, type: 'error'});
      }
      return res;
    } catch {
      const msg = 'The request failed. Check your connection and try again.';
      setError(msg);
      showToast({body: msg, type: 'error'});
      return {ok: false, error: msg};
    } finally {
      setIsPending(false);
    }
  }

  const fieldStatus = (key: string) => (fieldErrors[key] ? {type: 'error' as const, message: fieldErrors[key]} : undefined);
  return {run, isPending, error, fieldErrors, fieldStatus, setError};
}
