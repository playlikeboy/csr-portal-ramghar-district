'use client';

import {useId, useRef, useState, type FormEvent, type ReactNode} from 'react';
import {RiCheckLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Textarea} from '@/components/base/textarea/textarea';
import {Illustration, SectorBadge} from '@/components/illustrations';
import {AlertBanner} from '@/components/ui/common';
import type {Locale} from '@/lib/i18n/config';
import {useT} from '@/lib/i18n/client';
import {submitSuggestion} from '@/server/actions/public';
import {cx} from '@/utils/cx';
import {BlockPicker} from './block-picker';

const COPY = {
  en: {
    where: 'Where?',
    what: 'What kind of need?',
    tell: 'Tell us more',
    village: 'Village or ward',
    need: 'What is needed, and who will it help?',
    name: 'Your name',
    email: 'Email',
    emailHint: 'Only the CSR Cell sees it.',
    send: 'Send suggestion',
    sending: 'Sending…',
    done: 'Sent to the District CSR Cell',
    doneText: 'Thank you for speaking up for your area.',
    another: 'Suggest another need',
    busy: null,
    failed: 'Your suggestion could not be sent. Check your connection and try again.',
    errors: {block: 'Pick a block.', sector: 'Pick a kind of need.', need: 'Write at least 10 characters.', name: 'Enter your name.', email: 'Enter a valid email address.'},
  },
  hi: {
    where: 'कहाँ?',
    what: 'किस तरह की ज़रूरत?',
    tell: 'थोड़ा और बताएँ',
    village: 'गाँव या वार्ड',
    need: 'क्या चाहिए, और किसे मदद मिलेगी?',
    name: 'आपका नाम',
    email: 'ईमेल',
    emailHint: 'इसे केवल CSR प्रकोष्ठ देखता है।',
    send: 'सुझाव भेजें',
    sending: 'भेजा जा रहा है…',
    done: 'ज़िला CSR प्रकोष्ठ को भेज दिया गया',
    doneText: 'अपने इलाके की बात रखने के लिए धन्यवाद।',
    another: 'एक और ज़रूरत बताएँ',
    busy: 'अभी सुझाव नहीं भेजा जा सका। थोड़ी देर बाद फिर कोशिश करें।',
    failed: 'सुझाव नहीं भेजा जा सका। इंटरनेट कनेक्शन जाँचें और फिर कोशिश करें।',
    errors: {block: 'एक प्रखंड चुनें।', sector: 'ज़रूरत का प्रकार चुनें।', need: 'कम से कम 10 अक्षर लिखें।', name: 'अपना नाम लिखें।', email: 'सही ईमेल पता लिखें।'},
  },
} as const;

type FieldKey = keyof (typeof COPY)['en']['errors'];
const FIELD_ORDER: readonly FieldKey[] = ['block', 'sector', 'need', 'name', 'email'];
const BLANK = {village: '', need: '', name: '', email: '', website: ''};

const focusWhenShown = (el: HTMLElement | null) => el?.focus();
const errorIdOf = (field: FieldKey): string => `suggest-${field}-error`;

