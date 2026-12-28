import type {Metadata} from 'next';
import type {ReactNode} from 'react';
import {getT} from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return {title: (await getT()).auth.forgot.heading};
}

export default function ForgotPasswordLayout({children}: {children: ReactNode}) {
  return children;
}
