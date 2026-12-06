'use client';

import {Button} from '@astryxdesign/core/Button';

/** Reloads the page the visitor was trying to open (the offline page is served in its place). */
export function RetryButton({label}: {label: string}) {
  return <Button label={label} variant="primary" onClick={() => window.location.reload()} />;
}
