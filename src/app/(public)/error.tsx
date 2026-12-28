'use client';

import {ErrorPanel, type ErrorPageProps} from '@/components/ui/error-panel';

export default function PublicError(props: ErrorPageProps) {
  return <ErrorPanel {...props} />;
}
