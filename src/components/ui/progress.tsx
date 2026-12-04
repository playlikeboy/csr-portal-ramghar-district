'use client';
import {ProgressBar as AstryxProgressBar} from '@astryxdesign/core/ProgressBar';

type Variant = 'accent' | 'success' | 'warning' | 'error' | 'neutral';

/**
 * Client boundary for Astryx ProgressBar. Server pages import this one: Astryx's own entry
 * resolves a default formatter function during server render, which React refuses to pass to a client component.
 */
export function ProgressBar(props: {label: string; value?: number; max?: number; isLabelHidden?: boolean; hasValueLabel?: boolean; variant?: Variant}) {
  return <AstryxProgressBar {...props} />;
}
