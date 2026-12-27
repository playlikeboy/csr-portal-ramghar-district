'use client';

import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {usePathname, useRouter} from 'next/navigation';
import Link from 'next/link';
import {RiArrowLeftLine, RiArrowRightLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Kbd} from '@/components/base/kbd/kbd';
import {Popover, PopoverFooter, PopoverHeader} from '@/components/base/popover/popover';
import type {Role} from '@/server/db/schema';
import {GUIDE_EVENT} from './guide-events';
import {ROLE_GUIDES, type GuideStep} from './guide-content';
import {markGuideSeen} from '@/server/actions/guide';

const LOCAL_KEY = 'rcc.guide.seen';
const PENDING_KEY = 'rcc.guide.pending';

function isTypingTarget(t: EventTarget | null) {
  if (!(t instanceof HTMLElement)) return false;
  return t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName);
}

function isVisible(el: HTMLElement) {
  const rect = el.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return false;
  const style = window.getComputedStyle(el);
  return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
}

function findTourTarget(step: GuideStep | undefined): HTMLElement | null {
  const ids = [step?.target, ...(step?.fallbackTargets ?? [])].filter((id): id is string => Boolean(id));
  for (const id of ids) {
    const matches = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${id}"]`));
    const visible = matches.find(isVisible);
    if (visible) return visible;
  }
  return null;
}

function TourCard({
  guideTitle,
  step,
  index,
  total,
  dontShow,
  onDontShow,
  onBack,
  onNext,
  onSkip,
  onOpenHref,
  nextRef,
}: {
  guideTitle: string;
  step: GuideStep;
  index: number;
  total: number;
  dontShow: boolean;
  onDontShow: (value: boolean) => void;
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
  onOpenHref?: () => void;
  nextRef?: React.RefObject<HTMLButtonElement | null>;
}) {
  const last = index >= total - 1;
  return (
    <>
      <p className="text-caption-1-medium text-text-tertiary">
        {guideTitle} · Step {index + 1} of {total}
      </p>
      <PopoverHeader title={step.title} description={step.body} />
      {step.href ? (
        <Button size="small" variant="secondary" trailingIcon={RiArrowRightLine} onClick={onOpenHref}>
          {step.cta ?? 'Open this page'}
        </Button>
      ) : null}
      <div className="h-1 overflow-hidden bg-background-tertiary-default" aria-hidden>
        <div className="h-full bg-portal-active" style={{width: `${((index + 1) / total) * 100}%`}} />
      </div>
      <Checkbox size="sm" isSelected={dontShow} onChange={onDontShow}>
        Do not show this tour again
      </Checkbox>
      <p className="flex flex-wrap items-center gap-1.5 text-caption-1-regular text-text-tertiary">
        <span>Press</span>
        <Kbd>?</Kbd>
        <span>to reopen ·</span>
        <Link href="/guide" className="text-accent-600 underline underline-offset-2">
          full guide
        </Link>
      </p>
      <PopoverFooter className="justify-between">
        <Button variant="ghost" size="small" onClick={onSkip}>
          Skip
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="small" leadingIcon={RiArrowLeftLine} isDisabled={index === 0} onClick={onBack}>
            Back
          </Button>
          {last ? (
            <Button variant="primary" size="small" onClick={onNext}>
              Finish
            </Button>
          ) : (
            <Button variant="primary" size="small" trailingIcon={RiArrowRightLine} onClick={onNext} ref={nextRef}>
              Next
            </Button>
          )}
        </div>
      </PopoverFooter>
    </>
  );
}

/**
 * Role-aware product tour. Highlights dashboard controls and explains each
 * step in a popover. Opens on first visit, from Quick tour, and with "?".
 */
