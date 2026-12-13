'use client';

import type {ReactNode} from 'react';
import {RiQuestionLine} from '@remixicon/react';
import {Popover, PopoverHeader, PopoverTrigger} from '@/components/base/popover/popover';

/**
 * Contextual "?" help next to a field, number or action.
 */
export function HelpTip({children, text, label = 'Help'}: {children?: ReactNode; text?: ReactNode; label?: string}) {
  return (
    <PopoverTrigger>
      <button
        type="button"
        aria-label={label}
        className="inline-flex size-5 cursor-pointer items-center justify-center rounded-full text-foreground-icon-tertiary transition-colors hover:bg-background-tertiary-default hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        <RiQuestionLine className="size-3.5" aria-hidden />
      </button>
      <Popover showArrow placement="top">
        <PopoverHeader title={label} />
        <div className="text-body-2-regular text-text-secondary">{children ?? text}</div>
      </Popover>
    </PopoverTrigger>
  );
}
