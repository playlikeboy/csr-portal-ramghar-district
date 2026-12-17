'use client';

import {useState} from 'react';
import {useSearchParams} from 'next/navigation';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {AlertBanner} from '@/components/ui/common';
import {submitContact} from '@/server/actions/public';
import {useT} from '@/lib/i18n/client';

const SUBJECT_KEYS = ['GENERAL', 'PARTNERSHIP', 'DATA_CORRECTION', 'ACCESSIBILITY'] as const;

export function ContactForm({defaultSubject}: {defaultSubject?: string}) {
  const t = useT();
  const f = t.contactForm;
  const searchParams = useSearchParams();
  const topicParam = searchParams.get('topic');
  const initialSubject = defaultSubject ?? topicParam ?? undefined;
  const SUBJECTS = SUBJECT_KEYS.map((k) => ({value: k, label: f.subjects[k]}));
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

  const set = (k: keyof typeof v) => (val: string) => setV((s) => ({...s, [k]: val}));

  if (result?.ok) {
    return <AlertBanner tone="success" title={result.text} description={f.sentText} />;
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setIsLoading(true);
        const res = await submitContact(v);
        setIsLoading(false);
        if (res.ok) setResult({ok: true, text: res.message ?? f.sentFallback});
        else {
          setErrors(res.fieldErrors ?? {});
          setResult({ok: false, text: res.error});
        }
      }}
    >
      {result && !result.ok ? <AlertBanner tone="danger" title={result.text} /> : null}
      <Input
        label={f.name}
        value={v.name}
        onChange={set('name')}
        isRequired
        autoComplete="name"
        isInvalid={Boolean(errors.name)}
        errorMessage={errors.name}
      />
      <Input
        label={f.email}
        type="email"
        value={v.email}
        onChange={set('email')}
        isRequired
        autoComplete="email"
        isInvalid={Boolean(errors.email)}
        errorMessage={errors.email}
      />
      <Input
        label={f.organization}
        value={v.organization}
        onChange={set('organization')}
        autoComplete="organization"
      />
      <Select
        label={f.topic}
        selectedKey={v.subject}
        onSelectionChange={(k) => set('subject')(String(k ?? 'GENERAL'))}
      >
        {SUBJECTS.map((s) => (
          <SelectItem key={s.value} id={s.value}>
            {s.label}
          </SelectItem>
        ))}
      </Select>
      <Textarea
        label={f.message}
        value={v.message}
        onChange={set('message')}
        rows={6}
        maxLength={4000}
        isRequired
        isInvalid={Boolean(errors.message)}
        hint={errors.message || f.messageHelp}
      />
      <div hidden aria-hidden="true">
        <input tabIndex={-1} autoComplete="off" name="website" value={v.website} onChange={(e) => set('website')(e.target.value)} />
      </div>
      <div>
        <Button type="submit" variant="primary" disabled={isLoading}>
          {isLoading ? 'Sending…' : f.send}
        </Button>
      </div>
    </form>
  );
}
