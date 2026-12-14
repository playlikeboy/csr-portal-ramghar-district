'use client';

import {ProgressBar as BoardProgressBar} from '@/components/base/progress/progress';

const TONE_CLASS: Record<'accent' | 'success' | 'warning' | 'error' | 'danger' | 'neutral', string> = {
  accent: 'text-accent-500',
  success: 'text-status-lime-text',
  warning: 'text-status-orange-text',
  error: 'text-text-error-primary',
  danger: 'text-text-error-primary',
  neutral: 'text-text-secondary',
};

/**
 * Client wrapper around BoardUI ProgressBar for server components.
 */
export function ProgressBar({
  label,
  value = 0,
  max = 100,
  isLabelHidden,
  hasValueLabel,
  showValue,
  variant,
  tone,
}: {
  label: string;
  value?: number;
  max?: number;
  isLabelHidden?: boolean;
  hasValueLabel?: boolean;
  showValue?: boolean;
  variant?: 'accent' | 'success' | 'warning' | 'error' | 'neutral';
  tone?: 'accent' | 'success' | 'warning' | 'error' | 'danger' | 'neutral';
}) {
  const resolved = tone ?? variant;
  return (
    <BoardProgressBar
      label={isLabelHidden ? undefined : label}
      aria-label={label}
      value={value}
      maxValue={max}
      showValueLabel={hasValueLabel ?? showValue ?? !isLabelHidden}
      trackClassName={resolved ? TONE_CLASS[resolved] : undefined}
    />
  );
}
