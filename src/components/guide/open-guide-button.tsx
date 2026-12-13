'use client';

import {RiQuestionLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {openGuide} from './guide-events';

/** Button that opens the interactive guide (usable from server components). */
export function OpenGuideButton({
  label = 'Open interactive guide',
  variant = 'secondary',
}: {
  label?: string;
  variant?: 'primary' | 'secondary' | 'ghost';
}) {
  return (
    <Button variant={variant} leadingIcon={RiQuestionLine} onClick={() => openGuide()}>
      {label}
    </Button>
  );
}
