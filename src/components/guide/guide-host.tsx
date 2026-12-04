'use client';
import {useEffect, useState} from 'react';
import type {Role} from '@/server/db/schema';
import {GUIDE_EVENT} from './guide-events';

/** Placeholder host; replaced by the full interactive guide. */
export function GuideHost({role, autoOpen}: {role: Role | 'PUBLIC'; autoOpen?: boolean}) {
  const [, setOpen] = useState(Boolean(autoOpen));
  useEffect(() => {
    const h = () => setOpen(true);
    window.addEventListener(GUIDE_EVENT, h);
    return () => window.removeEventListener(GUIDE_EVENT, h);
  }, [role]);
  return null;
}
