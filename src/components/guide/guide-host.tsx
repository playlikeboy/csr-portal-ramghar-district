'use client';

import {useCallback, useEffect, useState} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {RiArrowLeftLine, RiArrowRightLine, RiCompass3Line} from '@remixicon/react';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {Button} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {ProgressBar} from '@/components/base/progress/progress';
import {Kbd} from '@/components/base/kbd/kbd';
import type {Role} from '@/server/db/schema';
import {cx} from '@/utils/cx';
import {GUIDE_EVENT} from './guide-events';
import {ROLE_GUIDES} from './guide-content';
import {markGuideSeen} from '@/server/actions/guide';

const LOCAL_KEY = 'rcc.guide.seen';

function isTypingTarget(t: EventTarget | null) {
  if (!(t instanceof HTMLElement)) return false;
  return t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName);
}

/**
 * Role-aware onboarding tour built with BoardUI Modal, ProgressBar, Checkbox, and Button.
 * Opens automatically the first time (autoOpen), from "Quick tour" (GUIDE_EVENT), and with "?".
 */
export function GuideHost({role, autoOpen}: {role: Role | 'PUBLIC'; autoOpen?: boolean}) {
  const router = useRouter();
  const guide = ROLE_GUIDES[role];
  const isPublic = role === 'PUBLIC';
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [dontShow, setDontShow] = useState(true);
  const total = guide.steps.length;
  const current = guide.steps[step] ?? guide.steps[0];

  useEffect(() => {
    if (!autoOpen) return;
    if (isPublic && window.localStorage.getItem(LOCAL_KEY) === '1') return;
    const t = window.setTimeout(() => setIsOpen(true), 600);
    return () => window.clearTimeout(t);
  }, [autoOpen, isPublic]);

  useEffect(() => {
    const open = () => {
      setStep(0);
      setIsOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '?' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTypingTarget(e.target)) {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener(GUIDE_EVENT, open);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener(GUIDE_EVENT, open);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const close = useCallback(async () => {
    setIsOpen(false);
    if (!dontShow) return;
    if (isPublic) window.localStorage.setItem(LOCAL_KEY, '1');
    else await markGuideSeen(true);
  }, [dontShow, isPublic]);

  const goTo = useCallback(
    async (href: string) => {
      await close();
      router.push(href);
    },
    [close, router],
  );

  return (
    <Modal size="lg" isOpen={isOpen} onOpenChange={(o) => (o ? setIsOpen(true) : void close())}>
      <ModalHeader icon={RiCompass3Line} title={`Quick tour · ${guide.title}`} description={guide.summary} />
      <ModalBody className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Tour steps">
          {guide.steps.map((s, i) => (
            <button
              key={s.title}
              type="button"
              role="tab"
              aria-selected={i === step}
              onClick={() => setStep(i)}
              className={cx(
                'cursor-pointer rounded-none px-3 py-1 text-caption-1-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                i === step
                  ? 'bg-accent-600 text-white'
                  : 'bg-background-secondary-default text-text-secondary hover:bg-background-tertiary-default hover:text-text-primary',
              )}
            >
              {i === 0 ? 'Start' : `Step ${i}`}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 rounded-none border border-border-button-default bg-background-secondary-default p-4">
          <h3 className="text-headline-medium text-text-primary">{current.title}</h3>
          <p className="text-body-regular text-text-secondary">{current.body}</p>
          {current.href ? (
            <div className="pt-1">
              <Button size="small" variant="secondary" trailingIcon={RiArrowRightLine} onClick={() => void goTo(current.href!)}>
                {current.cta ?? 'Take me there'}
              </Button>
            </div>
          ) : null}
        </div>

        <ProgressBar label="Guide progress" value={step + 1} maxValue={total} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Checkbox size="sm" isSelected={dontShow} onChange={setDontShow}>
            Do not show this tour again
          </Checkbox>
          <div className="flex items-center gap-1.5 text-caption-1-regular text-text-tertiary">
            <span>Press</span>
            <Kbd>?</Kbd>
            <span>to reopen the</span>
            <Link href="/guide" onClick={() => setIsOpen(false)} className="text-accent-600 underline underline-offset-2">
              guide
            </Link>
          </div>
        </div>
      </ModalBody>
      <ModalFooter>
        <Button variant="ghost" onClick={() => void close()}>
          Skip tour
        </Button>
        <Button variant="secondary" leadingIcon={RiArrowLeftLine} isDisabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
          Back
        </Button>
        {step < total - 1 ? (
          <Button variant="primary" trailingIcon={RiArrowRightLine} onClick={() => setStep((s) => Math.min(total - 1, s + 1))}>
            Next
          </Button>
        ) : (
          <Button variant="primary" onClick={() => void close()}>
            Finish tour
          </Button>
        )}
      </ModalFooter>
    </Modal>
  );
}
