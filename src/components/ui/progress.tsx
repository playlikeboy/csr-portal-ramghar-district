'use client';

import {ProgressBar as BoardProgressBar} from '@/components/base/progress/progress';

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
  return (
    <BoardProgressBar
      label={isLabelHidden ? undefined : label}
      aria-label={label}
      value={value}
      maxValue={max}
      showValueLabel={hasValueLabel ?? showValue ?? !isLabelHidden}
    />
  );
}