export function GuideHost({
  role,
  autoOpen,
  homeHref,
}: {
  role: Role | 'PUBLIC';
  autoOpen?: boolean;
  homeHref?: string;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const guide = ROLE_GUIDES[role];
  const isPublic = role === 'PUBLIC';
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [dontShow, setDontShow] = useState(true);
  const [targetEl, setTargetEl] = useState<HTMLElement | null>(null);
  const [spot, setSpot] = useState<DOMRect | null>(null);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLElement | null>(null);
  const nextRef = useRef<HTMLButtonElement | null>(null);
  const total = guide.steps.length;
  const current = guide.steps[step] ?? guide.steps[0];

  const onHome = !homeHref || isPublic || pathname === homeHref;

  const startTour = useCallback(() => {
    setStep(0);
    if (homeHref && !isPublic && pathname !== homeHref) {
      window.sessionStorage.setItem(PENDING_KEY, '1');
      router.push(homeHref);
      return;
    }
    setIsOpen(true);
  }, [homeHref, isPublic, pathname, router]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (window.sessionStorage.getItem(PENDING_KEY) !== '1') return;
    if (homeHref && pathname !== homeHref) return;
    window.sessionStorage.removeItem(PENDING_KEY);
    setStep(0);
    setIsOpen(true);
  }, [homeHref, pathname]);

  useEffect(() => {
    if (!autoOpen) return;
    if (isPublic && window.localStorage.getItem(LOCAL_KEY) === '1') return;
    if (!onHome) return;
    const t = window.setTimeout(() => startTour(), 600);
    return () => window.clearTimeout(t);
  }, [autoOpen, isPublic, onHome, startTour]);

  useEffect(() => {
    const open = () => startTour();
    const onKey = (e: KeyboardEvent) => {
      if (isOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          void closeTour();
          return;
        }
        if (e.key === 'ArrowRight' && !isTypingTarget(e.target)) {
          e.preventDefault();
          setStep((s) => Math.min(total - 1, s + 1));
          return;
        }
        if (e.key === 'ArrowLeft' && !isTypingTarget(e.target)) {
          e.preventDefault();
          setStep((s) => Math.max(0, s - 1));
          return;
        }
      }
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
    // closeTour is stable enough via dontShow/isPublic; rebind when those change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, startTour, total, dontShow, isPublic]);

  useEffect(() => {
    if (!isOpen) {
      setTargetEl(null);
      setSpot(null);
      return;
    }
    let tries = 0;
    const locate = () => {
      const el = findTourTarget(current);
      if (el) {
        el.scrollIntoView({block: 'center', inline: 'nearest', behavior: 'smooth'});
        triggerRef.current = el;
        setTargetEl(el);
        setSpot(el.getBoundingClientRect());
        return true;
      }
      triggerRef.current = null;
      setTargetEl(null);
      setSpot(null);
      return false;
    };
    locate();
    const timer = window.setInterval(() => {
      tries += 1;
      if (locate() || tries > 12) window.clearInterval(timer);
    }, 120);
    const sync = () => {
      const el = triggerRef.current;
      if (el && isVisible(el)) setSpot(el.getBoundingClientRect());
    };
    window.addEventListener('resize', sync);
    window.addEventListener('scroll', sync, true);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', sync, true);
    };
  }, [isOpen, current, pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => nextRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [isOpen, step]);

  const persistSeen = useCallback(async () => {
    if (!dontShow) return;
    if (isPublic) window.localStorage.setItem(LOCAL_KEY, '1');
    else await markGuideSeen(true);
  }, [dontShow, isPublic]);

  const closeTour = useCallback(async () => {
    setIsOpen(false);
    await persistSeen();
  }, [persistSeen]);

  const goTo = useCallback(
    async (href: string) => {
      await closeTour();
      router.push(href);
    },
    [closeTour, router],
  );

  const hole = useMemo(() => {
    if (!spot) return null;
    const pad = 8;
    return {
      top: Math.max(8, spot.top - pad),
      left: Math.max(8, spot.left - pad),
      width: Math.min(window.innerWidth - 16, spot.width + pad * 2),
      height: Math.min(window.innerHeight - 16, spot.height + pad * 2),
    };
  }, [spot]);

  if (!mounted || !isOpen) return null;

  const card = (
    <TourCard
      guideTitle={guide.title}
      step={current}
      index={step}
      total={total}
      dontShow={dontShow}
      onDontShow={setDontShow}
      onBack={() => setStep((s) => Math.max(0, s - 1))}
      onNext={() => {
        if (step >= total - 1) void closeTour();
        else setStep((s) => s + 1);
      }}
      onSkip={() => void closeTour()}
      onOpenHref={current.href ? () => void goTo(current.href!) : undefined}
      nextRef={nextRef}
    />
  );

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[120]" aria-live="polite">
      <div className="absolute inset-0 bg-black/25" />
      {hole ? (
        <div
          className="absolute rounded-none bg-transparent shadow-[0_0_0_9999px_rgba(0,0,0,0.28)] ring-2 ring-portal-active"
          style={{top: hole.top, left: hole.left, width: hole.width, height: hole.height}}
        />
      ) : null}

      {targetEl ? (
        <div className="pointer-events-auto">
          <Popover
            triggerRef={triggerRef}
            isOpen={isOpen}
            isNonModal
            isKeyboardDismissDisabled
            shouldCloseOnInteractOutside={() => false}
            showArrow
            placement={current.placement ?? 'bottom'}
            offset={12}
            aria-label={`${guide.title} tour`}
            className="z-[130] w-[min(22rem,calc(100vw-2rem))]"
          >
            {card}
          </Popover>
        </div>
      ) : (
        <div className="pointer-events-auto fixed bottom-4 end-4 z-[130] w-[min(22rem,calc(100vw-2rem))] rounded-[20px] border border-border-button-default bg-background-primary-default p-1.5 shadow-dropdown">
          <div className="flex flex-col gap-3 p-2.5">{card}</div>
        </div>
      )}
    </div>,
    document.body,
  );
}
