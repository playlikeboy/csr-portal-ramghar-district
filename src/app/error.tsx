'use client';

import {ErrorPanel, type ErrorPageProps} from '@/components/ui/error-panel';

/** Catches failures in workspaces and sign-in pages, which have no error page of their own. */
export default function RootError(props: ErrorPageProps) {
  return <ErrorPanel {...props} />;
}
