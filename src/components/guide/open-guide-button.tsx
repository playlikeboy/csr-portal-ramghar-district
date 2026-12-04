'use client';

import {Button} from '@astryxdesign/core/Button';
import {openGuide} from './guide-events';

/** Button that opens the interactive guide (usable from server components). */
export function OpenGuideButton({label = 'Open interactive guide', variant = 'secondary'}: {label?: string; variant?: 'primary' | 'secondary' | 'ghost'}) {
  return <Button label={label} variant={variant} onClick={() => openGuide()} />;
}