function Step({number, title, isDone, error, children, field}: {number: number; title: string; isDone: boolean; error?: string; children: ReactNode; field?: FieldKey}) {
  return (
    <section data-field={field} className="flex min-w-0 flex-col gap-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={cx(
            'inline-flex size-8 shrink-0 items-center justify-center font-mono text-body-medium transition-colors',
            isDone ? 'bg-portal-active text-portal-navy-foreground' : 'bg-background-tertiary-default text-text-secondary',
          )}
        >
          {isDone ? <RiCheckLine className="size-5" /> : number}
        </span>
        <h2 className="text-title-3-semibold text-text-primary">{title}</h2>
        {error && field ? (
          <p id={errorIdOf(field)} className="text-body-2-medium text-text-error-primary">
            {error}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function SuggestForm({locale, initialBlock}: {locale: Locale; initialBlock?: string}) {
  const c = COPY[locale === 'hi' ? 'hi' : 'en'];
  const t = useT();
  const sectorGroup = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [block, setBlock] = useState<string | null>(initialBlock ?? null);
  const [sector, setSector] = useState<string | null>(null);
  const [text, setText] = useState(BLANK);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');

  const set = (key: keyof typeof BLANK) => (value: string) => setText((s) => ({...s, [key]: value}));

  const showErrors = (keys: readonly FieldKey[]) => {
    setErrors(Object.fromEntries(keys.map((k) => [k, c.errors[k]])));
    const first = keys[0];
    if (!first) return;
    requestAnimationFrame(() => {
      const target = formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`) ?? formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"] input`);
      target?.focus();
      (target?.closest('[data-field]') ?? target)?.scrollIntoView({block: 'center'});
    });
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    setFailure(null);
    setErrors({});
    setStatus('sending');
    try {
      const res = await submitSuggestion({...text, block, sector});
      if (res.ok) {
        setStatus('sent');
        return;
      }
      const wrong = FIELD_ORDER.filter((k) => res.fieldErrors?.[k]);
      if (wrong.length > 0) showErrors(wrong);
      else setFailure(c.busy ?? res.error);
    } catch {
      setFailure(c.failed);
    }
    setStatus('idle');
  };

  if (status === 'sent') {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 border border-border-button-default bg-background-primary-default p-8 text-center shadow-xs">
        <Illustration src="/illustrations/scenes/stories-people.svg" alt="" aria-hidden width={280} height={180} className="h-auto w-full max-w-xs" />
        <h2 ref={focusWhenShown} tabIndex={-1} className="text-title-2-semibold text-text-primary outline-none">
          {c.done}
        </h2>
        <p className="text-body-regular text-text-secondary">{c.doneText}</p>
        <Button
          variant="secondary"
          onClick={() => {
            setText((s) => ({...BLANK, name: s.name, email: s.email}));
            setSector(null);
            setStatus('idle');
            requestAnimationFrame(() => formRef.current?.querySelector('input')?.focus());
          }}
        >
          {c.another}
        </Button>
      </div>
    );
  }

  return (
    <form ref={formRef} noValidate onSubmit={(e) => void send(e)} className="grid min-w-0 grid-cols-1 gap-8 border border-border-button-default bg-background-primary-default p-5 shadow-xs sm:p-8 lg:grid-cols-2 lg:gap-12">
      <div className="min-w-0 self-start lg:sticky lg:top-20">
        <Step number={1} title={c.where} isDone={block !== null} error={errors.block} field="block">
          <BlockPicker legend={c.where} value={block} onChange={setBlock} locale={locale} errorId={errors.block ? errorIdOf('block') : undefined} />
        </Step>
      </div>

      <div className="flex min-w-0 flex-col gap-8">
        <Step number={2} title={c.what} isDone={sector !== null} error={errors.sector} field="sector">
          <fieldset aria-describedby={errors.sector ? errorIdOf('sector') : undefined} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <legend className="sr-only">{c.what}</legend>
            {Object.entries(t.tax.sectors).map(([key, info]) => (
              <label
                key={key}
                className={cx(
                  'flex cursor-pointer flex-col items-center gap-1.5 border px-2 py-3 text-center transition-colors has-focus-visible:ring-2 has-focus-visible:ring-border-focus-ring',
                  sector === key ? 'border-portal-active bg-portal-surface-tint' : 'border-border-button-default hover:border-portal-active',
                )}
              >
                <input type="radio" name={sectorGroup} value={key} checked={sector === key} onChange={() => setSector(key)} className="sr-only" />
                <SectorBadge sector={key} showLabel={false} label="" badgeClassName="h-9 w-14" width={56} height={36} />
                <span className="text-caption-1-medium text-text-primary">{info.label}</span>
              </label>
            ))}
          </fieldset>
        </Step>

        <Step number={3} title={c.tell} isDone={text.need.trim().length >= 10 && text.name.trim() !== '' && text.email.includes('@')}>
          {failure ? (
            <div role="alert">
              <AlertBanner tone="danger" title={failure} />
            </div>
          ) : null}
          <Textarea label={c.need} name="need" value={text.need} onChange={set('need')} rows={4} maxLength={2000} isRequired isInvalid={Boolean(errors.need)} hint={errors.need} />
          <Input label={c.village} name="village" value={text.village} onChange={set('village')} maxLength={120} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label={c.name} name="name" value={text.name} onChange={set('name')} maxLength={120} isRequired autoComplete="name" isInvalid={Boolean(errors.name)} errorMessage={errors.name} />
            <Input
              label={c.email}
              name="email"
              type="email"
              value={text.email}
              onChange={set('email')}
              maxLength={200}
              isRequired
              autoComplete="email"
              spellCheck="false"
              hint={c.emailHint}
              isInvalid={Boolean(errors.email)}
              errorMessage={errors.email}
            />
          </div>
          <div hidden aria-hidden="true">
            <input tabIndex={-1} autoComplete="off" name="website" value={text.website} onChange={(e) => set('website')(e.target.value)} />
          </div>
          <div>
            <Button type="submit" variant="primary" disabled={status === 'sending'}>
              {status === 'sending' ? c.sending : c.send}
            </Button>
          </div>
        </Step>
      </div>
    </form>
  );
}
