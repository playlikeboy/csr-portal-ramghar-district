'use client';

import {useCallback, useEffect, useState} from 'react';
import {useRouter} from 'next/navigation';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Stepper, Step} from '@astryxdesign/core/Stepper';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Button} from '@astryxdesign/core/Button';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {Link} from '@astryxdesign/core/Link';
import {Kbd} from '@astryxdesign/core/Kbd';
import type {Role} from '@/server/db/schema';
import {GUIDE_EVENT} from './guide-events';
import {ROLE_GUIDES} from './guide-content';
import {markGuideSeen} from '@/server/actions/guide';

const LOCAL_KEY = 'rcc.guide.seen';

function isTypingTarget(t: EventTarget | null) {
  if (!(t instanceof HTMLElement)) return false;
  return t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName);
}

/**
 * Role-aware onboarding tour.
 * Opens automatically the first time (autoOpen), from the "Guide & help" button (GUIDE_EVENT), and with the "?" key.
 * Signed-in users' "don't show again" is stored on the account; public visitors use localStorage.
 */
export function GuideHost({role, autoOpen}: {role: Role | 'PUBLIC'; autoOpen?: boolean}) {
  const router = useRouter();
  const guide = ROLE_GUIDES[role];
  const isPublic = role === 'PUBLIC';
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [dontShow, setDontShow] = useState(true);
  const total = guide.steps.length;
  const current = guide.steps[step];

  useEffect(() => {
    if (!autoOpen) return;
    if (isPublic && window.localStorage.getItem(LOCAL_KEY) === '1') return;
    // Short delay so the page paints first and the tour doesn't flash during hydration.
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
    <Dialog isOpen={isOpen} onOpenChange={(o) => (o ? setIsOpen(true) : void close())} width={720} purpose="info" padding={6}>
      <VStack gap={5}>
        <DialogHeader title={`Guide · ${guide.title}`} subtitle={guide.summary} onOpenChange={(o) => (o ? undefined : void close())} />
        <Stepper activeStep={step} onStepClick={setStep} label="Guide steps" density="compact" horizontalOptions={{minimumStepWidth: 96, collapsedVariant: 'hiddenLabel'}}>
          {guide.steps.map((s, i) => (
            <Step key={s.title} step={i} label={i === 0 ? 'Welcome' : `Step ${i}`} />
          ))}
        </Stepper>
        <VStack gap={2}>
          <Heading level={3}>{current.title}</Heading>
          <Text as="p" type="large" color="secondary">
            {current.body}
          </Text>
          {current.href ? (
            <HStack>
              <Button label={current.cta ?? 'Take me there'} variant="secondary" onClick={() => void goTo(current.href!)} />
            </HStack>
          ) : null}
        </VStack>
        <ProgressBar label="Guide progress" value={step + 1} max={total} hasValueLabel formatValueLabel={(v, m) => `${v} of ${m}`} />
        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
          <CheckboxInput label="Don’t show this automatically again" value={dontShow} onChange={setDontShow} size="sm" />
          <HStack gap={2}>
            <Button label="Skip" variant="ghost" onClick={() => void close()} />
            <Button label="Back" isDisabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))} />
            {step < total - 1 ? (
              <Button label="Next" variant="primary" onClick={() => setStep((s) => Math.min(total - 1, s + 1))} />
            ) : (
              <Button label="Finish" variant="primary" onClick={() => void close()} />
            )}
          </HStack>
        </HStack>
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Text type="supporting" size="sm">
            Reopen anytime with
          </Text>
          <Kbd keys="?" />
          <Text type="supporting" size="sm">
            or read the full
          </Text>
          <Link href="/guide" type="supporting">
            portal guide
          </Link>
        </HStack>
      </VStack>
    </Dialog>
  );
}
