'use client';

import {useEffect, useRef, useState, type KeyboardEvent} from 'react';
import {useSearchParams} from 'next/navigation';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Textarea} from '@/components/base/textarea/textarea';
import {AlertBanner} from '@/components/ui/common';
import {submitContact} from '@/server/actions/public';
import {useT} from '@/lib/i18n/client';
import {cx} from '@/utils/cx';

const SUBJECT_KEYS = ['GENERAL', 'PARTNERSHIP', 'DATA_CORRECTION', 'ACCESSIBILITY', 'GRIEVANCE'] as const;

export function ContactForm({defaultSubject}: {defaultSubject?: string}) {
  const t = useT();
  const f = t.contactForm;
  const searchParams = useSearchParams();
  const topicParam = searchParams.get('topic');
  const initialSubject = defaultSubject ?? topicParam ?? undefined;
  const [v, setV] = useState({
    name: '',
    email: '',
    organization: '',
    subject: SUBJECT_KEYS.some((s) => s === initialSubject) ? initialSubject! : 'GENERAL',
    message: '',
    website: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ok: boolean; text: string} | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const set = (k: keyof typeof v) => (val: string) => setV((s) => ({...s, [k]: val}));

  useEffect(() => {
    if (!result || result.ok) return;
    const firstInvalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]');
    firstInvalid?.focus();
  }, [result, errors]);

  const onTopicKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = SUBJECT_KEYS.indexOf(v.subject as (typeof SUBJECT_KEYS)[number]);
    if (idx < 0) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      set('subject')(SUBJECT_KEYS[(idx + 1) % SUBJECT_KEYS.length]);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      set('subject')(SUBJECT_KEYS[(idx - 1 + SUBJECT_KEYS.length) % SUBJECT_KEYS.length]);
    }
  };

  const messageHint =
    v.subject === 'GRIEVANCE'
      ? f.grievanceHelp
      : v.subject === 'DATA_CORRECTION'
        ? f.correctionHelp
        : v.subject === 'ACCESSIBILITY'
          ? f.accessibilityHelp
          : f.messageHelp;

  if (result?.ok) {
    return (
      <div className="flex flex-col gap-4">
        <div role="status" aria-live="polite">
          <AlertBanner tone="success" title={result.text} description={f.sentText} />
        </div>
        <div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setResult(null);
              setErrors({});
              setV((s) => ({...s, message: '', website: ''}));
            }}
          >
            {f.sendAnother}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      className="flex flex-col gap-5"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (isLoading) return;
        setIsLoading(true);
        try {
          const res = await submitContact(v);
          if (res.ok) setResult({ok: true, text: res.message ?? f.sentFallback});
          else {
            setErrors(res.fieldErrors ?? {});
            setResult({ok: false, text: res.error});
          }
        } catch {
          setResult({ok: false, text: f.sendFailed});
        } finally {
          setIsLoading(false);
        }
      }}
    >
      {result && !result.ok ? (
        <div role="alert">
          <AlertBanner tone="danger" title={result.text} />
        </div>
      ) : null}

      <fieldset className="flex flex-col gap-2">
        <legend className="text-body-2-medium text-text-primary">{f.topic}</legend>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={f.topic} onKeyDown={onTopicKeyDown}>
          {SUBJECT_KEYS.map((key) => {
            const selected = v.subject === key;
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => set('subject')(key)}
                className={cx(
                  'cursor-pointer border px-3 py-1.5 text-caption-1-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                  selected
                    ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                    : 'border-border-button-default bg-background-secondary-default text-text-secondary hover:border-portal-active hover:text-text-primary',
                )}
              >
                {f.subjects[key]}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label={f.name}
          name="name"
          value={v.name}
          onChange={set('name')}
          isRequired
          autoComplete="name"
          isInvalid={Boolean(errors.name)}
          errorMessage={errors.name}
        />
        <Input
          label={f.email}
          name="email"
          type="email"
          value={v.email}
          onChange={set('email')}
          isRequired
          autoComplete="email"
          spellCheck="false"
          isInvalid={Boolean(errors.email)}
          errorMessage={errors.email}
        />
      </div>
      <Input
        label={f.organization}
        name="organization"
        value={v.organization}
        onChange={set('organization')}
        autoComplete="organization"
        hint={f.optional}
      />
      <Textarea
        label={f.message}
        name="message"
        value={v.message}
        onChange={set('message')}
        rows={6}
        maxLength={4000}
        isRequired
        isInvalid={Boolean(errors.message)}
        hint={errors.message || messageHint}
      />
      <div hidden aria-hidden="true">
        <input tabIndex={-1} autoComplete="off" name="website" value={v.website} onChange={(e) => set('website')(e.target.value)} />
      </div>
      <div>
        <Button type="submit" variant="primary" disabled={isLoading}>
          {isLoading ? f.sending : f.send}
        </Button>
      </div>
    </form>
  );
}
