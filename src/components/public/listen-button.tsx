'use client';

import {useCallback, useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {usePathname} from 'next/navigation';
import {RiPauseFill, RiPlayFill, RiStopFill, RiVolumeUpLine} from '@remixicon/react';
import {toast} from '@/components/base/toast/toast';
import type {Locale} from '@/lib/i18n/config';
import {pickVoice, splitForSpeech} from '@/lib/speech';
import {cx} from '@/utils/cx';

const READABLE = 'h1,h2,h3,h4,p,li,dt,dd,figcaption,blockquote';
const SKIPPED = '[aria-hidden="true"],nav,form,[role="dialog"],.sr-only';
const VOICE_WAIT_MS = 1200;

const COPY = {
  en: {listen: 'Listen', hint: 'Listen to this page', pause: 'Pause', resume: 'Continue', stop: 'Stop reading', noVoice: 'This device has no English voice.', failed: 'Reading stopped. Try again.'},
  hi: {listen: 'सुनें', hint: 'यह पृष्ठ सुनें', pause: 'रोकें', resume: 'जारी रखें', stop: 'पढ़ना बंद करें', noVoice: 'इस डिवाइस पर हिंदी आवाज़ नहीं है।', failed: 'पढ़ना रुक गया। फिर कोशिश करें।'},
} as const;

type State = 'idle' | 'playing' | 'paused';

interface Reading {
  pieces: {el: HTMLElement; text: string}[];
  position: number;
  voice: SpeechSynthesisVoice | null;
}

const subscribeNever = () => () => {};
const canSpeak = (): boolean => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

/** The page's visible text blocks, in reading order. A block that holds other blocks is left to them. */
function readableBlocks(): HTMLElement[] {
  const main = document.getElementById('main-content');
  if (!main) return [];
  return [...main.querySelectorAll<HTMLElement>(READABLE)].filter(
    (el) => !el.querySelector(READABLE) && !el.closest(SKIPPED) && el.getClientRects().length > 0 && el.innerText.trim().length > 1,
  );
}

/** Browsers load their voices late. Resolves with none if they never come. */
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const ready = speechSynthesis.getVoices();
  if (ready.length > 0) return Promise.resolve(ready);
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      speechSynthesis.removeEventListener('voiceschanged', finish);
      resolve(speechSynthesis.getVoices());
    };
    const timer = setTimeout(finish, VOICE_WAIT_MS);
    speechSynthesis.addEventListener('voiceschanged', finish);
  });
}

/** Reads the page aloud in the page's language and marks the paragraph being read. Hidden where the browser cannot speak. */
export function ListenButton({locale}: {locale: Locale}) {
  const c = COPY[locale === 'hi' ? 'hi' : 'en'];
  const pathname = usePathname();
  const isSupported = useSyncExternalStore(subscribeNever, canSpeak, () => false);
  const [state, setState] = useState<State>('idle');
  /** Each start gets a new number, so late events from an older reading are ignored. */
  const session = useRef(0);
  const reading = useRef<Reading>({pieces: [], position: 0, voice: null});
  const marked = useRef<HTMLElement | null>(null);
  const startButton = useRef<HTMLButtonElement>(null);

  const mark = (el: HTMLElement | null) => {
    marked.current?.removeAttribute('data-reading');
    marked.current = el;
    if (!el) return;
    el.setAttribute('data-reading', '');
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({block: 'center', behavior: isCalm ? 'auto' : 'smooth'});
  };

  const stop = useCallback(() => {
    session.current += 1;
    if (canSpeak()) speechSynthesis.cancel();
    mark(null);
    setState('idle');
  }, []);

  // Leaving the page or changing its language ends the reading.
  useEffect(() => stop, [pathname, locale, stop]);

  const speakFrom = (position: number, id: number) => {
    if (session.current !== id) return;
    const {pieces, voice} = reading.current;
    const next = pieces[position];
    if (!next || !voice) {
      stop();
      return;
    }
    reading.current = {...reading.current, position};
    if (next.el !== marked.current) mark(next.el);
    const utterance = new SpeechSynthesisUtterance(next.text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.onend = () => speakFrom(position + 1, id);
    utterance.onerror = () => {
      if (session.current !== id) return;
      stop();
      toast.error(c.failed, {id: 'listen'});
    };
    speechSynthesis.speak(utterance);
  };

  const start = async () => {
    session.current += 1;
    const id = session.current;
    setState('playing');
    const voice = pickVoice(await loadVoices(), locale === 'hi' ? 'hi' : 'en') ?? null;
    if (session.current !== id) return;
    if (!voice) {
      setState('idle');
      toast.error(c.noVoice, {id: 'listen'});
      return;
    }
    reading.current = {pieces: readableBlocks().flatMap((el) => splitForSpeech(el.innerText).map((text) => ({el, text}))), position: 0, voice};
    speechSynthesis.cancel();
    speakFrom(0, id);
  };

  // Android ends the speech on its own pause(). Cancelling and starting the same piece again works everywhere.
  const toggle = () => {
    session.current += 1;
    if (state === 'playing') {
      speechSynthesis.cancel();
      setState('paused');
      return;
    }
    setState('playing');
    if (reading.current.voice) speakFrom(reading.current.position, session.current);
    else void start();
  };

  if (!isSupported) return null;
  const buttonClass =
    'inline-flex cursor-pointer items-center gap-1.5 text-portal-navy-foreground transition-colors outline-none hover:bg-portal-navy-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring';
  const isPlaying = state === 'playing';
  const Icon = isPlaying ? RiPauseFill : RiPlayFill;
  return (
    <>
      <button
        ref={startButton}
        type="button"
        onClick={() => (state === 'idle' ? void start() : stop())}
        title={state === 'idle' ? c.hint : c.stop}
        aria-label={state === 'idle' ? c.hint : c.stop}
        className={cx(buttonClass, 'px-2 py-1 text-caption-1-semibold')}
      >
        {state === 'idle' ? <RiVolumeUpLine className="size-4 shrink-0" aria-hidden="true" /> : <RiStopFill className="size-4 shrink-0" aria-hidden="true" />}
        {state === 'idle' ? c.listen : c.stop}
      </button>
      {/* The page scrolls along with the voice, so the controls float where the reader can reach them. */}
      {state !== 'idle' ? (
        <div role="group" aria-label={c.hint} className="fixed start-4 bottom-20 z-50 flex items-stretch bg-portal-navy shadow-lg">
          <button type="button" onClick={toggle} className={cx(buttonClass, 'min-h-11 px-4 text-body-2-semibold')}>
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            {isPlaying ? c.pause : c.resume}
          </button>
          <button
            type="button"
            onClick={() => {
              stop();
              startButton.current?.focus({preventScroll: true});
            }}
            aria-label={c.stop}
            title={c.stop}
            className={cx(buttonClass, 'min-h-11 border-s border-white/20 px-3')}
          >
            <RiStopFill className="size-5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </>
  );
}
