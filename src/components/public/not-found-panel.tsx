'use client';

import {RiArrowRightLine, RiHome5Line} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {Illustration} from '@/components/illustrations';
import {useLocale} from '@/lib/i18n/client';

const COPY = {
  en: {
    title: 'This page is not here',
    text: 'The link may be old, or the record is no longer public. Press / to search the portal.',
    home: 'Go to home page',
    projects: 'Project register',
  },
  hi: {
    title: 'यह पेज उपलब्ध नहीं है',
    text: 'लिंक पुराना हो सकता है, या यह रिकॉर्ड अब सार्वजनिक नहीं है। पोर्टल में खोजने के लिए / दबाएँ।',
    home: 'मुख्य पृष्ठ पर जाएँ',
    projects: 'परियोजना सूची',
  },
} as const;

export function NotFoundPanel() {
  const c = COPY[useLocale()];
  return (
    <section className="mx-auto w-full max-w-[1240px] px-4 py-10 sm:px-6 sm:py-16">
      <div className="grid grid-cols-1 overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs md:grid-cols-[1.15fr_1fr]">
        <div className="flex flex-col justify-center gap-4 px-6 py-10 sm:px-10">
          <p className="font-mono text-title-3-semibold text-portal-kpi-accent">404</p>
          <h1 className="font-display text-title-1-semibold text-balance text-text-primary">{c.title}</h1>
          <p className="max-w-md text-body-regular text-text-secondary">{c.text}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <ButtonLink href="/" variant="primary" size="medium" leadingIcon={RiHome5Line}>
              {c.home}
            </ButtonLink>
            <ButtonLink href="/projects" variant="secondary" size="medium" trailingIcon={RiArrowRightLine}>
              {c.projects}
            </ButtonLink>
          </div>
        </div>
        <Illustration src="/illustrations/scenes/home-town.svg" width={640} height={400} className="h-48 w-full object-cover object-bottom md:h-full" />
      </div>
    </section>
  );
}
