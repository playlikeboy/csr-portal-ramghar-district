'use client';

import type {ReactNode} from 'react';
import {InfoTip} from '@astryxdesign/core/InfoTip';

/**
 * Contextual "?" help next to a field, number or action.
 * Usage: <HelpTip label="About CSR commitment">Amount documented in the agreement. Not a transfer.</HelpTip>
 */
export function HelpTip({children, label = 'Help'}: {children: ReactNode; label?: string}) {
  return <InfoTip content={children} label={label} size="sm" />;
}
